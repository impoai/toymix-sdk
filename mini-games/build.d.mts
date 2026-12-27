export interface BuiltFile { path: string; bytes: number; sha256: string; own: boolean }
export interface CatalogGame {
  id: string;
  genre: 'room' | 'arcade' | 'aim' | 'puzzle';
  minPlayers: number;
  maxPlayers: number;
  minRuntime: number;
  packRuntime?: number;
  copy: Record<string, [string, string]>;
  sha256: string;
  bytes: number;
  icon: string;
}
export interface GameAbout { rules: Record<string, string[]> }
export type MusicProfile = [number, number, string, number, number];
export const root: string;
export const locales: string[];
export const genres: string[];
export const styles: string[];
export const gameId: RegExp;
export const packLimit: number;
export const nextPackLimit: number;
export const projectJSONLimit: number;
export const userSaveBodyBytes: number;
export const userLimits: { files: number; fileBytes: number; totalBytes: number };
export function sha(bytes: Uint8Array): string;
export function validateCopy(copy: unknown, required?: string[]): void;
export function validateMusic(id: string, profile: unknown): void;
export function pack(id: string, files: Record<string, Uint8Array>): Buffer;
export function unpack(data: Buffer): { id: string; files: Record<string, Buffer> };
export function gameAbout(files: Record<string, Buffer>): GameAbout | undefined;
export function manifest(data: Buffer, ownPaths?: string[]): BuiltFile[];
export function buildSDKPreview(input: { id: string; layout?: 'arcade' | 'table'; sdk: '1.2' | '1.3' | '1.4' | '1.5' | '2.0'; minRuntime: number; assets?: Record<string, string>; files: Record<string, string>; music?: MusicProfile }):
  { id: string; layout: 'arcade' | 'table'; sdk: '1.2' | '1.3' | '1.4' | '1.5' | '2.0'; minRuntime: number; data: Buffer; sha256: string; files: BuiltFile[] };
export const toymixBaseline: 7;
export function buildSDKUserGame(input: Parameters<typeof buildSDKPreview>[0]): ReturnType<typeof buildSDKPreview>;
export const toymixRuntime: 11;
export const godotRuntime: 10;
export const cameraRuntime: 11;
export function godotSource(folder: string): string;
export const hostRevisions: Readonly<{ '2.0': 7; '2.1': 8; '2.2': 9; '2.3': 10; '2.4': 11 }>;
export type HostRuntime = (typeof hostRevisions)[keyof typeof hostRevisions];
export function catalogRuntime(sdk: unknown): HostRuntime | undefined;
export const latestPackRuntime: 7;
export function supportsRuntime(input: { minRuntime: number; packRuntime?: number }, installed: number): boolean;
export function runtimeRequirements(input: { minRuntime: number; packRuntime?: number }): { minRuntime: number; packRuntime: number };
export function importSelection(build: ReturnType<typeof buildCatalog>, ids: readonly string[]):
  { digest: string; packs: Pick<CatalogGame, 'id' | 'sha256' | 'bytes'>[] };
export function buildReviewCatalog(): ReturnType<typeof buildCatalog>;
export function buildCatalog(): { games: CatalogGame[]; packs: Map<string, Buffer>; layouts: Record<string, 'arcade' | 'table' | 'webgl'>; agents: Record<string, true>; betting: Record<string, true>; held: Record<string, true>; abouts: Record<string, GameAbout>; reviewRuntimes?: Record<string, number> };
export function buildUserGame(input: { id: string; layout?: string; files: Record<string, string>; music?: MusicProfile }):
  { data: Buffer; sha256: string; files: BuiltFile[] };
export type CreatorSDK = '1.3' | '1.4' | '1.5' | '2.0';
export function importedSDK(files: Record<string, string>): CreatorSDK | undefined;
export function restoreUserProject(data: Buffer, ownPaths: string[]):
  { sdk?: CreatorSDK; minRuntime?: number; files: Record<string, string>; assets: Record<string, string> };
export function sdkRuntime(sdk: unknown): number | undefined;
