import type {
  DischargeSummary,
  FollowUpReminderItem,
  Medication,
  MedicineReminderItem,
  ReminderScheduleRecord,
} from '../types/gharcare';
import { formatTime12h, isValidHHMM, isValidIsoDate } from './reminders';

export const INDIA_TZID = 'Asia/Kolkata';

export const CALENDAR_REDOWNLOAD_NOTICE =
  'Calendar files do not update automatically. Please download again if your care plan or reminder times change.';

export interface CalendarMedicineDraft {
  reminder: MedicineReminderItem;
  durationText: string;
  startDate: string; // YYYY-MM-DD in IST
  endDate: string; // YYYY-MM-DD in IST, or '' if missing
  hasConfirmedEndDate: boolean;
  inferredEndReason: string;
  include: boolean;
}

export interface CalendarFollowUpDraft {
  reminder: FollowUpReminderItem;
  include: boolean;
}

export interface CalendarExportDraft {
  startDate: string;
  medicines: CalendarMedicineDraft[];
  followUps: CalendarFollowUpDraft[];
}

export interface GeneratedIcsResult {
  icsContent: string;
  fileName: string;
  medicineSeriesCount: number;
  followUpEventCount: number;
  totalEventCount: number;
}

/**
 * Returns YYYY-MM-DD for the given Date in India Standard Time (Asia/Kolkata).
 */
