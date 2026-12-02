import { describe, expect, it } from 'vitest';
import { MP_CONFIG } from '../../src/multiplayer/shared/config';
import { clampCapacity, isRoomId, normalizeRoomName, passwordProblem, roomNameProblem } from '../../src/multiplayer/shared/lobby';
import { parseClientMessage, parseServerMessage } from '../../src/multiplayer/shared/protocol';
import {
  dailyOccurrences,
  estimateClockOffset,
  gameMsAt,
  initialAnchor,
  MS_PER_GAME_DAY,
  MS_PER_GAME_HOUR,
  nextGameTimeAtHour,
  realMsFor,
  rescale,
  toWorldDate,
} from '../../src/multiplayer/shared/worldClock';
import { reconnectDelay } from '../../src/multiplayer/client/RoomConnection';

const T0 = Date.UTC(2026, 11, 2, 5, 0, 0);
const HOUR = 3_600_000;

describe('jam dunia Multiplayer', () => {
  it('room baru mulai hari 1 pukul 06:00', () => {
    const d = toWorldDate(gameMsAt(initialAnchor(T0), T0));
    expect(d).toEqual({ day: 1, hour: 6, minute: 0, minuteOfDay: 360 });
  });

  it('1 jam nyata = 4 hari game (skala bawaan 96)', () => {
    const a = initialAnchor(T0);
    expect(a.scale).toBe(96);
    const after = toWorldDate(gameMsAt(a, T0 + HOUR));
    expect(after.day).toBe(5);
    expect(after.hour).toBe(6);
    // 1 hari game = 15 menit nyata
    expect(gameMsAt(a, T0 + 15 * 60_000) - gameMsAt(a, T0)).toBe(MS_PER_GAME_DAY);
  });

  it('jam perangkat yang mundur tidak membuat waktu dunia mundur sebelum jangkar', () => {
    const a = initialAnchor(T0);
    expect(gameMsAt(a, T0 - 10 * HOUR)).toBe(a.gameMs);
  });

  it('ganti skala tidak membuat waktu melompat', () => {
    const a = initialAnchor(T0);
    const t = T0 + 20 * 60_000;
    const b = rescale(a, t, 48);
    expect(gameMsAt(b, t)).toBe(gameMsAt(a, t));
    expect(gameMsAt(b, t + HOUR) - gameMsAt(b, t)).toBe(2 * MS_PER_GAME_DAY);
  });

  it('skala dibatasi ke rentang aman', () => {
    expect(initialAnchor(T0, 0).scale).toBe(MP_CONFIG.time.minScale);
    expect(initialAnchor(T0, 1e9).scale).toBe(MP_CONFIG.time.maxScale);
    expect(initialAnchor(T0, Number.NaN).scale).toBe(MP_CONFIG.time.defaultScale);
  });

  it('realMsFor adalah kebalikan gameMsAt (untuk menjadwalkan alarm)', () => {
    const a = initialAnchor(T0);
    const target = a.gameMs + 3 * MS_PER_GAME_DAY + 7 * MS_PER_GAME_HOUR;
    expect(gameMsAt(a, realMsFor(a, target))).toBeGreaterThanOrEqual(target);
  });

  it('jadwal harian 17:00: tidak dobel saat tepat di jam itu & dibatasi saat catch-up panjang', () => {
    const at17 = 17 * MS_PER_GAME_HOUR;
    expect(nextGameTimeAtHour(at17 - 1, 17)).toBe(at17);
    expect(nextGameTimeAtHour(at17, 17)).toBe(at17 + MS_PER_GAME_DAY);
    expect(dailyOccurrences(0, 3 * MS_PER_GAME_DAY, 17)).toEqual([at17, at17 + MS_PER_GAME_DAY, at17 + 2 * MS_PER_GAME_DAY]);
    expect(dailyOccurrences(0, 10_000 * MS_PER_GAME_DAY, 17, 64)).toHaveLength(64);
  });

  it('perkiraan selisih jam client dari ping/pong', () => {
    const { offset, rtt } = estimateClockOffset(1000, 6000, 1200);
    expect(rtt).toBe(200);
    expect(offset).toBe(4900);
  });
});

