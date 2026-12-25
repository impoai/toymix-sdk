export interface Catalog { sdk: string; minRuntime: number; modules: Record<string, string[]>; types: Map<string, unknown>; declarations: string }
export function loadCatalog(sdk?: string, options?: { root?: string }): Catalog;
export function apiText(catalog: Catalog, names: string[], options?: { inherited?: boolean }): string;
export function findAPI(catalog: Catalog, query: string): { name: string; module: string | null; since: string; rank: number }[];