export function getTodayIstIso(now = new Date()): string {
  try {
    const formatted = new Intl.DateTimeFormat('en-CA', {
      timeZone: INDIA_TZID,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(now);
    if (isValidIsoDate(formatted)) {
      return formatted;
    }
  } catch {
    // Fallback to UTC+05:30 offset math below
  }
  const istDate = new Date(now.getTime() + 330 * 60 * 1000);
  const y = istDate.getUTCFullYear();
  const m = String(istDate.getUTCMonth() + 1).padStart(2, '0');
  const d = String(istDate.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Adds a number of calendar days to a YYYY-MM-DD string safely using UTC calendar arithmetic.
 */
export function addDaysIso(dateIso: string, daysToAdd: number): string {
  if (!isValidIsoDate(dateIso)) return dateIso;
  const [y, m, d] = dateIso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + daysToAdd));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

function diffDaysIso(fromIso: string, toIso: string): number {
  const [y1, m1, d1] = fromIso.split('-').map(Number);
  const [y2, m2, d2] = toIso.split('-').map(Number);
  const t1 = Date.UTC(y1, m1 - 1, d1);
  const t2 = Date.UTC(y2, m2 - 1, d2);
  return Math.round((t2 - t1) / (24 * 60 * 60 * 1000));
}

function parseDischargeStartDate(dischargeDate: string, todayIst: string): string {
  const cleaned = (dischargeDate || '').trim();
  if (!cleaned) return todayIst;

  if (isValidIsoDate(cleaned)) {
    const delta = diffDaysIso(cleaned, todayIst);
    // Use the discharge date if it is today, in the future, or within the last 7 days;
    // otherwise start from today in IST so reminders aren't created months in the past.
    return delta <= 7 ? cleaned : todayIst;
  }

  const parsedMs = Date.parse(cleaned);
  if (!Number.isNaN(parsedMs)) {
    const parsed = new Date(parsedMs);
    const iso = `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, '0')}-${String(parsed.getDate()).padStart(2, '0')}`;
    if (isValidIsoDate(iso)) {
      const delta = diffDaysIso(iso, todayIst);
      return delta <= 7 ? iso : todayIst;
    }
  }

  return todayIst;
}

const ONGOING_OR_OPEN_DURATION_RE =
  /\b(ongoing|continue|continuing|indefinite|lifelong|long[- ]term|usual home|as needed|prn|until follow[- ]?up|until review|ask your doctor)\b/i;

function extractExplicitDurationDays(text: string): { days: number; label: string } | null {
  if (!text) return null;

  const dayMatch = text.match(
    /(?:\bx\s*|\bfor\s+|\bnext\s+|\bremaining\s+)?(\d{1,3})\s*(?:more\s+)?days?\b/i
  );
  if (dayMatch) {
    const n = Number(dayMatch[1]);
    if (Number.isFinite(n) && n >= 1 && n <= 365) {
      return { days: n, label: `${n} ${n === 1 ? 'day' : 'days'}` };
    }
  }

  const shortDayMatch = text.match(/\bx\s*(\d{1,2})\s*d\b/i);
  if (shortDayMatch) {
    const n = Number(shortDayMatch[1]);
    if (Number.isFinite(n) && n >= 1 && n <= 90) {
      return { days: n, label: `${n} ${n === 1 ? 'day' : 'days'}` };
    }
  }

  const weekMatch = text.match(
    /(?:\bx\s*|\bfor\s+|\bnext\s+)?(\d{1,2})\s*weeks?\b/i
  );
  if (weekMatch) {
    const n = Number(weekMatch[1]);
    if (Number.isFinite(n) && n >= 1 && n <= 52) {
      return { days: n * 7, label: `${n} ${n === 1 ? 'week' : 'weeks'}` };
    }
  }

  const monthMatch = text.match(
    /(?:\bx\s*|\bfor\s+|\bnext\s+)?(\d{1,2})\s*months?\b/i
  );
  if (monthMatch) {
    const n = Number(monthMatch[1]);
    if (Number.isFinite(n) && n >= 1 && n <= 12) {
      return { days: n * 30, label: `${n} ${n === 1 ? 'month' : 'months'}` };
    }
  }

  return null;
}

function extractExplicitEndDate(text: string, startDate: string): string | null {
  if (!text) return null;

  const untilIso = text.match(/\b(?:until|till|through|stop(?:ping)?\s+on|end(?:s|ing)?\s+on)\s+(\d{4}-\d{2}-\d{2})\b/i);
  if (untilIso && isValidIsoDate(untilIso[1]) && untilIso[1] >= startDate) {
    return untilIso[1];
  }

  const untilNamed = text.match(
    /\b(?:until|till|through|stop(?:ping)?\s+on|end(?:s|ing)?\s+on)\s+([A-Za-z]{3,9}\s+\d{1,2},?\s+\d{4}|\d{1,2}\s+[A-Za-z]{3,9}\s+\d{4})\b/i
  );
  if (untilNamed) {
    const ms = Date.parse(untilNamed[1]);
    if (!Number.isNaN(ms)) {
      const d = new Date(ms);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      if (isValidIsoDate(iso) && iso >= startDate) {
        return iso;
      }
    }
  }

  return null;
}

export function inferMedicineEndDate(
  med: Medication | undefined,
  reminder: MedicineReminderItem,
  startDate: string
): { endDate: string; hasConfirmedEndDate: boolean; reason: string } {
  const durationText = (med?.duration || '').trim();
  const searchSources = [durationText, reminder.timingLabel || '', reminder.sourceLine || ''];

  // 1. Check explicit calendar end date (e.g., "until March 20, 2026")
  for (const src of searchSources) {
    const explicit = extractExplicitEndDate(src, startDate);
    if (explicit) {
      return {
        endDate: explicit,
        hasConfirmedEndDate: true,
        reason: `Confirmed end date (${explicit})`,
      };
    }
  }

  // 2. Check explicit day/week/month duration (e.g., "5 days", "14 days (then review)", "x 3 days")
  for (const src of searchSources) {
    const dur = extractExplicitDurationDays(src);
    if (dur) {
      const endIso = addDaysIso(startDate, dur.days - 1);
      return {
        endDate: endIso,
        hasConfirmedEndDate: true,
        reason: `From confirmed duration (${dur.label})`,
      };
    }
  }

  // 3. No end date found (ongoing, as needed, or unspecified) -> must ask user!
  const ongoingHint = ONGOING_OR_OPEN_DURATION_RE.test(durationText)
    ? `Listed as "${durationText}" — please choose an end date for calendar reminders.`
    : 'No end date is written in the discharge summary — please choose an end date.';

  return {
    endDate: '',
    hasConfirmedEndDate: false,
    reason: ongoingHint,
  };
}

export function buildCalendarExportDraft(
  summary: DischargeSummary,
  schedule: ReminderScheduleRecord,
  now = new Date()
): CalendarExportDraft {
  const todayIst = getTodayIstIso(now);
  const startDate = parseDischargeStartDate(summary.dischargeDate, todayIst);

  const medById = new Map<string, Medication>();
  for (const med of summary.medications) {
    medById.set(med.id, med);
  }

  const medicines: CalendarMedicineDraft[] = schedule.medicineReminders
    .filter((item) => item.enabled && item.times.some(isValidHHMM))
    .map((reminder) => {
      const med = medById.get(reminder.medicationId);
      const inferred = inferMedicineEndDate(med, reminder, startDate);
      return {
        reminder,
        durationText: (med?.duration || '').trim() || 'Not specified',
        startDate,
        endDate: inferred.endDate,
        hasConfirmedEndDate: inferred.hasConfirmedEndDate,
        inferredEndReason: inferred.reason,
        include: true,
      };
    });

  const followUps: CalendarFollowUpDraft[] = schedule.followUpReminders
    .filter((fu) => fu.enabled && isValidIsoDate(fu.date) && isValidHHMM(fu.time))
    .map((reminder) => ({
      reminder,
      include: true,
    }));

  return {
    startDate,
    medicines,
    followUps,
  };
}

export function getMedicinesMissingEndDate(
  draft: CalendarExportDraft
): CalendarMedicineDraft[] {
  return draft.medicines.filter(
    (m) => m.include && (!isValidIsoDate(m.endDate) || m.endDate < m.startDate)
  );
}

// ---- RFC 5545 formatting helpers ----

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r\n|\r|\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

function foldIcsLine(line: string): string {
  // RFC 5545 §3.1 recommends folding lines longer than 75 octets
  const encoder = new TextEncoder();
  if (encoder.encode(line).length <= 75) return line;

  const chunks: string[] = [];
  let current = '';
  let currentBytes = 0;

  for (const ch of line) {
    const chBytes = encoder.encode(ch).length;
    const maxBytes = chunks.length === 0 ? 75 : 74; // Continuation lines start with a 1-byte space
    if (currentBytes + chBytes > maxBytes && current.length > 0) {
      chunks.push(current);
      current = ch;
      currentBytes = chBytes;
    } else {
      current += ch;
      currentBytes += chBytes;
    }
  }
  if (current.length > 0) {
    chunks.push(current);
  }
  return chunks.join('\r\n ');
}

function formatLocalIcsDateTime(dateIso: string, hhmm: string): string {
  const [y, m, d] = dateIso.split('-');
  const [hh, mm] = hhmm.split(':');
  return `${y}${m}${d}T${hh}${mm}00`;
}

function addMinutesToLocalDateTime(
  dateIso: string,
  hhmm: string,
  addMinutes: number
): { dateIso: string; hhmm: string } {
  const [y, m, d] = dateIso.split('-').map(Number);
  const [hh, mm] = hhmm.split(':').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, hh, mm + addMinutes, 0));
  const outDate = `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;
  const outTime = `${String(dt.getUTCHours()).padStart(2, '0')}:${String(dt.getUTCMinutes()).padStart(2, '0')}`;
  return { dateIso: outDate, hhmm: outTime };
}

/**
 * Converts end-of-day IST (23:59:59 Asia/Kolkata, UTC+05:30) to RFC 5545 UTC UNTIL format (YYYYMMDDTHHMMSSZ).
 */
function toIstEndOfDayUtcUntil(endDateIso: string): string {
  const [y, m, d] = endDateIso.split('-').map(Number);
  // 23:59:59 IST minus 5h30m = 18:29:59 UTC on the same date
  const utcMs = Date.UTC(y, m - 1, d, 23, 59, 59) - 330 * 60 * 1000;
  const dt = new Date(utcMs);
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  const hh = String(dt.getUTCHours()).padStart(2, '0');
  const mi = String(dt.getUTCMinutes()).padStart(2, '0');
  const ss = String(dt.getUTCSeconds()).padStart(2, '0');
  return `${yy}${mm}${dd}T${hh}${mi}${ss}Z`;
}

function formatUtcTimestamp(date: Date): string {
  const yy = date.getUTCFullYear();
  const mm = String(date.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(date.getUTCDate()).padStart(2, '0');
  const hh = String(date.getUTCHours()).padStart(2, '0');
  const mi = String(date.getUTCMinutes()).padStart(2, '0');
  const ss = String(date.getUTCSeconds()).padStart(2, '0');
  return `${yy}${mm}${dd}T${hh}${mi}${ss}Z`;
}

function sanitizeUidPart(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48) || 'item';
}

function buildTwoStandardAlarms(summaryText: string): string[] {
  const preDesc = escapeIcsText(`In 10 minutes: ${summaryText}`);
  const dueDesc = escapeIcsText(`Time now: ${summaryText}`);
  return [
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${preDesc}`,
    'TRIGGER:-PT10M',
    'END:VALARM',
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${dueDesc}`,
    'TRIGGER:PT0S',
    'END:VALARM',
  ];
}

export function generateRemindersIcs(
  summary: DischargeSummary,
  exportDraft: CalendarExportDraft,
  now = new Date()
): GeneratedIcsResult {
  const dtStamp = formatUtcTimestamp(now);
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//GharCare//Confirmed Care Plan Reminders//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcsText(`GharCare Reminders - ${summary.patientName}`)}`,
    `X-WR-TIMEZONE:${INDIA_TZID}`,
    'BEGIN:VTIMEZONE',
    `TZID:${INDIA_TZID}`,
    `X-LIC-LOCATION:${INDIA_TZID}`,
    'BEGIN:STANDARD',
    'TZOFFSETFROM:+0530',
    'TZOFFSETTO:+0530',
    'TZNAME:IST',
    'DTSTART:19700101T000000',
    'END:STANDARD',
    'END:VTIMEZONE',
  ];

  let medicineSeriesCount = 0;
  let followUpEventCount = 0;

  // 1. Confirmed medicine reminder series
  for (const medDraft of exportDraft.medicines) {
    if (!medDraft.include) continue;
    if (!isValidIsoDate(medDraft.startDate) || !isValidIsoDate(medDraft.endDate)) continue;
    if (medDraft.endDate < medDraft.startDate) continue;

    const { reminder } = medDraft;
    const validTimes = reminder.times.filter(isValidHHMM);
    const title = reminder.dose
      ? `Medicine: ${reminder.medicineName} (${reminder.dose})`
      : `Medicine: ${reminder.medicineName}`;

    for (const timeStr of validTimes) {
      const endSlot = addMinutesToLocalDateTime(medDraft.startDate, timeStr, 15);
      const uid = `gharcare-med-${sanitizeUidPart(reminder.medicationId)}-${timeStr.replace(':', '')}-${medDraft.startDate.replace(/-/g, '')}@gharcare.app`;

      const descParts = [
        `Patient: ${summary.patientName}`,
        `Medicine: ${reminder.medicineName}${reminder.dose ? ` (${reminder.dose})` : ''}`,
        `Scheduled time: ${formatTime12h(timeStr)} IST`,
        `Dates: ${medDraft.startDate} to ${medDraft.endDate}`,
        reminder.timingLabel ? `Schedule: ${reminder.timingLabel}` : '',
        reminder.sourceLine ? `Confirmed discharge line: "${reminder.sourceLine}"` : '',
        'Alarms: 10 minutes before and at exact time.',
        CALENDAR_REDOWNLOAD_NOTICE,
      ].filter(Boolean);

      lines.push('BEGIN:VEVENT');
      lines.push(`UID:${uid}`);
      lines.push(`DTSTAMP:${dtStamp}`);
      lines.push(`DTSTART;TZID=${INDIA_TZID}:${formatLocalIcsDateTime(medDraft.startDate, timeStr)}`);
      lines.push(`DTEND;TZID=${INDIA_TZID}:${formatLocalIcsDateTime(endSlot.dateIso, endSlot.hhmm)}`);
      if (medDraft.endDate > medDraft.startDate) {
        lines.push(`RRULE:FREQ=DAILY;UNTIL=${toIstEndOfDayUtcUntil(medDraft.endDate)}`);
      }
      lines.push(`SUMMARY:${escapeIcsText(title)}`);
      lines.push(`DESCRIPTION:${escapeIcsText(descParts.join('\n'))}`);
      lines.push(...buildTwoStandardAlarms(title));
      lines.push('END:VEVENT');
      medicineSeriesCount += 1;
    }
  }

  // 2. Confirmed follow-up visit events
  for (const fuDraft of exportDraft.followUps) {
    if (!fuDraft.include) continue;
    const { reminder } = fuDraft;
    if (!isValidIsoDate(reminder.date) || !isValidHHMM(reminder.time)) continue;

    const endSlot = addMinutesToLocalDateTime(reminder.date, reminder.time, 60);
    const title = `Follow-up: ${reminder.provider}`;
    const uid = `gharcare-fu-${sanitizeUidPart(reminder.followUpId)}-${reminder.date.replace(/-/g, '')}-${reminder.time.replace(':', '')}@gharcare.app`;

    const descParts = [
      `Patient: ${summary.patientName}`,
      `Follow-up with: ${reminder.provider}`,
      `Scheduled: ${reminder.date} at ${formatTime12h(reminder.time)} IST`,
      reminder.whenText ? `Discharge timing note: ${reminder.whenText}` : '',
      reminder.location ? `Location: ${reminder.location}` : '',
      reminder.sourceLine ? `Confirmed discharge line: "${reminder.sourceLine}"` : '',
      'Alarms: 10 minutes before and at exact time.',
      CALENDAR_REDOWNLOAD_NOTICE,
    ].filter(Boolean);

    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${uid}`);
    lines.push(`DTSTAMP:${dtStamp}`);
    lines.push(`DTSTART;TZID=${INDIA_TZID}:${formatLocalIcsDateTime(reminder.date, reminder.time)}`);
    lines.push(`DTEND;TZID=${INDIA_TZID}:${formatLocalIcsDateTime(endSlot.dateIso, endSlot.hhmm)}`);
    lines.push(`SUMMARY:${escapeIcsText(title)}`);
    if (reminder.location) {
      lines.push(`LOCATION:${escapeIcsText(reminder.location)}`);
    }
    lines.push(`DESCRIPTION:${escapeIcsText(descParts.join('\n'))}`);
    lines.push(...buildTwoStandardAlarms(title));
    lines.push('END:VEVENT');
    followUpEventCount += 1;
  }

  lines.push('END:VCALENDAR');

  const icsContent = `${lines.map(foldIcsLine).join('\r\n')}\r\n`;
  const todayIst = getTodayIstIso(now);
  const safePatient = (summary.patientName || 'patient')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
  const fileName = `gharcare-reminders-${safePatient || 'care-plan'}-${todayIst}.ics`;

  return {
    icsContent,
    fileName,
    medicineSeriesCount,
    followUpEventCount,
    totalEventCount: medicineSeriesCount + followUpEventCount,
  };
}

export function triggerIcsDownload(result: GeneratedIcsResult): void {
  const blob = new Blob([result.icsContent], {
    type: 'text/calendar;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = result.fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
