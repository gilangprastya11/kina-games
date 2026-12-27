// Moves between the menu and the games.
import { playAmbience } from '../core/ambience.js';
import { playHomeSong, playMusic, stopMusic } from '../core/music.js';
import { Play } from '../core/play.js';
import { sfx } from '../core/sfx.js';
import { hush, say } from '../core/voice.js';
import { loadModels } from '../kit/models.js';
import { family, FAMILY_FILES, hill } from '../menu/scene.js';
import { loadGame, loadVisitors } from './loading.js';

export class Screens {
  /** `tools` are the shared stage, input, fx and hintHand. */
  constructor({ tools, menu, home, curtain, onPlay }) {
    Object.assign(this, { tools, menu, home, curtain, onPlay });
    this.play = null; // the running game
    this.menuPlay = null; // the family on the hill
    home.addEventListener('click', () => {
      sfx.pop(0.8);
      this.toMenu();
    });
  }

  toGame(game) {
    sfx.pop();
    this.onPlay?.();
    return this.curtain.between(loadGame(game), () => this.startGame(game));
  }

  toMenu() {
    return this.curtain.between(null, () => this.startMenu());
  }

  get onMenu() {
    return !!this.menuPlay && !this.curtain.busy;
  }

  /** Close the curtain and open the page again, for a new version. */
  openAgain() {
    return this.curtain.between(null, () => {
      location.reload();
      return new Promise(() => {}); // The curtain stays closed until then.
    });
  }

  async startGame(game) {
    await loadGame(game);
    this.leave();
    const { stage } = this.tools;
    if (game.place) await stage.world.show(game.place);
    else stage.world.hide();
    this.menu.hide();
    this.home.hidden = false;
    const play = new Play(this.tools);
    this.play = play;
    play.visitors = loadVisitors(game);
    play.background(...game.sky);
    game.start(play);
    stage.render();
    if (game.tune !== null) playMusic(game.tune ?? 'twinkle');
    playAmbience(game.place);
    setTimeout(() => this.play === play && say(game.say ?? game.title), 350);
  }

  async startMenu() {
    this.leave();
    this.home.hidden = true;
    this.menu.show();
    playAmbience('meadow');
    playHomeSong();
    const play = new Play(this.tools);
    this.menuPlay = play;
    await this.tools.stage.world.show('meadow');
    const stillHere = () => this.menuPlay === play;
    if (!stillHere()) return;
    hill(play);
    this.familyIsHere = loadModels(FAMILY_FILES)
      .then(() => stillHere() && family(play))
      .catch(() => {}); // Without internet the hill stays empty.
  }

  leave() {
    hush();
    stopMusic();
    this.play?.dispose();
    this.menuPlay?.dispose();
    this.play = this.menuPlay = null;
  }

  update(dt) {
    (this.play ?? this.menuPlay)?.update(dt);
  }
}
