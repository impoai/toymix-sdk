export interface BuiltFile { path: string; bytes: number; sha256: string; own: boolean }
export interface CatalogGame {
  id: string;
  genre: 'room' | 'arcade' | 'aim' | 'puzzle';
  minPlayers: number;
  maxPlayers: number;
  minRuntime: number;
  faceMotion?: 'tilt' | 'jaw';
  phoneTilt?: true;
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
export const creatorPackLimit: number;
export function checkPublishedSize(bytes: number, limit?: number): void;
export const projectJSONLimit: number;
export const localProjectJSONLimit: number;
export const userSaveBodyBytes: number;
export const userLimits: { files: number; fileBytes: number; totalBytes: number };
export function sha(bytes: Uint8Array): string;
export function validateCopy(copy: unknown, required?: string[]): void;
export function validateMusic(id: string, profile: unknown): void;
export function pack(id: string, files: Record<string, Uint8Array>): Buffer;
export function unpack(data: Buffer): { id: string; files: Record<string, Buffer> };
export function gameAbout(files: Record<string, Buffer>): GameAbout | undefined;
export function manifest(data: Buffer, ownPaths?: string[]): BuiltFile[];
export function buildSDKPreview(input: { id: string; layout?: 'arcade' | 'table'; sdk: '1.2' | PublishedSDK; minRuntime: number; assets?: Record<string, string>; files: Record<string, string>; music?: MusicProfile }):
  BuiltSDKGame & { data: Buffer; sha256: string };
export interface BuiltSDKGame { id: string; layout: 'arcade' | 'table' | 'webgl'; sdk: '1.2' | PublishedSDK; minRuntime: number; large: boolean; bytes: number; files: BuiltFile[] }
export interface AssetFacts { bytes: number; sha256: string }
export type PackPart = Buffer | AssetFacts & { path: string };
export type PlannedGame = BuiltSDKGame & { data?: undefined; parts: PackPart[] };
export function holdsCredential(bytes: Buffer): boolean;
export function checkAsset(path: string, bytes: Buffer, sdk: string): void;
export function packTable(head: Buffer, size: number): { id: string; rows: { path: string; bytes: number; offset: number }[] };
export const toymixBaseline: 7;
export function buildSDKUserGame(input: Parameters<typeof buildSDKPreview>[0], limit?: number): ReturnType<typeof buildSDKPreview>;
export function buildSDKUserGame(input: Omit<Parameters<typeof buildSDKPreview>[0], 'assets'> & { assets?: Record<string, string | AssetFacts> }, limit?: number): ReturnType<typeof buildSDKPreview> | PlannedGame;
export const toymixRuntime: 12;
export const motionRuntime: 12;
export const tiltRuntime: 13;
export const faceRuntime: 14;
export const combinedRuntime: 15;
export const trackingRuntime: 16;
export const largeRuntime: 20;
export function hasTilt(runtime: number): boolean;
export function hasFace(runtime: number): boolean;
export function extraMinimums(installed: number): number[];
export function legacyFaceAction(id: string): 'tilt' | 'jaw' | undefined;
export function supportsAnyHost(input: { minRuntime: number; packRuntime?: number }): boolean;
export const godotRuntime: 10;
export const cameraRuntime: 11;
export function godotSource(folder: string): string;
export const hostRevisions: Readonly<{ '2.0': 7; '2.1': 8; '2.2': 9; '2.3': 10; '2.4': 11; '2.5': 12; '2.4+tilt': 13; '2.5+face': 14; '2.5+face+tilt': 15; '2.6': 16; '2.6+tilt': 17; '2.6+face': 18; '2.6+face+tilt': 19; '2.7': 20; '2.7+tilt': 21; '2.7+face': 22; '2.7+face+tilt': 23 }>;
export type HostRuntime = (typeof hostRevisions)[keyof typeof hostRevisions];
export function catalogRuntime(sdk: unknown): HostRuntime | undefined;
export const latestPackRuntime: 7;
export function supportsRuntime(input: { minRuntime: number; packRuntime?: number }, installed: number): boolean;
export function runtimeRequirements(input: { minRuntime: number; packRuntime?: number }): { minRuntime: number; packRuntime: number };
export function loadedGameDigest(build: ReturnType<typeof buildCatalog>, slots: readonly number[], commit: string): string;
export function importSelection(build: ReturnType<typeof buildCatalog>, ids: readonly string[]):
  { digest: string; packs: Pick<CatalogGame, 'id' | 'sha256' | 'bytes'>[] };
export function buildReviewCatalog(): ReturnType<typeof buildCatalog>;
export function buildCatalog(): { games: CatalogGame[]; packs: Map<string, Buffer>; layouts: Record<string, 'arcade' | 'table' | 'webgl'>; agents: Record<string, true>; betting: Record<string, true>; llm: Record<string, true>; held: Record<string, true>; voiceless?: Record<string, true>; abouts: Record<string, GameAbout>; reports?: Record<string, { result: 'goal' | 'none'; stages: number | 'endless'; content?: number }>; tags?: Record<string, unknown>; reviewRuntimes?: Record<string, number> };
export function buildUserGame(input: { id: string; layout?: string; files: Record<string, string>; music?: MusicProfile; images?: Record<string, string> }):
  { data: Buffer; sha256: string; files: BuiltFile[] };
export type CreatorSDK = '1.3' | '1.4' | '1.5' | '2.0';
export type PublishedSDK = CreatorSDK | '2.3';
export const creatorProfiles: Readonly<{ '1.3': 4; '1.4': 5; '1.5': 6; '2.0': 7; '2.3': 10 }>;
export function isGodot(listing: { minRuntime: number; packRuntime?: number }): boolean;
export function inspectGodot(bytes: Buffer): { engine: string; files: number };
export function importedSDK(files: Record<string, string>): CreatorSDK | undefined;
export function creatorSource(data: Buffer, layout: 'arcade' | 'webgl' | 'table'):
  { sdk?: CreatorSDK; music: MusicProfile; files: Record<string, string>; assets: Record<string, string> };
export function restoreUserSource(files: Record<string, Buffer>, ownPaths: string[]):
  { sdk?: CreatorSDK; minRuntime?: number; files: Record<string, string>; assetPaths: string[] };
export function restoreUserProject(data: Buffer, ownPaths: string[]):
  { sdk?: CreatorSDK; minRuntime?: number; files: Record<string, string>; assets: Record<string, string> };
export function sdkRuntime(sdk: unknown): number | undefined;
