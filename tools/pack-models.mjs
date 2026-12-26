// Step 1: tidies the Blender exports and keeps them, in full detail, in art/models/.
// Step 2 is split-models.mjs, which makes the small files for the game.
//   node tools/pack-models.mjs <folder with .glb files>
import { readdirSync, statSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, meshopt, prune, weld } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const folder = process.argv[2] ?? '.art';
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });

for (const file of readdirSync(folder).filter((f) => f.endsWith('.glb'))) {
  const doc = await io.read(`${folder}/${file}`);
  await doc.transform(
    dedup(),
    weld(),
    prune({ keepAttributes: true }),
    // Dark hair needs fine colour steps, so colours keep 16 bits.
    meshopt({
      encoder: MeshoptEncoder,
      level: 'medium',
      quantizeColor: 16,
      quantizePosition: 13,
      quantizeNormal: 8,
    }),
  );
  await io.write(`art/models/${file}`, doc);
  console.log(file, `${(statSync(`art/models/${file}`).size / 1024) | 0} KB`);
}
