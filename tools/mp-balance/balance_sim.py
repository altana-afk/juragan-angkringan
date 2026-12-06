"""
M11 — Simulasi keseimbangan ekonomi Multiplayer (Tahap A).

Membaca data game ASLI (src/data/*.json) dan menyalin rumus dari kode server:
  - productionRules.ts  (cycleRecipe, upgradeCost, sellPrice, unitPrice)
  - buildings.ts / worldConfig.ts (biaya bangun, siklus, pajak plot)
  - stallRules.ts + StallStore.settleSales (pelanggan per jam, kursi, popularitas, sewa)
Menghasilkan nilai HARAPAN (rata-rata) per hari game, tanpa event dunia & tanpa pesaing.

Pakai:  python balance_sim.py <folder src/data>
"""
import json
import math
import sys
from pathlib import Path

DATA = Path(sys.argv[1] if len(sys.argv) > 1 else 'src/data')
ing = {i['id']: i for i in json.load(open(DATA / 'ingredients.json', encoding='utf-8'))['ingredients']}
recipes = json.load(open(DATA / 'recipes.json', encoding='utf-8'))['recipes']
locations = {l['id']: l for l in json.load(open(DATA / 'locations.json', encoding='utf-8'))['locations']}

# ---- salinan konstanta server (cek ulang bila kode berubah) ----
REAL_MIN_PER_GAME_DAY = 15
NPC_SELL_RATIO = 0.6
OUTPUT_PER_LEVEL = 0.5
UPGRADE_COST_FACTOR = 0.6
PLOT = {'small': (150_000, 2_000), 'medium': (400_000, 4_000), 'large': (900_000, 8_000)}  # harga, pajak/hari
RAW = {'gabah': 900, 'kedelai': 1_200, 'daging': 2_800}
BUILDINGS = [
    # id, ukuran (terkecil yang boleh), biaya, input, output, menit siklus, opCost, perawatan/hari
    ('sawah', 'medium', 250_000, {}, {'gabah': 40}, 1440, 6_000, 0),
    ('kebun_sayur', 'medium', 180_000, {}, {'cabai': 20, 'bawang': 20}, 720, 3_000, 0),
    ('peternakan_ayam', 'small', 300_000, {}, {'telur': 32, 'ayam': 12}, 720, 12_000, 0),
    ('penggilingan_padi', 'small', 350_000, {'gabah': 20}, {'beras': 16}, 240, 2_000, 0),
    ('pabrik_tahu', 'small', 320_000, {'kedelai': 10}, {'tahu': 40}, 360, 4_000, 0),
    ('pabrik_tempe', 'small', 320_000, {'kedelai': 10}, {'tempe': 40}, 720, 3_000, 0),
    ('olahan_daging', 'medium', 450_000, {'daging': 10}, {'sosis': 20, 'bakso': 20}, 360, 6_000, 0),
]
HOUR_CURVE = [0.15] * 5 + [0.2] + [0.35] * 4 + [0.5] * 6 + [0.8] * 2 + [1.4] * 5 + [0.9]
BASE_CUST = 2.5
BASE_SEATS = 6


def unit_buy(item):
    if item in RAW:
        return RAW[item]
    i = ing[item]
    return math.ceil(i['basePrice'] / max(1, i['packSize']))


def unit_sell(item):
    return max(1, math.floor(unit_buy(item) * NPC_SELL_RATIO))


def scale(d, lvl):
    m = 1 + OUTPUT_PER_LEVEL * (lvl - 1)
    return {k: max(1, math.floor(v * m)) for k, v in d.items()}


def building_day(b, lvl):
    _id, size, cost, inp, out, cyc, op, upkeep = b
    cycles = 1440 / cyc
    m = 1 + OUTPUT_PER_LEVEL * (lvl - 1)
    i, o, opc = scale(inp, lvl), scale(out, lvl), math.ceil(op * m)
    in_cost = sum(unit_buy(k) * v for k, v in i.items()) * cycles
    out_sell = sum(unit_sell(k) * v for k, v in o.items()) * cycles   # dijual ke NPC
    out_use = sum(unit_buy(k) * v for k, v in o.items()) * cycles     # dipakai sendiri (menggantikan beli NPC)
    tax = PLOT[size][1]
    fixed = opc * cycles + tax + upkeep
    invest = PLOT[size][0] + cost + sum(round(cost * UPGRADE_COST_FACTOR * l) for l in range(1, lvl))
    return dict(id=_id, lvl=lvl, invest=invest, sell=out_sell - in_cost - fixed, use=out_use - in_cost - fixed)


