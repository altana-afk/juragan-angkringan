/**
 * Proses pekerja untuk tes balapan antarproses Global Bot Activity Manager (bot-activity-node.test.ts).
 * Dibundel esbuild lalu dijalankan sebagai proses Node terpisah: setiap proses membuka lobby.sqlite yang SAMA
 * dengan koneksi better-sqlite3 sendiri, menunggu aba-aba waktu yang sama, lalu berebut bot.
 *
 * argv: <db> <nama> <aksi> <arg> <mulaiPada> <daftarBot,...>
 *   aksi "claim-sp"          → klaim single player untuk setiap bot
 *   aksi "claim-mp" <room>   → klaim multiplayer di room <room>
 *   aksi "start-sp" <owner>  → ambil sesi single player pending (seperti runner) dengan owner <owner>
 * Keluaran (stdout): JSON { name, won: [botId...] }.
 */
import { BotActivityStore } from '../../../server/multiplayer/src/bot/activity/registry';
import { LobbyDb, openDb } from '../../../server/multiplayer/src/node/sqlite';

async function main(): Promise<void> {
  const [file, name, action, arg, startAt, list] = process.argv.slice(2) as [string, string, string, string, string, string];
  const db = new LobbyDb(openDb(file, { foreignKeys: true }));
  const store = new BotActivityStore(db, () => undefined);
  const bots = list.split(',');
  // Urutan acak per proses supaya tabrakan terjadi di bot yang berbeda-beda.
  let seed = [...name].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) >>> 0;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 2 ** 32);
  for (let i = bots.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [bots[i], bots[j]] = [bots[j]!, bots[i]!];
  }
  // Aba-aba: semua proses mulai pada milidetik yang sama.
  while (Date.now() < Number(startAt)) {
    /* tunggu */
  }
  const won: string[] = [];
  const now = Date.now();
  for (const botId of bots) {
    if (action === 'start-sp') {
      const row = await store.row(botId);
      if (row?.session_id && (await store.start(row.session_id, arg, now, 600_000))) won.push(botId);
      continue;
    }
    const mp = action === 'claim-mp';
    const res = await store.claim({ botId, mode: mp ? 'MULTIPLAYER' : 'SINGLE_PLAYER', roomId: mp ? arg : null, owner: mp ? `room:${arg}` : `sp:${name}`, status: 'active', now, leaseMs: 600_000, plannedEnd: now + 3_600_000, reason: name });
    if (res.ok) won.push(botId);
  }
  db.db.close();
  process.stdout.write(JSON.stringify({ name, won }));
}

void main().catch((e) => {
  console.error(e);
  process.exit(1);
});
