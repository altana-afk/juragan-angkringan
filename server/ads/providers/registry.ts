/**
 * Daftar adapter provider yang tersedia. Milestone 4 menambah adapter nyata di sini SETELAH provider
 * diverifikasi (dokumentasi resmi, kebijakan iklan dalam game, kredensial resmi).
 */
import type { AdProviderAdapter } from './AdProviderAdapter.ts';
import { MockAdProvider } from './MockAdProvider.ts';

export interface AdapterContext {
  readonly demoDir: string;
}

export const ADAPTERS: Record<string, (ctx: AdapterContext) => AdProviderAdapter> = {
  mock: (ctx) => new MockAdProvider(ctx.demoDir),
};
