// 每位旅人自己的進度（per: player，離開再回來都保留）。數值照創作者雛形 content/*.js。
export const STEPS = ["alley", "bitten", "waking", "camper", "dog", "shop", "dossier", "girl", "girlres", "jab", "rescued", "reunion", "dayhub", "expedition", "loot", "prep", "night", "report", "outcome", "evening", "day2"];
export const schema = {
  step: "u8", dog: "u8", pick: "u8", helped: "u8", serum: "u8",
  day: "u8", minute: "u16", gold: "u16", energy: "u8",
  items: "u16[13]", got: "u16[13]", site: "u8",
  tickets: "u8", cards: "u8[9]", lanes: "u8[3]", drew: "u8", lost: "u8", won: "u8", sentWon: "bool", sentLost: "bool",
};
// 起始：第 1 日 08:00、40 金幣（買不起 60 的血清 → 教學援助）、體力 80、應急包、一張教學招募券
export const starts = { day: 1, minute: 480, gold: 40, energy: 80, tickets: 1, items: [0, 0, 0, 2, 0, 0, 1, 2, 2, 1, 1, 0, 1] };
// 物資：items.webp 4x4 的格序
export const ITEMS = ["木材", "金屬廢料", "布料", "蘿蔔", "藥草", "蔬菜熱湯", "罐頭食品", "飲用水", "繃帶", "急救包", "求生小刀", "鐵管", "燃油罐"];
// 卡牌：content/cards.js
export const CARDS = [
  { id: "police", name: "警察", role: "前排", rarity: "主線", power: 2.6, skill: "掩護：本路敵人減速", symbol: "🛡" },
  { id: "chef", name: "廚師", role: "支援", rarity: "主線", power: .8, skill: "暖餐：每六秒修復基地", symbol: "♨" },
  { id: "engineer", name: "工程師", role: "範圍", rarity: "主線", power: 2, skill: "機關：本路追加範圍傷害", symbol: "⚙" },
  { id: "scout", name: "斥候", role: "速攻", rarity: "普通", power: 1.6, weight: 35, symbol: "➶" },
  { id: "guard", name: "守衛", role: "前排", rarity: "普通", power: 1.7, weight: 35, symbol: "◈" },
  { id: "medic", name: "醫護", role: "支援", rarity: "稀有", power: 1.6, weight: 12.5, symbol: "✚" },
  { id: "mechanic", name: "修理師", role: "範圍", rarity: "稀有", power: 2.4, weight: 12.5, symbol: "⚒" },
  { id: "ranger", name: "巡林者", role: "遠程", rarity: "特別", power: 3.1, weight: 2.5, symbol: "✦" },
  { id: "artisan", name: "製械師", role: "範圍", rarity: "特別", power: 3.2, weight: 2.5, symbol: "❖" },
];
// 搜刮點：content/sites.js（物資用上面的格序）
export const SITES = [
  { id: "store", name: "廢棄雜貨店", art: "store", minutes: 60, energy: 18, sure: [[7, 1, 2], [3, 2, 4]], drops: [[6, .7, 1, 2], [2, .45, 1, 2], [8, .3, 1, 1]], text: "褪色遮雨棚下的老雜貨店，門前散放木箱。" },
  { id: "roadside", name: "公路廢車", art: "road", minutes: 45, energy: 12, sure: [[1, 1, 3], [0, 2, 5]], drops: [[7, .75, 1, 2], [12, .25, 1, 1], [2, .55, 1, 2]], text: "鏽蝕廢車停在鐵絲網與半塌棚屋旁。" },
  { id: "woods", name: "林間補給點", art: "woods", minutes: 90, energy: 24, sure: [[0, 3, 7], [4, 1, 3]], drops: [[3, .75, 1, 3], [7, .6, 1, 2], [9, .2, 1, 1]], text: "松林裡的小木屋前，堆著剛鋸下的原木。" },
];
// 守夜：content/zombies.js REBIRTH_DEFENSE_RULES 的第一夜
export const NIGHT = { base: 12, hp: 16, waves: 3, perWave: 3, travel: 22, baseDps: 1.6, // 雛形 1.2；教學夜改 1.6（我的調整），三種首卡都守得住
  damage: 2, support: 6, supportEvery: 8, slow: .7, splash: .35, healEvery: 6, rewardWood: 6, rewardTickets: 1, rewardGold: 20 };
