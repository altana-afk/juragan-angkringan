/** Aturan bersama papan ketik, supaya kamera, pintasan panel, dan kecepatan waktu tidak saling bentrok. */

/** Fokus sedang di kotak teks: semua tombol milik kotak itu. */
export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
}

/** Panel obrolan atau tantangan sedang tampil: angka, Spasi, dan Enter milik panel itu. */
export function overlayActive(): boolean {
  return document.querySelector('.dialogue-panel, .challenge-panel') !== null;
}
