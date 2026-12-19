import { initAppearance } from './appearance.js?v=20261216-4';
import { initLandscape } from './landscape.js?v=20261218-3';
import { initDiscord } from './discord.js';
import { initVisitors } from './visitors.js';
import { initAmbient } from './ambient.js?v=20261218-3';
import { initSongs } from './songs.js?v=YvcZN4QToXQ';
import { initQuote, initTilt, initIdle, initClockAndNavigation } from './interactions.js?v=20261218-3';

initSongs();
initQuote();
initAppearance();
const advanceWater=initLandscape();
initDiscord();
initVisitors();
initTilt();
initAmbient(advanceWater);
initIdle();
initClockAndNavigation();
