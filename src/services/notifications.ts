import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { getCalendarDay } from './orthodoxCalendar';

const BASE_NOTIFICATION_ID = 1000;
const SCHEDULE_DAYS_AHEAD = 14;

export interface NotificationResult {
  ok: boolean;
  native: boolean;
  scheduledCount: number;
  message: string;
}

export function isNativeNotificationSupported(): boolean {
  return Capacitor.isNativePlatform();
}

function parseTimeString(time: string): { hour: number; minute: number } {
  const [hStr, mStr] = time.split(':');
  const hour = Number.parseInt(hStr ?? '7', 10);
  const minute = Number.parseInt(mStr ?? '30', 10);
  return {
    hour: Number.isFinite(hour) && hour >= 0 && hour <= 23 ? hour : 7,
    minute: Number.isFinite(minute) && minute >= 0 && minute <= 59 ? minute : 30,
  };
}

export async function cancelDailyOrthodoxReminders(): Promise<NotificationResult> {
  if (!Capacitor.isNativePlatform()) {
    return {
      ok: true,
      native: false,
      scheduledCount: 0,
      message: 'Notificările zilnice programate offline sunt disponibile în aplicația Android (APK).',
    };
  }

  try {
    const ids = Array.from({ length: SCHEDULE_DAYS_AHEAD }, (_, idx) => ({
      id: BASE_NOTIFICATION_ID + idx + 1,
    }));
    await LocalNotifications.cancel({ notifications: ids });
    return {
      ok: true,
      native: true,
      scheduledCount: 0,
      message: 'Notificările zilnice au fost oprite.',
    };
  } catch {
    return {
      ok: false,
      native: true,
      scheduledCount: 0,
      message: 'Nu am putut anula notificările locale.',
    };
  }
}

/**
 * Schedules daily offline Orthodox calendar reminders for the next 14 days
 * on native Android using precomputed saints & fasting rules from orthodoxCalendar.ts.
 */
export async function scheduleDailyOrthodoxReminders(
  timeHHMM: string
): Promise<NotificationResult> {
  if (!Capacitor.isNativePlatform()) {
    return {
      ok: false,
      native: false,
      scheduledCount: 0,
      message:
        'Notificările zilnice programate offline sunt disponibile în versiunea Android (APK). Pe web/PWA aplicația rămâne 100% funcțională offline fără notificări programate.',
    };
  }

  try {
    const permission = await LocalNotifications.requestPermissions();
    if (permission.display !== 'granted') {
      return {
        ok: false,
        native: true,
        scheduledCount: 0,
        message: 'Permisiunea pentru notificări nu a fost acordată pe dispozitiv.',
      };
    }

    await cancelDailyOrthodoxReminders();

    const { hour, minute } = parseTimeString(timeHHMM);
    const now = new Date();
    const notifications = [];

    for (let i = 0; i < SCHEDULE_DAYS_AHEAD; i++) {
      const target = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() + i,
        hour,
        minute,
        0,
        0
      );

      // Skip today if the chosen time has already passed
      if (target.getTime() <= now.getTime() + 60_000) {
        continue;
      }

      const dayInfo = getCalendarDay(target);
      const crossPrefix = dayInfo.cross === 'red' ? '✝ ' : '';
      const mainTitle = dayInfo.movableTitle ?? dayInfo.saints[0];

      notifications.push({
        id: BASE_NOTIFICATION_ID + i + 1,
        title: `${crossPrefix}Rânduiala — ${dayInfo.formattedDate}`,
        body: `${mainTitle} • ${dayInfo.fasting.label}`,
        schedule: { at: target },
        smallIcon: 'ic_stat_icon_config_sample',
      });
    }

    if (notifications.length > 0) {
      await LocalNotifications.schedule({ notifications });
    }

    return {
      ok: true,
      native: true,
      scheduledCount: notifications.length,
      message: `Am programat ${notifications.length} notificări zilnice offline la ora ${timeHHMM}.`,
    };
  } catch {
    return {
      ok: false,
      native: true,
      scheduledCount: 0,
      message: 'Nu am putut programa notificările locale pe acest dispozitiv.',
    };
  }
}
