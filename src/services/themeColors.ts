import type { AppTheme } from '../types/orthodox';

// The page background of each theme. Must equal pergament.bg / nocturn.bg in
// tailwind.config.js, the theme-color tags in index.html and the manifest colours
// in vite.config.ts (checked by themeColors.test.ts).
export const THEME_COLORS: Record<AppTheme, string> = {
  pergament: '#F7F3EA',
  nocturn: '#111214',
};

// The browser bar (and the Android status bar for the installed PWA) follows the
// theme chosen in the app, not the phone's light/dark setting.
export function applyThemeColor(theme: AppTheme, doc: Document = document): void {
  doc.querySelectorAll('meta[name="theme-color"]').forEach((meta) => {
    meta.setAttribute('content', THEME_COLORS[theme]);
  });
}
