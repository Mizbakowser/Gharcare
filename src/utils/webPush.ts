import { auth } from '../firebase';
import type { ReminderScheduleRecord } from '../types/gharcare';

export function isWebPushSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

async function getAuthHeaders(): Promise<Record<string, string>> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Please sign in first to enable closed-tab notifications.');
  }
  const token = await user.getIdToken();
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
}

let swRegistrationPromise: Promise<ServiceWorkerRegistration | null> | null = null;

export async function registerGharCareServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return null;
  }
  if (!swRegistrationPromise) {
    swRegistrationPromise = navigator.serviceWorker
      .register('/sw.js', { scope: '/' })
      .then((reg) => {
        if (reg.waiting) {
          reg.waiting.postMessage({ type: 'SKIP_WAITING' });
        }
        return reg;
      })
      .catch((err) => {
        console.warn('Service worker registration failed:', err);
        swRegistrationPromise = null;
        return null;
      });
  }
  return swRegistrationPromise;
}

export async function getCurrentPushSubscription(): Promise<PushSubscription | null> {
  if (!isWebPushSupported()) return null;
  try {
    const reg = await registerGharCareServiceWorker();
    if (!reg) return null;
    return await reg.pushManager.getSubscription();
  } catch {
    return null;
  }
}

export async function enableClosedTabPush(
  patientId: string,
  schedule?: ReminderScheduleRecord | null
): Promise<{ enabled: boolean; error?: string }> {
  if (!isWebPushSupported()) {
    return {
      enabled: false,
      error: 'This browser does not support closed-tab push notifications.',
    };
  }

  try {
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') {
      return {
        enabled: false,
        error:
          permission === 'denied'
            ? 'Notifications are blocked in your browser site settings. Allow notifications for GharCare and try again.'
            : 'Notification permission was dismissed. Tap Enable again and choose Allow.',
      };
    }

    const reg = await registerGharCareServiceWorker();
    if (!reg) {
      return {
        enabled: false,
        error: 'Could not register the background notification service worker.',
      };
    }

    const keyResp = await fetch('/api/push/vapid-public-key');
    const keyData = (await keyResp.json()) as { enabled?: boolean; publicKey?: string };
    if (!keyResp.ok || !keyData.enabled || !keyData.publicKey) {
      return {
        enabled: false,
        error: 'Push notification server keys are not ready yet.',
      };
    }

    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(keyData.publicKey),
      });
    }

    const subJson = sub.toJSON();
    if (!subJson.endpoint || !subJson.keys?.p256dh || !subJson.keys?.auth) {
      return {
        enabled: false,
        error: 'Browser returned an incomplete push subscription.',
      };
    }

    const headers = await getAuthHeaders();
    const saveResp = await fetch('/api/push/subscribe', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        patientId,
        subscription: {
          endpoint: subJson.endpoint,
          keys: {
            p256dh: subJson.keys.p256dh,
            auth: subJson.keys.auth,
          },
        },
      }),
    });
    if (!saveResp.ok) {
      const errBody = (await saveResp.json().catch(() => ({}))) as { error?: string };
      return {
        enabled: false,
        error: errBody.error || 'Could not save device notification registration.',
      };
    }

    if (schedule) {
      await syncPushReminderSchedule(patientId, schedule);
    }

    return { enabled: true };
  } catch (err) {
    return {
      enabled: false,
      error:
        err instanceof Error
          ? err.message
          : 'Could not enable closed-tab notifications on this browser.',
    };
  }
}

export async function disableClosedTabPush(): Promise<boolean> {
  try {
    const sub = await getCurrentPushSubscription();
    if (!sub) return true;
    const endpoint = sub.endpoint;
    await sub.unsubscribe();
    if (auth.currentUser) {
      const headers = await getAuthHeaders();
      await fetch('/api/push/unsubscribe', {
        method: 'POST',
        headers,
        body: JSON.stringify({ endpoint }),
      }).catch(() => {});
    }
    return true;
  } catch {
    return false;
  }
}

