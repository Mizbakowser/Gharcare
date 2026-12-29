/* GharCare Service Worker — Closed-Tab Web Push & Pop Notifications */
const SW_VERSION = 'gharcare-sw-v2';

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('message', (event) => {
  const data = event.data || {};
  if (data.type === 'SKIP_WAITING') {
    self.skipWaiting();
    return;
  }

  if (data.type === 'GHARCARE_SHOW_NOTIFICATION') {
    const title = typeof data.title === 'string' ? data.title : 'GharCare Reminder';
    const body = typeof data.body === 'string' ? data.body : 'Time for your care step.';
    const tag = typeof data.tag === 'string' ? data.tag : `gharcare-${Date.now()}`;
    const url = typeof data.url === 'string' ? data.url : '/#reminders';
    const actions = Array.isArray(data.actions)
      ? data.actions
      : [
          { action: 'taken', title: 'Mark Taken' },
          { action: 'snooze', title: 'Snooze 10m' },
        ];

    event.waitUntil(
      self.registration.showNotification(title, {
        body,
        tag,
        icon: '/favicon.svg',
        badge: '/favicon.svg',
        silent: false,
        renotify: true,
        requireInteraction: true,
        vibrate: [200, 90, 200],
        data: {
          url,
          tag,
          occurrenceKey: data.occurrenceKey || '',
          itemId: data.itemId || '',
          kind: data.kind || 'reminder',
        },
        actions,
      })
    );
  }
});

self.addEventListener('push', (event) => {
  let payload = {
    title: 'GharCare Reminder',
    body: 'Time to check your scheduled medicine or family care update.',
    tag: `gharcare-push-${Date.now()}`,
    url: '/#reminders',
    phase: 'due',
    kind: 'reminder',
    occurrenceKey: '',
    itemId: '',
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      payload = { ...payload, ...parsed };
    } catch {
      const text = event.data.text();
      if (text) payload.body = text;
    }
  }

  const isChat = payload.kind === 'chat';
  const actions = isChat
    ? [{ action: 'open-chat', title: 'Open Family Chat' }]
    : [
        { action: 'taken', title: 'Mark Taken' },
        { action: 'snooze', title: 'Snooze 10m' },
      ];

  event.waitUntil(
    (async () => {
      // 1. Always show native OS notification with sound (silent: false) + vibration — works even when tab is closed
      await self.registration.showNotification(payload.title, {
        body: payload.body,
        tag: payload.tag,
        icon: '/favicon.svg',
        badge: '/favicon.svg',
        silent: false,
        renotify: true,
        requireInteraction: !isChat,
        vibrate: isChat ? [140, 60, 140] : [220, 90, 220, 90, 220],
        data: {
          url: payload.url || (isChat ? '/#caregiver' : '/#reminders'),
          tag: payload.tag,
          occurrenceKey: payload.occurrenceKey || '',
          itemId: payload.itemId || '',
          kind: payload.kind || 'reminder',
        },
        actions,
      });

      // 2. If any GharCare tab is open, notify it to play the crisp in-app pop sound immediately
      const windowClients = await self.clients.matchAll({
        type: 'window',
        includeUncontrolled: true,
      });
      for (const client of windowClients) {
        client.postMessage({
          type: 'GHARCARE_PLAY_POP_SOUND',
          phase: payload.phase || 'due',
          kind: payload.kind || 'reminder',
          title: payload.title,
          body: payload.body,
          tag: payload.tag,
        });
      }
    })()
  );
});

self.addEventListener('notificationclick', (event) => {
  const notif = event.notification;
  const data = (notif && notif.data) || {};
  const action = event.action || 'open';
  const targetUrl =
    action === 'open-chat' ? '/#caregiver' : data.url || '/#reminders';

  notif.close();

  event.waitUntil(
    (async () => {
      const windowClients = await self.clients.matchAll({
        type: 'window',
        includeUncontrolled: true,
      });

      if (windowClients.length > 0) {
        const primary = windowClients[0];
        primary.postMessage({
          type: 'GHARCARE_NOTIF_ACTION',
          action,
          occurrenceKey: data.occurrenceKey || '',
          itemId: data.itemId || '',
          kind: data.kind || 'reminder',
          url: targetUrl,
        });
        if ('focus' in primary) {
          await primary.focus();
        }
        return;
      }

      if (self.clients.openWindow) {
        const fullUrl =
          action === 'taken' || action === 'snooze'
            ? `${targetUrl}${targetUrl.includes('?') ? '&' : '?'}notifAction=${encodeURIComponent(action)}&occ=${encodeURIComponent(data.occurrenceKey || '')}`
            : targetUrl;
        await self.clients.openWindow(fullUrl);
      }
    })()
  );
});
