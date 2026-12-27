// Listens at the loudspeaker of a page: not what was asked for, but what is heard.

/** Runs in the page before the game. Then `window.loudness()` gives decibels. */
export function ear() {
  const connect = AudioNode.prototype.connect;
  let meter;
  AudioNode.prototype.connect = function (to, ...rest) {
    if (to instanceof AudioDestinationNode && !meter) {
      meter = new AnalyserNode(this.context, { fftSize: 32768 });
      connect.call(this, meter);
    }
    return connect.call(this, to, ...rest);
  };
  window.loudness = () => {
    if (!meter) return -100;
    const wave = new Float32Array(meter.fftSize);
    meter.getFloatTimeDomainData(wave);
    return 10 * Math.log10(wave.reduce((sum, x) => sum + x * x, 0) / wave.length + 1e-10);
  };
}

/** The usual loudness over some seconds: music has loud and soft moments. */
export async function listen(page, seconds = 4) {
  const heard = [];
  for (let i = 0; i < seconds * 2; i++) {
    await page.waitForTimeout(500);
    heard.push(await page.evaluate(() => window.loudness()));
  }
  return heard.sort((a, b) => a - b)[Math.floor(heard.length / 2)];
}
