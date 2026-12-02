// Stage 2: existing content moved without changing values or wording.
// Canonical gameplay data. items.json remains an unchanged legacy/tooling snapshot with artwork.
export const ITEM_CATALOG={
  "version": 1,
  "capacities": {
    "backpack": 24,
    "warehouse": 96
  },
  "starterKit": {
    "id": "rv-emergency-v1",
    "items": [
      {
        "id": "drinking_water",
        "quantity": 2
      },
      {
        "id": "bandage",
        "quantity": 2
      },
      {
        "id": "first_aid_kit",
        "quantity": 1
      },
      {
        "id": "rusty_knife",
        "quantity": 1
      },
      {
        "id": "fuel_canister",
        "quantity": 1
      }
    ]
  },
  "items": [
    {
      "id": "wood",
      "name": "木材",
      "category": "material",
      "glyph": "木",
      "stackLimit": 99,
      "description": "可用於製作家具與修繕的木料。",
      "iconFrame": 0
    },
    {
      "id": "scrap_metal",
      "name": "金屬廢料",
      "category": "material",
      "glyph": "鐵",
      "stackLimit": 99,
      "description": "留下的金屬零件，可作為製作與修繕材料。",
      "iconFrame": 1
    },
    {
      "id": "cloth",
      "name": "布料",
      "category": "material",
      "glyph": "布",
      "stackLimit": 50,
      "description": "乾淨的布料，可供製作與修補使用。",
      "iconFrame": 2
    },
    {
      "id": "carrot",
      "name": "蘿蔔",
      "category": "ingredient",
      "glyph": "蔬",
      "stackLimit": 30,
      "description": "烹煮蔬菜湯的食材。兩根蘿蔔可以煮一鍋湯。",
      "iconFrame": 3
    },
    {
      "id": "herbs",
      "name": "藥草",
      "category": "ingredient",
      "glyph": "草",
      "stackLimit": 30,
      "description": "可供調配與製作使用的藥草。",
      "iconFrame": 4
    },
    {
      "id": "vegetable_soup",
      "name": "蔬菜熱湯",
      "category": "food",
      "glyph": "湯",
      "stackLimit": 10,
      "description": "溫暖的蔬菜湯，也能用於送禮與共餐。",
      "effects": {
        "hp": 35,
        "energy": 25,
        "satiety": 25,
        "hydration": 15
      },
      "iconFrame": 5
    },
    {
      "id": "canned_food",
      "name": "罐頭食品",
      "category": "food",
      "glyph": "糧",
      "stackLimit": 10,
      "description": "方便攜帶的補給食品。",
      "effects": {
        "hp": 10,
        "energy": 20,
        "satiety": 30
      },
      "iconFrame": 6
    },
    {
      "id": "drinking_water",
      "name": "飲用水",
      "category": "food",
      "glyph": "水",
      "stackLimit": 10,
      "description": "乾淨的飲用水，可補充一些體力。",
      "effects": {
        "energy": 15,
        "hydration": 40
      },
      "iconFrame": 7
    },
    {
      "id": "bandage",
      "name": "繃帶",
      "category": "medicine",
      "glyph": "藥",
      "stackLimit": 10,
      "description": "用於包紮傷口，恢復生命。",
      "effects": {
        "hp": 20
      },
      "iconFrame": 8
    },
    {
      "id": "first_aid_kit",
      "name": "急救包",
      "category": "medicine",
      "glyph": "醫",
      "stackLimit": 5,
      "description": "完整的急救用品，恢復較多生命。",
      "effects": {
        "hp": 50
      },
      "iconFrame": 9
    },
    {
      "id": "rusty_knife",
      "name": "求生小刀",
      "category": "weapon",
      "glyph": "刀",
      "stackLimit": 1,
      "description": "簡單可靠的隨身武器。裝備後提升攻擊傷害。",
      "attack": 3,
      "iconFrame": 10
    },
    {
      "id": "iron_pipe",
      "name": "鐵管",
      "category": "weapon",
      "glyph": "棍",
      "stackLimit": 1,
      "description": "沉重的近身武器，適合抵禦感染者。",
      "attack": 7,
      "iconFrame": 11
    },
    {
      "id": "fuel_canister",
      "name": "燃油罐",
      "category": "fuel",
      "glyph": "油",
      "stackLimit": 5,
      "description": "回到自己的房車或停靠營地後，可補充房車燃油。",
      "effects": {
        "fuel": 25
      },
      "iconFrame": 12
    },
    {
      "id": "battery",
      "name": "電池",
      "category": "material",
      "glyph": "電",
      "stackLimit": 99,
      "description": "架構版共用物資，可在狗店長處買賣；後續用於機關與研發。"
    }
  ]
};
export const ITEM_CATEGORIES=Object.freeze({material:'材料',ingredient:'食材',food:'食物',medicine:'藥品',weapon:'武器',fuel:'燃油'});
export const LEGACY_ITEM_IDS=Object.freeze({wood:'wood',food:'vegetable_soup',carrots:'carrot'});
export const CORE_RULES=Object.freeze({maxStamina:100,staminaInterval:180000,dispatchCost:5,sleepRecovery:30,soupRecovery:20});
export const SURVIVAL_RULES=Object.freeze({startMinute:480,satietyPerHour:4,hydrationPerHour:6,restRate:.25,cookMinutes:30,cookEnergy:3});
export const REBIRTH_MARKET=Object.freeze([{id:'canned_food',base:10},{id:'bandage',base:20},{id:'wood',base:8},{id:'battery',base:15}]);
export const LEGACY_LIFE_RULES=Object.freeze({
  "farmIncome": 8,
  "dailySatiety": 1,
  "dailyHydration": 1,
  "ghostWishMax": 7,
  "ghostWishGain": 1
});
export const PLAYER_START_RESOURCES=Object.freeze({gold:180,wood:24,hp:100,energy:100,food:2,carrots:0});
