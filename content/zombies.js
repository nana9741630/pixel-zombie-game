// Stage 2: existing content moved without changing values or wording.
export const REBIRTH_ENEMIES=Object.freeze({walk:{name:'普通',color:'#a5bc8c',hp:1,speed:1,damage:2},run:{name:'疾跑',color:'#d4ca79',hp:.8,speed:1.55,damage:2},jump:{name:'跳躍',color:'#b59ec8',hp:1.1,speed:1.05,damage:2},gas:{name:'沼氣',color:'#83b9ab',hp:1.2,speed:.85,damage:3},fire:{name:'噴火',color:'#df9d77',hp:1.3,speed:.85,damage:4}});
export const REBIRTH_DEFENSE_RULES=Object.freeze({
  "lanes": 3,
  "base": 12,
  "wallPerLevel": 3,
  "workPerLevel": 1,
  "hp": 16,
  "hpDaily": 1.5,
  "hpGrowthMax": 8,
  "enemyCount": 9,
  "countGrowthMax": 9,
  "countDayDivisor": 2,
  "countGrowth": 3,
  "hordeDay": 7,
  "hordeExtra": 3,
  "spawnInterval": 8,
  "spawnLaneSpacing": 1,
  "baseDps": 1.2,
  "firstTravelSeconds": 24,
  "travelSeconds": 22,
  "finishX": 0.08,
  "jumpAt": 0.55,
  "jumpDistance": 0.16,
  "timeout": 105,
  "supportDamage": 6,
  "nightMinute": 1080,
  "settlementMinutes": 60,
  "morningWood": 6,
  "morningTickets": 1,
  "morningGold": 20,
  "firstWeekDay": 7,
  "spawnRules": [
    {
      "kind": "fire",
      "day": 7,
      "modulus": 7,
      "remainder": 3
    },
    {
      "kind": "gas",
      "day": 5,
      "modulus": 5,
      "remainder": 0
    },
    {
      "kind": "jump",
      "day": 4,
      "modulus": 4,
      "remainder": 1
    },
    {
      "kind": "run",
      "day": 3,
      "modulus": 3,
      "remainder": 2
    }
  ],
  "defaultKind": "walk"
});
export const ROAD_ENCOUNTER=Object.freeze({
  "hp": 45,
  "requiredHp": 35,
  "legacyEnergy": 15,
  "minutes": 30,
  "attack": 16,
  "guard": 9,
  "guardWeaponDivisor": 2,
  "guardDamage": 5,
  "attackDamage": 10,
  "rescueHp": 25,
  "reward": {
    "gold": 35,
    "wood": 6,
    "carrots": 2
  },
  "startLine": "感染者注意到你了。握緊手中的武器。"
});
