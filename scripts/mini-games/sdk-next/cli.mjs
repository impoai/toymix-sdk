import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { compile, openProject, createProject, exportProject } from './project.mjs';
import { renderPreview } from './preview.mjs';
import { resolveSDK, declarations } from './resolve.mjs';
const usage = 'Toymix SDK-next\n  init <blank|project> <new-directory> [--sdk 1.3|1.4|1.5|2.0]\n  inspect <project>\n  pack <project> <new.pack>\n  export <project> <new.toymix.json>\n  preview <project> <new.html> [--language en]\n  api [--sdk 1.3|1.4|1.5|2.0] [--types]\nProjects use a directory or exported .toymix.json. Outputs never overwrite files.';
function main() {
  const { positionals: [action,...args], values } = parseArgs({ allowPositionals:true, options: {
    sdk:{type:'string'}, language:{type:'string'}, types:{type:'boolean'}, help:{type:'boolean',short:'h'},
  } });
  const print = (value) => console.log(typeof value === 'string' ? value : JSON.stringify(value,null,2));
  if (!action || values.help) return print(usage);
  assert(!values.sdk || ['init','api'].includes(action), '--sdk is for init/api');
  assert(!values.language || action === 'preview', '--language is for preview');
  assert(!values.types || action === 'api', '--types is for api');
  if (action === 'api' && !args.length) return print(values.types ? declarations(values.sdk ?? '2.0') : resolveSDK(values.sdk ?? '2.0').modules);
  if (action === 'init' && args.length === 2) return print(createProject(args[0],args[1],values.sdk));
  assert((action === 'inspect' && args.length === 1) || (['pack','export','preview'].includes(action) && args.length === 2), usage);
  const input = openProject(args[0]), built = compile(input);
  if (action === 'inspect') return print(built.summary);
  const extension = {pack:'.pack',export:'.toymix.json',preview:'.html'}[action];
  assert(args[1].endsWith(extension), 'Output must end in ' + extension);
  const body = action === 'pack' ? built.game.data : action === 'export' ? exportProject(input) : renderPreview(built,input.copy,values.language);
  writeFileSync(args[1],body,{flag:'wx',mode:0o600});
  print({...built.summary,output:resolve(args[1]),outputBytes:Buffer.byteLength(body)});
}
try { main(); } catch (error) { console.error(error.message); process.exitCode=1; }
