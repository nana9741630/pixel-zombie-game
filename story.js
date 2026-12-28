// 每位旅人自己的進度（per: player，離開再回來都保留）。數值照創作者雛形 content/*.js。
export const STEPS = ["alley", "bitten", "waking", "camper", "dog", "shop", "dossier", "girl", "girlres", "jab", "rescued", "reunion", "dayhub", "expedition", "loot", "prep", "night", "report", "outcome", "evening", "day2", "morning", "rescue2", "chapter2end", "map", "place", "fight1", "basement", "drive"];
export const schema = {
  rearSlots:"u8",leadFront:"bool", // 守夜前後排：三個編隊格 + 固定主角
  // 僅在這段故事裡使用的角色名，非玩家帳號。舊檔沒有角色名也能接續。
  begun: 'bool', roleName: 'text', gender: 'u8', hairdo: 'u8', saveHintSeen: 'bool',
  // 睡前手帳：清晨的狀態、當日實收（不是背包淨差）、實際活捉次數
  logDay: 'u8', dawnBond: 'u8[3]', dawnWall: 'u8', dawnCards: 'u16', dawnCook: 'u16', dawnWork: 'bool', foundRare: 'u16[4]', caughtToday: 'u16',
  bookSeen:'u32', // 各位旅人實際打開過的手帳章節；只管紅點。
  company: "u8", // 畫面目前陪伴的隊友，1–3；0 依首救。不影響編隊與好感。
  move: "stick", step: "u8", dog: "u8", pick: "u8", helped: "u8", serum: "u8",
  day: "u8", minute: "u16", gold: "u16", energy: "u8",
  items: "u16[13]", got: "u16[13]", site: "u8",
  // 最後一張搜刮收據，不用重發或重算當日額度。
  haulKind:'u8', haulGroups:'u8', haulClear:'bool', haulGold:'u8', haulStars:'u16', haulExtra:'u8[13]',
  tickets: "u8", cards: "u8[9]", lanes: "u8[3]", drew: "u8", lost: "u8", won: "u8",
  target: "u8", read: "bool", scav: "bool", wall: "u8", shards: "u8[9]", sentWon: "bool", sentLost: "bool",
  region: "u8", here: "u8", visited: "u8", fuel: "u8", bond: "u8[3]", talked: "u8", gifted: "u8",
  // 打怪教學／活捉：lesson 位元 1 打怪教學過了、2 第一桶汽油領過、4 看過地下室介紹；caught 帶在身上的感染者；machine 0 空 1 在跑 2 可領
  lesson: "u8", caught: "u8", machine: "u8", mstart: "u16", mday: "u8",
  // 遊蕩屍群：rammed 今天撞飛過的屍群（位元）、kills 一共撞飛幾隻
  rammed: "u8", kills: "u16",
  // 隊友：invited 已邀來同住的（位元，0 警察 1 廚師 2 工程師）
  invited: "u8",
  // 種田：plots 四個土盆種了什麼（0 空，1 起是 FARM.crops 的序號＋1）、sown 澆水開始長的時間（絕對分鐘）、wet 澆過水的盆（位元）、seeds 三種種子
  plots: "u8[4]", sown: "u32[4]", wet: "u8", seeds: "u8[3]", farmInit: "bool", seedDay: "u8",
  // 小遊戲：今天玩過的（位元：1 打針 2 修發電機 4 翻櫃子 8 守院子 16 整理櫃子），睡覺重置
  played: "u8",
  // 每日共用小遊戲額度；收藏分跨日。守夜戰利品只保留到下次勝利。
  playGold:'u8', playFood:'u8', starsToday:'u32', souvenir:'u32', guardGift:'u8', victoryPick:'u8',
  // 暫停時凍結已完成的生產分鐘，不能靠換日跳過容量。
  oilPaused:'bool', oilWorked:'u8',
  // 隊友互動：今天和每人互動加過好感的次數（睡覺重置）
  social: "u8[3]",
  // 懸賞板：qDay 每日任務屬於哪一天、qk 當天開始時的 kills、qn 今天的 [搜刮, 收成, 料理] 次數、qd 今天領過的每日任務（位元）、qo 領過的長期目標（位元）、qOpen 左上任務小標展開
  qDay: "u8", qk: "u16", qn: "u8[3]", qd: "u8", qo: "u16", qOpen: "bool",
  // 商城：paid 每個付費禮包已發過幾次（對照 me.owns）、freeE／freeS 免費體力／種子最後領的是第幾日
  paid: "u8[8]", freeE: "u8", freeS: "u8",
  // 菜譜研發：rcp 解鎖的新菜（位元，DISHES 序）、rHint 每道菜被提示到第幾條、rNote 研究筆記（失敗累積）、chefDay 廚師最後給提示的日子、dish 做好的新菜數量
  rcp: "u16", rHint: "u8[8]", rNote: "u8", chefDay: "u8", dish: "u8[8]",
  // 房車佈置：furn 每件家具腳下的位置 [u, v]×5（0～255 對應地板），furnOn 擺過了沒（沒擺過用預設）
  furn: "u8[10]", furnOn: "bool",
  // 商城分類：decoOwn 買了的擺飾（位元）、deco 擺飾位置 [u, v]×4（都 0 用預設）、upg 升級道具數、gifts 好感道具數、look 用中的車廂內裝
  decoOwn: "u8", deco: "u8[8]", upg: "u8[4]", gifts: "u8[3]", look: "u8",
  // 捏角色（創作者：自己捏角色外觀）：av = [髮色, 膚色, 外套, 圍巾]，0 是原本的樣子
  av: "u8[4]",
  // 營地外景：campDay 今天的編號、campN 四個採集點今天自己動手幾次、lootGot 今天撿過的小驚喜（位元）
  // 喪屍勞動（後續劇情才開）：zUnlock 開了沒、zSt 採集點綁了感染者、zAt 這批開始的絕對分鐘、zBorn 綁上去的絕對分鐘
  // 樹林開墾（創作者：樹林區花錢開發成田）：land 每塊 0 樹林 1 砍完空地 2 田；landCrop 種了什麼（FARM 序號+1）；landAt 播種的絕對分鐘
  // 一站一章（創作者：劇情走完、搜刮完，不論結果都要到下一張地圖）：swept 這張地圖搜刮過的地點（PLACES 位元，遷徙清零）；chap 走完主線的地圖（位元）
  swept: "u8", chap: "u8",
  land: "u8[6]", landCrop: "u8[6]", landAt: "u32[6]",
  campDay: "u8", campN: "u8[4]", lootGot: "u8", zUnlock: "bool", zSt: "u8[4]", zAt: "u32[4]", zBorn: "u32[4]",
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
  damage: 2, support: 6, supportEvery: 8, slow: .7, splash: .35, healEvery: 6 };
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
  { id: "home", name: "停靠營地", u: 0.2000, v: 0.5188, kind: "home", purpose: "房車・倉庫・休息", desc: "林邊停著房車，營火旁搭著帳篷。" },
  { id: "street", name: "松林村", u: 0.3125, v: 0.5188, kind: "market", purpose: "居民・市集", desc: "木屋圍著石板廣場，巷道通往各家門口。" },
  { id: "farm", name: "村東菜園", u: 0.4750, v: 0.3187, kind: "farm", purpose: "種植・收成", desc: "紅色穀倉前，一畦畦蔬菜種在木柵欄裡。" },
  { id: "outpost", name: "居民據點", u: 0.6750, v: 0.5625, kind: "outpost", purpose: "探訪・關係互動", desc: "兩座木屋和房車，共用一個有圍籬的院子。" },
  { id: "explore", name: "村外公路", u: 0.7875, v: 0.9000, kind: "road", purpose: "探索・感染者戰鬥", desc: "龜裂的南行公路延伸過舊木路牌。" },
  { id: "woods", name: "林間補給點", u: 0.1875, v: 0.2500, kind: "scav", site: 2, purpose: "木材・草藥", desc: "松林裡的小木屋前，堆著剛鋸下的原木。" },
  { id: "store", name: "廢棄雜貨店", u: 0.7500, v: 0.3125, kind: "scav", site: 0, purpose: "食物・飲水", desc: "褪色遮雨棚下的老雜貨店，門前散放木箱。" },
  { id: "roadside", name: "公路廢車", u: 0.4875, v: 0.9000, kind: "scav", site: 1, purpose: "金屬・燃油", desc: "鏽蝕廢車停在鐵絲網與半塌棚屋旁。" },
];
// 公路：雛形 content/sites.js 的 PAINTED_ROAD_VIAS（1600 格的圖上座標），車只能沿這些路走
const V = (a) => a.map(([x, y]) => [x / 1600, y / 1600]);
export const ROADS = [
  [0, 1, V([[362, 914], [444, 914]])],
  [1, 2, V([[505, 628], [556, 587], [618, 587], [638, 567], [730, 567], [760, 536]])],
  [1, 3, V([[485, 852], [495, 1016], [505, 1056], [546, 1097], [1005, 1097], [1067, 1046], [1067, 914]])],
  [1, 6, V([[505, 628], [556, 587], [801, 587], [822, 567], [1107, 567], [1169, 505]])],
  [0, 7, V([[362, 914], [281, 975], [270, 1107], [291, 1169], [322, 1199], [322, 1250], [352, 1281], [352, 1342], [373, 1373], [434, 1424], [740, 1424], [760, 1444]])],
  [7, 4, V([[832, 1424], [1250, 1424]])],
  [1, 5, V([[475, 791], [475, 638], [311, 464]])],
];
export const pathLen = (path) => { let n = 0; for (let i = 1; i < path.length; i++) n += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]); return n; };
// 最短的公路路線（點的清單，u v）
export function route(a, b) {
  const at = (i) => [PLACES[i].u, PLACES[i].v];
  if (a === b) return [at(a), at(b)];
  const dist = { [a]: 0 }, paths = { [a]: [at(a)] }, done = {};
  for (;;) {
    let id = -1; for (const k in dist) if (!done[k] && (id < 0 || dist[k] < dist[id])) id = +k;
    if (id < 0) return [at(a), at(b)];
    if (id === b) return paths[id];
    done[id] = true;
    for (const [x, y, via] of ROADS) {
      if (x !== id && y !== id) continue;
      const other = x === id ? y : x, seg = x === id ? [at(x), ...via, at(y)] : [at(y), ...via.slice().reverse(), at(x)];
      const c = dist[id] + pathLen(seg);
      if (dist[other] === undefined || c < dist[other]) { dist[other] = c; paths[other] = [...paths[id], ...seg.slice(1)]; }
    }
  }
}
// 一點投到路線上：progress 0～1、離路多遠
export function project(path, p) {
  const total = pathLen(path); let best = { d: 1e9, prog: 0 }, run = 0;
  for (let i = 1; i < path.length; i++) {
    const [ax, ay] = path[i - 1], [bx, by] = path[i], dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1e-9;
    const t = Math.max(0, Math.min(1, ((p[0] - ax) * dx + (p[1] - ay) * dy) / l2)), d = Math.hypot(ax + dx * t - p[0], ay + dy * t - p[1]), seg = Math.sqrt(l2);
    if (d < best.d) best = { d, prog: (run + seg * t) / (total || 1) };
    run += seg;
  }
  return best;
}
// 沿路線走到 k（0～1）的位置與方向
export function along(path, k) {
  let left = Math.max(0, Math.min(1, k)) * pathLen(path);
  for (let i = 1; i < path.length; i++) {
    const [ax, ay] = path[i - 1], [bx, by] = path[i], seg = Math.hypot(bx - ax, by - ay);
    if (left <= seg || i === path.length - 1) { const q = seg ? Math.min(1, left / seg) : 0; return [ax + (bx - ax) * q, ay + (by - ay) * q, bx - ax]; }
    left -= seg;
  }
  return [path[0][0], path[0][1], 0];
}
// 路程：沿公路每 0.1 圖寬 12 分鐘＋10 分鐘上下車；燃油每 0.35 圖寬 1 格（我的換算）
export const tripMinutes = (a, b) => Math.round((10 + 120 * pathLen(route(a, b))) / 5) * 5;
export const tripFuel = (a, b) => Math.max(1, Math.round(pathLen(route(a, b)) / .35));
// 公路動畫：每個地點在路邊圖集（雛形 roadside atlas 4x3）的格號
export const ROADSIDE = [3, 4, 1, 5, 7, 0, 2, 6];
// 市集：雛形 REBIRTH_MARKET（罐頭 10、繃帶 20、木材 8）＋飲用水 6（我的）；第 3 日罐頭 ×3、第 5 日繃帶 ×3；賣價一半
export const MARKET = [[6, 10], [8, 20], [0, 8], [7, 6], [12, 15]];
export const price = (item, base, day) => base * ((item === 6 && day === 3) || (item === 8 && day === 5) ? 3 : 1);
// 好感：雛形 relationships.js（0～100，十顆心，起始 15）。聊天 +5、送喜歡的東西 +10、其他東西 +3，每天各一次（我的數字）
// 每顆心讓他守的那路弩塔 +4%（我的）
export const BOND = { talk: 5, like: 10, gift: 3, perHeart: .04, likes: [6, 3, 1], invite: 5 }; // invite：幾顆心可以邀來同住（我的） // 警察愛罐頭、廚師愛蘿蔔、工程師愛金屬廢料
// 地下室跑步機（雛形 FUEL_TRIAL_RULES）：一台最多一隻，跑 60 遊戲分鐘產燃油罐 ×1，第二章開放
export const MILL = { minutes: 60, unlockDay: 3 };
// 打怪（雛形的攻擊／防守反擊）：點一下 1 傷害，看到 ❗ 按防守會反擊 2 傷害（我的數字）
export const BRAWL = { hit: 1, counter: 2, windup: .95, hurt: 5 };
// 遊蕩屍群：在公路上來回晃（ROADS 的序號、晃的範圍、速度）。開車經過時按「加速撞」（我的設計與數字）
export const HORDES = [
  { road: 1, a: .2, b: .8, sp: .21, ph: 0, n: 3 },
  { road: 2, a: .25, b: .75, sp: .17, ph: 1.7, n: 4 },
  { road: 3, a: .3, b: .85, sp: .19, ph: 3.1, n: 3 },
  { road: 4, a: .3, b: .8, sp: .15, ph: 4.4, n: 4 },
  { road: 6, a: .25, b: .7, sp: .23, ph: 2.2, n: 3 },
];
export const RAM = { gold: 5, metal: 1, slowMin: 15, slowEnergy: 5 };
export function hordeAt(h, t) {
  const [x, y, via] = ROADS[h.road], seg = [[PLACES[x].u, PLACES[x].v], ...via, [PLACES[y].u, PLACES[y].v]];
  const k = h.a + (h.b - h.a) * (.5 + .5 * Math.sin(t * h.sp + h.ph));
  return along(seg, k);
}
// 自由駕駛：搖桿開房車在地圖上撞感染者（我的數字）。速度是每秒幾個圖寬；夠快才撞得飛
export const DRIVE = { zombies: 18, accel: .55, max: .15, boostMax: .26, boost: 1.1, boostCd: 2.2, hitSpeed: .09, gold: 2, metalEvery: 5, fuelPer: 1, minPer: 40, hurt: 2 };
// 火候料理：雛形 content/recipes.js 的 COOKING_STEPS／COOKING_RULES。蘿蔔湯多一碗、喝一碗體力 +25（雛形 mealHint）、煮一次 20 分（我的）
export const COOK = { steps: [{ name: "下鍋", center: .32, speed: .48 }, { name: "慢燉", center: .67, speed: .57 }, { name: "收火", center: .48, speed: .66 }], tol: .2, perfect: 85, good: 55, eat: 25, minutes: 20,
  recipes: [{ name: "蔬菜湯", need: [[3, 2]] }, { name: "蘿蔔湯", need: [[3, 2], [7, 1]], bonus: 1 }] };
