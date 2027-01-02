import type { Plugin } from 'vite';

export function atlasData(): Plugin;
export function assetVersions(): Plugin;
export function preloadGame(): Plugin;
export function isStartup(id: string, ctx: { getModuleInfo(id: string): { importedIds: string[] } | null }): boolean;
