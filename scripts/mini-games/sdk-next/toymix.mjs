#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';
import { apiOrigin, authorized, creatorClient, deviceLogin, privateState, publishProject } from './publish.mjs';

const version = JSON.parse(readFileSync(new URL('./version.json', import.meta.url), 'utf8'));
const usage = `Toymix SDK ${version.version} (package profile 2.0; host ${version.host})
  init <blank|example|project-path> <new-directory> [--sdk 2.0]
  inspect <project> | check <project> | pack <project> <new.pack>
  preview <project> <new.html> [--language en]
  export <project> <new.toymix.json>
  api [symbol] | samples | types <new.d.ts>
  login | whoami | logout | list
  publish <project> [--private | --public] [--game u-ID] [--no-open]
    New projects are public by default. Updates keep the current audience unless you change it.
  status <u-ID> | ticket <u-ID>
Creator commands accept --api-origin <https-origin> for an isolated deployment.
Read QUICKSTART.md. No private repository or installed Skill is required.`;

async function main() {
  const argv = process.argv.slice(2), [action, ...rest] = argv;
  if (!action || ['help', '--help', '-h'].includes(action)) return console.log(usage);
  if (['version', '--version', '-v'].includes(action)) return console.log(JSON.stringify(version));
  if (['init', 'inspect', 'pack', 'preview', 'export', 'api', 'samples', 'types', 'check', 'find'].includes(action)) {
    const tool = ['api', 'samples', 'types', 'check', 'find'].includes(action) ? 'author.mjs' : 'cli.mjs';
    if (action === 'init' && rest[0] === 'example') rest[0] = fileURLToPath(new URL('../../../mini-games/examples-next/foxfire-grove', import.meta.url));
    const child = spawnSync(process.execPath, [fileURLToPath(new URL(tool, import.meta.url)), action, ...rest], { stdio: 'inherit' });
    if (child.error) throw Error('Could not start the Toymix author command');
    process.exitCode = child.status ?? 1;
    return;
  }
  const { positionals, values } = parseArgs({ args: rest, allowPositionals: true, options: { 'api-origin': { type: 'string' }, 'no-open': { type: 'boolean' }, game: { type: 'string' }, private: { type: 'boolean' }, public: { type: 'boolean' } } });
  if (!['login', 'whoami', 'logout', 'list', 'publish', 'status', 'ticket'].includes(action) ||
      positionals.length !== (['publish', 'status', 'ticket'].includes(action) ? 1 : 0) || (values.private && values.public) ||
      ((values.game || values.private || values.public) && action !== 'publish')) throw Error(usage);
  const api = creatorClient({ origin: apiOrigin(values['api-origin']) }), state = privateState(api.origin);
  const unlock = state.lock(), controller = new AbortController();
  const cancel = () => controller.abort();
  process.once('SIGINT', cancel); process.once('SIGTERM', cancel);
  const options = { open: !values['no-open'], signal: controller.signal, game: values.game,
    visibility: values.private ? 'private' : values.public ? 'public' : undefined };
  try {
    if (action === 'logout') {
      const saved = state.read('credentials');
      if (saved?.refresh_token) await api.request('/oauth/revoke', { form: { token: saved.refresh_token }, signal: controller.signal });
      state.remove('credentials'); console.log('Toymix authorization revoked.'); return;
    }
    if (action === 'login') await deviceLogin(api, state, options);
    const result = action === 'publish' ? await publishProject(positionals[0], api, state, options)
      : await authorized(api, state, action === 'list' ? '/games' : ['status', 'ticket'].includes(action)
        ? '/games/' + encodeURIComponent(positionals[0]) + (action === 'status' ? '/status' : '/play') : '/me', {}, options);
    if (action === 'ticket') console.log(JSON.stringify({ game: result.game, expiresAt: result.expiresAt, ticketAvailable: typeof result.url === 'string' }, null, 2));
    else console.log(JSON.stringify(result, null, 2));
  } finally {
    process.removeListener('SIGINT', cancel); process.removeListener('SIGTERM', cancel); unlock();
  }
}
main().catch(error => { console.error(error.name === 'AbortError' ? 'Toymix: cancelled' : error.message); process.exitCode = 1; });