// 菜譜研發（我的設計與數字）：材料 0 木材 3 蘿蔔 4 藥草 6 罐頭 7 飲用水。自己試做：材料完全對上一道沒解鎖的菜就解鎖；
// 失敗扣每種材料各 1、記一筆研究筆記，滿 NOTES 筆揭開最接近那道的一條提示（慢）。廚師救回後每天能問一次：直接多一條提示。
// 提示等級：1..材料數 依序揭開材料種類，再一級揭開份量。之後更新菜譜就往 DISHES 後面加（最多 8 道，順序別改）
export const LAB = { pantry: [3, 4, 6, 7, 0], max: 5, minutes: 15, notes: 3 };
export const DISHES = [
  { name: "藥草茶", need: [[4, 1], [7, 1]], eat: 20, ic: "🍵", line: "淡淡的苦，喝完腦袋清醒多了。" },
  { name: "營火烤蘿蔔", need: [[3, 1], [0, 1]], eat: 18, ic: "🍠", line: "外皮焦香，裡面甜得冒煙。" },
  { name: "草本蘿蔔湯", need: [[3, 2], [4, 1]], eat: 32, ic: "🥣", line: "藥草把蘿蔔的甜吊了出來。" },
  { name: "罐頭雜燴粥", need: [[6, 2], [7, 1]], eat: 30, ic: "🍚", line: "一鍋糊糊，卻是末日裡最像家的味道。" },
  { name: "罐頭燉菜", need: [[6, 1], [3, 1], [7, 1]], eat: 38, ic: "🍲", line: "罐頭肉配蘿蔔燉軟，廚師會點頭的那種。" },
  { name: "營火藥膳鍋", need: [[4, 2], [6, 1], [7, 1]], eat: 50, ic: "♨", line: "滿車都是藥香，連鬼狗都飄過來聞。" },
];
// 種田（我的設計與數字）：播種 → 澆水才開始長 → 時間到收成。時間用遊戲分鐘，睡一覺約 600 分。收成會還 1～2 顆種子
export const FARM = { init: [3, 2, 1], act: 5, crops: [
  { name: "蘿蔔", item: 3, grow: 360, yield: [2, 3] },
  { name: "藥草", item: 4, grow: 600, yield: [2, 2] },
  { name: "棉花", item: 2, grow: 900, yield: [2, 3] },
] };
export const absMin = (s) => (s.day - 1) * 1440 + s.minute;
// 一盆的狀態：0 空、1 等澆水、2 長大中、3 可以收
export function plotState(s, i) { if (!s.plots[i]) return 0; if (!((s.wet >> i) & 1)) return 1; return absMin(s) - s.sown[i] >= FARM.crops[s.plots[i] - 1].grow ? 3 : 2; }

