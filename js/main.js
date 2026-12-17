import { initAppearance } from './appearance.js?v=20261216-4';
import { initLandscape } from './landscape.js?v=20261217-3';
import { initDiscord } from './discord.js';
import { initVisitors } from './visitors.js';
import { initAmbient } from './ambient.js?v=20261217-3';
import { initEntry } from './entry.js?v=20261217-3';
import { initQuote, initTilt, initIdle, initClockAndNavigation } from './interactions.js?v=20261216-4';

// Read the returning-visitor flag before registration.
initEntry();
initQuote();
initAppearance();
const advanceWater=initLandscape();
initDiscord();
initVisitors();
initTilt();
initAmbient(advanceWater);
initIdle();
initClockAndNavigation();
