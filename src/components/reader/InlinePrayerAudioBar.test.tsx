import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  claimAudioPlayback,
  resetAudioCoordinatorForTests,
} from '../../services/audioCoordinator';
import { InlinePrayerAudioBar } from './InlinePrayerAudioBar';

const mockGetAudioTrackBlobUrl = vi.fn<(id: string) => Promise<string | null>>();

vi.mock('../../services/offlineAudioStore', () => ({
  formatAudioTime: (s: number) => `0:${String(Math.floor(s)).padStart(2, '0')}`,
  getAudioTrackBlobUrl: (id: string) => mockGetAudioTrackBlobUrl(id),
  resolveAudioUrl: (url: string) => url,
}));

class FakeAudio {
  src = '';
  currentTime = 0;
  duration = 60;
  paused = true;
  play = vi.fn(async () => {
    this.paused = false;
    this.dispatchEvent(new Event('play'));
  });
  pause = vi.fn(() => {
    this.paused = true;
    this.dispatchEvent(new Event('pause'));
  });
  private listeners = new Map<string, Set<EventListener>>();

  addEventListener(type: string, listener: EventListener) {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set());
    this.listeners.get(type)!.add(listener);
  }

  removeEventListener(type: string, listener: EventListener) {
    this.listeners.get(type)?.delete(listener);
  }

  dispatchEvent(event: Event) {
    this.listeners.get(event.type)?.forEach((fn) => fn(event));
    return true;
  }
}

describe('InlinePrayerAudioBar stability & coordination', () => {
  let createdAudios: FakeAudio[] = [];

  beforeEach(() => {
    createdAudios = [];
    resetAudioCoordinatorForTests();
    mockGetAudioTrackBlobUrl.mockReset();
    mockGetAudioTrackBlobUrl.mockResolvedValue(null);

    vi.stubGlobal(
      'Audio',
      vi.fn(() => {
        const instance = new FakeAudio();
        createdAudios.push(instance);
        return instance;
      })
    );
    vi.stubGlobal('URL', {
      ...URL,
      revokeObjectURL: vi.fn(),
    });
  });

  it('pauses the first inline player when a second one starts', async () => {
    render(
      <div>
        <InlinePrayerAudioBar prayerId="rugaciunile-incepatoare" compact />
        <InlinePrayerAudioBar prayerId="psalmul-50" compact />
      </div>
    );

    const firstPlay = screen.getByRole('button', {
      name: /Ascultă Rugăciunile începătoare/i,
    });
    const secondPlay = screen.getByRole('button', {
      name: /Ascultă Psalmul 50/i,
    });

    await act(async () => {
      fireEvent.click(firstPlay);
    });
    expect(createdAudios).toHaveLength(1);
    expect(createdAudios[0].play).toHaveBeenCalledTimes(1);

    await act(async () => {
      fireEvent.click(secondPlay);
    });
    expect(createdAudios).toHaveLength(2);
    expect(createdAudios[0].pause).toHaveBeenCalled();
    expect(createdAudios[1].play).toHaveBeenCalledTimes(1);
  });

  it('stops an external audio source (e.g. Radio) when an inline prayer starts', async () => {
    const externalStop = vi.fn();
    claimAudioPlayback({ stop: externalStop });

    render(<InlinePrayerAudioBar prayerId="crezul" compact />);
    await act(async () => {
      fireEvent.click(
        screen.getByRole('button', { name: /Ascultă Simbolul de Credință/i })
      );
    });

    expect(externalStop).toHaveBeenCalledTimes(1);
  });

  it('ignores a slow cached-blob lookup if another track was started meanwhile', async () => {
    let resolveFirst!: (val: string | null) => void;
    mockGetAudioTrackBlobUrl.mockImplementationOnce(
      () =>
        new Promise((res) => {
          resolveFirst = res;
        })
    );
    mockGetAudioTrackBlobUrl.mockResolvedValueOnce(null);

    render(
      <div>
        <InlinePrayerAudioBar prayerId="rugaciunile-incepatoare" compact />
        <InlinePrayerAudioBar prayerId="crezul" compact />
      </div>
    );

    // Start first bar (stays pending on IndexedDB lookup)
    await act(async () => {
      fireEvent.click(
        screen.getByRole('button', { name: /Ascultă Rugăciunile începătoare/i })
      );
    });

    // Start second bar immediately before first finishes loading
    await act(async () => {
      fireEvent.click(
        screen.getByRole('button', { name: /Ascultă Simbolul de Credință/i })
      );
    });

    // Now first bar's slow lookup resolves
    await act(async () => {
      resolveFirst('blob:stale-track');
    });

    expect(createdAudios[0].play).not.toHaveBeenCalled();
    expect(createdAudios[1].play).toHaveBeenCalledTimes(1);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:stale-track');
  });

  it('keeps the time line rows 0.625rem apart, so its 44 px box stops at Controale when it wraps, at every text size', async () => {
    render(<InlinePrayerAudioBar prayerId="crezul" />);
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Ascultă Simbolul de Credință/i }));
    });

    const slider = screen.getByRole('slider', { name: 'Progres audio rugăciune' });
    const sliderClasses = slider.className.split(/\s+/);
    expect(sliderClasses).toContain('h-11');
    expect(sliderClasses).toContain('-my-2.5');
    // The row that wraps (time line, then Controale): its row gap must cover what the box reaches past its row, in rem
    // like h-11 and the margin (a px margin or gap let the row grow, or the box reach Controale, with larger text)
    const rowClasses = slider.parentElement!.parentElement!.className.split(/\s+/);
    expect(rowClasses).toContain('flex-wrap');
    expect(rowClasses).toContain('gap-y-2.5');
    expect(rowClasses).not.toContain('gap-2');
  });
});
