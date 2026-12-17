/**
 * HADIAH KHAS LUCKY BOX: barang yang hanya bisa didapat dari Lucky Box.
 *
 * Tiga jenis:
 * - kosmetik (gerobak & tenda): mengganti tampilan angkringan, tanpa efek ekonomi;
 * - resep langka: menu baru yang langsung terbuka di daftar menu;
 * - warga tamu: warga kampung baru yang mulai mampir dan bisa diajak mengobrol.
 *
 * Setiap hadiah khas hanya bisa dimiliki sekali (koleksi). Kotak yang mengundi hadiah khas memilih
 * yang BELUM dimiliki; kalau koleksi sudah lengkap, pemain menerima diamond pengganti.
 * Koleksi disimpan di dompet (flags.collection), jadi ikut akun di semua perangkat.
 */
import { pickLang } from './premiumConfig';

export type ExclusiveKind = 'cart' | 'canopy' | 'recipe' | 'guest';
export type ExclusiveRarity = 'langka' | 'sangat_langka';

export interface ExclusiveDef {
  readonly id: string;
  readonly kind: ExclusiveKind;
  readonly rarity: ExclusiveRarity;
  /** Varian gerobak/tenda, id resep, atau id warga. */
  readonly ref: string;
  readonly name: { readonly id: string; readonly en: string };
  readonly description: { readonly id: string; readonly en: string };
}

export const LUCKY_EXCLUSIVES: readonly ExclusiveDef[] = [
  {
    id: 'cart_lurik',
    kind: 'cart',
    rarity: 'langka',
    ref: 'lurik',
    name: { id: 'Gerobak Lurik', en: 'Lurik Cart' },
    description: { id: 'Gerobak bercat hijau tua dengan garis lurik dan lampu kuning hangat.', en: 'A dark green cart with lurik stripes and a warm yellow lamp.' },
  },
  {
    id: 'canopy_batik',
    kind: 'canopy',
    rarity: 'langka',
    ref: 'batik',
    name: { id: 'Tenda Batik Parang', en: 'Parang Batik Tent' },
    description: { id: 'Terpal cokelat soga bermotif parang, spanduk gelap bertulisan emas, lampu bohlam kuning.', en: 'A soga-brown tarp with parang motif, a dark banner with gold letters, and yellow bulbs.' },
  },
  {
    id: 'recipe_wedang_uwuh',
    kind: 'recipe',
    rarity: 'langka',
    ref: 'wedang_uwuh',
    name: { id: 'Resep Wedang Uwuh', en: 'Wedang Uwuh Recipe' },
    description: { id: 'Minuman rempah merah khas Imogiri, dijual Rp8.000.', en: 'A red spiced drink from Imogiri, sells for Rp8,000.' },
  },
  {
    id: 'guest_laksmi',
    kind: 'guest',
    rarity: 'langka',
    ref: 'laksmi',
    name: { id: 'Tamu: Mbak Laksmi', en: 'Guest: Mbak Laksmi' },
    description: { id: 'Penyanyi keroncong yang mampir sepulang manggung.', en: 'A keroncong singer who drops by after shows.' },
  },
  {
    id: 'cart_keraton',
    kind: 'cart',
    rarity: 'sangat_langka',
    ref: 'keraton',
    name: { id: 'Gerobak Keraton', en: 'Keraton Cart' },
    description: { id: 'Gerobak hitam berlis emas dan papan nama "NDALEM". Lampunya paling terang.', en: 'A black cart with gold trim and a "NDALEM" sign. The brightest lamp of all.' },
  },
  {
    id: 'canopy_senja',
    kind: 'canopy',
    rarity: 'sangat_langka',
    ref: 'senja',
    name: { id: 'Tenda Senja', en: 'Dusk Tent' },
    description: { id: 'Terpal jingga-ungu seperti langit sore, dengan untaian lampu hangat.', en: 'An orange and purple tarp like an evening sky, with warm string lights.' },
  },
  {
    id: 'recipe_bakmi_jawa',
    kind: 'recipe',
    rarity: 'sangat_langka',
    ref: 'bakmi_jawa',
    name: { id: 'Resep Bakmi Jawa', en: 'Bakmi Jawa Recipe' },
    description: { id: 'Bakmi ayam dimasak di atas anglo arang, dijual Rp16.000.', en: 'Chicken noodles cooked over a charcoal brazier, sells for Rp16,000.' },
  },
  {
    id: 'guest_wiryo',
    kind: 'guest',
    rarity: 'sangat_langka',
    ref: 'wiryo',
    name: { id: 'Tamu: Mbah Wiryo', en: 'Guest: Mbah Wiryo' },
    description: { id: 'Dalang wayang kulit tua yang suka bercerita sampai larut.', en: 'An old shadow puppet master who tells stories late into the night.' },
  },
];

/** Diamond pengganti bila semua hadiah khas sudah dimiliki. */
export const EXCLUSIVE_DUPLICATE_DIAMONDS: Readonly<Record<ExclusiveRarity, number>> = { langka: 40, sangat_langka: 120 };

const byId = new Map(LUCKY_EXCLUSIVES.map((e) => [e.id, e]));

export function exclusiveDef(id: string): ExclusiveDef | undefined {
  return byId.get(id);
}

export const isExclusiveId = (v: unknown): v is string => typeof v === 'string' && byId.has(v);

export const exclusiveName = (e: ExclusiveDef): string => pickLang(e.name);
export const exclusiveDescription = (e: ExclusiveDef): string => pickLang(e.description);

/** Hadiah khas jenis tertentu yang dimiliki. */
export function ownedOfKind(owned: readonly string[], kind: ExclusiveKind): ExclusiveDef[] {
  return LUCKY_EXCLUSIVES.filter((e) => e.kind === kind && owned.includes(e.id));
}

/** Id warga tamu yang boleh muncul (sudah dimiliki). */
export function ownedGuestIds(owned: readonly string[]): string[] {
  return ownedOfKind(owned, 'guest').map((e) => e.ref);
}

/** Id warga yang hanya muncul bila hadiah khasnya dimiliki. */
export const GUEST_RESIDENT_IDS: readonly string[] = LUCKY_EXCLUSIVES.filter((e) => e.kind === 'guest').map((e) => e.ref);
