// Step 2: makes the small model files for the game out of art/models/.
//   node tools/split-models.mjs
// People and animals stay whole. Props and food become one file per thing, so a
// game only downloads what it uses. The files are called .bin because Cloudflare
// then keeps a copy close to the player; inside they are normal .glb files.
import { mkdirSync, readdirSync } from 'node:fs';
import { Logger, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { cloneDocument, dequantize, meshopt, prune, weld } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import { writeFile } from 'node:fs/promises';
import { lighten } from './models/lighten.mjs';

const SOURCE = 'art/models';
const OUT = 'public/models';
const DETAIL = 0.35; // how many of the triangles to keep
const MOST_CHANGE = 0.01; // in shape, shading and colour
const MANY_THINGS = { garden: 'props', toys: 'props', fun: 'props', discover: 'props', food: 'food' };

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });

/** Pieces of one thing share the first word: melon_rind and melon_flesh. Hats are separate things. */
const thing = (name) => (name.startsWith('hat_') ? name : name.split('_')[0]);

async function save(doc, file) {
  await doc.transform(
    dequantize(),
    weld(),
    lighten(DETAIL, MOST_CHANGE),
    prune({ keepAttributes: true }),
    // Dark hair needs fine colour steps, so colours keep 12 bits instead of 8.
    meshopt({
      encoder: MeshoptEncoder,
      level: 'medium',
      quantizeColor: 12,
      quantizePosition: 13,
      quantizeNormal: 8,
    }),
  );
  const bytes = await io.writeBinary(doc);
  await writeFile(`${OUT}/${file}.bin`, bytes);
  console.log(file.padEnd(20), `${(bytes.length / 1024) | 0} KB`);
}

async function splitUp(doc, folder) {
  const nodes = (d) => d.getRoot().listScenes()[0].listChildren();
  for (const name of new Set(nodes(doc).map((n) => thing(n.getName())))) {
    const one = cloneDocument(doc);
    for (const node of nodes(one)) if (thing(node.getName()) !== name) node.dispose();
    await one.transform(prune({ keepAttributes: true }));
    await save(one, `${folder}/${name}`);
  }
}

for (const folder of ['', '/props', '/food']) mkdirSync(OUT + folder, { recursive: true });
for (const file of readdirSync(SOURCE)) {
  const name = file.replace('.glb', '');
  const doc = await io.read(`${SOURCE}/${file}`);
  doc.setLogger(new Logger(Logger.Verbosity.WARN));
  if (MANY_THINGS[name]) await splitUp(doc, MANY_THINGS[name]);
  else await save(doc, name);
}
