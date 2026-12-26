// The round curtain between two screens.
const CLOSING = 380; // milliseconds, as in styles/game.css
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

export class Curtain {
  constructor(element) {
    this.element = element;
    this.busy = false;
  }

  /** Close, wait until everything is `ready`, change the scene, open. */
  async between(ready, change) {
    if (this.busy) return;
    this.busy = true;
    this.element.className = 'closed';
    try {
      await Promise.all([wait(CLOSING), ready]);
      await change();
      await new Promise((done) => requestAnimationFrame(done));
    } catch (e) {
      // Usually no internet: the curtain opens on the old screen, and she can try again.
      console.warn(e);
    } finally {
      this.element.className = '';
      this.busy = false;
    }
  }
}