def served_per_hour(lam, seats):
    """Server: arrivals = floor(lam + U), U~[0,1). Terlayani = min(arrivals, kursi)."""
    lo = math.floor(lam)
    p_hi = lam - lo
    serve = lambda n: min(n, seats)
    return (1 - p_hi) * serve(lo) + p_hi * serve(lo + 1)


def stall_day(pop, seats, loc_id='main-street', promo=0.0, promo_capped=True, arrival_bonus=0.0, menu=None):
    loc = locations[loc_id]
    wk = sum(loc['weekday']) / 7
    pf = 0.6 + pop / 25
    cust = served = 0.0
    promo_served = 0.0
    for h in range(24):
        lam = BASE_CUST * HOUR_CURVE[h] * pf * wk * (1 + arrival_bonus)
        base_served = served_per_hour(lam, seats)
        extra = lam * promo
        if promo_capped:
            extra = min(extra, max(0.0, seats - lam))
        tot = lam + extra
        s = served_per_hour(tot, seats)
        cust += tot
        served += s
        promo_served += s - base_served
    lost = cust - served
    menu = menu or [r for r in recipes if r['unlock']['type'] == 'start']
    price = sum(r['salePrice'] for r in menu) / len(menu)
    cost = sum(sum(ing[k]['basePrice'] / max(1, ing[k]['packSize']) * v for k, v in r['ingredients'].items()) for r in menu) / len(menu)
    pop_delta = served * 0.04 - lost * 0.06
    return dict(cust=cust, served=served, lost=lost, promo_served=promo_served, revenue=served * price,
                margin=served * (price - cost), rent=loc['rent'], profit=served * (price - cost) - loc['rent'],
                pop_delta=max(-4, min(4, pop_delta)), avg_price=price, avg_cost=cost)


def rp(x):
    return f"Rp{x:,.0f}".replace(',', '.')


if __name__ == '__main__':
    print('## A. Bangunan produksi — laba bersih per hari game (tanpa event)\n')
    print('| Bangunan | Lv | Total modal (plot+bangun+upgrade) | Laba/hari jika dijual NPC | Laba/hari jika dipakai sendiri | Balik modal (hari game, dipakai sendiri) | ≈ jam nyata |')
    print('|---|---|---|---|---|---|---|')
    for b in BUILDINGS:
        for lvl in (1, 2, 3):
            r = building_day(b, lvl)
            pb = r['invest'] / r['use'] if r['use'] > 0 else float('inf')
            print(f"| {r['id']} | {lvl} | {rp(r['invest'])} | {rp(r['sell'])} | {rp(r['use'])} | {pb:.1f} | {pb * REAL_MIN_PER_GAME_DAY / 60:.1f} |")

    print('\n## B. Angkringan — per hari game (main-street, menu awal, stok selalu ada)\n')
    print('| Popularitas | Kursi/jam | Pelanggan | Terlayani | Pulang kecewa | Laba kotor menu | Laba setelah sewa | Δ popularitas/hari |')
    print('|---|---|---|---|---|---|---|---|')
    for pop in (10, 40, 70, 100):
        for seats in (6, 12, 20):
            s = stall_day(pop, seats)
            print(f"| {pop} | {seats} | {s['cust']:.1f} | {s['served']:.1f} | {s['lost']:.1f} | {rp(s['margin'])} | {rp(s['profit'])} | {s['pop_delta']:+.2f} |")
    s = stall_day(40, 6)
    print(f"\nHarga rata-rata menu awal {rp(s['avg_price'])}, modal bahan rata-rata {rp(s['avg_cost'])}.")

    print('\n## C. Promosi +30% — dibatasi sisa kursi vs tidak dibatasi\n')
    print('| Popularitas | Kursi | Mode | Terlayani tambahan | Pulang kecewa | Δ popularitas/hari |')
    print('|---|---|---|---|---|---|')
    for pop in (10, 40, 70):
        for seats in (6, 12):
            base = stall_day(pop, seats)
            for capped in (True, False):
                s = stall_day(pop, seats, promo=0.3, promo_capped=capped)
                print(f"| {pop} | {seats} | {'dibatasi' if capped else 'bebas'} | {s['served'] - base['served']:+.1f} | {s['lost']:.1f} | {s['pop_delta']:+.2f} |")

    print('\n## D. Bongkar & bangun ulang — rugi pemain per siklus (pengembalian r dari biaya bangun+upgrade)\n')
    print('| Pengembalian | Bangun Rp320rb Lv1 | Lv3 (total Rp320rb+192rb+384rb) |')
    print('|---|---|---|')
    for r in (0, 0.25, 0.4, 0.5, 0.75, 1.0):
        lv1 = 320_000 * (1 - r)
        lv3 = (320_000 + 192_000 + 384_000) * (1 - r)
        print(f"| {int(r * 100)}% | rugi {rp(lv1)} | rugi {rp(lv3)} |")
