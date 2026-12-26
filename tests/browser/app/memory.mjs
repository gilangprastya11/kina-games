// Opening every game again and again must not fill the tablet's memory.
import { ready, report, visit } from './visit.mjs';

// Shared toys are loaded once and kept, so the first rounds still grow.
// A leak would make every round grow.
const MOST_ROUNDS = 8;
const SAME = 3;

const openEveryGame = (page) =>
  page.evaluate(async () => {
    const wait = (ms) => new Promise((done) => setTimeout(done, ms));
    for (const id of window.kina.games) {
      await window.kina.open(id);
      await wait(130);
    }
    window.kina.menu();
    await wait(1200);
    const { geometries, textures } = window.kina.stage.renderer.info.memory;
    return { shapes: geometries, textures };
  });

export async function memory(url) {
  const { page } = await visit();
  await page.goto(url);
  await ready(page);

  const shapes = [];
  const textures = [];
  const level = (list) => list.length > 1 && list.at(-1) - list.at(-2) <= SAME;
  while (shapes.length < MOST_ROUNDS && !(level(shapes) && level(textures))) {
    const now = await openEveryGame(page);
    shapes.push(now.shapes);
    textures.push(now.textures);
  }
  report(
    level(shapes) && level(textures),
    `memory stops growing (shapes ${shapes.join(', ')}; textures ${textures.join(', ')})`,
  );
}
