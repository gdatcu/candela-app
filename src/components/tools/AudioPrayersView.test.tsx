import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { AudioPrayersView } from './AudioPrayersView';
import audioCatalog from '../../data/audio-prayers.json';
import { resolveAudioUrl } from '../../services/offlineAudioStore';
import {
  getCatalogCacheId,
  getVariantParts,
  isMultiPartVariant,
  type CatalogAudioPrayer,
} from '../audio/audioTypes';

describe('AudioPrayersView & audio catalog integrity', () => {
  it('supports backwards-compatible single-file and multi-part audio helpers', () => {
    const single = { url: '/audio/a.mp3', voice: 'Test', sizeLabel: '1.0 MB' };
    expect(isMultiPartVariant(single)).toBe(false);
    expect(getVariantParts(single)).toHaveLength(1);
    expect(getCatalogCacheId('p', 'cantat')).toBe('candela-p-cantat');
    expect(getCatalogCacheId('p', 'cantat', 'full', false)).toBe('candela-p-cantat');

    const multi = {
      url: '/audio/p-1.mp3',
      voice: 'Test',
      sizeLabel: '5.0 MB',
      parts: [
        { id: 'p1', label: 'Condacul 1', url: '/audio/p-1.mp3' },
        { id: 'p2', label: 'Condacul 2', url: '/audio/p-2.mp3' },
      ],
    };
    expect(isMultiPartVariant(multi)).toBe(true);
    expect(getVariantParts(multi)).toHaveLength(2);
    expect(getCatalogCacheId('p', 'cantat', 'p2', true)).toBe('candela-p-cantat-p2');
  });

  it('resolves relative /audio/ URLs on web and remote candela.qualiadept.eu URLs on native Android', () => {
    expect(resolveAudioUrl('/audio/tatal-nostru-citit.mp3', false)).toBe(
      '/audio/tatal-nostru-citit.mp3'
    );
    expect(resolveAudioUrl('/audio/tatal-nostru-citit.mp3', true)).toBe(
      'https://candela.qualiadept.eu/audio/tatal-nostru-citit.mp3'
    );
    expect(resolveAudioUrl('https://example.com/custom.mp3', true)).toBe(
      'https://example.com/custom.mp3'
    );
  });
  it('verifies every catalog MP3 exists in public/audio and is non-empty', () => {
    expect(audioCatalog.length).toBeGreaterThan(0);

    for (const item of audioCatalog as CatalogAudioPrayer[]) {
      expect(item.id).toBeTruthy();
      expect(item.title).toBeTruthy();
      expect(item.citit || item.cantat).toBeTruthy();

      for (const variant of [item.citit, item.cantat]) {
        if (!variant) continue;
        expect(variant.url.startsWith('/audio/')).toBe(true);
        const filePath = path.resolve(process.cwd(), 'public', variant.url.slice(1));
        expect(fs.existsSync(filePath)).toBe(true);
        const stat = fs.statSync(filePath);
        expect(stat.size).toBeGreaterThan(10_000);

        if (variant.parts) {
          for (const part of variant.parts) {
            expect(part.id).toBeTruthy();
            expect(part.url.startsWith('/audio/')).toBe(true);
            const partPath = path.resolve(process.cwd(), 'public', part.url.slice(1));
            expect(fs.existsSync(partPath)).toBe(true);
            expect(fs.statSync(partPath).size).toBeGreaterThan(10_000);
          }
        }
      }
    }
  });

  it('renders Candela Audio by default and switches between Citit and Cântat', () => {
    render(<AudioPrayersView onBack={vi.fn()} />);

    expect(screen.getByRole('tab', { name: 'Candela Audio' })).toHaveAttribute(
      'aria-selected',
      'true'
    );
    expect(screen.getByText('Tatăl Nostru')).toBeInTheDocument();
    expect(screen.getByText('Lumină lină și Învrednicește-ne, Doamne')).toBeInTheDocument();
    expect(screen.getAllByText(/Eusebiu Voinea · Citire calmă/).length).toBeGreaterThanOrEqual(2);

    const cantatBtn = screen.getByRole('button', { name: /Cântat/i });
    fireEvent.click(cantatBtn);

    expect(cantatBtn).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('Lumină lină și Învrednicește-ne, Doamne')).toBeInTheDocument();
    expect(screen.getAllByText(/Cântare psaltică ortodoxă/).length).toBeGreaterThanOrEqual(2);
  });

  it('filters catalog by category and toggles continuous playback', () => {
    render(<AudioPrayersView onBack={vi.fn()} />);

    const dimineataBtn = screen.getByRole('button', { name: 'Dimineață' });
    fireEvent.click(dimineataBtn);
    expect(dimineataBtn).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('Tatăl Nostru')).toBeInTheDocument();
    expect(
      screen.queryByText('Lumină lină și Învrednicește-ne, Doamne')
    ).not.toBeInTheDocument();

    const impartasanieBtn = screen.getByRole('button', { name: 'Împărtășanie' });
    fireEvent.click(impartasanieBtn);
    expect(
      screen.getByText('Rugăciune înainte de Sfânta Împărtășanie')
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Cântat/i }));
    expect(
      screen.getByText('Rugăciune înainte de Sfânta Împărtășanie')
    ).toBeInTheDocument();
    expect(screen.getAllByText(/Cântare psaltică ortodoxă/i).length).toBeGreaterThanOrEqual(1);

    const autoBtn = screen.getByRole('button', { name: /Redare continuă/i });
    expect(autoBtn).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(autoBtn);
    expect(autoBtn).toHaveAttribute('aria-pressed', 'false');
  });

  it('switches cleanly to Offline and Arhive Oficiale tabs', () => {
    render(<AudioPrayersView onBack={vi.fn()} />);

    fireEvent.click(screen.getByRole('tab', { name: /Offline/i }));
    expect(screen.getByText(/Importă fișier audio offline/i)).toBeInTheDocument();
    expect(screen.getByText(/din fila Candela Audio/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /Arhive Oficiale/i }));
    expect(screen.getByText(/Psaltirea Audio/i)).toBeInTheDocument();
  });
});
