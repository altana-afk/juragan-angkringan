import locationsId from '../../../../src/data/locations.json';
import locationsEn from '../../../../src/i18n/en/data/locations.json';
import { lang, t } from './i18n';
import type { Billboard } from './types';

/** Nama lokasi diambil dari data game (ID + terjemahan EN) supaya selalu sama dengan yang dilihat pemain. */
const MAPS_ID = new Map(locationsId.locations.map((l) => [l.id, l.name]));
const MAPS_EN = new Map(locationsEn.locations.map((l) => [l.id, l.name]));

/** Nama lokasi peta yang mudah dibaca (id tidak dikenal ditampilkan apa adanya). */
export function mapLabel(id: string): string {
  return (lang() === 'en' ? MAPS_EN.get(id) : undefined) ?? MAPS_ID.get(id) ?? id;
}

export function kindLabel(kind: Billboard['kind']): string {
  switch (kind) {
    case 'small':
      return t('Billboard kecil');
    case 'large':
      return t('Billboard besar');
    case 'digital':
      return t('Layar digital');
    case 'wall':
      return t('Iklan dinding');
  }
}

export function stateLabel(state: string): string {
  const map: Record<string, string> = {
    connected: t('Terhubung'),
    not_configured: t('Belum diatur'),
    error: t('Gagal'),
    disabled: t('Dimatikan'),
  };
  return map[state] ?? state;
}
