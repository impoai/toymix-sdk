import type { Poster, SDKProject } from './project.mjs';
export type { Poster };
export const posterNames: string[];
export const posterLimits: Readonly<{ bytes: number; minWidth: number; maxWidth: number; minHeight: number; maxHeight: number; minRatio: number; maxRatio: number }>;
export function readPoster(input: Buffer, name?: string): Poster;
export function decodePoster(text: string, name?: string): Poster;
export function folderPoster(folder: string): Poster | undefined;
export function posterFile(poster: Poster): 'poster.jpg' | 'poster.png';
