/**
 * Bahasa dashboard: Indonesia (bawaan) dan Inggris.
 * Sama seperti game: teks Indonesia di dalam t('…') sekaligus menjadi kunci kamus Inggris (en.ts).
 * Pilihan disimpan di localStorage `ja_admin_lang` (terpisah dari game).
 */
import { EN } from './en';

export type Lang = 'id' | 'en';
const KEY = 'ja_admin_lang';

function detect(): Lang {
  try {
    const v = localStorage.getItem(KEY);
    if (v === 'id' || v === 'en') return v;
  } catch {
    /* penyimpanan diblokir */
  }
  const prefs = navigator.languages?.length ? navigator.languages : [navigator.language];
  return prefs.some((l) => /^(id|in)\b/i.test(l ?? '')) ? 'id' : 'en';
}

let current: Lang = detect();

export function lang(): Lang {
  return current;
}

export function locale(): string {
  return current === 'en' ? 'en-US' : 'id-ID';
}

export function setLang(next: Lang): void {
  current = next;
  try {
    localStorage.setItem(KEY, next);
  } catch {
    /* tetap berlaku sampai halaman ditutup */
  }
  document.documentElement.lang = next;
}

/** Terjemahkan & isi {nama} dengan nilai. */
export function t(text: string, params: Record<string, string | number> = {}): string {
  const base = current === 'en' ? (EN[text] ?? text) : text;
  return base.replace(/\{(\w+)\}/g, (m, k: string) => (k in params ? String(params[k]) : m));
}
