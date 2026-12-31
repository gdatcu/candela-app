import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AudioPlayerControls } from './AudioPlayerControls';

// Measured on 2.6.34 (item 25): in Rugăciuni & Psaltire Audio the player's time slider was 8-12 px tall at every
// width and text size, and its 1x button 35 px wide at 100%. A range input is only as tall as its track unless it
// gets a box of its own: h-11 is the 44 px target, and -my-[12px] keeps the row as tall as its time labels.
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
    expect(classes).toContain('-my-[12px]');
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
