import {FURNITURE_CATALOG,ROOM_FURNITURE} from '../content/furniture.js';
import {mountFurnitureEditor} from '../legacy/furniture-editor.js';
import {mountDecorPlanner} from './decor-planner.js';
import {DECOR_RULES,DECOR_PALETTES,DECOR_PRESETS,initializeDecor,decorDayIncome} from './decor-state.js';
export {initializeDecor,decorBonuses,placeDecor,recycleDecor,storeDecor,rotateDecor,colorDecor,undoDecor,decorPresetQuote,applyDecorPreset,decorSceneBindings,moveDecor,createDecorDraft,commitDecorDraft} from './decor-state.js';
export const legacyDecorScreen=mountFurnitureEditor;
export const MOD_decor={data:{rules:DECOR_RULES,catalog:FURNITURE_CATALOG,sizes:ROOM_FURNITURE,palettes:DECOR_PALETTES,presets:DECOR_PRESETS},state(G){return initializeDecor(G);},screen:mountDecorPlanner,hooks:{onDayEnd:decorDayIncome}};