// 商城（我的設計與數字）：價格是 spoins，買了 Spawn 付給創作者。limited：限時，按週輪替（UTC 週一換），週號 % 2 決定這週賣哪個
// items：{ 物資序號: 數量 }；seeds：[蘿蔔, 藥草, 棉花]
export const SHOP = [
  { k: "starter", name: "新手補給箱", price: 50, once: true, gold: 200, tickets: 3, items: { 9: 3, 12: 3 }, desc: "一個帳號只能買一次" },
  { k: "campfire", name: "限時・營火禮包", price: 120, limited: 0, gold: 500, tickets: 5, seeds: [5, 5, 5], items: { 5: 3 }, desc: "金幣、招募券、三種種子、熱湯" },
  { k: "roadking", name: "限時・公路王者包", price: 120, limited: 1, gold: 400, tickets: 3, items: { 12: 6, 1: 6, 9: 2 }, desc: "燃油罐、金屬廢料、急救包" },
  { k: "energy", name: "體力補給", price: 20, energy: 100, items: { 5: 2 }, desc: "體力補滿＋熱湯兩碗" },
  { k: "goldbag", name: "一袋金幣", price: 30, gold: 300, desc: "300 金幣" },
];
export const FREE = { energy: 30, seeds: [2, 1, 1] };
export const weekNo = () => Math.floor((Date.now() / 86400000 + 3) / 7); // 以 UTC 週一為界
export const weekEnds = () => (weekNo() + 1) * 7 * 86400000 - 3 * 86400000;

