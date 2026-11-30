/**
 * Satu AdManager untuk seluruh sesi game (bertahan saat peta dimuat ulang / pindah lokasi).
 *
 * Sumber iklan:
 *   - VITE_ADS_CONFIG_URL (variabel build) → backend iklan (Milestone 3). Kosong = sistem iklan mati.
 *   - ?adsdemo di alamat → berkas demo lokal public/ads-demo/config.json (DEMO DATA, bukan iklan berbayar).
 * Tanpa keduanya, billboard hanya menampilkan placeholder dan tidak ada permintaan jaringan sama sekali.
 */
import { AdAnalytics } from './AdAnalytics';
import { AdCache, defaultBlobStore } from './AdCache';
import { AdManager, browserDecoder, localStorageOrNull } from './AdManager';
import { HttpAdSource } from './AdNetworkAdapter';

let manager: AdManager | null | undefined;

export function adsConfigUrl(): string | null {
  try {
    if (new URLSearchParams(window.location.search).has('adsdemo')) return new URL('ads-demo/config.json', document.baseURI).href;
    const env = (import.meta.env.VITE_ADS_CONFIG_URL as string | undefined)?.trim();
    return env ? new URL(env, document.baseURI).href : null;
  } catch {
    return null;
  }
}

/** AdManager sesi ini (dibuat & dimulai saat pertama diminta), atau null bila sistem iklan mati. */
export function getAdManager(): AdManager | null {
  if (manager !== undefined) return manager;
  manager = null;
  try {
    const url = adsConfigUrl();
    if (!url) return null;
    // Backend sungguhan (bukan berkas demo statis) menerima laporan permintaan & diagnostik.
    const demo = new URLSearchParams(window.location.search).has('adsdemo');
    const apiBase = demo ? null : new URL('./', url).href;
    const storage = localStorageOrNull();
    manager = new AdManager({
      source: new HttpAdSource(url, apiBase),
      cache: new AdCache(defaultBlobStore(), storage),
      analytics: new AdAnalytics(storage),
      decode: browserDecoder,
      origin: window.location.origin,
      baseUrl: url,
    });
    window.addEventListener('online', () => manager?.notifyOnline());
    manager.start();
  } catch (err) {
    console.warn('[Iklan] sistem iklan dilewati', err);
    manager = null;
  }
  return manager;
}