describe('protokol WebSocket', () => {
  it('menerima pesan valid', () => {
    expect(parseClientMessage('{"t":"ping","c":123}')).toEqual({ ok: true, value: { t: 'ping', c: 123 } });
    expect(parseClientMessage('{"t":"status","status":"market"}')).toEqual({ ok: true, value: { t: 'status', status: 'market' } });
    expect(parseClientMessage('{"t":"move","x":10.13,"y":3}')).toEqual({ ok: true, value: { t: 'move', x: 10.25, y: 3 } });
    expect(parseClientMessage('{"t":"resync"}')).toEqual({ ok: true, value: { t: 'resync' } });
  });

  it('menolak pesan tidak dikenal, rusak, terlalu besar, atau di luar batas', () => {
    expect(parseClientMessage('{"t":"setMoney","amount":1e9}').ok).toBe(false);
    expect(parseClientMessage('bukan json').ok).toBe(false);
    expect(parseClientMessage('[1,2]').ok).toBe(false);
    expect(parseClientMessage(`{"t":"ping","c":1,"pad":"${'x'.repeat(5000)}"}`)).toEqual({ ok: false, error: 'too_large' });
    expect(parseClientMessage('{"t":"move","x":-1,"y":3}').ok).toBe(false);
    expect(parseClientMessage('{"t":"move","x":1e9,"y":3}').ok).toBe(false);
    expect(parseClientMessage('{"t":"status","status":"hacker"}').ok).toBe(false);
    expect(parseClientMessage(new ArrayBuffer(4)).ok).toBe(false);
  });

  it('field identitas palsu di pesan diabaikan (server memakai identitas koneksi)', () => {
    const r = parseClientMessage('{"t":"status","status":"stall","uid":"orang_lain","money":999}');
    expect(r).toEqual({ ok: true, value: { t: 'status', status: 'stall' } });
  });

  it('client hanya menerima tipe pesan server yang dikenal', () => {
    expect(parseServerMessage('{"t":"pong","c":1,"s":2}')).toEqual({ t: 'pong', c: 1, s: 2 });
    expect(parseServerMessage('{"t":"eval"}')).toBeNull();
    expect(parseServerMessage(42)).toBeNull();
  });
});

describe('validasi lobby', () => {
  it('nama room', () => {
    expect(normalizeRoomName('  Kampung\u0007   Melati  ')).toBe('Kampung Melati');
    expect(roomNameProblem('ab')).toBe('too_short');
    expect(roomNameProblem('x'.repeat(33))).toBe('too_long');
    expect(roomNameProblem('<script>')).toBe('chars');
    expect(roomNameProblem('Warung Bu Surti #1')).toBeNull();
    expect(roomNameProblem('Angkringan Café')).toBeNull();
  });

  it('password & kapasitas', () => {
    expect(passwordProblem('abc')).toBe('too_short');
    expect(passwordProblem('x'.repeat(65))).toBe('too_long');
    expect(passwordProblem('rahasia')).toBeNull();
    expect(clampCapacity(100)).toBe(25);
    expect(clampCapacity(1)).toBe(2);
    expect(clampCapacity('25')).toBe(25);
    expect(clampCapacity(7.4)).toBe(7);
  });

  it('format ID room', () => {
    expect(isRoomId('abcdefghjk')).toBe(true);
    expect(isRoomId('abcdefghjl')).toBe(false); // huruf l tidak dipakai
    expect(isRoomId('ABCDEFGHJK')).toBe(false);
    expect(isRoomId('../../etc')).toBe(false);
  });
});

describe('sambung ulang', () => {
  it('jeda naik bertahap, maksimal ±30 detik, dengan acak agar tidak serentak', () => {
    expect(reconnectDelay(0, () => 0)).toBe(1000);
    expect(reconnectDelay(3, () => 0)).toBe(8000);
    expect(reconnectDelay(20, () => 0)).toBe(30_000);
    expect(reconnectDelay(20, () => 1)).toBe(39_000);
  });
});