// 商城分類（創作者：家具、種籽、升級道具、好感道具、外觀）。價格是我的。金幣買，外觀用 spoins（world.config.yaml sell）
export const SHOP_TABS = ["精選", "家具", "種籽", "升級", "好感", "外觀"];
export const DECO = [
  { k: "rug", name: "編織圓地毯", gold: 120, w: .3, ar: 1, def: [.5, .55], flat: true },
  { k: "shelf", name: "小書櫃", gold: 180, w: .2, ar: 1.1, def: [.1, .95] },
  { k: "plant", name: "龜背芋盆栽", gold: 90, w: .16, ar: 1.3, def: [.92, .4] },
  { k: "lamp", name: "落地燈", gold: 150, w: .13, ar: 2.2, def: [.08, .5] },
];
export const SEED_SHOP = [{ name: "蘿蔔種子", seed: 0, n: 3, gold: 20 }, { name: "藥草種子", seed: 1, n: 2, gold: 30 }, { name: "棉花種子", seed: 2, n: 2, gold: 40 }];
// 升級道具：先收著，之後升級房車和武器時用
export const UPG = [
  { name: "車體鋼板", ic: "🛡", gold: 200, desc: "之後升級房車裝甲" },
  { name: "引擎零件", ic: "🔩", gold: 250, desc: "之後升級房車速度、省油" },
  { name: "武器零件", ic: "🔧", gold: 180, desc: "之後升級武器" },
  { name: "強化弩箭", ic: "🏹", gold: 220, desc: "之後升級守夜弩塔" },
];
// 好感道具：送給隊友，不占每天一次的送禮
export const GIFTS = [{ name: "手寫信", ic: "💌", gold: 60, bond: 12 }, { name: "熱可可", ic: "☕", gold: 40, bond: 8 }, { name: "野花束", ic: "💐", gold: 50, bond: 10 }];
// 外觀：房車內裝的色調（第 0 個免費）
export const LOOKS = [
  { k: "", name: "原木車廂", price: 0, filter: "" },
  { k: "look1", name: "胡桃深木", price: 30, filter: "sepia(.35) saturate(1.2) brightness(.82) contrast(1.08)" },
  { k: "look2", name: "薄荷車廂", price: 30, filter: "hue-rotate(95deg) saturate(.75) brightness(1.05)" },
  { k: "look3", name: "星夜藍", price: 30, filter: "hue-rotate(185deg) saturate(.8) brightness(.9)" },
];
