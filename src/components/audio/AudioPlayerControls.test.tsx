import fs from 'node:fs';
import path from 'node:path';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AudioPlayerControls } from './AudioPlayerControls';

// Measured on 2.6.34 (item 25): in Rugăciuni & Psaltire Audio the player's time slider was 8-12 px tall at every
// width and text size, and its 1x button 35 px wide at 100%. A range input is only as tall as its track unless it
// gets a box of its own: h-11 is the 44 px target, and -my-3 keeps the row as tall as its time labels.
// Item 26 (2.6.36): h-11 is 2.75rem, so its margin must be in rem too; -my-[12px] let the row grow with larger text.
const props = {
  playing: true,
  currentTime: 125,
  duration: 1840,
  speed: 1,
  repeatOne: false,
  sleepMinutes: 0,
  onTogglePlay: vi.fn(),
  onSeekTo: vi.fn(),
  onSeekBy: vi.fn(),
  onChangeSpeed: vi.fn(),
  onToggleRepeatOne: vi.fn(),
  onSelectSleepTimer: vi.fn(),
};

describe('AudioPlayerControls tap targets', () => {
  it.each([false, true])('the time slider is a 44 px box that keeps its row (compact: %s)', (compact) => {
    const { unmount } = render(<AudioPlayerControls {...props} compact={compact} />);
    const classes = screen.getByRole('slider', { name: 'Progres audio' }).className.split(/\s+/);
    expect(classes).toContain('h-11');
    expect(classes).toContain('-my-3');
    expect(classes).not.toContain('h-1.5');
    expect(classes).not.toContain('h-2');
    unmount();
  });

  it('every speed button is at least 44 px wide and tall', () => {
    const { unmount } = render(<AudioPlayerControls {...props} />);
    for (const name of ['0.75x', '1x', '1.25x', '1.5x']) {
      const classes = screen.getByRole('button', { name }).className.split(/\s+/);
      expect(classes, name).toContain('min-w-[44px]');
      expect(classes, name).toContain('min-h-[44px]');
    }
    unmount();
  });
});

// Every 44 px slider box (h-11 = 2.75rem) uses a rem margin: with a px margin its row grew with Text în toată aplicația
// (measured on 2.6.35 at 150%: Audio player time row 42 px instead of 30, radio volume 42, reader bar time line 46).
const ROOT_DIR = path.resolve(__dirname, '../../..');
describe('44 px slider boxes keep their rows at every text size', () => {
  it.each([
    ['src/components/audio/AudioPlayerControls.tsx', '-my-3'],
    ['src/components/reader/InlinePrayerAudioBar.tsx', '-my-2.5'],
    ['src/components/tools/RadioView.tsx', '-my-3'],
  ])('%s: the range input is h-11 with %s, no px margin', (file, margin) => {
    const source = fs.readFileSync(path.join(ROOT_DIR, file), 'utf8');
    const ranges = source.match(/<input\s+type="range"[\s\S]*?\/>/g) ?? [];
    expect(ranges.length, file).toBeGreaterThan(0);
    for (const input of ranges) {
      const classes = (input.match(/className="([^"]*)"/)?.[1] ?? '').split(/\s+/);
      expect(classes, file).toContain('h-11');
      expect(classes, file).toContain(margin);
      expect(classes.filter((c) => /^-?m[ytb]?-\[[\d.]+px\]$/.test(c)), file).toEqual([]);
    }
  });
});
