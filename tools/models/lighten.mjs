// Takes away triangles that nobody can see. It keeps the shading and the
// colours in mind: a flat coin stays flat, and a pink edge does not run out.
import { compactPrimitive } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';

const SHADING = 0.6; // how much a change of the normal counts, compared with the shape
const COLOUR = 1;

/** `keep`: the wanted part of the triangles. `change`: the most the look may change; it wins. */
export const lighten = (keep, change) => (doc) => {
  for (const mesh of doc.getRoot().listMeshes()) {
    for (const primitive of mesh.listPrimitives()) lightenPiece(primitive, keep, change);
  }
};

function lightenPiece(primitive, keep, change) {
  const indices = primitive.getIndices();
  const shape = floats(primitive.getAttribute('POSITION'));
  const { values, size, weights } = look(primitive);
  const wanted = Math.floor((indices.getCount() * keep) / 3) * 3;
  const [fewer] = MeshoptSimplifier.simplifyWithAttributes(
    new Uint32Array(indices.getArray()),
    shape,
    3,
    values,
    size,
    weights,
    null,
    wanted,
    change,
  );
  primitive.setIndices(indices.clone().setArray(fewer));
  compactPrimitive(primitive);
}

/** Normal and colour of every corner in one list. */
function look(primitive) {
  const normal = primitive.getAttribute('NORMAL');
  const colour = primitive.getAttribute('COLOR_0');
  const size = colour ? 6 : 3;
  const count = normal.getCount();
  const values = new Float32Array(count * size);
  const element = [];
  for (let i = 0; i < count; i++) {
    values.set(normal.getElement(i, element).slice(0, 3), i * size);
    if (colour) values.set(colour.getElement(i, element).slice(0, 3), i * size + 3);
  }
  const weights = [SHADING, SHADING, SHADING, COLOUR, COLOUR, COLOUR].slice(0, size);
  return { values, size, weights };
}

function floats(attribute) {
  const list = new Float32Array(attribute.getCount() * 3);
  const element = [];
  for (let i = 0; i < attribute.getCount(); i++) list.set(attribute.getElement(i, element), i * 3);
  return list;
}
