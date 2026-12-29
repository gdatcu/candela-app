import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './fonts.css';
import './index.css';

// Fonts are self-hosted since 2.6.17: drop the old Google Fonts runtime caches.
// The Bible is the 1914 Synodal text since 2.6.24: drop the cache that holds the old 1988 text.
if (typeof caches !== 'undefined') {
  for (const name of ['google-fonts-stylesheets', 'google-fonts-webfonts', 'candela-bible-v1']) {
    caches.delete(name).catch(() => undefined);
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
