import { initCountdown } from './countdown.js';
import { initAppearance } from './appearance.js';
import { initLandscape } from './landscape.js';
import { initDiscord } from './discord.js';
import { initMusic } from './music.js';
import { initVisitors } from './visitors.js';
import { initAmbient } from './ambient.js';
import { initSecret, initTilt, initIdle, initClockAndNavigation } from './interactions.js';

// Keep the original initialization order; returning-visitor detection runs before registration.
initCountdown();
initSecret();
initAppearance();
initLandscape();
initDiscord();
initMusic();
initVisitors();
initTilt();
initAmbient();
initIdle();
initClockAndNavigation();
