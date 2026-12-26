// Lets the browser download what the menu needs right away, together with the
// code instead of after it. That saves a trip to the server.
const MODELS = ['kina', 'mamah', 'ayah', 'props/hat_ember'];
const PICTURES = ['worlds/meadow.webp'];

export const earlyDownloads = (version) => ({
  name: 'early-downloads',
  apply: 'build',
  transformIndexHtml: () => [
    ...PICTURES.map((file) => preload(`./${file}?v=${version}`, 'image')),
    ...MODELS.map((file) => preload(`./models/${file}.bin?v=${version}`, 'fetch')),
  ],
});

const preload = (href, as) => ({
  tag: 'link',
  attrs: { rel: 'preload', href, as, crossorigin: 'anonymous' },
  injectTo: 'head',
});
