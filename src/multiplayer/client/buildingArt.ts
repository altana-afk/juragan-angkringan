/** Kunci gambar bangunan dunia produksi (atlas pixel art `mpworld`, dibuat `tools/pixel-art/production.py`). */
import { BUILDING_TYPES } from '../shared/world/buildings';
import { WORLD_CONFIG } from '../shared/world/worldConfig';

export const mpBuildingKey = (type: string, tiles: number, construction: boolean): string => `mp_bld_${type}_${tiles}${construction ? '_cons' : ''}`;

/** Semua kunci yang dipakai game (bangunan jadi & rangka konstruksi untuk setiap ukuran plot yang diizinkan). */
export function mpBuildingKeys(): string[] {
  return BUILDING_TYPES.flatMap((b) => b.sizes.flatMap((s) => [mpBuildingKey(b.id, WORLD_CONFIG.plotSizes[s].tiles, false), mpBuildingKey(b.id, WORLD_CONFIG.plotSizes[s].tiles, true)]));
}
