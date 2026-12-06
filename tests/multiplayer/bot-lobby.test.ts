import { describe, expect, it } from 'vitest';
import { LobbyStore } from '../../server/multiplayer/src/lobby/LobbyStore';
import { memoryD1 } from './helpers/sqlite';

describe('slot bot di lobby', () => {
  it('bot menempati slot; pemain asli bisa masuk room penuh dengan melepas slot bot', async () => {
    const now = Date.UTC(2026, 11, 6, 3, 0, 0);
    const db = memoryD1();
    const store = new LobbyStore(db);
    await store.createBotProfile('owner', 'alice', now);
    const created = await store.createRoom({ ownerUid: 'owner', name: 'Ramai', passwordHash: null, capacity: 2, timeScale: 96, now, maxActiveRooms: 10, bypassLimits: true });
    expect(created.ok).toBe(true);
    const roomId = created.ok ? created.id : '';

    await store.createBotProfile('bot_a1', 'rina07', now);
    expect(await store.assignBot(roomId, 'bot_a1', now)).toBe('joined');
    expect((await store.getRoom(roomId))?.member_count).toBe(2);
    expect(await store.assignedBotUids(roomId)).toEqual(new Set(['bot_a1']));

    // Room penuh: admin tidak bisa menambah bot lagi, dan pemain asli ditolak sampai slot bot dilepas.
    await store.createBotProfile('bot_a2', 'budi', now);
    expect(await store.assignBot(roomId, 'bot_a2', now)).toBe('full');
    await store.createBotProfile('u_b', 'budi_asli', now);
    expect(await store.addMember(roomId, 'u_b', now)).toBe('full');

    expect(await store.releaseOneBot(roomId, now)).toBe('bot_a1');
    expect(await store.addMember(roomId, 'u_b', now)).toBe('joined');
    expect((await store.getRoom(roomId))?.member_count).toBe(2);
    expect(await store.assignedBotUids(roomId)).toEqual(new Set());
    expect(await store.releaseOneBot(roomId, now)).toBeNull();
  });

  it('room yang punya bot tetap bisa dihapus (foreign key room_bots) dan larangan melepas slot bot', async () => {
    const now = Date.UTC(2026, 11, 6, 3, 0, 0);
    const db = memoryD1();
    const store = new LobbyStore(db);
    await store.createBotProfile('owner', 'alice', now);
    const created = await store.createRoom({ ownerUid: 'owner', name: 'Hapus', passwordHash: null, capacity: 5, timeScale: 96, now, maxActiveRooms: 10, bypassLimits: true });
    const roomId = created.ok ? created.id : '';
    await store.createBotProfile('bot_a1', 'rina07', now);
    await store.createBotProfile('bot_a2', 'sari99', now);
    expect(await store.assignBot(roomId, 'bot_a1', now)).toBe('joined');
    expect(await store.assignBot(roomId, 'bot_a2', now)).toBe('joined');

    expect(await store.removeMember(roomId, 'bot_a2')).toBe(true);
    expect(await store.assignedBotUids(roomId)).toEqual(new Set(['bot_a1']));
    expect(await store.assignedBots(roomId)).toEqual([{ uid: 'bot_a1', username: 'rina07' }]);

    db.raw.prepare("UPDATE rooms SET status = 'archived', archived_at = ? WHERE id = ?").run(now, roomId);
    await store.purgeRoomRow(roomId);
    expect(await store.getRoom(roomId)).toBeNull();
    expect(await store.assignedBotUids(roomId)).toEqual(new Set());
  });

  it('profil bot yang gagal ditugaskan dihapus agar username tidak terkunci', async () => {
    const now = Date.UTC(2026, 11, 6, 3, 0, 0);
    const store = new LobbyStore(memoryD1());
    await store.createBotProfile('bot_a1', 'rina07', now);
    expect(await store.usernameTaken('rina07')).toBe(true);
    await store.deleteBotProfile('bot_a1');
    expect(await store.usernameTaken('rina07')).toBe(false);
    // Bukan uid bot: tidak pernah dihapus.
    await store.createBotProfile('u_x', 'budi', now);
    await store.deleteBotProfile('u_x');
    expect(await store.usernameTaken('budi')).toBe(true);
  });
});
