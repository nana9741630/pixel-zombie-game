// New gameplay modules are registered here; core/ remains generic and unchanged.
import {legacyCoreModule} from '../src/unified-core.js';
import {MOD_diary} from './diary.js';
import {MOD_market} from './market.js';
import {MOD_gacha} from './gacha.js';
import {MOD_night} from './night.js';
import {MOD_build} from './build.js';
export const GAME_MODULES=[['legacyLife',legacyCoreModule],['diary',MOD_diary],['market',MOD_market],['gacha',MOD_gacha],['night',MOD_night],['build',MOD_build]];
