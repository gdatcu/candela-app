import type { AppTheme } from '../types/orthodox';

export interface ShareCardOptions {
  eyebrow: string;
  quote: string;
  author: string;
  theme: AppTheme;
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export async function generateQuoteCardBlob(
  options: ShareCardOptions
): Promise<Blob | null> {
  if (typeof document === 'undefined') return null;

  const size = 1080;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const isDark = options.theme === 'nocturn';
  const bg = isDark ? '#0B0C10' : '#FAF6EE';
  const cardBg = isDark ? '#141720' : '#FFFFFF';
  const border = isDark ? '#E5B85C' : '#B68D40';
  const textColor = isDark ? '#F1EFEA' : '#1F1B16';
  const accent = isDark ? '#E5B85C' : '#8B1E24';
  const muted = isDark ? '#9CA3AF' : '#665C4E';

  // Background
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  // Inner parchment/nocturn card
  ctx.fillStyle = cardBg;
  ctx.fillRect(64, 64, size - 128, size - 128);

  // Double liturgical border
  ctx.strokeStyle = border;
  ctx.lineWidth = 4;
  ctx.strokeRect(64, 64, size - 128, size - 128);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(82, 82, size - 164, size - 164);

  // Eyebrow
  ctx.fillStyle = accent;
  ctx.font = '600 26px Inter, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(options.eyebrow.toUpperCase(), size / 2, 185);

  // Quote body
  ctx.fillStyle = textColor;
  ctx.font = 'italic 44px Georgia, serif';
  const lines = wrapCanvasText(ctx, `„${options.quote}”`, size - 240);
  const lineHeight = 64;
  const startY = Math.max(290, size / 2 - (lines.length * lineHeight) / 2);

  lines.forEach((line, idx) => {
    ctx.fillText(line, size / 2, startY + idx * lineHeight);
  });

  // Author
  ctx.fillStyle = accent;
  ctx.font = '600 32px Georgia, serif';
  ctx.fillText(`— ${options.author}`, size / 2, startY + lines.length * lineHeight + 56);

  // Footer
  ctx.fillStyle = muted;
  ctx.font = '500 24px Inter, system-ui, sans-serif';
  ctx.fillText('Rânduiala • Calendar, Rugăciuni & Scriptură', size / 2, size - 115);

  return new Promise<Blob | null>((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png');
  });
}

export async function shareOrDownloadQuoteCard(
  options: ShareCardOptions
): Promise<'shared' | 'downloaded' | 'unsupported'> {
  const blob = await generateQuoteCardBlob(options);
  if (!blob) return 'unsupported';

  const file = new File([blob], 'candela-cuvant-de-folos.png', {
    type: 'image/png',
  });

  if (
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [file] })
  ) {
    try {
      await navigator.share({
        title: options.eyebrow,
        text: `„${options.quote}” — ${options.author}`,
        files: [file],
      });
      return 'shared';
    } catch {
      // Fall back to download if user canceled or share failed
    }
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'candela-cuvant-de-folos.png';
  a.click();
  URL.revokeObjectURL(url);
  return 'downloaded';
}
