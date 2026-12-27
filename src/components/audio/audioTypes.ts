export type AudioStyleMode = 'citit' | 'cantat';

export interface AudioPart {
  id: string;
  label: string;
  url: string;
  sizeLabel?: string;
}

export interface AudioVariant {
  url: string;
  voice: string;
  sizeLabel: string;
  parts?: AudioPart[];
}

export interface CatalogAudioPrayer {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  citit?: AudioVariant;
  cantat?: AudioVariant;
}

export function isMultiPartVariant(variant?: AudioVariant): boolean {
  return Boolean(variant?.parts && variant.parts.length > 1);
}

export function getVariantParts(variant: AudioVariant): AudioPart[] {
  if (variant.parts && variant.parts.length > 0) {
    return variant.parts;
  }
  return [
    {
      id: 'full',
      label: '',
      url: variant.url,
      sizeLabel: variant.sizeLabel,
    },
  ];
}

export function getCatalogCacheId(
  prayerId: string,
  style: AudioStyleMode,
  partId?: string,
  multiPart = false
): string {
  if (multiPart && partId) {
    return `candela-${prayerId}-${style}-${partId}`;
  }
  return `candela-${prayerId}-${style}`;
}
