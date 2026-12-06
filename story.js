// 每位旅人自己的進度（per: player，離開再回來都保留）。數值照創作者雛形 content/*.js。
export const STEPS = ["alley", "bitten", "waking", "camper", "dog", "shop", "dossier", "girl", "girlres", "jab", "rescued", "reunion", "dayhub", "expedition", "loot", "prep", "night", "report", "outcome", "evening", "day2", "morning", "rescue2", "chapter2end", "map", "place"];
export const schema = {
  move: "stick", step: "u8", dog: "u8", pick: "u8", helped: "u8", serum: "u8",
  day: "u8", minute: "u16", gold: "u16", energy: "u8",
  items: "u16[13]", got: "u16[13]", site: "u8",
  tickets: "u8", cards: "u8[9]", lanes: "u8[3]", drew: "u8", lost: "u8", won: "u8",
  target: "u8", read: "bool", scav: "bool", wall: "u8", shards: "u8[9]", sentWon: "bool", sentLost: "bool",
  here: "u8", visited: "u8", fuel: "u8", bond: "u8[3]", talked: "u8", gifted: "u8",
};
// 起始：第 1 日 08:00、40 金幣（買不起 60 的血清 → 教學援助）、體力 80、應急包、一張教學招募券
export const starts = { bond: [15, 15, 15], fuel: 6, day: 1, minute: 480, gold: 40, energy: 80, tickets: 1, items: [0, 0, 0, 2, 0, 0, 1, 2, 2, 1, 1, 0, 1] };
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
// 夜晚的感染者種類：content/zombies.js REBIRTH_ENEMIES；出現規則照 spawnRules（第 3 日疾跑、第 4 日跳躍、第 5 日沼氣）
export const KINDS = {
  walk: { name: "普通", hp: 1, speed: 1, damage: 2, tint: "" },
  run: { name: "疾跑", hp: .8, speed: 1.55, damage: 2, tint: "sepia(.7) saturate(2.2) brightness(1.1)" },
  jump: { name: "跳躍", hp: 1.1, speed: 1.05, damage: 2, tint: "hue-rotate(230deg) saturate(1.4)" },
  gas: { name: "沼氣", hp: 1.2, speed: .85, damage: 3, tint: "hue-rotate(100deg) saturate(1.6) drop-shadow(0 0 6px #7fe0b0)" },
};
export function kindOf(day, i) { if (day >= 5 && i % 5 === 0) return "gas"; if (day >= 4 && i % 4 === 1) return "jump"; if (day >= 3 && i % 3 === 2) return "run"; return "walk"; }
// 第 d 夜：生命 16 + 每日 1.5（最多 +8）；數量 9 + 每兩日 3（最多 +9）
export const nightHp = (d) => NIGHT.hp + Math.min(8, 1.5 * Math.max(0, d - 1));
export const nightCount = (d) => 9 + Math.min(9, Math.floor(d / 2) * 3);
// 地圖：雛形 content/sites.js 的 TRAVEL_PLACES + TRAVEL_SEARCHES，畫在 pine-region-chibi 上（u, v 是圖上的比例位置）
// kind: home 回房車 / scav 搜刮（site 是 SITES 的序號）/ farm 收成 / market 市集 / outpost 探訪 / road 村外戰鬥
export const PLACES = [
  { id: "home", name: "停靠營地", u: .15, v: .5, kind: "home", purpose: "房車・倉庫・休息", desc: "林邊停著房車，營火旁搭著帳篷。" },
  { id: "street", name: "松林村", u: .48, v: .47, kind: "market", purpose: "居民・市集", desc: "木屋圍著石板廣場，巷道通往各家門口。" },
  { id: "farm", name: "村東菜園", u: .49, v: .17, kind: "farm", purpose: "種植・收成", desc: "紅色穀倉前，一畦畦蔬菜種在木柵欄裡。" },
  { id: "outpost", name: "居民據點", u: .8, v: .5, kind: "outpost", purpose: "探訪・關係互動", desc: "兩座木屋和房車，共用一個有圍籬的院子。" },
  { id: "explore", name: "村外公路", u: .84, v: .85, kind: "road", purpose: "探索・感染者戰鬥", desc: "龜裂的南行公路延伸過舊木路牌。" },
  { id: "woods", name: "林間補給點", u: .15, v: .17, kind: "scav", site: 2, purpose: "木材・草藥", desc: "松林裡的小木屋前，堆著剛鋸下的原木。" },
  { id: "store", name: "廢棄雜貨店", u: .82, v: .2, kind: "scav", site: 0, purpose: "食物・飲水", desc: "褪色遮雨棚下的老雜貨店，門前散放木箱。" },
  { id: "roadside", name: "公路廢車", u: .38, v: .82, kind: "scav", site: 1, purpose: "金屬・燃油", desc: "鏽蝕廢車停在鐵絲網與半塌棚屋旁。" },
];
// 路程：每 0.1 圖寬 12 分鐘＋10 分鐘上下車（我的換算）；燃油：每 0.35 圖寬 1 格，起始 6 格（雛形 travelDistanceUnit 的換算）
export const tripMinutes = (a, b) => Math.round((10 + 120 * Math.hypot(a.u - b.u, a.v - b.v)) / 5) * 5;
export const tripFuel = (a, b) => Math.max(1, Math.round(Math.hypot(a.u - b.u, a.v - b.v) / .35));
// 市集：雛形 REBIRTH_MARKET（罐頭 10、繃帶 20、木材 8）＋飲用水 6（我的）；第 3 日罐頭 ×3、第 5 日繃帶 ×3；賣價一半
export const MARKET = [[6, 10], [8, 20], [0, 8], [7, 6], [12, 15]];
export const price = (item, base, day) => base * ((item === 6 && day === 3) || (item === 8 && day === 5) ? 3 : 1);
// 好感：雛形 relationships.js（0～100，十顆心，起始 15）。聊天 +5、送喜歡的東西 +10、其他東西 +3，每天各一次（我的數字）
// 每顆心讓他守的那路弩塔 +4%（我的）
export const BOND = { talk: 5, like: 10, gift: 3, perHeart: .04, likes: [6, 3, 1] }; // 警察愛罐頭、廚師愛蘿蔔、工程師愛金屬廢料
