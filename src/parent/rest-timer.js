// Optional play limit. When the time is up the toys go to sleep, and only
// a grown-up can wake them.
import { settings } from '../core/settings.js';
import { say } from '../core/voice.js';
import { playAmbience } from '../core/ambience.js';
import { stopMusic } from '../core/music.js';
import { holdButton } from './hold-button.js';

const SINCE = 'kina-playing-since';

export class RestTimer {
  constructor(overlay, backToMenu) {
    this.overlay = overlay;
    this.backToMenu = backToMenu;
    this.started = Number(sessionStorage.getItem(SINCE)) || 0;
    sessionStorage.removeItem(SINCE);
    this.sleeping = false;
    setInterval(() => this.check(), 1000);
  }

  start() {
    this.started ||= Date.now();
  }

  /** The time goes on when the page opens again for a new version. */
  remember() {
    if (this.started) sessionStorage.setItem(SINCE, this.started);
  }

  check() {
    if (!settings.minutes || !this.started || this.sleeping) return;
    if (Date.now() - this.started > settings.minutes * 60000) this.sleep();
  }

  sleep() {
    this.sleeping = true;
    stopMusic();
    playAmbience(null);
    say('Mainannya mau tidur dulu. Dadah Kina!');
    const screen = document.createElement('div');
    screen.className = 'rest';
    const moon = document.createElement('div');
    moon.className = 'moon';
    const text = document.createElement('p');
    text.textContent = 'Mainannya mau tidur dulu. Dadah, Kina!';
    const wake = holdButton('Orang tua: tahan untuk main lagi', () => {
      screen.remove();
      this.started = 0;
      this.sleeping = false;
      this.backToMenu();
    });
    screen.append(moon, text, wake);
    this.overlay.append(screen);
  }
}
