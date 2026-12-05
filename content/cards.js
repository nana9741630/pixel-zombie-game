// Stage 2: existing content moved without changing values or wording.
export const REBIRTH_CARDS=([
 {id:'police',name:'警察',role:'前排',rarity:'主線',power:2.6,skill:'掩護：本路敵人減速',symbol:'🛡'},
 {id:'chef',name:'廚師',role:'支援',rarity:'主線',power:.8,skill:'暖餐：每六秒修復基地',symbol:'♨'},
 {id:'engineer',name:'工程師',role:'範圍',rarity:'主線',power:2,skill:'機關：本路追加範圍傷害',symbol:'⚙'},
 {id:'scout',name:'斥候',role:'速攻',rarity:'普通',power:1.6,weight:35,symbol:'➶'},
 {id:'guard',name:'守衛',role:'前排',rarity:'普通',power:1.7,weight:35,symbol:'◈'},
 {id:'medic',name:'醫護',role:'支援',rarity:'稀有',power:1.6,weight:12.5,symbol:'✚'},
 {id:'mechanic',name:'修理師',role:'範圍',rarity:'稀有',power:2.4,weight:12.5,symbol:'⚒'},
 {id:'ranger',name:'巡林者',role:'遠程',rarity:'特別',power:3.1,weight:2.5,symbol:'✦'},
 {id:'artisan',name:'製械師',role:'範圍',rarity:'特別',power:3.2,weight:2.5,symbol:'❖'}
]);
export const REBIRTH_CARD_RULES=({
  "main": [
    "police",
    "chef",
    "engineer"
  ],
  "rescueDays": [
    1,
    3,
    5
  ],
  "rescueMinute": 960,
  "rescueLevel": 1,
  "rescueShards": 0,
  "legacyDailyLimit": 2,
  "drawCost": 50,
  "drawTotal": 100,
  "pityAt": 9,
  "pityStart": 70,
  "pityScale": 0.3,
  "commonRarity": "普通",
  "maxLevel": 5,
  "levelCost": 25,
  "shardsPerUpgrade": 2,
  "levelPower": 0.18,
  "skillCooldown": 8,
  "dispatch": {
    "police": {
      "injuryDivisor": 2
    },
    "chef": {
      "energy": 3
    },
    "engineer": {
      "item": "wood",
      "quantity": 1
    }
  },
  "splash": [
    "engineer",
    "mechanic",
    "artisan"
  ],
  "splashPower": 0.35,
  "slow": [
    "police",
    "guard"
  ],
  "heal": [
    "chef",
    "medic"
  ],
  "passiveHeal": [
    "chef",
    "medic"
  ],
  "policeSpeed": 0.7,
  "laneSlowDuration": 4,
  "laneSlowSpeed": 0.4,
  "laneHeal": 2,
  "laneDamage": 8,
  "laneRange": 1,
  "healInterval": 6,
  "healAmount": 1,
  "rescueLines": {
    "police": "鄰居警察鬆了一口氣：「這下欠你一頓飯了。」",
    "chef": "廚師醒來，第一句話是：「我妹妹呢？」",
    "engineer": "工程師撐起身體：「我弟呢？」"
  }
});

// Chapter-one tutorial hand. These are always available, never drawn or collected.
export const CHAPTER_BATTLE_CARDS=[
 {id:'heavy',name:'重擊',symbol:'⚔',description:'直接造成傷害；不阻止敵人出手。'},
 {id:'guard',name:'格擋',symbol:'◇',description:'反擊並減輕本回合受到的傷害。'},
 {id:'interrupt',name:'打斷',symbol:'ϟ',description:'造成較少傷害；阻止本回合的蓄力攻擊。'}
];
export const CHAPTER_BATTLE_RULES={chargedMultiplier:2,interruptRatio:.5};
