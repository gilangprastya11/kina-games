// Parent settings, remembered on this device.
const KEY = 'kina-settings';
const defaults = { music: true, voice: true, minutes: 0 };

export const settings = { ...defaults, ...load() };

function load() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) ?? {};
  } catch {
    return {};
  }
}

export function saveSettings(change) {
  Object.assign(settings, change);
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    // Private browsing: the setting still works until the page closes.
  }
}
