/** Browser notifications and a short sound. Everything here is a no-op where the browser lacks it. */

export type NotificationState = NotificationPermission | 'unsupported';

export function notificationState(): NotificationState {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  return Notification.permission;
}

/** Asks for permission if the user has not decided yet. Call it from a click. */
export async function requestNotificationPermission(): Promise<NotificationState> {
  const state = notificationState();
  if (state !== 'default') return state;
  try {
    return await Notification.requestPermission();
  } catch {
    return 'denied';
  }
}

interface NotifyOptions {
  body?: string;
  /** Notifications with the same tag replace each other, so several tabs show one. */
  tag?: string;
  onClick?: () => void;
}

/** Shows a browser notification. Returns false when that is not possible, so the caller can fall back. */
export function showNotification(title: string, options: NotifyOptions = {}): boolean {
  if (notificationState() !== 'granted') return false;
  try {
    const notification = new Notification(title, { body: options.body, tag: options.tag });
    notification.onclick = () => {
      window.focus();
      options.onClick?.();
      notification.close();
    };
    return true;
  } catch {
    return false;
  }
}

/** Two short beeps. Browsers may block sound until the user has interacted with the page. */
export function playChime(): void {
  try {
    const context = new AudioContext();
    for (const [index, frequency] of [880, 1175].entries()) {
      const start = context.currentTime + index * 0.25;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0.15, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.2);
      oscillator.connect(gain).connect(context.destination);
      oscillator.start(start);
      oscillator.stop(start + 0.2);
    }
    setTimeout(() => void context.close(), 1000);
  } catch {
    // No sound; the notification or toast still tells the user.
  }
}
