export interface CreatorState {
  directory?: string;
  read(name: string): any;
  write(name: string, value: unknown): void;
  remove(name: string): void;
  lock(): () => void;
}
export interface CreatorAPI {
  origin: string;
  request(path: string, options?: { token?: string; form?: Record<string, string>; body?: object; method?: string; signal?: AbortSignal; retry?: boolean; guest?: boolean }): Promise<any>;
}
export interface CreatorOptions { print?: (text: string) => void; wait?: (...args: any[]) => Promise<void>; signal?: AbortSignal; open?: boolean; refresh?: boolean; game?: string; visibility?: 'public' | 'private'; expectedAccount?: string }
export class CreatorError extends Error { code: string; status: number; constructor(code: string, status?: number) }
export function apiOrigin(value?: string): string;
export function privateState(origin: string, base?: string): CreatorState;
export function creatorClient(options?: { origin?: string; fetcher?: (url: string, options: RequestInit) => Promise<Response>; wait?: (...args: any[]) => Promise<void> }): CreatorAPI;
export function deviceLogin(api: CreatorAPI, state: CreatorState, options?: CreatorOptions): Promise<any>;
export function access(api: CreatorAPI, state: CreatorState, options?: CreatorOptions): Promise<string>;
export function authorized(api: CreatorAPI, state: CreatorState, path: string, options?: Parameters<CreatorAPI['request']>[1], loginOptions?: CreatorOptions): Promise<any>;
export function publishProject(path: string, api: CreatorAPI, state: CreatorState, options?: CreatorOptions): Promise<any>;
