import type { DischargeSummary, TimeSlot } from '../types/gharcare';

export interface DayPlanItem {
  key: string; // e.g. d1__med-rev-1
  baseId: string;
  title: string; // medicine name or restriction text — kept verbatim!
  detail: string; // exact dose & timing — kept verbatim!
  slot: TimeSlot;
  kind: 'medicine' | 'task' | 'restriction';
  sourceLine?: string;
}

export interface DayPlan {
  dayNumber: number;
  dateLabel: string;
  items: DayPlanItem[];
}

function extractExplicitDayCount(text: string): number | null {
  const match = text.match(
    /(?:\bx\s*|\bfor\s+|\bnext\s+|\bremaining\s+)?(\d{1,2})\s*(?:more\s+)?d(?:ays?)?\b/i
  );
  if (!match) return null;
  const num = Number(match[1]);
  if (!Number.isFinite(num) || num < 1 || num > 90) return null;
  return num;
}

function parseStartDate(dischargeDate: string): Date {
  const parsed = new Date(dischargeDate);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed;
  }
  return new Date();
}

export function buildDayByDayPlan(
  summary: DischargeSummary,
  totalDays = 7
): DayPlan[] {
  const startDate = parseStartDate(summary.dischargeDate);
  const days: DayPlan[] = [];

  for (let dayNum = 1; dayNum <= totalDays; dayNum += 1) {
    const date = new Date(startDate.getTime());
    date.setDate(startDate.getDate() + (dayNum - 1));
    const dateLabel = date.toLocaleDateString('en-GB', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    });

    const items: DayPlanItem[] = [];

    // 1. Add confirmed medicines ONLY for days they explicitly apply to
    for (const med of summary.medications) {
      const explicitDays =
        extractExplicitDayCount(med.duration) ||
        extractExplicitDayCount(med.timingLabel) ||
        extractExplicitDayCount(med.sourceLine || '');

      if (explicitDays !== null && dayNum > explicitDays) {
        continue;
      }

      const slots = med.slots && med.slots.length > 0 ? med.slots : (['morning'] as TimeSlot[]);
      for (const slot of slots) {
        items.push({
          key: `d${dayNum}__${med.id}_${slot}`,
          baseId: med.id,
          title: med.name, // verbatim!
          detail: `${med.dose} · ${med.timingLabel}`, // verbatim numbers & doses!
          slot,
          kind: 'medicine',
          sourceLine: med.sourceLine,
        });
      }
    }

    // 2. Add non-medicine daily tasks (breathing, hydration, monitoring, activity)
    for (const task of summary.dailyTasks) {
      if (task.category === 'medicine') continue;
      items.push({
        key: `d${dayNum}__${task.id}`,
        baseId: task.id,
        title: task.title,
        detail: task.detail,
        slot: task.slot,
        kind: 'task',
      });
    }

    // 3. Add confirmed restrictions with exact source line
    if (summary.restrictions && summary.restrictions.length > 0) {
      for (const restriction of summary.restrictions) {
        items.push({
          key: `d${dayNum}__${restriction.id}`,
          baseId: restriction.id,
          title: restriction.instruction, // verbatim!
          detail: restriction.sourceLine,
          slot: 'as-needed',
          kind: 'restriction',
          sourceLine: restriction.sourceLine,
        });
      }
    }

    // Sort cleanly by time of day: morning -> afternoon -> evening -> as-needed
    const slotOrder: Record<TimeSlot, number> = {
      morning: 0,
      afternoon: 1,
      evening: 2,
      'as-needed': 3,
    };
    items.sort((a, b) => slotOrder[a.slot] - slotOrder[b.slot]);

    days.push({
      dayNumber: dayNum,
      dateLabel,
      items,
    });
  }

  return days;
}
