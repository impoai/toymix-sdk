export interface CreatorState {
  directory?: string;
  read(name: string): any;
  write(name: string, value: unknown): void;
  remove(name: string): void;
  lock(): () => void;
}
export interface CreatorAPI {
  origin: string;
  request(path: string, options?: { token?: string; form?: Record<string, string>; body?: object; poster?: boolean; method?: string; signal?: AbortSignal; retry?: boolean; guest?: boolean | string; slow?: boolean }): Promise<any>;
  fetcher?: (url: string, options: RequestInit) => Promise<Response>;
  wait?: (...args: any[]) => Promise<void>;
}
export interface CreatorOptions { print?: (text: string) => void; wait?: (...args: any[]) => Promise<void>; signal?: AbortSignal; open?: boolean; refresh?: boolean; toy?: string; game?: string; expectedAccount?: string; remix?: boolean; overwrite?: boolean }
export class CreatorError extends Error { code: string; status: number; constructor(code: string, status?: number) }
export function apiOrigin(value?: string): string;
export function privateState(origin: string, base?: string): CreatorState;
export function creatorClient(options?: { origin?: string; fetcher?: (url: string, options: RequestInit) => Promise<Response>; wait?: (...args: any[]) => Promise<void> }): CreatorAPI;
export function deviceLogin(api: CreatorAPI, state: CreatorState, options?: CreatorOptions): Promise<any>;
export function access(api: CreatorAPI, state: CreatorState, options?: CreatorOptions): Promise<string>;
export function authorized(api: CreatorAPI, state: CreatorState, path: string, options?: Parameters<CreatorAPI['request']>[1], loginOptions?: CreatorOptions): Promise<any>;
export function publishProject(path: string, api: CreatorAPI, state: CreatorState, options?: CreatorOptions): Promise<any>;
export interface ProjectState { state: 'not_signed_in' | 'local_only' | 'upload_unresolved' | 'not_online' | 'synced' | 'local_changes' | 'changed_elsewhere' | 'conflict'; game?: string; localVersion?: number; onlineVersion?: number; visibility?: 'public' | 'private'; remix?: boolean; playURL?: string; next: string }
export function projectState(path: string, api: CreatorAPI, state: CreatorState, options?: CreatorOptions): Promise<ProjectState>;
export function pullProject(toy: string, target: string, api: CreatorAPI, state: CreatorState, options?: CreatorOptions): Promise<{ game: string; version: number; visibility: 'public' | 'private'; directory: string; poster: string | null; next: string }>;
