// Switches to a new version of the game by itself. The service worker
// (public/sw.js) downloads it quietly; then the page opens again, but only on
// the menu and while nobody touches anything, so play is never interrupted.
const LOOK_EVERY = 15 * 60_000; // milliseconds
const QUIET = 4000; // this long without a touch
const TOUCHES = ['pointerdown', 'pointerup', 'scroll', 'keydown'];

export class Updates {
  /** `isFree()`: may the page open again now? `open()`: do it. */
  constructor({ isFree, open }) {
    Object.assign(this, { isFree, open });
    this.downloaded = false;
    this.touched = this.looked = Date.now();
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;

    const worker = navigator.serviceWorker;
    let hadVersion = !!worker.controller;
    worker.addEventListener('controllerchange', () => {
      // On the very first visit this page already is the newest version.
      this.downloaded ||= hadVersion;
      hadVersion = true;
    });
    for (const type of TOUCHES) {
      document.addEventListener(type, () => (this.touched = Date.now()), { capture: true, passive: true });
    }
  }

  /** Saves the whole game on the device. Call it last, because it reads every file. */
  async start() {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
    setInterval(() => this.check(), 1000);
    this.saved = await navigator.serviceWorker.register('./sw.js');
  }

  check() {
    if (!this.isFree()) return;
    if (this.downloaded) {
      if (Date.now() - this.touched < QUIET) return;
      this.downloaded = false;
      this.open();
    } else if (Date.now() - this.looked > LOOK_EVERY) {
      this.looked = Date.now();
      this.saved?.update().catch(() => {}); // No internet: look again later.
    }
  }
}
