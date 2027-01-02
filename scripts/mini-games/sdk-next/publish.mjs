import assert from 'node:assert/strict';
import { createHash, randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';
import { existsSync, lstatSync, mkdirSync, readFileSync, realpathSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { checkPublishedSize, holdsCredential, packLimit } from '../../../mini-games/build.mjs';
import { compile, exportProject, isGodotProject, openWork, writeProject } from './project.mjs';
import { decodePoster, posterFile, readPoster } from './poster.mjs';
import { defaultPoster } from './poster-art.mjs';
import { cutAssets, fetchPack, sendParts } from './transfer.mjs';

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

const explanations = {
  work_changed_elsewhere: 'This work has a newer version, for example from an edit on the phone. Nothing was uploaded. Run pull <u-ID> <new-directory>, bring your local changes into that copy and publish from it. Use --overwrite only when the person chooses to replace the newer version; earlier versions stay in the version list.',
  previous_upload_exists: 'The last upload already created a work, and that work changed afterwards. Nothing new was uploaded. Run toys to find it, then pull <u-ID> <new-directory>, or publish with --toy <u-ID>.',
  publication_changed: 'The work, who can play it or its Remix setting changed after this command read it, for example on the phone. Nothing was uploaded. Run status, tell the person what is current, then publish again.',
  project_needs_the_app: 'This toy was made in the earlier in-app format. Change it in the Toymix app on the phone.',
  mini_game_source_missing: 'The server has only the playable package of this version. Publish the original project again with publish <project> --toy <u-ID>. A Godot toy never has its source on the server: change the Godot project on your computer.',
  creator_uploads_busy: 'The server is working on other large toys. Nothing was published yet. Wait a minute and run the same command again; it cannot make a duplicate.',
  upload_incomplete: 'The server could not read every part of the toy. Nothing was published. Run the same command again; it sends only the missing parts.',
  upload_stopped: 'The connection broke during the upload. Nothing was published. Run the same command again; it continues with the missing parts.',
  download_stopped: 'The connection broke during the download. Run pull again.',
  sdk_update_required: 'This toy is larger than 8 MiB. This SDK release cannot download it. Install the current Toymix SDK, then run pull again.',
  poster_required: 'The server needs a poster. Add an upright picture as poster.jpg to the project and run publish again.',
  poster_invalid: 'The server could not use the poster. Save poster.jpg again as an ordinary upright JPEG, 720 x 1280, and run publish again.',
  mini_game_rejected: 'The server refused the files. Run check, and remove any key or token before you allow Remix. A work that its author closed cannot allow Remix.',
};

export class CreatorError extends Error {
  constructor(code, status = 0) {
    super('Toymix: ' + code + (status ? ' (HTTP ' + status + ')' : '') + (explanations[code] ? '\n' + explanations[code] : ''));
    this.code = code; this.status = status;
  }
}

const nextSteps = (result, godot = false) => ({
  ...(result.posterGenerated === true && { poster: 'The lists show a default poster. For a better one, save an upright picture of the toy as poster.jpg in the project, 720 x 1280, and run publish again.' }),
  ...(result.posterGenerated === false && { poster: 'The lists show the author\'s own poster. To change it, replace poster.jpg in the project and run publish again.' }),
  phone: godot ? 'Open the play link in the Toymix app. An app without Godot asks for an update. A Godot toy cannot be changed on the phone.' : 'Open the Toymix app with the same account. Open the work in My toys, called My games in an older app. Type what to change in the box under the toy. Share on the same screen sends its link.',
  computer: godot ? 'Keep your Godot project. Toymix stores only the exported pack. To update, export game.pck again and run publish.' : 'After a change on the phone, run pull ' + result.game.id + ' <new-directory> before you edit here again.',
  audience: result.visibility === 'public' ? 'Anyone can play it at ' + result.playURL + '. Give the person this link. ' + (godot ? 'A Godot toy has no Remix.' : 'Remix is ' + (result.remix ? 'on: others can make their own copy from the source, with credit.' : 'off: nobody else can use the source. The author can turn it on in the app or with --allow-remix.'))
    : 'Its author closed this work, and an update keeps it closed. Only the author can open it to everyone, at https://toymix.app/drafts.',
});

export function creatorClient({ origin = 'https://api.impo.ai', fetcher = fetch, wait = delay } = {}) {
  origin = apiOrigin(origin);
  async function request(path, { token, form, body, poster = false, method = body || form ? 'POST' : 'GET', signal, retry = true, guest = false, slow = false } = {}) {
    if (guest) assert(!token && !form && !body && method === 'GET' && /^\/swipe\?ids=u-[0-9a-f]{20}$/.test(path), 'Invalid guest lookup');
    for (let attempt = 0; ; attempt++) {
      let response;
      try {
        response = await fetcher(origin + (guest ? '/api/v1/mini-games' : '/api/v1/toymix-sdk') + path, {
          method, redirect: 'error', credentials: 'omit', cache: 'no-store',
          headers: { Accept: 'application/json', ...(guest ? { 'X-Toymix-SDK': typeof guest === 'string' ? guest : host, 'X-Toymix-Publications': '1' } : {}), ...(token ? { Authorization: 'Bearer ' + token } : {}), ...(poster ? { 'X-Toymix-Poster': '1' } : {}), ...(/\/project$/.test(path) ? { 'X-Toymix-Packs': '1' } : {}),
            ...(form ? { 'Content-Type': 'application/x-www-form-urlencoded' } : body ? { 'Content-Type': 'application/json' } : {}) },
          body: form ? new URLSearchParams({ client_id: client, ...form }).toString() : body ? JSON.stringify(body) : undefined,
          signal: AbortSignal.any([...(signal ? [signal] : []), AbortSignal.timeout(slow ? 290_000 : 90_000)]),
        });
      } catch {
        if (signal?.aborted) throw new CreatorError('cancelled');
        if (!retry || attempt >= (slow ? 7 : 3)) throw new CreatorError('network_failed_retry_the_same_command');
        await wait(1000 * 2 ** Math.min(attempt, 4), undefined, { signal }); continue;
      }
      if (retry && attempt < (slow ? 7 : 3) && [408, 429, 500, 502, 503, 504, 520, 522, 524].includes(response.status)) {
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
  return { origin, request, fetcher, wait };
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
  print('Open ' + address.href + '\nConfirm code ' + device.user_code + ' and your Toymix account. Only you can approve this request.\nWaiting for authorization. This command then continues automatically.\n'
    + 'Agent: stop other work now. Give the person this exact link and code. If they see your message only when your turn ends, end your turn now. Leave this command running. Do not build the toy or deliver a file before the approval.');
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

const listed = (game) => JSON.stringify([game.sha256, game.genre, Object.entries(game.copy).sort(([a], [b]) => a < b ? -1 : 1)]);
const sameWork = (a, b) => a.sha256 === b.sha256 && (a.copy && b.copy ? listed(a) === listed(b) : a.version === b.version);

const samePoster = (a, b) => !a.posterSha256 || !b.posterSha256 || a.posterSha256 === b.posterSha256;
const sameRelease = (current, receipt) => sameWork(current.game, receipt.game) && samePoster(current, receipt);

function drawPoster(project) {
  try { return { ...readPoster(defaultPoster(project)), generated: true }; }
  catch {
    console.error('Toymix: this computer could not draw a default poster. The server makes one.');
    return undefined;
  }
}
const savedPoster = (saved, own, project) => !saved ? undefined : !saved.generated ? own
  : saved.data ? { bytes: Buffer.from(saved.data, 'base64'), sha256: saved.sha256, generated: true } : drawPoster(project);

const bindingKey = (account, path) => 'project-' + digest(account + '\n' + realpathSync(path));

const transfer = (api, signal) => ({ origin: api.origin, fetcher: api.fetcher, wait: api.wait, signal, failed: (code) => new CreatorError(code), report: (text) => console.error('Toymix: ' + text) });

async function signedAccount(api, state, options) {
  const { account } = await authorized(api, state, '/me', {}, options);
  assert(typeof account === 'string' && /^[0-9a-f-]{36}$/.test(account), 'Invalid Toymix account response');
  return account;
}

export async function projectState(path, api, state, options = {}) {
  const { project, poster } = openWork(path), sourceHash = digest(exportProject(project));
  if (!state.read('credentials')) return { state: 'not_signed_in', next: 'The project is on this computer. Run login to compare it with your Toymix works, or publish to upload it.' };
  const prior = state.read(bindingKey(await signedAccount(api, state, options), path));
  if (!prior) return { state: 'local_only', next: 'The project exists only on this computer. The phone cannot see it until you publish it.' };
  if (prior.created) return { state: 'upload_unresolved', next: explanations.previous_upload_exists };
  if (!prior.receipt) return { state: 'upload_unresolved', ...(prior.game && { game: prior.game }), next: 'The last upload did not finish. Run the same publish command again without changing the files; it cannot make a duplicate.' };
  let current;
  try { current = await authorized(api, state, '/games/' + prior.game + '/status', {}, options); }
  catch (error) {
    if (error.status !== 404) throw error;
    return { state: 'not_online', game: prior.game, next: 'The work was deleted or turned off. The local project is intact.' };
  }
  const edited = prior.sourceHash !== sourceHash || (poster !== undefined && poster.sha256 !== prior.poster?.sha256), moved = !sameRelease(current, prior.receipt);
  const name = edited && moved ? 'conflict' : moved ? 'changed_elsewhere' : edited ? 'local_changes' : 'synced';
  return { state: name, game: prior.game, localVersion: prior.receipt.game.version, onlineVersion: current.game.version, visibility: current.visibility, remix: current.remix === true, playURL: current.playURL, next: {
    conflict: explanations.work_changed_elsewhere,
    changed_elsewhere: 'The phone has a newer version. Run pull ' + prior.game + ' <new-directory> before you edit.',
    local_changes: 'This computer has changes that are not published. Run publish to update the same work.',
    synced: 'The computer and the phone have the same version.',
  }[name] };
}

export async function pullProject(game, target, api, state, options = {}) {
  assert(/^u-[0-9a-f]{20}$/.test(game), 'Use the ID of your own toy');
  assert(!existsSync(target), 'Choose a new directory. This path already exists: ' + target);
  const account = await signedAccount(api, state, options), login = { ...options, expectedAccount: account };
  const read = () => authorized(api, state, '/games/' + game + '/project', {}, login);
  const { project, version, poster, posterGenerated, pack } = await read();
  if (pack) {
    let first = pack;
    const bytes = await fetchPack(async () => { const next = first ?? (await read()).pack; first = undefined; return next; }, transfer(api, options.signal));
    project.assets = Object.fromEntries(pack.assets.map(({ path, offset, bytes: size, sha256 }) => {
      const body = bytes.subarray(offset, offset + size);
      assert(body.length === size && digest(body) === sha256, 'The downloaded package is damaged. Run pull again');
      return [path, body.toString('base64')];
    }));
  }
  const status = await authorized(api, state, '/games/' + game + '/status', {}, login);
  if (status.game?.id !== game || status.game.version !== version) throw new CreatorError('publication_changed');
  let cover;
  if (poster !== undefined && !posterGenerated) try { cover = decodePoster(poster); } catch { cover = undefined; }
  writeProject({ id: basename(resolve(target)), ...project }, target, cover);
  state.write(bindingKey(account, target), { sourceHash: digest(exportProject(openWork(target).project)), game, receipt: { ...status, account }, ...(cover && { poster: { sha256: cover.sha256 } }) });
  return { game, version, visibility: status.visibility, directory: resolve(target), poster: cover ? posterFile(cover) : null, next: 'Edit and publish from this directory. It updates the same work.' };
}

export async function publishProject(path, api, state, { toy, ...options } = {}) {
  if (toy && options.game && toy !== options.game) throw Error('toy and game are two names for one option. Pass one of them.');
  options.game ??= toy;
  const location = realpathSync(path), base = lstatSync(location).isDirectory() ? location : dirname(location);
  if (state.directory) {
    const local = relative(base, realpathSync(state.directory));
    assert(local === '..' || local.startsWith('..' + sep) || local.startsWith(sep), 'Toymix credentials must be outside the toy project');
  }
  const { project, poster } = openWork(path), built = compile(project), godot = isGodotProject(project);
  assert(!godot || !options.remix, 'A Godot toy cannot allow Remix');
  const credential = /tmx_[ar]_[A-Za-z0-9_-]{43}/;
  assert(!Object.values(project.files).some(text => credential.test(text)) &&
    !Object.values(project.assets).some(text => holdsCredential(Buffer.from(text, 'base64'))), 'A toy project must not contain OAuth credentials');
  checkPublishedSize(built.summary.bytes);
  const metadata = await api.request('/oauth/metadata');
  assert(metadata.sdk === '2.0' && metadata.revision >= 8 && metadata.publicationDefault === 'public', 'The server does not yet support this SDK release');
  assert(!godot || metadata.godot === '4.6', 'The server does not accept Godot toys yet');
  checkPublishedSize(built.summary.bytes, Number.isSafeInteger(metadata.publishPackBytes) ? metadata.publishPackBytes : packLimit);
  const big = built.summary.bytes > packLimit, covers = metadata.poster === 1;
  assert(!big || metadata.uploadChunkBytes === 8 * 1024 * 1024, 'This SDK release cannot upload large toys to this server. Install the current Toymix SDK');
  const account = { account: await signedAccount(api, state, options) };
  const source = exportProject(project), key = bindingKey(account.account, path);
  const prior = state.read(key), sourceHash = digest(source);
  if (prior?.request && !prior.receipt && (prior.sourceHash !== sourceHash || (prior.poster && !prior.poster.generated && prior.poster.sha256 !== poster?.sha256))) throw new CreatorError('previous_upload_unresolved_restore_previous_source_and_retry');
  if (options.game && prior?.game && options.game !== prior.game) throw new CreatorError('project_already_bound_to_a_different_game');
  if (prior?.created && !options.game) throw new CreatorError('previous_upload_exists');
  const game = options.game ?? prior?.game;
  assert(game === undefined || /^u-[0-9a-f]{20}$/.test(game), 'Use the ID of your own toy');
  const pending = prior?.request && !prior.receipt;
  const login = { ...options, expectedAccount: account.account };
  const current = game && !pending ? await authorized(api, state, '/games/' + game + '/status', {}, login) : undefined;
  if (current) assert(current.game?.id === game, 'Cannot read the current work');
  const known = current && prior?.receipt && sameRelease(current, prior.receipt);
  if (current && prior?.receipt && !known && !options.overwrite) throw new CreatorError('work_changed_elsewhere');
  if (pending && (options.remix ?? prior.remix) !== prior.remix) throw new CreatorError('previous_upload_unresolved_retry_the_same_remix_choice');
  const visibility = pending ? prior.visibility : game ? undefined : 'public';
  const remix = pending ? prior.remix : options.remix;
  const repaint = covers && (poster ? poster.sha256 !== prior?.poster?.sha256 : !current?.game.poster);
  const settled = known && prior.sourceHash === sourceHash && !repaint && (remix === undefined || remix === (current.remix === true));
  let result = settled ? { ...current, account: account.account, created: false, uploaded: false, version: { version: current.game.version } } : undefined, request;
  let cover = prior?.poster;
  if (!settled) {
    request = pending ? prior.request : randomUUID();
    const legacyRetry = pending && !prior.visibility && !prior.ifVersion;
    const ifVersion = pending ? prior.ifVersion : current?.game.version;
    const seen = pending ? prior.seen : typeof current?.remix === 'boolean' ? { visibility: current.visibility, remix: current.remix } : undefined;
    const target = { ...(game ? { game } : {}), ...(ifVersion ? { ifVersion } : {}), ...(visibility ? { visibility } : {}), ...(remix === undefined ? {} : { remix }), ...(seen ? { seen } : {}) };
    const base = pending ? prior.base : prior?.receipt && { sourceHash: prior.sourceHash, game: prior.game, receipt: prior.receipt, ...(prior.poster && { poster: prior.poster }) };
    const cut = big ? cutAssets(project.assets, metadata.uploadChunkBytes) : undefined, body = cut ? { ...project, assets: cut.table } : project;
    const upload = () => cut && sendParts(cut.parts, async () => (await authorized(api, state, '/publications/uploads', { body: { project: body }, signal: options.signal }, login)).uploads, transfer(api, options.signal));
    const post = async (path, request) => {
      for (let attempt = 0; ; attempt++) {
        try { return await authorized(api, state, path, request, login); }
        catch (error) { if (!cut || error.code !== 'upload_incomplete' || attempt >= 2) throw error; }
        await upload();
      }
    };
    const send = async (image) => {
      if (!pending) await upload();
      cover = image && { sha256: image.sha256, ...(image.generated && { generated: true }) };
      state.write(key, { sourceHash, request, ...target, ...(base && { base }), ...(cover && { poster: { ...cover, ...(image.generated && { data: image.bytes.toString('base64') }) } }) });
      return post(legacyRetry ? '/games' : '/publications', {
        body: { project: body, requestId: request, ...target, ...(image && { poster: image.bytes.toString('base64'), ...(image.generated && { posterGenerated: true }) }) },
        poster: image !== undefined, signal: options.signal, ...(cut && { slow: true }),
      });
    };
    const image = pending ? savedPoster(prior.poster, poster, project) : covers ? poster ?? drawPoster(project) : undefined;
    try {
      try { result = await send(image); }
      catch (error) {
        if (error.code !== 'poster_invalid' || !image?.generated) throw error;
        console.error('Toymix: the server did not accept the default poster from this computer. It makes one itself.');
        result = await send(undefined);
      }
    } catch (error) {
      if (['publication_changed', 'idempotency_conflict'].includes(error.code) || [400, 413, 422].includes(error.status)) {
        if (base) state.write(key, base);
        else if (pending && game && ifVersion) state.write(key, { sourceHash: '', game, receipt: { game: { id: game, version: ifVersion, sha256: '' } } });
        else if (pending && error.code === 'idempotency_conflict') state.write(key, { created: true });
        else state.remove(key);
      }
      throw error;
    }
  }
  assert(result.account === account.account && /^u-[0-9a-f]{20}$/.test(result.game?.id) && (!game || result.game.id === game), 'Publication ownership mismatch');
  assert(result.game.visibility === result.visibility && (!visibility || result.visibility === visibility), 'Publication audience mismatch');
  state.write(key, { sourceHash, ...(request && { request }), game: result.game.id, receipt: result, ...(cover && { poster: cover }) });
  if (pending && covers && poster && poster.sha256 !== cover?.sha256) return publishProject(path, api, state, options);
  const listing = await authorized(api, state, '/games', {}, login);
  assert(listing.games?.some(row => row.id === result.game.id && row.version === result.game.version && row.sha256 === result.game.sha256 &&
    row.visibility === result.visibility), 'Uploaded toy is missing from the personal library or has changed. Check status before retrying.');
  const guest = await api.request('/swipe?ids=' + result.game.id, { guest: built.summary.largePack ? '2.7' : godot ? project.sdk : true, signal: options.signal });
  const shared = result.visibility === 'public';
  const gameRow = guest.games?.find(row => row.id === result.game.id);
  assert(Array.isArray(guest.games) && guest.packs && (shared
    ? gameRow?.creator === 'user' && gameRow.visibility === 'public' && gameRow.version === result.game.version &&
      gameRow.sha256 === result.game.sha256 && typeof guest.packs[result.game.id] === 'string'
    : !gameRow && !guest.packs[result.game.id]), 'Guest access does not match the published version');
  const picture = '/api/v1/mini-games/posters/' + result.game.id + '/' + result.game.version;
  return { ...result, guestAccess: shared, ...(result.game.poster === picture && { posterURL: api.origin + picture }), next: nextSteps(result, godot) };
}
