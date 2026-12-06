import type { CalendarDay } from '../types/orthodox';

interface CapacitorWithWidget {
  isNativePlatform?: () => boolean;
  Plugins?: {
    CandelaWidget?: {
      updateWidget: (payload: {
        dateLabel: string;
        saintTitle: string;
        fastingLabel: string;
        crossLevel: string;
      }) => Promise<void>;
    };
  };
}

/**
 * Syncs today's liturgical summary (saint, cross badge, fasting rule) to the
 * native Android Home Screen Widget when running inside the Capacitor APK.
 * Safe no-op on Web/PWA.
 */
export async function syncAndroidHomeWidget(day: CalendarDay): Promise<void> {
  if (typeof window === 'undefined') return;
  const cap = (window as unknown as { Capacitor?: CapacitorWithWidget }).Capacitor;
  if (!cap?.isNativePlatform?.()) return;
  const plugin = cap.Plugins?.CandelaWidget;
  if (!plugin?.updateWidget) return;

  try {
    const primarySaint = day.movableTitle || day.saints[0] || 'Calendar Ortodox';
    await plugin.updateWidget({
      dateLabel: day.formattedDate,
      saintTitle: primarySaint,
      fastingLabel: day.fasting.label,
      crossLevel: day.cross,
    });
  } catch {
    // Never interrupt app startup if widget plugin is unavailable
  }
}
