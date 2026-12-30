import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  BellOff,
  BookMarked,
  Download,
  Flame,
  Moon,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import bibleIndexRaw from '../../data/bible/index.json';
import {
  APK_LATEST_URL,
  APP_BUILD_NUMBER,
  APP_VERSION,
  checkForAppUpdate,
  openApkDownload,
} from '../../services/appUpdater';
import {
  clearOfflineBibleCache,
  downloadAllBibleBooksOffline,
  getOfflineBibleCacheStats,
  type OfflineBibleStats,
} from '../../services/bibleLoader';
import {
  APP_TEXT_SCALES,
  clampAppTextScale,
  DEFAULT_APP_TEXT_SCALE,
  exportAllCandelaData,
  importAllCandelaData,
  MAX_FONT_SIZE,
  MIN_FONT_SIZE,
  stepAppTextScale,
} from '../../services/localStore';
import {
  cancelDailyOrthodoxReminders,
  isNativeNotificationSupported,
  scheduleDailyOrthodoxReminders,
} from '../../services/notifications';
import type {
  BibleBookMeta,
  PomelnicEntry,
  ReadingProgress,
  UserPreferences,
  VerseBookmark,
} from '../../types/orthodox';

const ALL_BIBLE_BOOK_IDS = (bibleIndexRaw as BibleBookMeta[]).map((b) => b.id);

/** 112.5 → "112,5%" (Romanian decimal comma). */
function formatScale(scale: number): string {
  return `${String(scale).replace('.', ',')}%`;
}

interface SettingsViewProps {
  preferences: UserPreferences;
  onUpdatePreferences: (updater: (prev: UserPreferences) => UserPreferences) => void;
  onRestoreBackup: (restored: {
    preferences?: UserPreferences;
    bookmarks?: VerseBookmark[];
    readingProgress?: ReadingProgress | null;
    pomelnic?: PomelnicEntry[];
  }) => void;
  onBack: () => void;
}

