// Starts the installed Chrome for the browser checks.
import { chromium } from 'playwright-core';

export const launch = (extra = []) =>
  chromium.launch({
    channel: 'chrome',
    args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', ...extra],
  });
