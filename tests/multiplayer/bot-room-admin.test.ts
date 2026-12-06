import { describe, expect, it } from 'vitest';
import { RoomCore } from '../../server/multiplayer/src/room/RoomCore';
import { addBot, listBots, removeBot, runBots } from '../../server/multiplayer/src/room/BotRunner';
import { makePersona } from '../../server/multiplayer/src/bot/persona';
import { DAY_MS, sessionsOn } from '../../server/multiplayer/src/bot/schedule';
import { memoryRoomStorage } from './helpers/sqlite';

describe('operasi admin bot di room', () => {
  it('tambah, daftar, lalu keluarkan bot; presence mengikuti sesi', () => {
    let now = Date.UTC(2026, 11, 6, 0, 0, 0);
    const storage = memoryRoomStorage();
    const core = new RoomCore(storage, () => [], () => now, {}, () => 'x');
    core.init({ id: 'abcdefghjk', name: 'Uji Admin Bot', capacity: 25, ownerUid: 'u_a', ownerName: 'alice', timeScale: 96 });
    core.registerMember('u_a', 'alice');

    const persona = addBot(core, storage.sql, { uid: 'bot_x1', username: 'rina07', seed: 21 }, now);
    expect(persona).toEqual(makePersona(21));
    expect(listBots(storage.sql, now)).toEqual([
      { uid: 'bot_x1', username: 'rina07', online: false, sessionEnd: 0, favorites: persona.favorites, sessionsPerDay: persona.sessionsPerDay, wakeHour: persona.wakeHour, paused: false, persona, schedule: expect.any(Array), nextSession: expect.any(Number) },
    ]);

    const session = sessionsOn(persona, Math.floor((now + 7 * 3_600_000) / DAY_MS))[0]!;
    now = session.start + 1;
    runBots(core, storage.sql, now, () => true);
    expect(listBots(storage.sql, now)[0]?.online).toBe(true);
    expect(core.onlineCount()).toBe(1);

    expect(removeBot(core, storage.sql, 'bot_x1', now)).toBe(true);
    expect(core.players().find((p) => p.uid === 'bot_x1')?.online).toBe(false);
    expect(listBots(storage.sql, now)).toEqual([]);
    expect(removeBot(core, storage.sql, 'bot_x1', now)).toBe(false);
  });
});