export async function syncPushReminderSchedule(
  patientId: string,
  schedule: ReminderScheduleRecord
): Promise<boolean> {
  if (!auth.currentUser || !patientId) return false;
  try {
    const headers = await getAuthHeaders();
    const resolvedKeys = schedule.dailyLogs
      .filter((log) => log.status === 'taken' || log.status === 'skipped')
      .map((log) => log.occurrenceKey)
      .slice(0, 200);

    const resp = await fetch('/api/push/sync-schedule', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        patientId,
        medicineReminders: schedule.medicineReminders.slice(0, 40).map((m) => ({
          id: m.id,
          medicineName: m.medicineName,
          dose: m.dose,
          timingLabel: m.timingLabel,
          sourceLine: m.sourceLine,
          enabled: m.enabled,
          times: m.times.slice(0, 8),
          preReminderMinutes: m.preReminderMinutes,
        })),
        followUpReminders: schedule.followUpReminders.slice(0, 15).map((f) => ({
          id: f.id,
          provider: f.provider,
          location: f.location,
          sourceLine: f.sourceLine,
          enabled: f.enabled,
          date: f.date,
          time: f.time,
          preReminderMinutes: f.preReminderMinutes,
        })),
        resolvedKeys,
      }),
    });
    return resp.ok;
  } catch {
    return false;
  }
}

export async function scheduleClosedTabTestPush(
  patientId: string,
  title: string,
  sourceLine: string,
  immediate = false
): Promise<{ ok: boolean; error?: string }> {
  if (!auth.currentUser) {
    return { ok: false, error: 'Sign in first to test closed-tab notifications.' };
  }
  try {
    const headers = await getAuthHeaders();
    const resp = await fetch('/api/push/test-in-1-min', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        patientId,
        title: title.slice(0, 150),
        sourceLine: sourceLine.slice(0, 300),
        immediate,
      }),
    });
    if (!resp.ok) {
      const errBody = (await resp.json().catch(() => ({}))) as { error?: string };
      return { ok: false, error: errBody.error || 'Could not schedule closed-tab test push.' };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: 'Network error while scheduling closed-tab push test.' };
  }
}

export async function sendFamilyChatPushNotification(
  patientId: string,
  authorName: string,
  category: string,
  text: string,
  isHandover: boolean
): Promise<void> {
  if (!auth.currentUser || !patientId) return;
  try {
    const headers = await getAuthHeaders();
    await fetch('/api/push/notify-chat', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        patientId,
        authorName: authorName.slice(0, 90),
        category: category.slice(0, 36),
        text: text.slice(0, 280),
        isHandover,
      }),
    });
  } catch {
    // Best-effort family push notification
  }
}

export interface SwMessageHandlers {
  onPlayPopSound?: (phase: 'pre' | 'due' | 'chat') => void;
  onNotifAction?: (action: string, occurrenceKey: string) => void;
}

export function subscribeServiceWorkerMessages(handlers: SwMessageHandlers): () => void {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return () => {};
  }
  const listener = (event: MessageEvent) => {
    const data = event.data as
      | { type?: string; phase?: string; action?: string; occurrenceKey?: string }
      | undefined;
    if (!data || typeof data !== 'object') return;
    if (data.type === 'GHARCARE_PLAY_POP_SOUND' && handlers.onPlayPopSound) {
      const phase =
        data.phase === 'chat' || data.phase === 'pre' || data.phase === 'due'
          ? data.phase
          : 'due';
      handlers.onPlayPopSound(phase);
    } else if (data.type === 'GHARCARE_NOTIF_ACTION' && handlers.onNotifAction) {
      handlers.onNotifAction(String(data.action || ''), String(data.occurrenceKey || ''));
    }
  };
  navigator.serviceWorker.addEventListener('message', listener);
  return () => {
    navigator.serviceWorker.removeEventListener('message', listener);
  };
}
