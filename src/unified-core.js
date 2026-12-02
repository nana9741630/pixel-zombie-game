import {resetRebirthLifecycle,hasRebirthLifecycle,initializeRebirth} from '../mods/state.js';
import {LEGACY_LIFE_RULES,SURVIVAL_RULES} from '../content/items.js';
// Stage-one adapter: existing features and relationship fields stay in place.
export const legacyCoreModule={
 data:LEGACY_LIFE_RULES,state(G){resetRebirthLifecycle(G);if(G.rebirth)initializeRebirth(G);return {campaignOffset:null};},screen(){},
 hooks:{
  onDayEnd(G){
   if(G.survival){G.survival.satiety=Math.max(0,G.survival.satiety-LEGACY_LIFE_RULES.dailySatiety);G.survival.hydration=Math.max(0,G.survival.hydration-LEGACY_LIFE_RULES.dailyHydration);}
   const c=G.rebirth;if(!c?.active)return;
   G.legacyLife.campaignOffset??=G.day-c.day;
   if(!hasRebirthLifecycle(G,'build'))G.gold+=(c.buildings?.farm||0)*legacyCoreModule.data.farmIncome;
   if(!hasRebirthLifecycle(G,'diary')&&c.dog==='ghost')c.wish=Math.min(LEGACY_LIFE_RULES.ghostWishMax,(c.wish||0)+LEGACY_LIFE_RULES.ghostWishGain);
  },
  onDayStart(G){
   if(G.core.lastEndedDay!==G.day-1)return;if(G.survival)G.survival.minute=SURVIVAL_RULES.startMinute;const c=G.rebirth;if(!c||hasRebirthLifecycle(G,'night'))return;
   c.day=G.day;if(!c.active)return;
   c.daily={worldDay:G.day,read:false,actions:0,reviewed:false,prepared:false,won:false};c.battle=null;
  }
 }
};

// Observe committed legacy mutations without changing inventory or romance rules.
export function legacyCoreObservation(G){
 const items={};for(const place of ['backpack','warehouse','pending']){const box=G.inventory?.[place];for(const container of [box,...(box?.bags||[])])for(const [id,n]of Object.entries(container?.items||{}))items[id]=(items[id]||0)+n;}
 return {onItem:items,onBond:Object.fromEntries(Object.entries(G.npcProgress||{}).map(([id,p])=>[id,Number(p?.affection)||0]))};
}
