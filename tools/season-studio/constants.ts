import type { SeasonParticles, SeasonSheet } from '../../src/config/seasonThemes';

// Disalin (bukan diimpor dari seasonThemes.ts) agar menyimpan seasonThemes.ts tidak memuat ulang halaman studio.
// tests/monthlySeasons.test.ts memastikan isinya sama dengan src/config/seasonThemes.ts.
export const STUDIO_PARTICLES: readonly SeasonParticles[] = ['none', 'fog', 'fireflies', 'embers', 'snow', 'petals', 'wisps', 'rain', 'leaves', 'stars', 'bubbles', 'confetti', 'sparkles', 'lanterns', 'ash', 'dust'];
export const STUDIO_SHEETS: readonly SeasonSheet[] = ['characters', 'buildings', 'props'];