export function SettingsView({
  preferences,
  onUpdatePreferences,
  onRestoreBackup,
  onBack,
}: SettingsViewProps) {
  const isNative = isNativeNotificationSupported();
  const appTextScale = clampAppTextScale(preferences.appTextScale);
  const [notifStatus, setNotifStatus] = useState<string | null>(null);
  const [backupStatus, setBackupStatus] = useState<string | null>(null);
  const [updateStatus, setUpdateStatus] = useState<string | null>(null);
  const [updateNotes, setUpdateNotes] = useState<string | null>(null);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [updateApkUrl, setUpdateApkUrl] = useState<string | null>(null);
  const [bibleStats, setBibleStats] = useState<OfflineBibleStats>({
    cachedCount: 0,
    totalCount: ALL_BIBLE_BOOK_IDS.length,
    isBundledNative: isNative,
  });
  const [downloadingBible, setDownloadingBible] = useState(false);
  const [bibleDownloadProgress, setBibleDownloadProgress] = useState(0);
  const [biblePackStatus, setBiblePackStatus] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    void getOfflineBibleCacheStats(ALL_BIBLE_BOOK_IDS).then(setBibleStats);
  }, []);

  const handleDownloadAllBible = async () => {
    setDownloadingBible(true);
    setBiblePackStatus(null);
    setBibleDownloadProgress(0);
    const res = await downloadAllBibleBooksOffline(
      ALL_BIBLE_BOOK_IDS,
      (done, total) => setBibleDownloadProgress(Math.round((done / total) * 100))
    );
    const stats = await getOfflineBibleCacheStats(ALL_BIBLE_BOOK_IDS);
    setBibleStats(stats);
    setDownloadingBible(false);
    setBiblePackStatus(
      res.ok
        ? `Toate cele ${res.total} de cărți ale Sfintei Scripturi sunt acum disponibile offline.`
        : 'Descărcarea offline nu a putut fi finalizată. Verifică conexiunea la internet.'
    );
  };

  const handleClearBibleCache = async () => {
    await clearOfflineBibleCache();
    const stats = await getOfflineBibleCacheStats(ALL_BIBLE_BOOK_IDS);
    setBibleStats(stats);
    setBiblePackStatus('Cache-ul offline al Bibliei a fost curățat.');
  };

  const handleCheckUpdates = async () => {
    setCheckingUpdate(true);
    setUpdateStatus(null);
    setUpdateNotes(null);
    const result = await checkForAppUpdate();
    setUpdateStatus(result.message);
    setUpdateNotes(result.status === 'available' ? result.manifest?.notes ?? null : null);
    setUpdateApkUrl(result.status === 'available' ? result.manifest?.apkUrl ?? APK_LATEST_URL : null);
    setCheckingUpdate(false);
  };

  const handleToggleNotifications = async () => {
    const nextEnabled = !preferences.dailyNotificationEnabled;
    if (!isNative) {
      setNotifStatus(
        'Notificările zilnice programate offline sunt disponibile în aplicația Android (APK). Pe web/PWA poți folosi aplicația integral offline fără notificări programate.'
      );
      return;
    }

    if (nextEnabled) {
      const result = await scheduleDailyOrthodoxReminders(
        preferences.dailyNotificationTime
      );
      setNotifStatus(result.message);
      if (result.ok) {
        onUpdatePreferences((prev) => ({
          ...prev,
          dailyNotificationEnabled: true,
        }));
      }
    } else {
      const result = await cancelDailyOrthodoxReminders();
      setNotifStatus(result.message);
      onUpdatePreferences((prev) => ({
        ...prev,
        dailyNotificationEnabled: false,
      }));
    }
  };

  const handleChangeNotificationTime = async (newTime: string) => {
    onUpdatePreferences((prev) => ({
      ...prev,
      dailyNotificationTime: newTime,
    }));
    if (isNative && preferences.dailyNotificationEnabled) {
      const result = await scheduleDailyOrthodoxReminders(newTime);
      setNotifStatus(result.message);
    }
  };

  const handleExportAll = () => {
    const json = exportAllCandelaData();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `candela-backup-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    setBackupStatus('Copia de siguranță a fost descărcată.');
  };

  const handleImportAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const result = importAllCandelaData(String(reader.result));
      setBackupStatus(result.message);
      if (result.ok) {
        onRestoreBackup({
          preferences: result.preferences,
          bookmarks: result.bookmarks,
          readingProgress: result.readingProgress,
          pomelnic: result.pomelnic,
        });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const previewFontClass =
    preferences.readingFont === 'serif' ? 'font-serif' : 'font-sans';

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between rounded-2xl border border-pergament-border bg-pergament-card p-2 shadow-sm dark:border-nocturn-border dark:bg-nocturn-card">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-pergament-text hover:bg-pergament-surface dark:text-nocturn-text dark:hover:bg-nocturn-elevated"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Mai multe</span>
        </button>
        <span className="pr-3 font-display text-base font-semibold text-pergament-text dark:text-nocturn-text">
          Setări
        </span>
      </div>

      {/* Appearance & Reading Preferences */}
      <section className="space-y-4 rounded-2xl border border-pergament-border bg-pergament-card p-5 shadow-sm dark:border-nocturn-border dark:bg-nocturn-card">
        <h2 className="font-display text-lg font-semibold text-pergament-text dark:text-nocturn-text">
          Aspect și Lectură
        </h2>

        {/* Theme Switcher */}
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-pergament-muted dark:text-nocturn-muted">
            Temă vizuală
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                onUpdatePreferences((prev) => ({ ...prev, theme: 'pergament' }))
              }
              aria-pressed={preferences.theme === 'pergament'}
              className={`flex min-h-[48px] min-w-[6.25rem] flex-1 items-center justify-center gap-2 rounded-xl border text-sm font-semibold transition-colors ${
                preferences.theme === 'pergament'
                  ? 'border-pergament-accent bg-pergament-accent/10 text-pergament-accent dark:border-nocturn-gold dark:bg-nocturn-gold/15 dark:text-nocturn-gold'
                  : 'border-pergament-border bg-pergament-surface/60 text-pergament-muted dark:border-nocturn-border dark:bg-nocturn-elevated dark:text-nocturn-muted'
              }`}
            >
              <Sun className="h-4 w-4" aria-hidden="true" />
              <span>Pergament</span>
            </button>
            <button
              type="button"
              onClick={() =>
                onUpdatePreferences((prev) => ({ ...prev, theme: 'nocturn' }))
              }
              aria-pressed={preferences.theme === 'nocturn'}
              className={`flex min-h-[48px] min-w-[6.25rem] flex-1 items-center justify-center gap-2 rounded-xl border text-sm font-semibold transition-colors ${
                preferences.theme === 'nocturn'
                  ? 'border-pergament-accent bg-pergament-accent/10 text-pergament-accent dark:border-nocturn-gold dark:bg-nocturn-gold/15 dark:text-nocturn-gold'
                  : 'border-pergament-border bg-pergament-surface/60 text-pergament-muted dark:border-nocturn-border dark:bg-nocturn-elevated dark:text-nocturn-muted'
              }`}
            >
              <Moon className="h-4 w-4" aria-hidden="true" />
              <span>Nocturn</span>
            </button>
          </div>
        </div>

        {/* Reading Font Family */}
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-pergament-muted dark:text-nocturn-muted">
            Font de lectură
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() =>
                onUpdatePreferences((prev) => ({ ...prev, readingFont: 'serif' }))
              }
              aria-pressed={preferences.readingFont === 'serif'}
              className={`min-h-[46px] rounded-xl border font-serif text-sm font-semibold transition-colors ${
                preferences.readingFont === 'serif'
                  ? 'border-pergament-gold bg-pergament-gold/15 text-pergament-text dark:border-nocturn-gold dark:bg-nocturn-gold/15 dark:text-nocturn-gold'
                  : 'border-pergament-border bg-pergament-surface/60 text-pergament-muted dark:border-nocturn-border dark:bg-nocturn-elevated dark:text-nocturn-muted'
              }`}
            >
              Lora (Serif)
            </button>
            <button
              type="button"
              onClick={() =>
                onUpdatePreferences((prev) => ({ ...prev, readingFont: 'sans' }))
              }
              aria-pressed={preferences.readingFont === 'sans'}
              className={`min-h-[46px] rounded-xl border font-sans text-sm font-semibold transition-colors ${
                preferences.readingFont === 'sans'
                  ? 'border-pergament-gold bg-pergament-gold/15 text-pergament-text dark:border-nocturn-gold dark:bg-nocturn-gold/15 dark:text-nocturn-gold'
                  : 'border-pergament-border bg-pergament-surface/60 text-pergament-muted dark:border-nocturn-border dark:bg-nocturn-elevated dark:text-nocturn-muted'
              }`}
            >
              Inter (Sans)
            </button>
          </div>
        </div>

        {/* 1-Tap Elderly Accessibility Preset */}
        <div>
          <button
            type="button"
            onClick={() => {
              const isLarge = preferences.fontSize >= 24;
              onUpdatePreferences((prev) => ({
                ...prev,
                fontSize: isLarge ? 18 : 24,
                lineHeight: isLarge ? 1.75 : 2.0,
                readingFont: isLarge ? 'serif' : 'sans',
                // The whole app grows too (at least 125%); turning the mode off goes back to 100%
                appTextScale: isLarge ? DEFAULT_APP_TEXT_SCALE : Math.max(prev.appTextScale, 125),
              }));
            }}
            aria-pressed={preferences.fontSize >= 24}
            className={`flex min-h-[48px] w-full flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-left text-sm font-semibold transition-colors ${
              preferences.fontSize >= 24
                ? 'border-pergament-accent bg-pergament-accent/10 text-pergament-accent dark:border-nocturn-gold dark:bg-nocturn-gold/15 dark:text-nocturn-gold'
                : 'border-pergament-border bg-pergament-surface/60 text-pergament-text dark:border-nocturn-border dark:bg-nocturn-elevated dark:text-nocturn-text'
            }`}
          >
            <span className="min-w-[7rem] flex-1">Mod Lizibilitate Mare (text mărit și spațiat)</span>
            <span className="ml-auto text-xs">
              {preferences.fontSize >= 24 ? 'Activ' : 'Activează'}
            </span>
          </button>
        </div>

        {/* App-wide text size: scales the root font size, so menus, buttons and the calendar grow together */}
        <div>
          <div className="flex items-center justify-between gap-3">
            <span
              id="app-text-scale-label"
              className="min-w-0 text-xs font-semibold uppercase tracking-wider text-pergament-muted dark:text-nocturn-muted"
            >
              Text în toată aplicația ({formatScale(appTextScale)})
            </span>
            <div
              role="group"
              aria-labelledby="app-text-scale-label"
              className="flex shrink-0 items-center gap-1.5"
            >
              <button
                type="button"
                disabled={appTextScale <= APP_TEXT_SCALES[0]}
                onClick={() =>
                  onUpdatePreferences((prev) => ({
                    ...prev,
                    appTextScale: stepAppTextScale(prev.appTextScale, -1),
                  }))
                }
                aria-label="Text mai mic în aplicație"
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-pergament-border bg-pergament-surface text-sm font-semibold text-pergament-text disabled:opacity-35 dark:border-nocturn-border dark:bg-nocturn-elevated dark:text-nocturn-text"
              >
                A−
              </button>
              <button
                type="button"
                disabled={appTextScale >= APP_TEXT_SCALES[APP_TEXT_SCALES.length - 1]}
                onClick={() =>
                  onUpdatePreferences((prev) => ({
                    ...prev,
                    appTextScale: stepAppTextScale(prev.appTextScale, 1),
                  }))
                }
                aria-label="Text mai mare în aplicație"
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-pergament-border bg-pergament-surface text-base font-semibold text-pergament-text disabled:opacity-35 dark:border-nocturn-border dark:bg-nocturn-elevated dark:text-nocturn-text"
              >
                A+
              </button>
            </div>
          </div>
          <p className="mt-1.5 text-xs text-pergament-muted dark:text-nocturn-muted">
            Mărește meniurile, butoanele și calendarul. Textul rugăciunilor și al Bibliei are mărimea lui, mai jos.
          </p>
        </div>

        {/* Reader Font Size Control + Preview */}
        <div>
          <div className="mb-2 flex items-center justify-between gap-3">
            <span className="min-w-0 text-xs font-semibold uppercase tracking-wider text-pergament-muted dark:text-nocturn-muted">
              Mărimea textului la citire ({preferences.fontSize}px)
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={preferences.fontSize <= MIN_FONT_SIZE}
                onClick={() =>
                  onUpdatePreferences((prev) => ({
                    ...prev,
                    fontSize: Math.max(MIN_FONT_SIZE, prev.fontSize - 2),
                  }))
                }
                aria-label="Micșorează textul"
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-pergament-border bg-pergament-surface text-sm font-semibold text-pergament-text disabled:opacity-35 dark:border-nocturn-border dark:bg-nocturn-elevated dark:text-nocturn-text"
              >
                A-
              </button>
              <button
                type="button"
                disabled={preferences.fontSize >= MAX_FONT_SIZE}
                onClick={() =>
                  onUpdatePreferences((prev) => ({
                    ...prev,
                    fontSize: Math.min(MAX_FONT_SIZE, prev.fontSize + 2),
                  }))
                }
                aria-label="Mărește textul"
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-pergament-border bg-pergament-surface text-base font-semibold text-pergament-text disabled:opacity-35 dark:border-nocturn-border dark:bg-nocturn-elevated dark:text-nocturn-text"
              >
                A+
              </button>
            </div>
          </div>

          <div
            className={`${previewFontClass} rounded-xl border border-pergament-border/80 bg-pergament-bg p-4 text-pergament-text dark:border-nocturn-border dark:bg-nocturn-bg dark:text-nocturn-text`}
            style={{
              fontSize: `${preferences.fontSize}px`,
              lineHeight: preferences.lineHeight,
            }}
          >
            Doamne Iisuse Hristoase, Fiul lui Dumnezeu, miluiește-mă pe mine,
            păcătosul.
          </div>
        </div>
      </section>

      {/* Offline Daily Notifications. Both rows wrap: at 137.5-150% text on a 360-393 px phone the
          badge and the time box were 19-60 px wider than the card (measured on 2.6.29) */}
      <section className="space-y-3 rounded-2xl border border-pergament-border bg-pergament-card p-5 shadow-sm dark:border-nocturn-border dark:bg-nocturn-card">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-[9rem] flex-1">
            <h2 className="font-display text-lg font-semibold text-pergament-text dark:text-nocturn-text">
              Notificare zilnică offline
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-pergament-muted dark:text-nocturn-muted">
              Primește în fiecare dimineață sfântul zilei și rânduiala postului,
              calculate 100% local, fără internet sau server.
            </p>
          </div>
          <button
            type="button"
            onClick={handleToggleNotifications}
            aria-pressed={preferences.dailyNotificationEnabled}
            className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold transition-colors ${
              preferences.dailyNotificationEnabled && isNative
                ? 'bg-pergament-accent text-white dark:bg-nocturn-gold dark:text-nocturn-bg'
                : 'border border-pergament-border bg-pergament-surface text-pergament-text dark:border-nocturn-border dark:bg-nocturn-elevated dark:text-nocturn-text'
            }`}
          >
            {preferences.dailyNotificationEnabled && isNative ? (
              <>
                <Bell className="h-4 w-4" />
                <span>Activat</span>
              </>
            ) : (
              <>
                <BellOff className="h-4 w-4" />
                <span>{isNative ? 'Oprit' : 'Doar APK'}</span>
              </>
            )}
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-pergament-surface/65 px-3.5 py-2.5 dark:bg-nocturn-elevated/70">
          <label
            htmlFor="daily-notif-time"
            className="text-sm font-medium text-pergament-text dark:text-nocturn-text"
          >
            Ora notificării
          </label>
          <input
            id="daily-notif-time"
            type="time"
            value={preferences.dailyNotificationTime}
            onChange={(e) => handleChangeNotificationTime(e.target.value)}
            className="min-h-[44px] rounded-lg border border-pergament-border bg-pergament-card px-2.5 text-sm font-semibold text-pergament-text dark:border-nocturn-border dark:bg-nocturn-card dark:text-nocturn-text"
          />
        </div>

        {!isNative && !notifStatus && (
          <p className="text-xs text-pergament-muted dark:text-nocturn-muted">
            Pe web/PWA, browserul nu permite programarea notificărilor complet
            offline. Această funcție este disponibilă automat în aplicația
            Android (APK).
          </p>
        )}

        {notifStatus && (
          <p className="rounded-xl bg-pergament-surface px-3.5 py-2.5 text-xs font-medium text-pergament-text dark:bg-nocturn-elevated dark:text-nocturn-text">
            {notifStatus}
          </p>
        )}
      </section>

      {/* Local Backup & Restore */}
      <section className="space-y-3 rounded-2xl border border-pergament-border bg-pergament-card p-5 shadow-sm dark:border-nocturn-border dark:bg-nocturn-card">
        <h2 className="font-display text-lg font-semibold text-pergament-text dark:text-nocturn-text">
          Copie de siguranță locală
        </h2>
        <p className="text-xs leading-relaxed text-pergament-muted dark:text-nocturn-muted">
          Salvează sau restaurează preferințele, pomelnicul și semnele de carte
          biblice într-un fișier JSON (Ghidul de Spovedanie nu este inclus pentru
          confidențialitate).
        </p>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExportAll}
            className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl border border-pergament-border bg-pergament-surface px-4 text-sm font-semibold text-pergament-text hover:bg-pergament-border/50 dark:border-nocturn-border dark:bg-nocturn-elevated dark:text-nocturn-text"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Exportă datele</span>
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl border border-pergament-border bg-pergament-surface px-4 text-sm font-semibold text-pergament-text hover:bg-pergament-border/50 dark:border-nocturn-border dark:bg-nocturn-elevated dark:text-nocturn-text"
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            <span>Importă datele</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleImportAll}
            className="hidden"
          />
        </div>

        {backupStatus && (
          <p className="rounded-xl bg-pergament-surface px-3.5 py-2.5 text-xs font-medium text-pergament-text dark:bg-nocturn-elevated dark:text-nocturn-text">
            {backupStatus}
          </p>
        )}
      </section>

      {/* Offline Bible Pack Manager */}
      <section className="space-y-3 rounded-2xl border border-pergament-border bg-pergament-card p-5 shadow-sm dark:border-nocturn-border dark:bg-nocturn-card">
        <div className="flex items-center gap-2.5">
          <BookMarked
            className="h-5 w-5 text-pergament-accent dark:text-nocturn-gold"
            aria-hidden="true"
          />
          <h2 className="font-display text-lg font-semibold text-pergament-text dark:text-nocturn-text">
            Biblia Offline ({bibleStats.cachedCount}/{bibleStats.totalCount} cărți)
          </h2>
        </div>

        {bibleStats.isBundledNative ? (
          <p className="text-xs leading-relaxed text-pergament-muted dark:text-nocturn-muted">
            Toate cele {bibleStats.totalCount} de cărți ale Sfintei Scripturi sunt deja
            integrate complet offline în aplicația Android.
          </p>
        ) : (
          <>
            <p className="text-xs leading-relaxed text-pergament-muted dark:text-nocturn-muted">
              Fiecare carte deschisă se salvează automat offline. Poți descărca și
              toată Biblia ortodoxă (~1,5 MB) dintr-o singură atingere.
            </p>

            {downloadingBible && (
              <div className="space-y-1.5">
                <div className="h-2 w-full overflow-hidden rounded-full bg-pergament-surface dark:bg-nocturn-elevated">
                  <div
                    className="h-full rounded-full bg-pergament-accent transition-all dark:bg-nocturn-gold"
                    style={{ width: `${bibleDownloadProgress}%` }}
                  />
                </div>
                <p className="text-xs text-pergament-muted dark:text-nocturn-muted">
                  Se descarcă Biblia offline... {bibleDownloadProgress}%
                </p>
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void handleDownloadAllBible()}
                disabled={downloadingBible}
                className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl bg-pergament-accent px-4 text-sm font-semibold text-white transition-colors hover:bg-pergament-accent/90 disabled:opacity-60 dark:bg-nocturn-accent"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>
                  {downloadingBible
                    ? `Se descarcă (${bibleDownloadProgress}%)`
                    : 'Descarcă toată Biblia offline'}
                </span>
              </button>

              {bibleStats.cachedCount > 0 && (
                <button
                  type="button"
                  onClick={() => void handleClearBibleCache()}
                  disabled={downloadingBible}
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-pergament-border bg-pergament-surface px-4 text-sm font-semibold text-pergament-text hover:bg-pergament-border/50 disabled:opacity-60 dark:border-nocturn-border dark:bg-nocturn-elevated dark:text-nocturn-text"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  <span>Curăță</span>
                </button>
              )}
            </div>
          </>
        )}

        {biblePackStatus && (
          <p className="rounded-xl bg-pergament-surface px-3.5 py-2.5 text-xs font-medium text-pergament-text dark:bg-nocturn-elevated dark:text-nocturn-text">
            {biblePackStatus}
          </p>
        )}
      </section>

      {/* Android APK Updates */}
      <section className="space-y-3 rounded-2xl border border-pergament-border bg-pergament-card p-5 shadow-sm dark:border-nocturn-border dark:bg-nocturn-card">
        <div className="flex items-center gap-2.5">
          <Smartphone
            className="h-5 w-5 text-pergament-accent dark:text-nocturn-gold"
            aria-hidden="true"
          />
          <h2 className="font-display text-lg font-semibold text-pergament-text dark:text-nocturn-text">
            Aplicația Android (APK)
          </h2>
        </div>
        <p className="text-xs leading-relaxed text-pergament-muted dark:text-nocturn-muted">
          Versiune curentă: v{APP_VERSION}
          {APP_BUILD_NUMBER > 0 ? ` (build #${APP_BUILD_NUMBER})` : ''}. Aplicația
          Android verifică automat la pornire dacă există o versiune mai nouă pe
          candela.qualiadept.eu.
        </p>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void handleCheckUpdates()}
            disabled={checkingUpdate}
            className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl border border-pergament-border bg-pergament-surface px-4 text-sm font-semibold text-pergament-text hover:bg-pergament-border/50 disabled:opacity-60 dark:border-nocturn-border dark:bg-nocturn-elevated dark:text-nocturn-text"
          >
            <RefreshCw
              className={`h-4 w-4 ${checkingUpdate ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>{checkingUpdate ? 'Se verifică...' : 'Verifică actualizări'}</span>
          </button>

          <button
            type="button"
            onClick={() => openApkDownload(updateApkUrl ?? APK_LATEST_URL)}
            className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl bg-pergament-accent px-4 text-sm font-semibold text-white transition-colors hover:bg-pergament-accent/90 dark:bg-nocturn-accent"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>{updateApkUrl ? 'Instalează actualizarea' : 'Descarcă ultimul APK'}</span>
          </button>
        </div>

        {updateStatus && (
          <p className="rounded-xl bg-pergament-surface px-3.5 py-2.5 text-xs font-medium text-pergament-text dark:bg-nocturn-elevated dark:text-nocturn-text">
            {updateStatus}
          </p>
        )}
        {updateNotes && (
          <p className="rounded-xl border border-pergament-gold/40 px-3.5 py-2.5 text-sm text-pergament-text dark:border-nocturn-gold/30 dark:text-nocturn-text">
            <span className="font-semibold">Ce este nou:</span> {updateNotes}
          </p>
        )}
      </section>

      {/* About Candela */}
      <section className="rounded-2xl border border-pergament-gold/35 bg-pergament-surface/65 p-5 dark:border-nocturn-gold/25 dark:bg-nocturn-card">
        <div className="flex items-center gap-2.5">
          <Flame
            className="h-5 w-5 text-pergament-accent dark:text-nocturn-gold"
            aria-hidden="true"
          />
          <h2 className="font-display text-lg font-semibold text-pergament-text dark:text-nocturn-text">
            Despre Candela
          </h2>
        </div>
        <p className="mt-2 font-serif text-sm leading-relaxed text-pergament-text/90 dark:text-nocturn-text/90">
          Candela este o aplicație ortodoxă românească 100% gratuită, fără
          reclame, fără conturi și fără colectare de date. Funcționează complet
          offline — Calendar Ortodox, Carte de Rugăciuni, Sfânta Scriptură,
          Pomelnic și Ghid de Spovedanie.
        </p>
        <div className="mt-3 flex items-center gap-2 text-xs text-pergament-muted dark:text-nocturn-muted">
          <ShieldCheck className="h-4 w-4 text-pergament-gold dark:text-nocturn-gold" />
          <span>Versiunea {APP_VERSION} • Toate datele tale rămân exclusiv pe dispozitiv.</span>
        </div>
      </section>
    </div>
  );
}
