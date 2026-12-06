/**
 * Event dunia (M9) di sisi client: chip ringkas di bawah HUD + panel daftar event aktif & berikutnya.
 * Jadwal dihitung dari ID room (sama persis dengan server), jadi tidak butuh pesan tambahan.
 */
import { tr } from '../../i18n/i18n';
import { EVENT_DEFS, visibleEvents, type EventSrc, type WorldEvent } from '../../multiplayer/shared/events/worldEvents';
import { formatWorldTime, toWorldDate } from '../../multiplayer/shared/worldClock';
import { el } from '../dom';
import type { UIManager } from '../UIManager';
import { goodName } from './ProductionPanels';
import { locationName } from './StallPanels';

const ICON: Record<WorldEvent['kind'], string> = { festival: '🎉', hujan: '🌧', kelangkaan: '📈', panen: '🌾', pesanan: '📦', listrik: '⚡' };

export function eventTitle(e: WorldEvent): string {
  switch (e.kind) {
    case 'festival':
      return tr('Festival di {loc}', { loc: locationName(e.location ?? '') });
    case 'hujan':
      return tr('Hujan deras');
    case 'kelangkaan':
      return tr('Kelangkaan {item}', { item: goodName(e.item ?? '') });
    case 'panen':
      return tr('Pasokan melimpah {item}', { item: goodName(e.item ?? '') });
    case 'pesanan':
      return tr('Pesanan besar {item}', { item: goodName(e.item ?? '') });
    case 'listrik':
      return tr('Tarif listrik naik');
  }
}

const pctChange = (f: number): string => `${f >= 1 ? '+' : '−'}${Math.round(Math.abs(f - 1) * 100)}%`;

export function eventEffect(e: WorldEvent): string {
  const d = EVENT_DEFS[e.kind];
  switch (e.kind) {
    case 'festival':
      return tr('Pelanggan angkringan di lokasi ini {p}.', { p: pctChange(d.demand!) });
    case 'hujan':
      return tr('Pelanggan semua angkringan {p}.', { p: pctChange(d.demand!) });
    case 'kelangkaan':
    case 'panen':
      return tr('Harga beli & jual NPC barang ini {p}.', { p: pctChange(d.buy!) });
    case 'pesanan':
      return tr('Harga jual barang ini ke NPC {p}.', { p: pctChange(d.sell!) });
    case 'listrik':
      return tr('Biaya operasional produksi {p}.', { p: pctChange(d.opCost!) });
  }
}

const when = (ms: number): string => {
  const d = toWorldDate(ms);
  return tr('Hari {day} · {time}', { day: d.day, time: formatWorldTime(d) });
};

/** Isi chip HUD (null = tidak ada yang perlu diumumkan). */
export function eventChipText(seed: EventSrc, gameMs: number): string | null {
  if (!seed || (typeof seed !== 'string' && !seed.seed)) return null;
  const { active, upcoming } = visibleEvents(seed, gameMs);
  if (active.length) {
    const e = active[0]!;
    const more = active.length > 1 ? ` +${active.length - 1}` : '';
    return `${ICON[e.kind]} ${eventTitle(e)}${more}`;
  }
  if (upcoming.length) return `📣 ${tr('Segera: {name}', { name: eventTitle(upcoming[0]!) })}`;
  return null;
}

export function openEventPanel(ui: UIManager, seed: EventSrc, gameMs: number): void {
  const { active, upcoming } = visibleEvents(seed, gameMs);
  const row = (e: WorldEvent, soon: boolean) =>
    el('li', {
      className: 'mp-player mp-listing mp-event-row',
      children: [
        el('span', { className: 'mp-event-icon', text: ICON[e.kind], attrs: { 'aria-hidden': 'true' } }),
        el('span', {
          className: 'mp-player-text',
          children: [
            el('span', { className: 'mp-player-name', text: e.admin ? `${eventTitle(e)} · ${tr('event spesial')}` : eventTitle(e) }),
            el('span', { className: 'mp-player-meta', text: eventEffect(e) }),
            el('span', { className: 'mp-player-meta', text: soon ? tr('Mulai {when}', { when: when(e.startMs) }) : tr('Sampai {when}', { when: when(e.endMs) }) }),
          ],
        }),
      ],
    });
  const section = (title: string, list: WorldEvent[], soon: boolean, empty: string) => [
    el('h3', { className: 'mp-section-title', text: title }),
    list.length ? el('ul', { className: 'mp-player-list mp-list-1col', children: list.map((e) => row(e, soon)) }) : el('p', { className: 'mp-muted', text: empty }),
  ];
  ui.openModal({
    title: tr('Event dunia'),
    className: 'mp-modal',
    body: el('div', {
      className: 'mp-form',
      children: [
        ...section(tr('Sedang berlangsung'), active, false, tr('Tidak ada event. Dunia sedang tenang.')),
        ...section(tr('Akan datang'), upcoming, true, tr('Belum ada pengumuman.')),
        el('p', { className: 'mp-muted', text: tr('Event berlaku untuk semua pemain di room ini dan dihitung server, termasuk saat kamu offline.') }),
      ],
    }),
    actions: [{ label: tr('Tutup') }],
  });
}
