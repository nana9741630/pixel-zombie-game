import {MOD_decor} from './decor.js';
import {MOD_cook} from './cook.js';
import {MOD_quest} from './quest.js';
import {MOD_farm} from './farm.js';
import {MOD_romance} from './romance.js';
import {MOD_rv_scene} from './rv-scene.js';
import {MOD_bag} from './bag.js';
import {MOD_map} from './map.js';
// New gameplay modules are registered here; core/ remains generic and unchanged.
import {legacyCoreModule} from '../src/unified-core.js';
import {MOD_diary} from './diary.js';
import {MOD_market} from './market.js';
import {MOD_gacha} from './gacha.js';
import {MOD_night} from './night.js';
import {MOD_build} from './build.js';
export const GAME_MODULES=[['legacyLife',legacyCoreModule],['diary',MOD_diary],['market',MOD_market],['gacha',MOD_gacha],['night',MOD_night],['build',MOD_build],['rvScene',MOD_rv_scene],['bag',MOD_bag],['map',MOD_map],['cook',MOD_cook],['quest',MOD_quest],['farm',MOD_farm],['romance',MOD_romance],['decorModule',MOD_decor]];
