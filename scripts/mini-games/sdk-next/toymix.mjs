#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';
import { apiOrigin, authorized, creatorClient, deviceLogin, privateState, projectState, publishProject, pullProject } from './publish.mjs';

const version = JSON.parse(readFileSync(new URL('./version.json', import.meta.url), 'utf8'));
const usage = `Toymix SDK ${version.version} (package profile 2.0; host ${version.host})
  init <blank|example|project-path> <new-directory> [--sdk 2.0]
  inspect <project> | check <project> | pack <project> <new.pack>
  preview <project> <new.html> [--language en]
  export <project> <new.toymix.json>
  poster <project> <new.jpg>   save the poster that publish uploads
    Put your own upright picture in the project as poster.jpg or poster.png. Without one, publish draws a default poster.
  godot-guide <godot-project>  add the question mark and the pages of guide.json to a project of the Godot editor
  api [symbol] | samples | types <new.d.ts>
  whoami | login | logout | toys
    Run whoami first. It uses the saved login and asks for approval only without a valid one. login always asks for a new approval.
    When it prints a link and a code, stop and give both to the person at once. Leave the command running.
    toys lists your own works. list does the same in the earlier output format.
  publish <project> [--allow-remix | --no-remix] [--toy u-ID] [--overwrite] [--no-open]
    A new project is public, and the result has its official link. An update keeps the work, who can play it and its Remix choice.
    Every upload includes the poster. A new poster.jpg alone also makes a new version.
    Remix lets other people make their own copy from your source, with credit. It is off until you allow it.
    A game from the Godot editor is a folder with game.pck and toymix.json (SDK 2.3). Read GODOT.md. It has no Remix.
  status <project | u-ID>   what is only here, what is published, and what changed on the phone
  pull <u-ID> <new-directory>   the current source of your own work, including changes made on the phone
  ticket <u-ID>
--game u-ID is the earlier name of --toy u-ID and still works. A result names the work as toy, and as game for earlier scripts.
Creator commands accept --api-origin <https-origin> for an isolated deployment.
Read QUICKSTART.md. No private repository or installed Skill is required.`;

async function main() {
  const argv = process.argv.slice(2), [action, ...rest] = argv;
  if (!action || ['help', '--help', '-h'].includes(action)) return console.log(usage);
  if (['version', '--version', '-v'].includes(action)) return console.log(JSON.stringify(version));
  if (['init', 'inspect', 'pack', 'preview', 'export', 'poster', 'godot-guide', 'api', 'samples', 'types', 'check', 'find'].includes(action)) {
    const tool = ['api', 'samples', 'types', 'check', 'find'].includes(action) ? 'author.mjs' : 'cli.mjs';
    if (action === 'init' && rest[0] === 'example') rest[0] = fileURLToPath(new URL('../../../mini-games/examples-next/foxfire-grove', import.meta.url));
    const child = spawnSync(process.execPath, [fileURLToPath(new URL(tool, import.meta.url)), action, ...rest], { stdio: 'inherit' });
    if (child.error) throw Error('Could not start the Toymix author command');
    process.exitCode = child.status ?? 1;
    return;
  }
  const { positionals, values } = parseArgs({ args: rest, allowPositionals: true, options: { 'api-origin': { type: 'string' }, 'no-open': { type: 'boolean' }, toy: { type: 'string' }, game: { type: 'string' },
    'allow-remix': { type: 'boolean' }, 'no-remix': { type: 'boolean' }, overwrite: { type: 'boolean' } } });
  const operands = { login: 0, whoami: 0, logout: 0, toys: 0, list: 0, publish: 1, status: 1, ticket: 1, pull: 2 };
  if (!Object.hasOwn(operands, action) || positionals.length !== operands[action] || (values['allow-remix'] && values['no-remix']) ||
      ((values.toy || values.game || values['allow-remix'] || values['no-remix'] || values.overwrite) && action !== 'publish')) throw Error(usage);
  const api = creatorClient({ origin: apiOrigin(values['api-origin']) }), state = privateState(api.origin);
  const unlock = state.lock(), controller = new AbortController();
  const cancel = () => controller.abort();
  process.once('SIGINT', cancel); process.once('SIGTERM', cancel);
  const options = { open: !values['no-open'], signal: controller.signal, toy: values.toy, game: values.game,
    remix: values['allow-remix'] ? true : values['no-remix'] ? false : undefined, overwrite: values.overwrite };
  try {
    if (action === 'logout') {
      const saved = state.read('credentials');
      if (saved?.refresh_token) await api.request('/oauth/revoke', { form: { token: saved.refresh_token }, signal: controller.signal });
      state.remove('credentials'); console.log('Toymix authorization revoked.'); return;
    }
    if (action === 'login') await deviceLogin(api, state, options);
    const result = action === 'publish' ? await publishProject(positionals[0], api, state, options)
      : action === 'pull' ? await pullProject(positionals[0], positionals[1], api, state, options)
      : action === 'status' && !/^u-[0-9a-f]{20}$/.test(positionals[0]) ? await projectState(positionals[0], api, state, options)
      : await authorized(api, state, ['toys', 'list'].includes(action) ? '/games' : ['status', 'ticket'].includes(action)
        ? '/games/' + encodeURIComponent(positionals[0]) + (action === 'status' ? '/status' : '/play') : '/me', {}, options);
    const shown = action === 'ticket' ? { game: result.game, expiresAt: result.expiresAt, ticketAvailable: typeof result.url === 'string' } : result;
    const { games, ...others } = shown;
    console.log(JSON.stringify(action === 'toys' ? { toys: games, ...others } : shown.game ? { toy: shown.game, ...shown } : shown, null, 2));
  } finally {
    process.removeListener('SIGINT', cancel); process.removeListener('SIGTERM', cancel); unlock();
  }
}
main().catch(error => { console.error(error.name === 'AbortError' ? 'Toymix: cancelled' : error.message); process.exitCode = 1; });
