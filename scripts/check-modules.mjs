import {GAME_MODULES} from '../mods/registry.js';
import {validateModule} from '../core/hooks.js';
import {registeredModuleFiles} from './module-files.mjs';
const names=new Set();for(const [id,module]of GAME_MODULES){if(names.has(id))throw new Error('模組重複：'+id);validateModule(module);names.add(id);}
console.log('模組契約檢查通過：'+[...names].join('、')+'；'+registeredModuleFiles().length+' 個模組來源檔。');
