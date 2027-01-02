import type { buildSDKPreview, MusicProfile } from '../../../mini-games/build.mjs';
export interface SDKProject {
  id: string;
  sdk: '1.3' | '1.4' | '1.5' | '2.0' | '2.3';
  minRuntime: number;
  layout?: 'arcade' | 'table';
  copy: Record<string, [string, string]>;
  music?: MusicProfile;
  files: Record<string, string>;
  assets: Record<string, string>;
}
export type ToyProject = SDKProject;
export interface Poster { bytes: Buffer; type: 'image/jpeg' | 'image/png'; width: number; height: number; sha256: string; file?: string }
export function openWork(path: string): { project: SDKProject; poster?: Poster };
export function collect(folder: string): Pick<SDKProject, 'files' | 'assets'>;
export function openProject(path: string): SDKProject;
export function compile(input: SDKProject): { game: ReturnType<typeof buildSDKPreview>; files: Record<string, Buffer>; manifest: Record<string, unknown>; summary: { id: string; bytes: number; sha256: string; largePack?: true; needs?: string } };
export function starter(id: string, sdk?: SDKProject['sdk']): SDKProject;
export function createProject(selector: string, target: string, sdk?: SDKProject['sdk']): ReturnType<typeof compile>['summary'];
export function writeProject(input: SDKProject, target: string, poster?: Poster): ReturnType<typeof compile>['summary'];
export function exportProject(input: SDKProject, poster?: Poster): string;
