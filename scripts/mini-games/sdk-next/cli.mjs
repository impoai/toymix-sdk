import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { compile, openWork, createProject, exportProject, isGodotProject } from './project.mjs';
import { readPoster } from './poster.mjs';
import { defaultPoster } from './poster-art.mjs';
import { renderPreview } from './preview.mjs';
import { resolveSDK, declarations } from './resolve.mjs';
import { inspectGuide } from './guide-check.mjs';
import { drawGodotGuide } from './guide-godot.mjs';
const tells = /\bexports\.(?:goal|stages)\b|\bexperimental(?:\?)?\.progress\b/;
const missing = 'Without pages the ? shows only the text rules of player.json. Without player.json there is no ? at all. Draw this toy: see "The pages behind the question mark" in CREATING.md.';
function pages({ id, files }) {
  const text = files['guide.json'], guide = text && JSON.parse(text);
  if (!Array.isArray(guide?.steps)) return { steps: 0, next: missing };
  return { steps: guide.steps.length, remarks: inspectGuide(id, text) };
}
const usage = 'Toymix SDK-next\n  init <blank|project> <new-directory> [--sdk 1.3|1.4|1.5|2.0]\n  inspect <project>\n  pack <project> <new.pack>\n  export <project> <new.toymix.json>\n  preview <project> <new.html> [--language en]\n  poster <project> <new.jpg|new.png>\n  godot-guide <godot-project>\n  api [--sdk 1.3|1.4|1.5|2.0] [--types]\nProjects use a directory or exported .toymix.json. Outputs never overwrite files, except that godot-guide writes its own folder toymix/ again.';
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
  if (action === 'godot-guide' && args.length === 1) return print({ ...drawGodotGuide(basename(resolve(args[0])), resolve(args[0])), output: resolve(args[0], 'toymix') });
  assert((action === 'inspect' && args.length === 1) || (['pack','export','preview','poster'].includes(action) && args.length === 2), usage);
  const { project: input, poster } = openWork(args[0]), built = compile(input);
  if (action === 'inspect') return print({ ...built.summary, poster: poster ? { file: poster.file ?? null, width: poster.width, height: poster.height, bytes: poster.bytes.length }
    : { file: null, next: 'Publishing draws a default poster from the title and the colors. Add your own picture of the toy as poster.jpg, 720 x 1280.' },
    ...(!isGodotProject(input) && { guide: pages(input) }),
    ...(!isGodotProject(input) && { progress: Object.entries(input.files).some(([name, body]) => name.endsWith('.js') && tells.test(body)) ? { told: true }
      : { told: false, next: 'This toy does not tell Toymix about levels or wins. If it has them, see "Levels and wins" in CREATING.md. A toy with only a score, or for free play, needs nothing.' } }) });
  if (action === 'poster') {
    const picture = poster ?? readPoster(defaultPoster(input), 'The default poster'), ending = picture.type === 'image/png' ? '.png' : '.jpg';
    assert(args[1].endsWith(ending), 'Output must end in ' + ending);
    writeFileSync(args[1], picture.bytes, { flag: 'wx', mode: 0o600 });
    return print({ generated: !poster, width: picture.width, height: picture.height, bytes: picture.bytes.length, output: resolve(args[1]) });
  }
  const extension = {pack:'.pack',export:'.toymix.json',preview:'.html'}[action];
  assert(args[1].endsWith(extension), 'Output must end in ' + extension);
  if (action === 'preview' && isGodotProject(input)) throw Error('Play a Godot toy in the Godot editor. The preview page has no Godot engine');
  const body = action === 'pack' ? built.game.data : action === 'export' ? exportProject(input, poster) : renderPreview(built,input.copy,values.language);
  writeFileSync(args[1],body,{flag:'wx',mode:0o600});
  print({...built.summary,output:resolve(args[1]),outputBytes:Buffer.byteLength(body)});
}
try { main(); } catch (error) { console.error(error.message); process.exitCode=1; }
