import {
  ASK_DOCTOR_LABEL,
  type ActiveReminderAlert,
  type DischargeSummary,
  type FollowUpReminderItem,
  type FollowUpVisit,
  type Medication,
  type MedicineReminderItem,
  type ReminderLogEntry,
  type ReminderScheduleRecord,
} from '../types/gharcare';
import { buildMedicationTimeline } from './medicationTimeline';

export const DEFAULT_PRE_REMINDER_MINUTES = 10;
export const DEFAULT_SNOOZE_MINUTES = 10;
export const CLOSED_APP_REMINDER_NOTICE =
  'Reminders may not arrive when the app is closed or your browser tab is inactive. Keep GharCare open in your browser, or also set a phone alarm for essential medicines.';

export function clampPreReminderMinutes(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_PRE_REMINDER_MINUTES;
  return Math.max(1, Math.min(120, Math.round(value)));
}

export function isValidHHMM(value: string): boolean {
  return /^([01]\d|2[0-3]):([0-5]\d)$/.test(value.trim());
}

export function isValidIsoDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value.trim());
}

export function toLocalDateIso(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function toLocalHHMM(date: Date): string {
  const h = String(date.getHours()).padStart(2, '0');
  const m = String(date.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

export function formatTime12h(hhmm: string): string {
  if (!isValidHHMM(hhmm)) return hhmm;
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${suffix}`;
}

function hourFloatToHHMM(hourFloat: number): string {
  const normalized = ((hourFloat % 24) + 24) % 24;
  let h = Math.floor(normalized);
  let m = Math.round((normalized - h) * 60);
  if (m === 60) {
    h = (h + 1) % 24;
    m = 0;
  }
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function isConfirmedMedicine(med: Medication): boolean {
  const name = (med.name || '').trim();
  const dose = (med.dose || '').trim();
  const timing = (med.timingLabel || '').trim();
  if (!name) return false;
  if (dose.toLowerCase() === ASK_DOCTOR_LABEL.toLowerCase()) return false;
  if (timing.toLowerCase() === ASK_DOCTOR_LABEL.toLowerCase()) return false;
  return true;
}

export function isConfirmedFollowUp(visit: FollowUpVisit): boolean {
  const provider = (visit.provider || '').trim();
  const when = (visit.when || '').trim();
  if (!provider || !when) return false;
  if (provider.toLowerCase() === ASK_DOCTOR_LABEL.toLowerCase()) return false;
  if (when.toLowerCase() === ASK_DOCTOR_LABEL.toLowerCase()) return false;
  return true;
}

export function tryParseFollowUpDate(whenText: string, now = new Date()): string {
  const cleaned = whenText.trim();
  if (!cleaned) return '';

  // Direct ISO date
  const isoMatch = cleaned.match(/\b(\d{4}-\d{2}-\d{2})\b/);
  if (isoMatch) return isoMatch[1];

  // Relative phrasing like "in 7 days" or "within 5 days"
  const relDays = cleaned.match(/\b(?:in|within|after)\s+(\d{1,2})\s*days?\b/i);
  if (relDays) {
    const days = Number(relDays[1]);
    if (Number.isFinite(days) && days >= 1 && days <= 90) {
      const target = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
      return toLocalDateIso(target);
    }
  }

  // Relative phrasing like "in 2 weeks"
  const relWeeks = cleaned.match(/\b(?:in|within|after)\s+(\d{1,2})\s*weeks?\b/i);
  if (relWeeks) {
    const weeks = Number(relWeeks[1]);
    if (Number.isFinite(weeks) && weeks >= 1 && weeks <= 24) {
      const target = new Date(now.getTime() + weeks * 7 * 24 * 60 * 60 * 1000);
      return toLocalDateIso(target);
    }
  }

  // Standard written date like "March 18, 2026" or "18 Mar 2026"
  const parsed = Date.parse(cleaned);
  if (!Number.isNaN(parsed)) {
    const d = new Date(parsed);
    if (d.getFullYear() >= 2024 && d.getFullYear() <= 2035) {
      return toLocalDateIso(d);
    }
  }

  return '';
}

export function buildConfirmedReminderSchedule(
  summary: DischargeSummary,
  patientId: string,
  userId: string,
  existing?: ReminderScheduleRecord | null
): ReminderScheduleRecord {
  const defaultPre = clampPreReminderMinutes(
    existing?.defaultPreReminderMinutes ?? DEFAULT_PRE_REMINDER_MINUTES
  );
  const soundEnabled = existing?.soundEnabled ?? true;

  const existingMedMap = new Map<string, MedicineReminderItem>();
  for (const item of existing?.medicineReminders ?? []) {
    existingMedMap.set(item.medicationId, item);
  }

  const timelineRows = buildMedicationTimeline(summary.medications, 1, 8);
  const timelineByMedId = new Map(timelineRows.map((row) => [row.medication.id, row]));

  const medicineReminders: MedicineReminderItem[] = summary.medications
    .filter(isConfirmedMedicine)
    .slice(0, 40)
    .map((med) => {
      const prev = existingMedMap.get(med.id);
      const row = timelineByMedId.get(med.id);
      const isPrn = Boolean(row?.isPrn);

      if (prev) {
        return {
          ...prev,
          medicineName: med.name.slice(0, 120),
          dose: (med.dose || '').slice(0, 80),
          timingLabel: (med.timingLabel || '').slice(0, 140),
          sourceLine: (med.sourceLine || '').slice(0, 300),
          isPrn,
          times: prev.times.filter(isValidHHMM).slice(0, 8),
          preReminderMinutes: clampPreReminderMinutes(prev.preReminderMinutes),
        };
      }

      const defaultTimes = isPrn
        ? []
        : (row?.doses ?? [])
            .map((d) => hourFloatToHHMM(d.hour))
            .filter((t, idx, arr) => isValidHHMM(t) && arr.indexOf(t) === idx)
            .slice(0, 8);

      return {
        id: `medrem_${med.id}`.slice(0, 80),
        medicationId: med.id,
        medicineName: med.name.slice(0, 120),
        dose: (med.dose || '').slice(0, 80),
        timingLabel: (med.timingLabel || '').slice(0, 140),
        sourceLine: (med.sourceLine || '').slice(0, 300),
        isPrn,
        enabled: !isPrn && defaultTimes.length > 0,
        times: defaultTimes.length > 0 ? defaultTimes : isPrn ? [] : ['08:00'],
        preReminderMinutes: defaultPre,
      };
    });

  const existingFuMap = new Map<string, FollowUpReminderItem>();
  for (const item of existing?.followUpReminders ?? []) {
    existingFuMap.set(item.followUpId, item);
  }

  const followUpReminders: FollowUpReminderItem[] = summary.followUps
    .filter(isConfirmedFollowUp)
    .slice(0, 15)
    .map((visit) => {
      const prev = existingFuMap.get(visit.id);
      if (prev) {
        return {
          ...prev,
          provider: visit.provider.slice(0, 120),
          location: (visit.location || '').slice(0, 140),
          whenText: visit.when.slice(0, 140),
          sourceLine: (visit.sourceLine || '').slice(0, 300),
          date: isValidIsoDate(prev.date) ? prev.date : '',
          time: isValidHHMM(prev.time) ? prev.time : '09:00',
          preReminderMinutes: clampPreReminderMinutes(prev.preReminderMinutes),
        };
      }

      const parsedDate = tryParseFollowUpDate(visit.when);
      return {
        id: `furem_${visit.id}`.slice(0, 80),
        followUpId: visit.id,
        provider: visit.provider.slice(0, 120),
        location: (visit.location || '').slice(0, 140),
        whenText: visit.when.slice(0, 140),
        sourceLine: (visit.sourceLine || '').slice(0, 300),
        enabled: Boolean(parsedDate),
        date: parsedDate,
        time: '09:00',
        preReminderMinutes: defaultPre,
      };
    });

  return {
    id: existing?.id || `rem_${summary.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 100)}`,
    patientId,
    summaryId: summary.id,
    updatedBy: userId,
    defaultPreReminderMinutes: defaultPre,
    soundEnabled,
    medicineReminders,
    followUpReminders,
    dailyLogs: (existing?.dailyLogs ?? []).slice(0, 120),
    updatedAtMs: existing?.updatedAtMs ?? Date.now(),
  };
}

export function makeOccurrenceKey(
  itemType: 'medicine' | 'followup' | 'test',
  itemId: string,
  scheduledDate: string,
  scheduledTime: string
): string {
  return `${itemType}__${itemId}__${scheduledDate}__${scheduledTime}`;
}

function buildLocalDateTime(dateIso: string, hhmm: string): Date | null {
  if (!isValidIsoDate(dateIso) || !isValidHHMM(hhmm)) return null;
  const [y, m, d] = dateIso.split('-').map(Number);
  const [hh, mm] = hhmm.split(':').map(Number);
  return new Date(y, m - 1, d, hh, mm, 0, 0);
}

export interface ScheduledSnooze {
  alertKey: string;
  occurrenceKey: string;
  itemId: string;
  itemType: 'medicine' | 'followup' | 'test';
  title: string;
  subtitle: string;
  sourceLine: string;
  scheduledDate: string;
  scheduledTime: string;
  preReminderMinutes: number;
  fireAtMs: number;
}

export function evaluateDueReminders(
  schedule: ReminderScheduleRecord,
  now: Date,
  firedAlertKeys: Set<string>,
  snoozedItems: ScheduledSnooze[]
): ActiveReminderAlert[] {
  const nowMs = now.getTime();
  // 10-minute catch-up window ensures background-throttled browser tabs never miss due doses
  const windowMs = 10 * 60_000;
  const dueAlerts: ActiveReminderAlert[] = [];

  // Completed occurrences (Taken or Skipped) should not fire again
  const resolvedOccurrences = new Set<string>();
  for (const log of schedule.dailyLogs) {
    if (log.status === 'taken' || log.status === 'skipped') {
      resolvedOccurrences.add(log.occurrenceKey);
    }
  }

  // Check today and tomorrow (tomorrow handles midnight-crossing pre-reminders)
  const todayIso = toLocalDateIso(now);
  const tomorrowIso = toLocalDateIso(new Date(nowMs + 24 * 60 * 60 * 1000));
  const candidateDates = [todayIso, tomorrowIso];

  for (const med of schedule.medicineReminders) {
    if (!med.enabled) continue;
    const preMins = clampPreReminderMinutes(med.preReminderMinutes);

    for (const hhmm of med.times) {
      if (!isValidHHMM(hhmm)) continue;

      for (const dateIso of candidateDates) {
        const exactDate = buildLocalDateTime(dateIso, hhmm);
        if (!exactDate) continue;

        const occurrenceKey = makeOccurrenceKey('medicine', med.id, dateIso, hhmm);
        if (resolvedOccurrences.has(occurrenceKey)) continue;

        const exactMs = exactDate.getTime();
        const preMs = exactMs - preMins * 60_000;

        // 1. Pre-reminder notification (suppress once exact time has arrived)
        const preKey = `${occurrenceKey}__pre`;
        if (
          !firedAlertKeys.has(preKey) &&
          nowMs >= preMs &&
          nowMs < Math.min(preMs + windowMs, exactMs)
        ) {
          dueAlerts.push({
            alertKey: preKey,
            occurrenceKey,
            itemId: med.id,
            itemType: 'medicine',
            phase: 'pre',
            title: `${med.medicineName}${med.dose ? ` (${med.dose})` : ''}`,
            subtitle: `Pre-reminder: due in ${preMins} min at ${formatTime12h(hhmm)}`,
            sourceLine: med.sourceLine,
            scheduledDate: dateIso,
            scheduledTime: hhmm,
            preReminderMinutes: preMins,
            triggeredAtMs: nowMs,
          });
        }

        // 2. Exact-time notification
        const dueKey = `${occurrenceKey}__due`;
        if (!firedAlertKeys.has(dueKey) && nowMs >= exactMs && nowMs < exactMs + windowMs) {
          dueAlerts.push({
            alertKey: dueKey,
            occurrenceKey,
            itemId: med.id,
            itemType: 'medicine',
            phase: 'due',
            title: `${med.medicineName}${med.dose ? ` (${med.dose})` : ''}`,
            subtitle: `Exact time now (${formatTime12h(hhmm)}) · ${med.timingLabel}`,
            sourceLine: med.sourceLine,
            scheduledDate: dateIso,
            scheduledTime: hhmm,
            preReminderMinutes: preMins,
            triggeredAtMs: nowMs,
          });
        }
      }
    }
  }

  for (const fu of schedule.followUpReminders) {
    if (!fu.enabled || !isValidIsoDate(fu.date) || !isValidHHMM(fu.time)) continue;
    const exactDate = buildLocalDateTime(fu.date, fu.time);
    if (!exactDate) continue;

    const preMins = clampPreReminderMinutes(fu.preReminderMinutes);
    const occurrenceKey = makeOccurrenceKey('followup', fu.id, fu.date, fu.time);
    if (resolvedOccurrences.has(occurrenceKey)) continue;

    const exactMs = exactDate.getTime();
    const preMs = exactMs - preMins * 60_000;

    const preKey = `${occurrenceKey}__pre`;
    if (
      !firedAlertKeys.has(preKey) &&
      nowMs >= preMs &&
      nowMs < Math.min(preMs + windowMs, exactMs)
    ) {
      dueAlerts.push({
        alertKey: preKey,
        occurrenceKey,
        itemId: fu.id,
        itemType: 'followup',
        phase: 'pre',
        title: `Follow-up: ${fu.provider}`,
        subtitle: `Pre-reminder: in ${preMins} min (${formatTime12h(fu.time)})${fu.location ? ` · ${fu.location}` : ''}`,
        sourceLine: fu.sourceLine,
        scheduledDate: fu.date,
        scheduledTime: fu.time,
        preReminderMinutes: preMins,
        triggeredAtMs: nowMs,
      });
    }

    const dueKey = `${occurrenceKey}__due`;
    if (!firedAlertKeys.has(dueKey) && nowMs >= exactMs && nowMs < exactMs + windowMs) {
      dueAlerts.push({
        alertKey: dueKey,
        occurrenceKey,
        itemId: fu.id,
        itemType: 'followup',
        phase: 'due',
        title: `Follow-up: ${fu.provider}`,
        subtitle: `Follow-up time now (${formatTime12h(fu.time)})${fu.location ? ` · ${fu.location}` : ''}`,
        sourceLine: fu.sourceLine,
        scheduledDate: fu.date,
        scheduledTime: fu.time,
        preReminderMinutes: preMins,
        triggeredAtMs: nowMs,
      });
    }
  }

  // Snoozed alerts
  for (const snooze of snoozedItems) {
    if (
      !firedAlertKeys.has(snooze.alertKey) &&
      !resolvedOccurrences.has(snooze.occurrenceKey) &&
      nowMs >= snooze.fireAtMs &&
      nowMs < snooze.fireAtMs + windowMs
    ) {
      dueAlerts.push({
        alertKey: snooze.alertKey,
        occurrenceKey: snooze.occurrenceKey,
        itemId: snooze.itemId,
        itemType: snooze.itemType,
        phase: 'snoozed',
        title: snooze.title,
        subtitle: `Snoozed reminder · originally scheduled for ${formatTime12h(snooze.scheduledTime)}`,
        sourceLine: snooze.sourceLine,
        scheduledDate: snooze.scheduledDate,
        scheduledTime: snooze.scheduledTime,
        preReminderMinutes: snooze.preReminderMinutes,
        triggeredAtMs: nowMs,
      });
    }
  }

  return dueAlerts;
}

// ---- Web Audio Pop + Chime Sound (zero external audio files, works offline) ----
let sharedAudioCtx: AudioContext | null = null;
let cachedPopWavUrl: string | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
    sharedAudioCtx = new AudioCtx();
  }
  return sharedAudioCtx;
}

function getFallbackPopWavUrl(): string | null {
  if (typeof window === 'undefined' || typeof Blob === 'undefined') return null;
  if (cachedPopWavUrl) return cachedPopWavUrl;
  try {
    const sampleRate = 22050;
    const durationSec = 0.28;
    const numSamples = Math.floor(sampleRate * durationSec);
    const dataSize = numSamples * 2;
    const buffer = new ArrayBuffer(44 + dataSize);
    const view = new DataView(buffer);

    const writeStr = (offset: number, s: string) => {
      for (let i = 0; i < s.length; i += 1) {
        view.setUint8(offset + i, s.charCodeAt(i));
      }
    };

    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + dataSize, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true); // PCM
    view.setUint16(22, 1, true); // mono
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeStr(36, 'data');
    view.setUint32(40, dataSize, true);

    let phase = 0;
    for (let i = 0; i < numSamples; i += 1) {
      const t = i / sampleRate;
      // Crisp bubble-pop pitch sweep (440 Hz -> 940 Hz) followed by warm bell tail (880 Hz)
      const freq = t < 0.065 ? 440 + (500 * t) / 0.065 : 880;
      const env =
        t < 0.008
          ? t / 0.008
          : t < 0.075
          ? 0.9 * Math.exp(-(t - 0.008) * 18)
          : 0.45 * Math.exp(-(t - 0.075) * 14);
      phase += (2 * Math.PI * freq) / sampleRate;
      const sample = Math.max(-1, Math.min(1, Math.sin(phase) * env * 0.75));
      view.setInt16(44 + i * 2, Math.round(sample * 32767), true);
    }

    const blob = new Blob([buffer], { type: 'audio/wav' });
    cachedPopWavUrl = URL.createObjectURL(blob);
    return cachedPopWavUrl;
  } catch {
    return null;
  }
}

function playFallbackPopAudioElement(): void {
  try {
    const url = getFallbackPopWavUrl();
    if (!url) return;
    const audio = new Audio(url);
    audio.volume = 0.85;
    void audio.play().catch(() => {
      // Ignore autoplay restriction if user has not interacted yet
    });
  } catch {
    // Ignore HTMLAudio failures
  }
}

export function unlockReminderAudio(): void {
  try {
    const ctx = getAudioContext();
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
  } catch {
    // Ignore autoplay errors
  }
}

export async function playNotificationPopSound(
  kind: 'pop' | 'pre' | 'due' | 'snoozed' | 'chat' = 'pop'
): Promise<void> {
  try {
    const ctx = getAudioContext();
    if (!ctx) {
      playFallbackPopAudioElement();
      return;
    }
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
    if (ctx.state !== 'running') {
      playFallbackPopAudioElement();
      return;
    }

    const now = ctx.currentTime + 0.01;

    // Layer 1: Crisp acoustic "pop" transient (rapid upward frequency sweep)
    const popOsc = ctx.createOscillator();
    const popGain = ctx.createGain();
    popOsc.type = 'sine';
    popOsc.frequency.setValueAtTime(kind === 'chat' ? 460 : 400, now);
    popOsc.frequency.exponentialRampToValueAtTime(kind === 'chat' ? 980 : 880, now + 0.055);
    popGain.gain.setValueAtTime(0.001, now);
    popGain.gain.linearRampToValueAtTime(0.28, now + 0.01);
    popGain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
    popOsc.connect(popGain);
    popGain.connect(ctx.destination);
    popOsc.start(now);
    popOsc.stop(now + 0.1);

    // Layer 2: Calm harmonic confirmation chime tail
    const notes =
      kind === 'chat'
        ? [880] // Single crisp pop-ping for chat
        : kind === 'pop' || kind === 'pre'
        ? [659.25, 880] // E5 -> A5
        : [587.33, 783.99, 1046.5]; // D5 -> G5 -> C6 for exact-time medicine alert

    notes.forEach((freq, idx) => {
      const startAt = now + 0.055 + idx * 0.125;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, startAt);
      gain.gain.setValueAtTime(0.001, startAt);
      gain.gain.linearRampToValueAtTime(kind === 'chat' ? 0.14 : 0.19, startAt + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, startAt + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startAt);
      osc.stop(startAt + 0.3);
    });
  } catch {
    playFallbackPopAudioElement();
  }
}

export function playReminderChime(kind: 'pre' | 'due' | 'snoozed'): void {
  void playNotificationPopSound(kind);
}

// ---- Browser Notification API helpers (Service Worker backed with native sound) ----
export type BrowserNotifPermission = 'granted' | 'denied' | 'default' | 'unsupported';

export function getBrowserNotificationPermission(): BrowserNotifPermission {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestBrowserNotificationPermission(): Promise<BrowserNotifPermission> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    unlockReminderAudio();
    const result = await Notification.requestPermission();
    return result;
  } catch {
    return Notification.permission;
  }
}

export function triggerBrowserNotification(
  title: string,
  body: string,
  tag: string,
  options?: {
    type?: 'reminder' | 'chat';
    occurrenceKey?: string;
    url?: string;
  }
): boolean {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return false;
  }
  if (Notification.permission !== 'granted') {
    return false;
  }

  const notifType = options?.type || 'reminder';

  // Prefer Service Worker showNotification so OS pop sound, vibration, and action buttons work reliably
  if ('serviceWorker' in navigator) {
    void navigator.serviceWorker.ready
      .then((reg) => {
        const swOptions: NotificationOptions & {
          renotify?: boolean;
          vibrate?: number[];
          actions?: Array<{ action: string; title: string }>;
        } = {
          body,
          tag,
          icon: '/favicon.svg',
          badge: '/favicon.svg',
          silent: false,
          renotify: true,
          requireInteraction: notifType === 'reminder',
          vibrate: notifType === 'chat' ? [120, 60, 120] : [200, 90, 200],
          data: {
            type: notifType,
            occurrenceKey: options?.occurrenceKey || '',
            url: options?.url || (notifType === 'chat' ? '/?openChat=1' : '/?tab=reminders'),
          },
          actions:
            notifType === 'chat'
              ? [{ action: 'open-chat', title: 'Open Family Chat' }]
              : [
                  { action: 'taken', title: 'Taken' },
                  { action: 'snooze', title: 'Snooze 10m' },
                ],
        };
        return reg.showNotification(title, swOptions);
      })
      .catch(() => {
        try {
          const notif = new Notification(title, {
            body,
            tag,
            icon: '/favicon.svg',
            silent: false,
            requireInteraction: notifType === 'reminder',
          });
          notif.onclick = () => {
            window.focus();
            notif.close();
          };
        } catch {
          // Ignore fallback errors
        }
      });
    return true;
  }

  try {
    const notif = new Notification(title, {
      body,
      tag,
      icon: '/favicon.svg',
      silent: false,
      requireInteraction: notifType === 'reminder',
    });
    notif.onclick = () => {
      window.focus();
      notif.close();
    };
    return true;
  } catch {
    return false;
  }
}
