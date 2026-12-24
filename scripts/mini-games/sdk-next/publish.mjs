import assert from 'node:assert/strict';
import { createHash, randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';
import { existsSync, lstatSync, mkdirSync, readFileSync, realpathSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { compile, exportProject, openProject } from './project.mjs';

const { host } = JSON.parse(readFileSync(new URL('./version.json', import.meta.url), 'utf8'));
const client = 'toymix-cli', scope = 'games:read games:write';
const digest = value => createHash('sha256').update(value).digest('hex');

export function apiOrigin(value = 'https://api.impo.ai') {
  const url = new URL(value);
  assert(!url.username && !url.password && !url.search && !url.hash && url.pathname === '/', 'Use an API origin without a path or credentials');
  assert(url.protocol === 'https:' || (url.protocol === 'http:' && ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname)), 'Creator requests require HTTPS or a loopback test server');
  return url.origin;
}

export function privateState(origin, base = process.env.TOYMIX_CONFIG_HOME || join(homedir(), '.config', 'toymix')) {
  const folder = resolve(base);
  mkdirSync(folder, { recursive: true, mode: 0o700 });
  const stat = lstatSync(folder);
  assert(stat.isDirectory() && !stat.isSymbolicLink() && (process.platform === 'win32' || ((stat.mode & 0o077) === 0 && stat.uid === process.getuid())), 'Toymix config directory must be owned by you with mode 0700');
  const prefix = digest(origin).slice(0, 20);
  return {
    directory: folder,
    read(name) {
      const file = join(folder, prefix + '-' + name + '.json');
      if (!existsSync(file)) return undefined;
      const stat = lstatSync(file);
      assert(stat.isFile() && !stat.isSymbolicLink() && stat.size <= 1024 * 1024 && (process.platform === 'win32' || ((stat.mode & 0o077) === 0 && stat.uid === process.getuid())), 'Unsafe Toymix credential or receipt file');
      try { return JSON.parse(readFileSync(file, 'utf8')); }
      catch { throw Error('Invalid Toymix credential or receipt file; no content was printed.'); }
    },
    write(name, value) {
      const target = join(folder, prefix + '-' + name + '.json'), temp = target + '.' + randomUUID();
      writeFileSync(temp, JSON.stringify(value) + '\n', { mode: 0o600, flag: 'wx' });
      renameSync(temp, target);
    },
    remove(name) { rmSync(join(folder, prefix + '-' + name + '.json'), { force: true }); },
    lock() {
      const lock = join(folder, prefix + '.lock');
      try { mkdirSync(lock, { mode: 0o700 }); }
      catch { throw Error('Another Toymix command holds the credential lock: ' + lock + '. If its process exited, remove that empty lock directory.'); }
      return () => rmSync(lock, { recursive: true });
    },
  };
}

export class CreatorError extends Error {
  constructor(code, status = 0) { super('Toymix: ' + code + (status ? ' (HTTP ' + status + ')' : '')); this.code = code; this.status = status; }
}

export function creatorClient({ origin = 'https://api.impo.ai', fetcher = fetch, wait = delay } = {}) {
  origin = apiOrigin(origin);
  async function request(path, { token, form, body, method = body || form ? 'POST' : 'GET', signal, retry = true, guest = false } = {}) {
    if (guest) assert(!token && !form && !body && method === 'GET' && /^\/swipe\?ids=u-[0-9a-f]{20}$/.test(path), 'Invalid guest lookup');
    for (let attempt = 0; ; attempt++) {
      let response;
      try {
        response = await fetcher(origin + (guest ? '/api/v1/mini-games' : '/api/v1/toymix-sdk') + path, {
          method, redirect: 'error', credentials: 'omit', cache: 'no-store',
          headers: { Accept: 'application/json', ...(guest ? { 'X-Toymix-SDK': host, 'X-Toymix-Publications': '1' } : {}), ...(token ? { Authorization: 'Bearer ' + token } : {}),
            ...(form ? { 'Content-Type': 'application/x-www-form-urlencoded' } : body ? { 'Content-Type': 'application/json' } : {}) },
          body: form ? new URLSearchParams({ client_id: client, ...form }).toString() : body ? JSON.stringify(body) : undefined,
          signal: AbortSignal.any([...(signal ? [signal] : []), AbortSignal.timeout(90_000)]),
        });
      } catch {
        if (signal?.aborted) throw new CreatorError('cancelled');
        if (!retry || attempt >= 3) throw new CreatorError('network_failed_retry_the_same_command');
        await wait(1000 * 2 ** attempt, undefined, { signal }); continue;
      }
      if (retry && attempt < 3 && [408, 429, 500, 502, 503, 504].includes(response.status)) {
        const pause = Math.min(30, Math.max(1, Number(response.headers.get('retry-after')) || 2 ** attempt));
        await response.body?.cancel(); await wait(pause * 1000, undefined, { signal }); continue;
      }
      const data = await response.json().catch(() => undefined);
      if (!response.ok || data?.error) {
        const raw = typeof data?.error === 'string' ? data.error : data?.error?.code;
        throw new CreatorError(typeof raw === 'string' && /^[a-z0-9_]{1,80}$/.test(raw) ? raw : 'request_failed', response.status);
      }
      if (!data || typeof data !== 'object' || Array.isArray(data)) throw new CreatorError('invalid_response');
      return data;
    }
  }
  return { origin, request };
}

const validTokens = value => /^tmx_a_[A-Za-z0-9_-]{43}$/.test(value?.access_token) && /^tmx_r_[A-Za-z0-9_-]{43}$/.test(value?.refresh_token)
  && value.token_type === 'Bearer' && value.scope === scope && value.expires_in === 3600;

export async function deviceLogin(api, state, { print = console.log, wait = delay, signal, open = true } = {}) {
  const device = await api.request('/oauth/device', { form: { scope }, signal });
  assert(/^tmx_d_[A-Za-z0-9_-]{43}$/.test(device.device_code) && /^[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/.test(device.user_code)
    && device.expires_in === 600 && device.interval >= 5 && device.interval <= 60, 'Invalid device authorization response');
  const address = new URL(device.verification_uri_complete);
  assert(address.origin === 'https://toymix.app' && address.pathname === '/authorize' && !address.username && !address.password
    && !address.hash && address.searchParams.size === 1 && address.searchParams.get('user_code') === device.user_code, 'Unexpected authorization page');
  print('Open ' + address.href + '\nConfirm code ' + device.user_code + ' and your Toymix account. Only you can approve this request.\nWaiting for authorization; upload continues automatically.');
  if (open && process.platform === 'darwin') {
    const child = spawn('open', [address.href], { stdio: 'ignore' }); child.on('error', () => {}); child.unref();
  }
  let interval = device.interval * 1000;
  const deadline = Date.now() + device.expires_in * 1000;
  try {
    while (Date.now() < deadline) {
      await wait(interval, undefined, { signal });
      try {
        const tokens = await api.request('/oauth/token', { form: { grant_type: 'urn:ietf:params:oauth:grant-type:device_code', device_code: device.device_code }, signal, retry: false });
        assert(validTokens(tokens), 'Invalid OAuth token response');
        state.write('credentials', { ...tokens, origin: api.origin, expiresAt: Date.now() + tokens.expires_in * 1000 });
        return tokens;
      } catch (error) {
        if (error.code === 'authorization_pending') continue;
        if (error.code === 'slow_down') { interval += 5000; continue; }
        if (error.code === 'network_failed_retry_the_same_command') { interval = Math.min(interval * 2, 60_000); continue; }
        throw error;
      }
    }
    throw new CreatorError('authorization_expired');
  } finally {
    await api.request('/oauth/cancel', { form: { device_code: device.device_code }, retry: false }).catch(() => {});
  }
}

export async function access(api, state, options = {}) {
  let saved = state.read('credentials');
  if (saved && saved.origin === api.origin && validTokens(saved)) {
    if (saved.expiresAt > Date.now() + 60_000 && !options.refresh) return saved.access_token;
    try {
      const tokens = await api.request('/oauth/token', { form: { grant_type: 'refresh_token', refresh_token: saved.refresh_token }, retry: false, signal: options.signal });
      assert(validTokens(tokens), 'Invalid OAuth token response');
      state.write('credentials', { ...tokens, origin: api.origin, expiresAt: Date.now() + tokens.expires_in * 1000 });
      return tokens.access_token;
    } catch (error) {
      if (error.code !== 'invalid_grant') throw error;
      state.remove('credentials');
    }
  }
  return (await deviceLogin(api, state, options)).access_token;
}

export async function authorized(api, state, path, options = {}, loginOptions = {}) {
  let token = await access(api, state, loginOptions);
  const confirm = async token => {
    if (loginOptions.expectedAccount && (await api.request('/me', { token })).account !== loginOptions.expectedAccount)
      throw new CreatorError('account_changed_review_account_and_retry_publish');
  };
  try { await confirm(token); return await api.request(path, { ...options, token }); }
  catch (error) {
    if (error.status !== 401) throw error;
    token = await access(api, state, { ...loginOptions, refresh: true });
    await confirm(token);
    return api.request(path, { ...options, token });
  }
}

export async function publishProject(path, api, state, options = {}) {
  const location = realpathSync(path), base = lstatSync(location).isDirectory() ? location : dirname(location);
  if (state.directory) {
    const local = relative(base, realpathSync(state.directory));
    assert(local === '..' || local.startsWith('..' + sep) || local.startsWith(sep), 'Toymix credentials must be outside the game project');
  }
  const project = openProject(path), built = compile(project);
  const credential = /tmx_[ar]_[A-Za-z0-9_-]{43}/;
  assert(!Object.values(project.files).some(text => credential.test(text)) &&
    !Object.values(project.assets).some(text => credential.test(Buffer.from(text, 'base64').toString('utf8'))), 'A game project must not contain OAuth credentials');
  assert(built.summary.bytes <= 8 * 1024 * 1024, 'Creator publication supports packs up to 8 MiB; local previews support 64 MiB');
  assert(options.visibility === undefined || ['public', 'private'].includes(options.visibility), 'Use --public or --private');
  const metadata = await api.request('/oauth/metadata');
  assert(metadata.sdk === '2.0' && metadata.revision >= 8 && metadata.publicationDefault === 'public', 'The server does not yet support this SDK release');
  const account = await authorized(api, state, '/me', {}, options);
  assert(typeof account.account === 'string' && /^[0-9a-f-]{36}$/.test(account.account), 'Invalid Toymix account response');
  const source = exportProject(project), key = 'project-' + digest(account.account + '\n' + realpathSync(path));
  const prior = state.read(key), sourceHash = digest(source);
  if (prior?.request && !prior.receipt && prior.sourceHash !== sourceHash) throw new CreatorError('previous_upload_unresolved_restore_previous_source_and_retry');
  if (options.game && prior?.game && options.game !== prior.game) throw new CreatorError('project_already_bound_to_a_different_game');
  const game = options.game ?? prior?.game;
  assert(game === undefined || /^u-[0-9a-f]{20}$/.test(game), 'Use an owned creator game ID');
  const pending = prior?.request && !prior.receipt;
  const login = { ...options, expectedAccount: account.account };
  const current = game && !pending ? await authorized(api, state, '/games/' + game + '/status', {}, login) : undefined;
  if (current) assert(current.game?.id === game && ['public', 'private'].includes(current.visibility), 'Cannot determine the current audience');
  const visibility = options.visibility ?? (pending ? prior.visibility ?? 'private' : current?.visibility ?? 'public');
  if (pending && visibility !== (prior.visibility ?? 'private')) throw new CreatorError('previous_upload_unresolved_retry_the_same_visibility');
  const same = prior?.sourceHash === sourceHash && prior?.request && prior.receipt && prior.receipt.visibility === visibility &&
    current?.visibility === visibility && current.game.version === prior.receipt.game.version && current.game.sha256 === prior.receipt.game.sha256;
  const request = pending || same ? prior.request : randomUUID();
  const legacyRetry = pending && !prior.visibility;
  const ifVersion = pending ? prior.ifVersion : current?.game.version;
  const target = { ...(game ? { game } : {}), ...(ifVersion ? { ifVersion } : {}), ...(legacyRetry ? {} : { visibility }) };
  state.write(key, { sourceHash, request, ...target, ...(same ? { receipt: prior.receipt } : {}) });
  let result;
  try {
    result = await authorized(api, state, legacyRetry ? '/games' : '/publications', {
      body: { project, requestId: request, ...target }, signal: options.signal,
    }, login);
  } catch (error) {
    if (error.code === 'publication_changed' || [400, 413, 422].includes(error.status)) {
      if (prior?.receipt) state.write(key, prior);
      else state.remove(key);
    }
    throw error;
  }
  assert(result.account === account.account && /^u-[0-9a-f]{20}$/.test(result.game?.id) && (!game || result.game.id === game), 'Publication ownership mismatch');
  assert(result.visibility === visibility && result.game.visibility === visibility, 'Publication visibility mismatch');
  state.write(key, { sourceHash, request, visibility, game: result.game.id, receipt: result });
  const listing = await authorized(api, state, '/games', {}, login);
  assert(listing.games?.some(row => row.id === result.game.id && row.version === result.game.version && row.sha256 === result.game.sha256 &&
    row.visibility === visibility), 'Uploaded game is missing from the personal library or has changed. Check status before retrying.');
  const guest = await api.request('/swipe?ids=' + result.game.id, { guest: true, signal: options.signal });
  const shared = visibility === 'public';
  const gameRow = guest.games?.find(row => row.id === result.game.id);
  assert(Array.isArray(guest.games) && guest.packs && (shared
    ? gameRow?.creator === 'user' && gameRow.visibility === 'public' && gameRow.version === result.game.version &&
      gameRow.sha256 === result.game.sha256 && typeof guest.packs[result.game.id] === 'string'
    : !gameRow && !guest.packs[result.game.id]), 'Guest access does not match the published version and visibility');
  return { ...result, guestAccess: shared };
}
