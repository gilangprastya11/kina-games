// Addresses of the game's own files. The version changes when any of them does,
// so browsers and Cloudflare can keep every file without ever showing an old one.
export const fileUrl = (path) => `./${path}?v=${import.meta.env.VITE_FILES ?? 'dev'}`;
