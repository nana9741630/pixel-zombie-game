// 暮光小鎮 · 第一章：第一天到第一夜。照創作者雛形 (pixel-zombie-game, prototype/rv-two-view) 的流程、台詞與數值，
// 畫在每台手機自己的畫面上（直式 9:16 舞台）。進度存在玩家自己的 story（story.js），離開再回來接著玩。
import { sound } from "lib/sound";
import { schema as storyFields, starts as storyStart } from "./story.js";
import { BUNS } from "./hair.js";
import { ART } from "./art.js";
import { SHOP_TABS, DECO, SEED_SHOP, UPG, GIFTS, LOOKS, STEPS, ITEMS, CARDS, SITES, NIGHT, KINDS, kindOf, nightHp, nightCount, PLACES, tripMinutes, tripFuel, route, project, along, pathLen, ROADSIDE, MARKET, price, BOND, MILL, BRAWL, HORDES, RAM, hordeAt, DRIVE, COOK, FARM, absMin, plotState, SHOP, FREE, weekNo, weekEnds, LAB, DISHES } from "./story.js";

const I = (n) => STEPS.indexOf(n);
let winHide = false; // 車尾窗收起來了（這台裝置自己的）
let own = null, built = -1, bw = 0, bh = 0, dirty = false, L = 0, T = 0, W = 0, H = 0;
dirty = true; // 守夜鏡頭與櫃子動效 v4
let els = [], btns = [], types = [], upd = null, now = 0, t0 = 0;
let sub = "", view = 0, heroU = .5, heroV = .55, goU = .5, goV = .55, pending = null, face = 1, walkT = 0;
let toastBox = null, toastUntil = 0, music = null, musicName = "", selCard = -1, reveal = -1;
const px = (v) => `${Math.round(v)}px`;
const fs = (k = 1) => px(W * .042 * k);
const hhmm = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

// ---------- 聲音 ----------
function sfx(name, gain = .8) { try { sound(`cdn/sfx-${name}.mp3`, undefined, { gain }); } catch (e) {} }
function musicFor(step) {
  const n = hearth ? "dayhub" : STEPS[step];
  const want = hearth && sundown(own.story) && !cover ? "cdn/music-quiet-night-campfire-music-box-lullaby-loop.mp3" : n === "alley" || n === "bitten" || n === "jab" ? "cdn/music-eerie-quiet-night-alley-low-drone-soft-piano-loop.mp3"
    : n === "night" ? "cdn/music-tense-night-defense-taiko-drums-low-strings-loop.mp3"
    : n === "outcome" || n === "evening" ? "cdn/music-quiet-night-campfire-music-box-lullaby-loop.mp3"
    : "cdn/music-cozy-warm-acoustic-guitar-morning-camper-lofi-loop.mp3";
  if (want === musicName) return;
  if (music) { try { music.stop(1.2); } catch (e) {} }
  musicName = want;
  try { music = sound(want, undefined, { gain: .35, loop: true }); } catch (e) { music = null; }
}

// ---------- 版面 ----------
function fit() { const cw = canvas.width, ch = canvas.height; H = Math.min(ch, cw / .5625); W = H * .5625; L = (cw - W) / 2; T = (ch - H) / 2; }
function pos(x, y, w, h) { return `position:absolute;left:${px(L + x * W)};top:${px(T + y * H)};width:${px(w * W)};height:${px(h * H)};`; }
// z-index 200 以上是介面：右邊讓出 Spawn 的工具列
const rail = (x, style) => { const m = /z-index:(\d+)/.exec(style); return m && +m[1] >= 200 && +m[1] < 900 ? `max-width:calc(100vw - env(safe-area-inset-right) - ${px(L + x * W)});` : ""; };
// 拉遠看營地時，功能板（z 205～229）收起來，不擋房車和營地（創作者：功能板會把房車擋住）；按「🔍 回到特寫」回來
let FAR = false;
const farHide = (style) => { return ""; // 拉遠也留著上下排選單、任務、商城（創作者：縮小也要看得到）
  if (!FAR) return ""; const m = /z-index:(\d+)/.exec(style); return m && +m[1] >= 205 && +m[1] < 230 ? ";display:none" : ""; };
function el(x, y, w, h, style = "", text, press) {
  const b = spawn({ style: pos(x, y, w, h) + rail(x, style) + style + farHide(style), ...(text !== undefined ? { text } : {}), ...(press ? { press: {} } : {}) });
  els.push(b); return b;
}
function move(b, x, y, w, h, style) { b.style = pos(x, y, w, h) + style; }
let noStick = false; // 房車裡不用搖桿，點哪裡走哪裡（創作者要求）
const RING0 = { x: 0, y: 0, r: 0 };
function ringTick() { for (const c of having("input/control")) { const r = c["input/control"]; if (r.radius > 0 && !RING0.r) { RING0.x = r.x; RING0.y = r.y; RING0.r = r.radius; } if (noStick) { if (r.radius !== 0) { r.radius = 0; r.x = -5; r.y = -5; } } else if (r.radius === 0 && RING0.r) { r.x = RING0.x; r.y = RING0.y; r.radius = RING0.r; } } }
function clear() { rememberPen();pen=null; FAR = false; noStick = false; for (const b of els) if (b.style !== undefined) destroy(b); els = []; btns = []; types = []; upd = null; }
const BTN = {
  main: `display:flex;align-items:center;justify-content:center;text-align:center;font-weight:800;color:#4a2f1c;background:#f3e3c3;border:3px solid #6b4423;border-radius:12px;box-shadow:0 4px 0 #6b4423;&:active{transform:translateY(3px);box-shadow:0 1px 0 #6b4423}`,
  hot: `display:flex;align-items:center;justify-content:center;text-align:center;font-weight:800;color:#fff7e6;background:#c8643c;border:3px solid #7a3218;border-radius:12px;box-shadow:0 4px 0 #7a3218;&:active{transform:translateY(3px);box-shadow:0 1px 0 #7a3218}`,
  ghost: `display:flex;align-items:center;justify-content:center;text-align:center;font-weight:700;color:#f6ead2;background:rgba(40,28,20,.7);border:2px solid #c9a46a;border-radius:10px;&:active{background:rgba(120,80,40,.8)}`,
};
function button(x, y, w, h, label, fn, kind = "main", z = 420, k = 1) { const b = el(x, y, w, h, BTN[kind] + `z-index:${z};font-size:${fs(k)};font-family:sans-serif;line-height:1.2;padding:2px 6px`, label, true); b._r = [x, y, w, h]; btns.push([b, fn]); return b; }
function bg(img, extra = "") { return el(0, 0, 1, 1, `background:url(${img}) center/cover no-repeat;z-index:0;image-rendering:pixelated;${extra}`); }
function frame() { // 舞台外的邊
  const cw = canvas.width, ch = canvas.height;
  if (L > 1) { els.push(spawn({ style: `position:absolute;left:0;top:0;width:${px(L)};height:${px(ch)};background:#1b1410;z-index:900` })); els.push(spawn({ style: `position:absolute;right:0;top:0;width:${px(cw - L - W)};height:${px(ch)};background:#1b1410;z-index:900` })); }
}
// 連按同一選項、靜音與冷卻中也看得到按下的位置；光圈不攔下一次操作。
let ripples=[];
function touchEcho(){
  if(toastBox){destroy(toastBox);toastBox=null;}
  const size=Math.max(24,W*.085);
  const b=spawn({style:`position:absolute;left:${px(pointer.x-size/2)};top:${px(pointer.y-size/2)};width:${px(size)};height:${px(size)};pointer-events:none;z-index:969;border:2px solid #ffe7ae;border-radius:50%;box-shadow:0 0 4px #7b391c,inset 0 0 5px #ffca65;animation:campTap .32s ease-out forwards;@keyframes campTap{from{transform:scale(.36);opacity:1}to{transform:scale(1.35);opacity:0}}`});
  ripples.push([b,now]);
}
function toast(text,hold=2.4) { if (toastBox && toastBox.style !== undefined) destroy(toastBox); toastBox = spawn({ text, style: pos(.054,hold>3?.377:.436,.81,hold>3?.157:.093) + `max-width:calc(100vw - env(safe-area-inset-right) - ${px(L+.054*W)});padding:3px 8px;white-space:pre-wrap;display:flex;align-items:center;justify-content:center;text-align:center;font:800 ${fs(text.length>30?.737:.84)} sans-serif;line-height:1.37;color:#fff3d6;background:rgba(40,26,16,.95);border:2px solid #e0b46a;border-radius:12px;z-index:950;pointer-events:none` }); toastUntil = now + hold; }
function go(name) { own.story.step = I(name); sfx("soft-paper-page-turn", .5); }

// 頭像
const PORTRAIT = {
  hero: () => `background:url(${ART.faces}) 0% 0%/600% 300% no-repeat`,
  heroSad: () => `background:url(${ART.faces}) 80% 0%/600% 300% no-repeat`,
  heroWow: () => `background:url(${ART.faces}) 100% 0%/600% 300% no-repeat`,
  dog: () => `background:url(${ART.dog}) center/contain no-repeat`,
  ghostdog: () => `background:url(${ART.dog}) center/contain no-repeat;opacity:.6;filter:saturate(.3) brightness(1.4) hue-rotate(160deg)`,
  police: () => `background:url(${ART.police}) center top/180% auto no-repeat`,
  chef: () => `background:url(${ART.chef}) center top/180% auto no-repeat`,
  engineer: () => `background:url(${ART.engineer}) center top/180% auto no-repeat`,
  girl: () => `background:url(${ART.girl}) center 20%/180% auto no-repeat`,
};
// 對話框：說話者、頭像、字（逐字出現）、選項
function dialog(speaker, who, text, choices) {
  if(who&&who.startsWith('hero'))speaker=role();
  if(['police','chef','engineer'].includes(who)&&text!==LINES.reunion_true&&text!==LINES.reunion_false) text=addressed(text);
  if(speaker==='手帳')speaker=role()+'的手帳';
  const y = .7;
  el(.03, y, .94, .27, `background:rgba(40,27,18,.93);border:3px solid #c9a46a;border-radius:16px;box-shadow:0 6px 18px rgba(0,0,0,.5);z-index:400`);
  if (who && PORTRAIT[who]) { const pb = el(.05, y - .1, .2, .12, `${PORTRAIT[who]()};z-index:401;border-radius:12px;background-color:#e9d6ae;border:3px solid #c9a46a`);
    if (who.startsWith("hero")) { const ps = PORTRAIT[who]().replace(/background:url\([^)]*\)/, ""); [0, 1, 2, 3, 4, 5].forEach((k) => { const u = avU("hf", k, own.story.av[k >= 4 ? 0 : k]); if (u) el(.05, y - .1, .2, .12, `background:url(${u})${ps};z-index:401;border-radius:12px;border:3px solid transparent;pointer-events:none`); }); } }
  el(who ? .27 : .06, y - .035, .6, .04, `font:800 ${fs(.95)} sans-serif;color:#ffd99a;text-shadow:0 2px 4px #000;z-index:402`, speaker);
  const tb = el(.07, y + .025, .86, .14, `font:500 ${fs(1)} sans-serif;line-height:1.55;color:#f6ead2;z-index:402;white-space:pre-wrap`, "");
  types.push({ b: tb, full: text, t: 0 });
  const list = choices || [["下一步 ▸", null]];
  const n = list.length, bwid = n === 1 ? .4 : (.86 - .03 * (n - 1)) / n;
  list.forEach(([label, fn], i) => button(n === 1 ? .53 : .07 + i * (bwid + .03), y + .18, bwid, .065, label, () => { const ty = types[0]; if (label!=="開始搜刮" && ty && ty.t < ty.full.length) { ty.t = ty.full.length; ty.b.text = ty.full; return; } fn && fn(); }, i === 0 && n > 1 ? "hot" : "main", 420, n > 2 ? .82 : .95));
}
// 上方狀態列：日期、時間、體力、金幣與今天的下一步
function hud(goal) {
  const s = own.story;
  el(.03, .015, .94, .055, `display:flex;align-items:center;justify-content:space-between;padding:0 12px;background:rgba(40,27,18,.85);border:2px solid #c9a46a;border-radius:12px;font:800 ${fs(.9)} sans-serif;color:#f6ead2;z-index:200`, `第 ${s.day} 日  ${hhmm(s.minute)}      ⚡${s.energy}   🪙${s.gold}   🎟${s.tickets}`);
  // 左上「下一步」提示拿掉（創作者：不喜歡左上目標，想自由做，靠分類按鈕）
  if (false && goal) el(.03, .078, .7, .045, `display:flex;align-items:center;padding:0 10px;background:rgba(255,240,205,.92);border:2px solid #6b4423;border-radius:10px;font:800 ${fs(.82)} sans-serif;color:#4a2f1c;z-index:200`, `▶ ${goal}`);
}
function icon(i, x, y, s) { return el(x, y, s, s * .5625 * 1 / .5625 * (W / H), `background:url(${ART.items}) ${(i % 4) * 33.333}% ${Math.floor(i / 4) * 33.333}%/400% 400% no-repeat;z-index:330`); }

// ---------- 房車（雙視角）----------
// 斜上方車廂（art.js vanIso）：家具一件件的圖，位置存在 story.furn／story.deco（每件 [u, v]，0～255），佈置模式可以搬
// 地板是圖上的平行四邊形：u 從裡牆（左上）到外側（右下）、v 從車頭（右上）到車尾（左下）。數字是量圖得來的
// 圖是正方形：圖上的比例 (ix, iy) → 舞台 (ix, iy*R)。地板角量自 vanIso：裡牆靠駕駛座 (.695,.376)、外側靠駕駛座 (.928,.483)、裡牆靠車尾 (.146,.635)
const R = 9 / 16;
const FL = [.4884, .3893 * R], FA = [.3322, .1666 * R], FB = [-.309, .1547 * R]; // 量自接近正方形的挑高 vanIso（地板 2:1 跟家具同斜角，創作者：長寬不要差太多）
const VAN = { x: .0507, y: -.008 * R, s: .9 }; // 底圖在舞台上的左上角與大小：縮到人物腰部就到窗台、牆約人物 3 倍高（創作者：人要看得出窗外，不是變哈比人）
// 車外營地圖（art.js outside，1920×2880）：圖上車廂量起來在 (538.7, 954.7)、寬 793.6px，跟 vanIso 對齊
const OUTW = 1920, OUTH = 2880, OUTV = 860, OUTX = 479, OUTY = 900; // 像素外景：車殼量起來比上一張短，車廂放大 1.08 倍疊上（上一版 793.6／538.7／954.7）
const MAP = { x: -2880, y: -2400, w: 7680, h: 7680 }; // 地圖外擴一圈（創作者：地圖做大一點、不要擠）。上一版 { x: -960, y: -480, w: 3840 } // 大地圖在舊座標（上面那些點位）裡的範圍：圖 2880px = 舊座標 3840
function OUT(px, py) { return P(VAN.x + (px - OUTX) * VAN.s / OUTV, VAN.y + (py - OUTY) * VAN.s * R / OUTV); }
// 鄰居營地（圖上的位置）：火堆冒煙、各自在忙的小泡泡。只是背景，點不到
const CAMP_LIFE = [{ at: [1250, 1826], smoke: true, glow: true }];
// 人的高度（畫面高的比例）：主角、隊友、喪屍同一個尺（創作者：都是人類，比例要一樣）
const HUMAN = () => .084 * CAM.z;
const IMGK = () => VAN.s * CAM.z / OUTV; // 外景圖 1px 是幾個舞台寬
// 隊友的房車（創作者：在附近，樣貌照個性）：救回來才停進來；點了開「隊友房車」。位置是外景圖上的空車位，我的
const MATE_RV = [ // 三台各隔開一個車身寬，不再互相壓到（創作者：地圖物件重疊，拉開距離）
  { c: 0, img: "rvPolice", at: [260, 430], w: 560, ar: 810 / 904, mate: [500, 520] },
  { c: 1, img: "rvChef", at: [1700, 410], w: 560, ar: 930 / 925, mate: [1500, 500] },
  { c: 2, img: "rvEng", at: [980, 470], w: 520, ar: 955 / 871, mate: [1230, 560] },
];
// 採集點（前期自己點過去採，慢；喪屍勞動是後續劇情才開）：at 機關中心、ring 喪屍繞圈的圓心、me 主角站的位置。數字是我的
const STATIONS = [
  { k: "saw", n: "砍柴機", ic: "🪵", item: 0, at: [100, 2130], me: [420, 2160], verb: "劈柴", snd: "cdn/sfx-axe-chopping-wood-log.mp3", img: "zsaw", w: 720, max: 3,
    // 合作：一隻在大轉輪裡追肉（轉輪帶凸輪舉斧頭砸木樁）、一隻踩小跑步機把木頭送上砧板、一隻在木頭架旁追肉推木頭下滑（我的設計）
    slots: [[450, 640, 0, 330, 380], [1210, 780, 0, 1100, 470], [660, 760, 0, 560, 560]], roles: ["踩轉輪舉斧頭", "推木頭下架", "踩跑步機送木頭"], acts: ["run", "push", "run"],
    // 插圖挖出來的喪屍（創作者：先畫工作插圖再挖出來做動畫）：[圖, 原圖框 x,y,w,h, 動作, 面向(-1左/1右), 肉的鉤子 x,y]
    zw: [["zwSaw0", 296, 240, 240, 400, "run", -1, 110, 250], ["zwSaw2", 1184, 384, 320, 352, "push", -1, 1096, 450], ["zwSaw1", 500, 432, 300, 352, "run", -1, -1, 0]] }, // 第一隻跑、第二隻推，綁兩隻就看得出不同（創作者：動作不應該一樣）
  { k: "pump", n: "絞盤水泵", ic: "💧", item: 7, at: [1760, 2080], me: [1470, 2120], verb: "壓水", snd: "cdn/sfx-hand-water-pump-squeak-splash.mp3", img: "zpump", w: 600, max: 2,
    slots: [[250, 690, 0, 160, 470], [1010, 380, 1, 1110, 160]], roles: ["推左邊推桿", "推右邊推桿"], acts: ["push", "push"],
    zw: [["zwPump0", 0, 0, 416, 448, "push", -1, -1, 0], ["zwPump0", 0, 0, 416, 448, "push", -1, -1, 0]] },
  { k: "line", n: "擰布機", ic: "🧵", item: 2, at: [1840, 1520], me: [1560, 1540], verb: "擰布", snd: "cdn/sfx-wet-cloth-wringing-drip.mp3", img: "zline", w: 600, max: 3,
    slots: [[1440, 820, 0, 1330, 560], [880, 900, 1, 990, 640], [420, 560, 1, 600, 200]], roles: ["搖曲柄", "把濕布餵進滾筒", "踩跑步機轉滾筒"], acts: ["crank", "feed", "run"],
    zw: [["zwLine2", 1232, 480, 304, 448, "crank", -1, -1, 0], ["zwLine1", 592, 464, 320, 448, "feed", 1, -1, 0], ["zwLine0", 296, 176, 320, 416, "run", -1, 600, 196]] }, // 第一隻就搖曲柄
  { k: "compost", n: "堆肥滾桶", ic: "🌱", item: -1, at: [800, 2600], me: [1120, 2620], verb: "翻堆肥", snd: "cdn/sfx-shovel-digging-dirt-compost.mp3", img: "zcompost", w: 640, max: 2,
    slots: [[330, 820, 1, 470, 560], [1230, 640, 0, 1250, 240]], roles: ["剷料進桶", "推桿翻滾桶"], acts: ["shovel", "push"],
    zw: [["zwComp0", 32, 208, 304, 400, "shovel", 1, -1, 0], ["zwComp1", 960, 208, 336, 416, "push", 1, 1270, 256]] }, // 第一隻就剷料
];
// 採集點吊桿尾端的鉤子位置（外景圖量的，舊座標）：top 鉤子頂、h 到肉底（創作者：吊肉太陽春，要真實）
const HOMESTEAD = [ // 地圖上居民木屋的位置（舊座標，量自 bigMap 上的木屋）
  { at: [880, -1250], label: "🏠 居民木屋", r: 420 },
  { at: [760, -1300], npc: 2 }, // 阿姨在晾衣服
  { at: [1250, -1430], npc: 0 }, // 大叔在劈柴
];
const RIGS = []; // 舊圖上的吊肉桿跟著舊機關擦掉了，肉改由每台機器的位子畫
const GATHER = { energy: 6, minutes: 30, perDay: 2 }; // 自己動手：一次 ⚡6、30 分、每點每天 2 次（我的數字）
const ZWORK = { every: 120, cap: 4, life: 3 * 1440 }; // 喪屍：每 120 分產 1、最多存 4、做滿 3 天累垮變堆肥（我的數字）
// 營地小驚喜：每天亮 3 個，點了撿東西（創作者：外面也有物資可以搜刮）。位置是我的
const LOOT = [[1220,2290],[95,2440],[1820,2790],[300,1000],[850,760],[2070,1720],[470,2850],[1550,1050]];
const LOOT_GIFTS = [[0, 2, "木材 ×2"], [1, 1, "金屬廢料 ×1"], [6, 1, "罐頭食品 ×1"], [7, 1, "飲用水 ×1"], [8, 1, "繃帶 ×1"], [-1, 15, "金幣 +15"], [-2, 1, "蘿蔔種子 ×1"]];
const lootOn = (s, i) => ((i * 5 + s.day * 3) % 8) < 3;
function campReset(s) { if (s.campDay === s.day) return; s.campDay = s.day; for (let i = 0; i < 4; i++) s.campN[i] = 0; s.lootGot = 0; }
function zMade(s, i) { const n = s.zSt[i]; return n ? Math.max(0, Math.min(ZWORK.cap, Math.floor((absMin(s) - s.zAt[i]) / ZWORK.every))) * n : 0; } // 合作：幾隻就每輪幾份（創作者：一個設施 2-3 隻合作）
const zWorn = (s, i) => s.zSt[i] && absMin(s) - s.zBorn[i] >= ZWORK.life;
let gath = null; // 正在自己採：{ i, t0 }
const PAN = { x: 0, y: 0 }; let dragS = null;

// 夜裡鄰居營火一盞一盞亮起來（創作者說好）：由遠到近，每 1.4 秒點一盞，每盞「嚓」一聲。位置是圖上的鄰居營地、秒數是我的
const CAMP_FIRES = [[548, 309], [1574, 281], [1250, 1826]]; // 像素外景：兩個空車位的火圈＋自己的營火
let nightT = -1, firesLit = 0;
function campFires() {
  if (nightT < 0) nightT = now;
  const k = CAM.z * VAN.s / OUTV;
  CAMP_FIRES.forEach((at, i) => {
    const [x, y] = OUT(...at), d = Math.max(0, i * 1.4 - (now - nightT));
    if (x < -.2 || x > 1.2 || y < -.2 || y > 1.2) return;
    const gw = 560 * k, fw = 70 * k, fh = 110 * k * W / H;
    elP(x - gw / 2, y - gw * W / H / 2, gw, gw * W / H, `z-index:2;pointer-events:none;border-radius:50%;background:radial-gradient(rgba(255,200,110,.85),rgba(255,140,50,.35) 35%,transparent 70%);opacity:0;animation:fon${i} .9s ${d}s ease-out forwards,ffl${i} .8s ${d + .9}s ease-in-out infinite alternate;@keyframes fon${i}{0%{opacity:0;transform:scale(.3)}60%{opacity:1;transform:scale(1.15)}100%{opacity:.9;transform:scale(1)}}@keyframes ffl${i}{from{opacity:.75}to{opacity:1}}`);
    elP(x - fw / 2, y - fh, fw, fh, `z-index:3;pointer-events:none;clip-path:polygon(50% 0%,62% 25%,80% 45%,88% 68%,78% 90%,50% 100%,22% 90%,12% 68%,20% 45%,38% 25%);background:linear-gradient(0deg,#fff6c8 0 22%,#ffd23f 22% 50%,#ff8a1f 50% 76%,#e8441c 76%);transform-origin:50% 100%;opacity:0;animation:fpo${i} .5s ${d}s ease-out forwards,ftg${i} .3s ${d + .5}s ease-in-out infinite alternate;@keyframes fpo${i}{0%{opacity:0;transform:scale(.2)}70%{opacity:1;transform:scale(1.3)}100%{opacity:1;transform:scale(1)}}@keyframes ftg${i}{0%{transform:scale(.9,.8) skewX(-8deg)}100%{transform:scale(1.05,1.15) skewX(8deg)}}`);
  });
}
function firesTick(night) {
  if (!night) { nightT = -1; firesLit = 0; return; }
  if (CAM.z >= 3.95 || sub === "decor" && false) return;
  if (nightT < 0) return;
  const n = Math.min(CAMP_FIRES.length, Math.floor((now - nightT) / 1.4) + 1);
  if (n > firesLit) { firesLit = n; sfx("match-strike-small-campfire-catching-whoosh", .45); }
}
function campLife(night) {
  if (night) campFires(); else nightT = -1;
  const k = CAM.z * VAN.s / OUTV * W; // 圖上 1px 是幾個畫面 px
  const ky = VAN.s * R * CAM.z / OUTV, kx = VAN.s * CAM.z / OUTV;
  campThings(night);
  CAMP_LIFE.forEach((c, i) => {
    const [x, y] = OUT(...c.at);
    if (x < -.2 || x > 1.2 || y < -.2 || y > 1.2) return;
    if (c.glow) elP(x - .06 * CAM.z, y - .03 * CAM.z, .12 * CAM.z, .06 * CAM.z, `z-index:1;pointer-events:none;border-radius:50%;background:radial-gradient(rgba(255,170,70,${night ? .6 : .35}),transparent 70%);animation:cg${i} .7s ease-in-out infinite alternate;@keyframes cg${i}{from{opacity:.6}to{opacity:1}}`);
    if (c.smoke) for (let j = 0; j < 3; j++) elP(x - .01 * CAM.z, y - .02 * CAM.z, .02 * CAM.z, .02 * CAM.z * W / H, `z-index:1;pointer-events:none;border-radius:50%;background:rgba(220,210,200,.5);opacity:0;animation:sm${i} 3.6s ${j * 1.2}s ease-out infinite;@keyframes sm${i}{0%{transform:translate(0,0) scale(.6);opacity:0}20%{opacity:.7}100%{transform:translate(${k * 30}px,-${k * 160}px) scale(2.4);opacity:0}}`);
    if (c.ic) elP(x - .045, y - .05 - .02 * CAM.z, .09, .032, `display:flex;align-items:center;justify-content:center;gap:2px;z-index:6;pointer-events:none;background:rgba(255,248,230,.88);border:1.5px solid #6b4423;border-radius:10px;font:800 ${fs(.5)} sans-serif;color:#4a2f1c;white-space:nowrap;animation:lb${i} 2.4s ${i * .37}s ease-in-out infinite;@keyframes lb${i}{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}`, `${c.ic} ${c.say}`);
  });
}
function campThings(night) {
  const s = own.story, kx = IMGK(), hh = HUMAN(), dim = night ? "brightness(.7) saturate(.8) " : "";
  campReset(s);
  const vis = (x, y) => lens === "map" || (x > -.3 && x < 1.3 && y > -.3 && y < 1.3);
  // 隊友房車＋站在車旁的隊友（同一個人的尺）
  MATE_RV.forEach((r) => {
    if (!s.cards[r.c]) return;
    const [x, y] = OUT(...r.at); if (!vis(x, y)) return;
    const w = r.w * kx, h = w * r.ar * W / H, z = 5 + Math.round(y * 100);
    const rb = { x: x - w / 2, y: y - h, w, h };
    elP(rb.x, rb.y, w, h, `background:url(${ART[r.img]}) center bottom/contain no-repeat;z-index:${z};pointer-events:none;filter:${dim}drop-shadow(0 6px 4px rgba(0,0,0,.4))`);
    taps.push([rb, z, () => visitFriend(r.c)]);
    elP(x - .095, y + .004, .19, .026, `display:flex;align-items:center;justify-content:center;background:rgba(40,27,18,.82);border-radius:8px;font:800 ${fs(.55)} sans-serif;color:#fff3d6;z-index:189;pointer-events:none;white-space:nowrap`, `${CARDS[r.c].name}的房車`);
    if (((s.invited >> r.c) & 1) || (hearth && lens==='map' && r.c===companion(s))) return; // 搬來同住的在車裡
    const [mx, my] = OUT(...r.mate), mh = hh * .95, mw = mh * .8 * H / W;
    elP(mx - mw / 2, my - mh, mw, mh, `background:url(${ART[PICK[r.c + 1]]}) center bottom/contain no-repeat;z-index:${5 + Math.round(my * 100)};pointer-events:none;transform-origin:50% 100%;animation:mb${r.c} ${2 + r.c * .3}s ease-in-out infinite;@keyframes mb${r.c}{0%,100%{transform:scale(1,1)}50%{transform:scale(1.01,1.025)}};filter:${dim}drop-shadow(0 3px 2px rgba(0,0,0,.4))`);
    taps.push([{ x: mx - mw / 2, y: my - mh, w: mw, h: mh }, 6 + Math.round(my * 100), () => visitFriend(r.c)]);
  });
  // 採集點：牌子＋（開放後）繞圈追肉的喪屍
  STATIONS.forEach((st, i) => {
    const [x, y] = OUT(...st.at); if (!vis(x, y)) return;
    const left = GATHER.perDay - s.campN[i], z = s.zSt[i], made = zMade(s, i), worn = zWorn(s, i);
    { const mw = st.w * kx, mh = mw * (1024 / 1536) * W / H; // 喪屍動力機器（新圖），腳底對齊 at
      elP(x - mw / 2, y - mh, mw, mh, `background:url(${ART[st.img]}) center/100% 100% no-repeat;z-index:${5 + Math.round(y * 100)};pointer-events:none;filter:${dim}drop-shadow(0 6px 4px rgba(0,0,0,.35))`); }
    if(!machineDay(s)){
      elP(x-.1,y-.021,.2,.032,brass+`font-size:${fs(.565)};pointer-events:none;z-index:188;border-width:1px;`,'🔒 '+st.n);
      const w=st.w*kx;taps.push([{x:x-w*.5,y:y-w*.67*R,w,h:w*.67*R+.02},130,()=>dayHint(st.n,MILL.unlockDay)]);return;
    }
    for (const k of MPART[i]) mps.push([el(0, 0, .1, .1, ""), i, k, dim]); // 會動的零件（創作者：機台運作也要有動畫）
    const bw = CAM.z<.39?.19:.24, bh = .03, tag = CAM.z<.39? st.n : z ? (worn ? `${st.ic} 累垮了 ♻` : made ? `${st.ic} ${st.n} ×${made} 可領` : `🧟×${z} ${st.n}・工作中`) : `${st.ic} ${st.n}・${st.verb} ${left}/${GATHER.perDay}`;
    elP(x - bw / 2, y - .02, bw, bh, `display:flex;align-items:center;justify-content:center;background:${z && (made || worn) ? "rgba(200,100,60,.94)" : left ? "rgba(40,27,18,.86)" : "rgba(90,80,70,.8)"};border:1.5px solid #c9a46a;border-radius:10px;font:800 ${fs(.55)} sans-serif;color:#fff3d6;z-index:188;pointer-events:none;white-space:nowrap`, tag);
    const hit = 220 * kx; taps.push([{ x: x - hit, y: y - hit * 1.2 * W / H, w: hit * 2, h: hit * 1.6 * W / H }, 4, () => { sub = "stn" + i; sfx("soft-pop-bubble-ui", .4); dirty = true; }]);
    for (let j = 0; j < Math.min(z, st.slots.length); j++) zbs.push([el(0, 0, .1, .1, ""), i, j, el(0, 0, .1, .1, ""), el(0, 0, .1, .1, "")]);
  });
  // 居民木屋：直接在營地地圖上（創作者：不要另外的居民據點，拜訪、搜刮、守院子都在這張圖點）
  HOMESTEAD.forEach((h, j) => {
    const [x, y] = OUT(...h.at); // 不用 vis：拖過去不會重畫，木屋在畫面外也要先擺好
    if(s.day<DAYS.daily){
      if(h.label){const rad=h.r*kx;elP(x-.108,y+.004,.216,.031,brass+`pointer-events:none;z-index:189;border-width:1px;font-size:${fs(.56)};`,'🔒 居民木屋');
        taps.push([{x:x-rad,y:y-rad*1.4*R,w:rad*2,h:rad*1.8*R},128,()=>dayHint('居民木屋',DAYS.daily)]);}
      return;
    }
    if (h.npc !== undefined) {
      const mh = hh * .95, mw = mh * .8 * H / W, f = h.npc;
      elP(x - mw / 2, y - mh, mw, mh, `background:url(${ART.neighbors}) ${f * 33.333}% 0%/400% 200% no-repeat;z-index:${5 + Math.round(y * 100)};pointer-events:none;animation:nb${j} .9s steps(1) infinite;@keyframes nb${j}{0%{background-position:${f * 33.333}% 0%}50%{background-position:${f * 33.333}% 100%}};filter:${dim}drop-shadow(0 3px 2px rgba(0,0,0,.4))`);
      taps.push([{ x: x - mw / 2, y: y - mh, w: mw, h: mh }, 6 + Math.round(y * 100), () => { sub = "home"; sfx("soft-pop-bubble-ui", .4); dirty = true; }]);
    }
    if (h.label) { elP(x - .1, y + .004, .2, .026, `display:flex;align-items:center;justify-content:center;background:rgba(40,27,18,.82);border-radius:8px;font:800 ${fs(.55)} sans-serif;color:#fff3d6;z-index:189;pointer-events:none;white-space:nowrap`, h.label);
      const hr = h.r * kx; taps.push([{ x: x - hr, y: y - hr * 1.4 * W / H, w: hr * 2, h: hr * 1.8 * W / H }, 4, () => { sub = "home"; sfx("soft-pop-bubble-ui", .4); dirty = true; }]); }
  });
  // 吊桿上的鐵鏈鉤生肉，蓋住圖上的舊肉，慢慢晃
  if(machineDay(s))RIGS.forEach((g, j) => {
    const [x, y] = OUT(...g.at); if (!vis(x, y)) return;
    const hh2 = g.h * 1.25 * kx * R, ww = g.h * 1.25 * .667 * kx;
    elP(x - ww / 2, y, ww, hh2, `background:url(${ART.meathook}) center top/contain no-repeat;z-index:${6 + Math.round(y * 100)};pointer-events:none;transform-origin:50% 0;animation:rig${j} ${2.2 + j * .3}s ease-in-out infinite alternate;@keyframes rig${j}{from{transform:rotate(-4deg)}to{transform:rotate(4deg)}};filter:${dim}drop-shadow(0 3px 2px rgba(0,0,0,.4))`);
  });
  // 小驚喜：草叢裡半藏的小寶箱，偶爾鎖頭閃一下（創作者：用寶箱、插圖挖出來、有提示但不要太明顯）
  LOOT.forEach((at, i) => {
    const got = (s.lootGot >> i) & 1, op = lootOpen[i] && now - lootOpen[i] < 2.4;
    if (!lootOn(s, i) || (got && !op)) return;
    // 不讓全圖的名牌壓住草叢裡的寶箱。位置跟著同一片草地縮放。
    const [x,y]=OUT(...at); if(!vis(x,y))return;
    const fw = Math.max(.142,430*kx), fh = fw*R, z = 175;
    if (op) {
      elP(x - fw / 2, y - fh * .65, fw, fh, `background:url(${ART.chest1}) center/contain no-repeat;z-index:${z};pointer-events:none;animation:co${i} 2.4s ease-out both;@keyframes co${i}{0%{transform:scale(1.08,.9)}12%{transform:scale(.96,1.08)}25%{transform:scale(1)}75%{opacity:1}100%{opacity:0}};filter:${dim}drop-shadow(0 0 ${fs(.6)} #ffd27a)`);
      lootPop[i].forEach(([e, dx, dl], j) => elP(x - .02, y - fh * .5, .04, .04 * W / H, `display:flex;align-items:center;justify-content:center;font-size:${fs(1.3)};z-index:${z + 1};pointer-events:none;opacity:0;animation:cp${i}_${j} 1.5s ${dl}s ease-out both;@keyframes cp${i}_${j}{0%{opacity:0;transform:translate(0,0) scale(.4)}20%{opacity:1}60%{transform:translate(${dx}px,-70px) scale(1.15);opacity:1}100%{transform:translate(${dx * 1.3}px,-95px) scale(1);opacity:0}}`, e));
      return;
    }
    const d = (i * 1.37) % 5;
    elP(x - fw / 2, y - fh * .65, fw, fh, `background:url(${ART.chest0}) center/contain no-repeat;z-index:${z};pointer-events:none;filter:${dim}drop-shadow(0 2px 2px rgba(0,0,0,.35))`);
    // 鎖頭上的一小下閃光：每 5～6 秒亮 0.4 秒，不刻意找會錯過
    elP(x + fw * .07 - .015, y - fh * .17 - .015 * W / H, .03, .03 * W / H, `display:flex;align-items:center;justify-content:center;font-size:${fs(.9)};color:#fff6c8;z-index:${z + 1};pointer-events:none;opacity:0;text-shadow:0 0 6px #ffe680;animation:gl${i} ${5 + (i % 3) * .6}s ${d}s linear infinite;@keyframes gl${i}{0%,88%,100%{opacity:0;transform:scale(.3) rotate(0)}93%{opacity:1;transform:scale(1.2) rotate(45deg)}}`, "✦");
    const hr = Math.max(.092, fw * .55); taps.push([{ x: x - hr / 2, y: y - fh * .54, w: hr, h: fh * .8 }, 999, () => lootTake(i)]);
  });
}
const lootOpen = [], lootPop = [];
function lootTake(i) {
  const s = own.story; if ((s.lootGot >> i) & 1) return;
  s.lootGot |= 1 << i;
  const [k, n, label] = LOOT_GIFTS[(s.day * 13 + i * 7) % LOOT_GIFTS.length];
  if (k >= 0) receive(s,k,n); else if (k === -1) s.gold += n; else s.seeds[0] += n;
  lootOpen[i] = now; const em = k === -1 ? "🪙" : k === -2 ? "🌱" : ["🪵", "🔩", "", "", "", "", "🥫", "💧", "🩹"][k] || "🎁";
  lootPop[i] = [[em, -26, .25], [em, 22, .4], ["✨", 0, .15]];
  sfx("wooden-chest-lid-creak-open", .6); setTimeout(() => sfx("magical-card-reveal-sparkle-chime", .55), 350); haptic("heavy"); toast(`📦 草叢裡的小寶箱：${label}`); dirty = true; setTimeout(() => { dirty = true; }, 2500);
}
let zbs = [];
function zbTick() {
  const s = own.story, kx = IMGK();
  for (const [b, i, j, mb, lb] of zbs) { if (b.style === undefined) continue;
    const st = STATIONS[i]; if (!st || !st.zw || !st.zw[j]) continue;
    let [key, bx, by, bw, bh, act, dir, hx, hy] = st.zw[j]; const worn = zWorn(s, i);
    const [ax, ay] = OUT(...st.at), mw = st.w * kx, mh = mw * (1024 / 1536) * W / H, L = ax - mw / 2, T = ay - mh;
    const X = (px) => L + px / 1536 * mw, Y = (py) => T + py / 1024 * mh;
    let zBack = false, flip = false;
    if (i === 1) { // 絞盤水泵：兩隻各推一根推桿繞圈走（推桿由程式畫，一起轉）
      const th = pumpAng(s) + j * Math.PI, R0 = PUMP.r * .82;
      const fx = PUMP.cx + Math.cos(th) * R0, fy = PUMP.cy + Math.sin(th) * R0 * PUMP.k + PUMP.foot;
      bx = fx - bw / 2; by = fy - bh; flip = -Math.sin(th) > 0; zBack = Math.sin(th) < 0;
    }
    const x = X(bx), y = Y(by), w = bw / 1536 * mw, h = bh / 1024 * mh, px = w * W; // px：這隻在畫面上幾個 px 寬
    const zz = 5 + Math.round(ay * 100) + (zBack ? -2 : 3);
    // 吊肉：鉤子上掛一塊，追肉的那隻臉前面
    if (mb && mb.style !== undefined) {
      if (hx < 0) { if (mb._off !== 1) { move(mb, 0, 0, 0, 0, "display:none"); mb._off = 1; } }
      else { mb._off = 0; const mH = 150 / 1024 * mh, mW = mH * .667 * H / W, sw = Math.sin(now * 2.3 + j) * 6;
        move(mb, X(hx) - mW / 2, Y(hy), mW, mH, `background:url(${ART.meathook}) center top/contain no-repeat;z-index:${zz - 1};pointer-events:none;transform-origin:50% 0;transform:rotate(${sw.toFixed(2)}deg);filter:drop-shadow(0 3px 2px rgba(0,0,0,.4))`); }
    }
    // 挖出來的喪屍拆成上半身＋下半身兩塊，照工作各自動（我的動法）：
    // 跑＝腿前後交叉＋身體上下顛；推＝整隻前傾往前頂再退半步；搖＝上半身跟著曲柄畫圈；剷＝彎腰鏟下去再挺身拋；餵＝雙手往滾筒送再收回
    const sp = worn ? .35 : 1, d = dir * (flip ? -1 : 1);
    let tx = 0, ty = 0, rot = 0, lx = 0, lsk = 0, lsy = 1;
    if (act === "run") { const p = now * 3.2 * sp * Math.PI + j; ty = -Math.abs(Math.sin(p)) * .06 * px; rot = d * (4 + Math.sin(p * 2) * 3); lsk = Math.sin(p) * 24; lsy = 1 - Math.abs(Math.cos(p)) * .06; }
    else if (act === "push") { const c = (now * .7 * sp + j * .4) % 1, e = c < .55 ? Math.sin(c / .55 * Math.PI / 2) : Math.cos((c - .55) / .45 * Math.PI / 2); tx = d * e * .13 * px; lx = d * e * .07 * px; rot = d * (4 + e * 12); lsk = -d * (e * 10) + Math.sin(c * Math.PI * 4) * 4; ty = -Math.abs(Math.sin(c * Math.PI * 4)) * .015 * px; }
    else if (act === "crank") { const a = (now * 160 * sp) * Math.PI / 180; tx = Math.cos(a) * .08 * px; ty = Math.sin(a) * .08 * px; rot = d * Math.sin(a) * 10; lsy = 1 + Math.sin(a) * .03; }
    else if (act === "shovel") { const c = (now * .55 * sp + j * .3) % 1; const e = c < .4 ? Math.sin(c / .4 * Math.PI / 2) : c < .55 ? 1 : Math.cos((c - .55) / .45 * Math.PI / 2); rot = d * e * 26; ty = e * .07 * px; tx = d * e * .04 * px; lsy = 1 - e * .06; }
    else if (act === "feed") { const c = (now * .75 * sp + j * .3) % 1, e = (1 - Math.cos(c * Math.PI * 2)) / 2; tx = d * e * .14 * px; rot = d * e * 12; lx = d * e * .02 * px; }
    if (worn) rot += d * -6;
    // 逐格動作（創作者：拆半身晃看不懂在做什麼）：每隻照插圖畫了四格真動作，換格播放；腳底對齊原來的位置
    const sheet = ART[key.replace("zw", "zs")];
    if (sheet) {
      const fps = { run: 8, push: 3.2, crank: 4.5, shovel: 2.6, feed: 2.4 }[act] || 4, fr = Math.floor(now * fps * sp + j * 1.7) % 4;
      const sh = h * 1.08, sw = sh * (720 / 1024) * H / W, sx = x + w / 2 - sw / 2, sy = y + h - sh;
      move(b, sx, sy, sw, sh, `background:url(${sheet}) ${(fr * 33.333).toFixed(3)}% 0/400% 100% no-repeat;pointer-events:none;z-index:${zz + 1};${flip ? "transform:scaleX(-1);" : ""}filter:${worn ? "saturate(.4) brightness(.8) " : ""}drop-shadow(0 3px 2px rgba(0,0,0,.45))`);
      if (lb && lb.style !== undefined && lb._off !== 1) { move(lb, 0, 0, 0, 0, "display:none"); lb._off = 1; }
      continue;
    }
    const img = `background:url(${ART[key]}) center/100% 100% no-repeat;pointer-events:none;`, fl = flip ? "scaleX(-1) " : "", fil = `filter:${worn ? "saturate(.4) brightness(.8) " : ""}drop-shadow(0 3px 2px rgba(0,0,0,.45))`;
    // 上半身（頭、手、軀幹）：以腰為軸
    move(b, x, y, w, h, `${img}z-index:${zz + 1};clip-path:inset(0 0 40% 0);transform-origin:50% 60%;transform:${fl}translate(${(flip ? -tx : tx).toFixed(1)}px,${ty.toFixed(1)}px) rotate(${(flip ? -rot : rot).toFixed(2)}deg);${fil}`);
    // 下半身（腿、腳）：以腰為軸前後擺
    if (lb && lb.style !== undefined) move(lb, x, y, w, h, `${img}z-index:${zz};clip-path:inset(56% 0 0 0);transform-origin:50% 58%;transform:${fl}translate(${(flip ? -lx : lx).toFixed(1)}px,0) skewX(${(flip ? -lsk : lsk).toFixed(2)}deg) scaleY(${lsy.toFixed(3)});${fil}`);
  }
}
// 機台會動的零件（我的設計）：砍柴機斧頭槓桿被凸輪抬起再砸下、水泵兩根推桿繞圈、擰布機曲柄轉、堆肥滾桶輪輻轉，各帶木屑／水花／土屑
const MPART = [["arm", "p0", "p1", "p2", "p3"], ["bar", "p0", "p1", "p2"], ["crank", "p0", "p1", "p2"], ["disc", "front", "p0", "p1", "p2"]];
const PUMP = { cx: 628, cy: 345, r: 560, k: .43, foot: 330 }; // 推桿中心（原圖）、半徑、斜看壓扁比例、推桿到地面
let mps = [];
const mRun = (s, i) => (s.zSt[i] > 0 && !zWorn(s, i)) || (gath && gath.i === i);
const pumpAng = (s) => (mRun(s, 1) ? now * .55 : 0) + .35;
function mpTick() {
  const s = own.story, kx = IMGK();
  for (const [b, i, k, dim] of mps) { if (b.style === undefined) continue;
    const st = STATIONS[i], [ax, ay] = OUT(...st.at), mw = st.w * kx, mh = mw * (1024 / 1536) * W / H, L = ax - mw / 2, T = ay - mh;
    const X = (px) => L + px / 1536 * mw, Y = (py) => T + py / 1024 * mh, Wd = (px) => px / 1536 * mw, Ht = (py) => py / 1024 * mh;
    const z0 = 5 + Math.round(ay * 100), run = mRun(s, i), f = dim ? `filter:${dim};` : "";
    if (k === "arm") { // 斧頭：1.6 秒一輪，慢慢抬 10°，0.15 秒砸下
      const c = (now / 1.6) % 1, a = run ? (c < .8 ? -10 * Math.sin(c / .8 * Math.PI / 2) : -10 * (1 - (c - .8) / .2) * (c < .85 ? 1 : 0)) : 0;
      move(b, X(686), Y(388), Wd(457), Ht(335), `background:url(${ART.sawArm}) center/100% 100% no-repeat;z-index:${z0 + 1};pointer-events:none;transform-origin:${((650 - 686) / 457 * 100).toFixed(1)}% ${((425 - 388) / 335 * 100).toFixed(1)}%;transform:rotate(${a.toFixed(2)}deg);${f}`);
      if (run && c > .8 && c < .83 && b._hit !== Math.floor(now / 1.6)) { b._hit = Math.floor(now / 1.6); if (CAM.z < 3.95) try { sound("cdn/sfx-axe-chopping-wood-log.mp3", undefined, { gain: .12 }); } catch (e) {} }
    } else if (k === "bar") { // 推桿：一根長木桿穿過中心，斜看壓扁，繞圈
      const th = pumpAng(s), R0 = PUMP.r;
      move(b, X(PUMP.cx - R0), Y(PUMP.cy - R0), Wd(2 * R0), Ht(2 * R0), `z-index:${z0 + 1};pointer-events:none;transform:scaleY(${PUMP.k}) rotate(${(th * 180 / Math.PI).toFixed(1)}deg);background:linear-gradient(180deg,transparent calc(50% - ${(Ht(48) * H).toFixed(1)}px),#2a1a10 calc(50% - ${(Ht(48) * H).toFixed(1)}px),#c47a3e calc(50% - ${(Ht(36) * H).toFixed(1)}px),#e09a5a 50%,#8a4f26 calc(50% + ${(Ht(36) * H).toFixed(1)}px),#2a1a10 calc(50% + ${(Ht(48) * H).toFixed(1)}px),transparent calc(50% + ${(Ht(48) * H).toFixed(1)}px));-webkit-mask:linear-gradient(90deg,transparent 4%,#000 4.5%,#000 95.5%,transparent 96%);mask:linear-gradient(90deg,transparent 4%,#000 4.5%,#000 95.5%,transparent 96%);${f}`);
    } else if (k === "crank") { // 曲柄：繞軸一直轉
      const a = run ? (now * 160) % 360 : 0;
      move(b, X(1222), Y(528), Wd(211), Ht(215), `background:url(${ART.lineCrank}) center/100% 100% no-repeat;z-index:${z0 + 1};pointer-events:none;transform-origin:${(10 / 211 * 100).toFixed(1)}% ${(24 / 215 * 100).toFixed(1)}%;transform:rotate(${a.toFixed(1)}deg);${f}`);
    } else if (k === "disc") { // 堆肥滾桶：輪輻轉（圓圖壓回橢圓）
      const a = run ? (now * 70) % 360 : 0;
      move(b, X(655 - 205), Y(445 - 205), Wd(410), Ht(410), `background:url(${ART.compDisc}) center/100% 100% no-repeat;z-index:${z0 + 1};pointer-events:none;transform:scaleX(${(140 / 205).toFixed(3)}) rotate(${a.toFixed(1)}deg);${f}`);
    } else if (k === "front") {
      move(b, X(585), Y(192), Wd(710), Ht(577), `background:url(${ART.compFront}) center/100% 100% no-repeat;z-index:${z0 + 2};pointer-events:none;${f}`);
    } else { // 木屑／水滴／土屑
      const n = +k[1];
      if (!run || CAM.z >= 3.95 && false) { if (b._off !== 1) { move(b, 0, 0, 0, 0, "display:none"); b._off = 1; } continue; }
      b._off = 0;
      let px, py, sz, col, op = 1;
      if (i === 0) { const c = (now / 1.6) % 1, t = c < .8 ? 1 : (c - .8) / .2; px = 1080 + (n - 1.5) * 60 * t * 2.2; py = 680 - Math.sin(t * Math.PI) * (90 + n * 25); sz = 26; col = "#e8c48a"; op = c < .8 ? 0 : 1 - t * .6; }
      else if (i === 1) { const t = (now * 1.3 + n / 3) % 1; px = 1125 + (n - 1) * 30 * t; py = 640 + t * 130; sz = 18 - t * 6; col = "#9fd8ff"; op = 1 - t * .5; }
      else if (i === 2) { const t = (now * 1.1 + n / 3) % 1; px = 920 + n * 45; py = 700 + t * 80; sz = 14; col = "#bfe4ff"; op = 1 - t; }
      else { const t = (now * .9 + n / 3) % 1; px = 600 + n * 70 + t * 40; py = 640 - Math.sin(t * Math.PI) * 120; sz = 22; col = "#6b4a2a"; op = 1 - t * .7; }
      move(b, X(px) - Wd(sz) / 2, Y(py) - Ht(sz) / 2, Wd(sz), Ht(sz), `background:${col};border:1px solid rgba(0,0,0,.35);border-radius:${i === 1 || i === 2 ? "50% 50% 50% 50% / 60% 60% 40% 40%" : "3px"};opacity:${op.toFixed(2)};z-index:${z0 + 3};pointer-events:none;transform:rotate(${(now * 300 + n * 90) % 360}deg)`);
    }
  }
}
let gathB = null;
function gatherSnd(i) { try { // 每個採集點自己的聲音（檔名要寫完整）
  if (i === 0) sound("cdn/sfx-axe-chopping-wood-log.mp3", undefined, { gain: .45 });
  else if (i === 1) sound("cdn/sfx-hand-water-pump-squeak-splash.mp3", undefined, { gain: .45 });
  else if (i === 2) sound("cdn/sfx-wet-cloth-wringing-drip.mp3", undefined, { gain: .45 });
  else sound("cdn/sfx-shovel-digging-dirt-compost.mp3", undefined, { gain: .45 });
} catch (e) {} }
function gatherTick() {
  if (!gath) { if (gathB && gathB.style !== undefined) move(gathB, 0, 0, 0, 0, "display:none"); return; }
  const st = STATIONS[gath.i], t = now - gath.t0;
  if (gathB && gathB.style !== undefined) {
    const [x, y] = OUT(...st.me), h = HUMAN(), w = h * H / W, f = Math.floor(t / .32) % 2;
    move(gathB, x - w / 2, y - h, w, h, `background:url(${ART.heroGather}) ${gath.i * 33.333}% ${f * 100}%/400% 200% no-repeat;z-index:${6 + Math.round(y * 100)};pointer-events:none;filter:drop-shadow(0 3px 2px rgba(0,0,0,.4))`); dress(gathB, "heroGather");
    if (f !== gath.f) { gath.f = f; if (f) gatherSnd(gath.i); }
  }
  if (t > 2.6) { const s = own.story, i = gath.i; gath = null;
    s.energy = Math.max(0, s.energy - GATHER.energy); s.minute = Math.max(s.minute,Math.min(1070, s.minute + GATHER.minutes)); s.campN[i] += 1;
    if (st.item >= 0) { s.items[st.item] += 1; toast(`${st.ic} ${ITEMS[st.item]} +1（今天還能${st.verb} ${GATHER.perDay - s.campN[i]} 次）`); }
    else { const k = (s.day + i + s.campN[i]) % 3; s.seeds[k] += 1; toast(`🌱 翻出一顆${["蘿蔔", "藥草", "棉花"][k]}種子`); }
    haptic("soft"); dirty = true; }
}
function homePanel() {
  const s = own.story, visited = (s.visited >> 3) & 1, dug = s.played & 32, yard = s.played & 8;
  const shade = el(0, 0, 1, 1, "background:rgba(10,8,6,.45);z-index:300", undefined, true); btns.push([shade, () => { sub = ""; dirty = true; }]);
  el(.06, .27, .88, .46, "background:rgba(40,27,18,.96);border:3px solid #c9a46a;border-radius:16px;z-index:301;box-shadow:0 8px 20px rgba(0,0,0,.55)");
  el(.1, .285, .8, .05, `font:900 ${fs(1.05)} sans-serif;color:#ffd99a;z-index:302`, "🏠 居民木屋");
  el(.1, .335, .8, .07, `font:600 ${fs(.66)} sans-serif;line-height:1.45;color:#f6ead2;z-index:302`, s.day === 1 && !visited ? "兩間木屋和一台舊廂型車圍著小院子。晾衣繩旁的阿姨朝你招手。" : "阿姨在晾衣服，大叔在劈柴。圍籬外偶爾有感染者晃過去。");
  const gift = s.day % 2 ? [7, 2] : [2, 2];
  button(.1, .41, .8, .065, visited ? "👋 今天拜訪過了，明天再來" : "👋 拜訪阿姨（20 分）", () => {
    if (visited) { sfx("soft-error-buzz", .4); return toast("阿姨在午睡，明天再來"); }
    s.visited |= 1 << 3; s.items[gift[0]] += gift[1]; s.minute = Math.max(s.minute,Math.min(1070, s.minute + 20)); sfx("soft-paper-page-turn", .5);
    toast(s.day === 1 ? `「新來的？水要省著喝。」${ITEMS[gift[0]]} +${gift[1]}` : `「又是你呀，晚上關好門。」${ITEMS[gift[0]]} +${gift[1]}`); dirty = true;
  }, visited ? "main" : "hot", 303, .78);
  button(.1, .49, .8, .065, dug ? "📦 雜物今天翻過了" : "📦 翻木屋旁的雜物（⚡6・20 分）", () => {
    if (dug) { sfx("soft-error-buzz", .4); return toast("今天翻過了，明天再來"); }
    if (s.energy < 6) { sfx("soft-error-buzz", .4); return toast("體力不夠了"); }
    const pool = [[0, 2], [2, 1], [6, 1], [7, 1], [1, 1]], a = pool[Math.floor(Math.random() * pool.length)], b = pool[Math.floor(Math.random() * pool.length)], g = 5 + Math.floor(Math.random() * 6);
    s.played |= 32; s.energy -= 6; s.minute = Math.max(s.minute,Math.min(1070, s.minute + 20)); receive(s,a[0],a[1]); receive(s,b[0],b[1]); s.gold += g;
    sfx("rummaging-through-wooden-crate", .8); haptic("soft"); toast(`翻到：${ITEMS[a[0]]} +${a[1]}、${ITEMS[b[0]]} +${b[1]}、🪙 +${g}`); dirty = true;
  }, dug ? "main" : "hot", 303, .78);
  button(.1, .57, .8, .065, yard ? "🧟 院子今天守過了" : "🧟 幫忙守院子（⚡10）", () => { if (yard) { sfx("soft-error-buzz", .4); return toast("今天守過了"); } startMini("zuma"); }, yard ? "main" : "hot", 303, .78);
  button(.3, .655, .4, .05, "關閉", () => { sub = ""; dirty = true; }, "ghost", 303, .75);
}
function stationPanel(i) {
  const s = own.story, st = STATIONS[i], left = GATHER.perDay - s.campN[i];
  const shade = el(0, 0, 1, 1, "background:rgba(10,8,6,.45);z-index:300", undefined, true); btns.push([shade, () => { sub = ""; dirty = true; }]);
  el(.06, .3, .88, .47, "background:rgba(40,27,18,.96);border:3px solid #c9a46a;border-radius:16px;z-index:301;box-shadow:0 8px 20px rgba(0,0,0,.55)");
  el(.1, .315, .8, .05, `font:900 ${fs(1.05)} sans-serif;color:#ffd99a;z-index:302`, `${st.ic} ${st.n}`);
  el(.1, .365, .8, .06, `font:600 ${fs(.68)} sans-serif;line-height:1.45;color:#f6ead2;z-index:302`, st.item >= 0 ? `自己動手${st.verb}，一次拿到 1 份${ITEMS[st.item]}。` : "自己動手翻堆肥，有時翻出一顆種子。");
  button(.1, .43, .8, .065, left > 0 ? `🙋 自己${st.verb}（⚡${GATHER.energy}・${GATHER.minutes} 分）今天 ${left}/${GATHER.perDay}` : `今天${st.verb}累了，明天再來`, () => {
    if (left <= 0) { sfx("soft-error-buzz", .4); return toast("今天做夠了，睡一覺再來"); }
    if (s.energy < GATHER.energy) { sfx("soft-error-buzz", .4); return toast("體力不夠了"); }
    if (s.minute + GATHER.minutes > 1070) { sfx("soft-error-buzz", .4); return toast("天太黑了，明天再來"); }
    sub = ""; gath = { i, t0: now, f: -1 }; dirty = true;
  }, left > 0 ? "hot" : "main", 303, .78);
  // 喪屍勞動：後續劇情才開放
  const zy = .515;
  if (!s.zUnlock) {
    hitBox(.1,zy,.77,.152,'',()=>toast('第 6 日起，到金黃草原的農莊，\n帶活捉的感染者向老農學綁法。'),'border-radius:12px;',304);
    el(.1, zy, .8, .152, `display:flex;flex-direction:column;justify-content:center;gap:6px;padding:8px 12px;background:rgba(0,0,0,.35);border:2px dashed #8a7a5a;border-radius:12px;font:700 ${fs(.64)} sans-serif;line-height:1.45;color:#c9b89a;z-index:302;white-space:pre-line`, `🔒 喪屍勞動・到草原農莊向老農學綁法\n到時候活捉的感染者能綁在這裡，追著吊肉一直轉，自己產${st.item >= 0 ? ITEMS[st.item] : "堆肥"}。累垮了就丟進堆肥桶，換菜園的種子。`);
  } else if (!s.zSt[i]) {
    const has = s.caught || s.machine > 0;
    el(.1, zy, .8, .07, `font:700 ${fs(.64)} sans-serif;line-height:1.45;color:#f6ead2;z-index:302`, `🧟 綁感染者上去：每 ${ZWORK.every / 60} 小時一輪，幾隻合作就產幾份（最多 ${st.max} 隻：${st.roles.join("、")}）。做滿 3 天會累垮。`);
    button(.1, zy + .08, .8, .065, has ? "🪢 綁一隻感染者上去" : "沒有活捉的感染者：去村外公路抓", () => {
      if (!has) { sfx("soft-error-buzz", .4); return toast("出門 → 公路近戰，最後一隻選活捉。"); }
      if (s.caught) s.caught = 0; else s.machine = 0;
      const m = absMin(s); s.zSt[i] = 1; s.zAt[i] = m; s.zBorn[i] = m;
      sfx("chain-rattle-metal-clank", .8); haptic("heavy"); toast(`牠盯著吊肉，開始繞著${st.n}跑！`); sub = ""; dirty = true;
    }, has ? "hot" : "main", 303, .78);
  } else {
    { // 放大看牠們在做什麼：每隻一格，逐格動作＋職務名（我的版面）
      const n = Math.min(s.zSt[i], st.zw.length), cw = .84 / n;
      el(.06, .02, .88, .27, "background:linear-gradient(#3b5a3a,#2a3f28);border:3px solid #c9a46a;border-radius:16px;z-index:301;box-shadow:0 8px 20px rgba(0,0,0,.55)");
      for (let j = 0; j < n; j++) {
        const [key, , , , , act] = st.zw[j], sheet = ART[key.replace("zw", "zs")], sec = { run: .5, push: 1.25, crank: .9, shovel: 1.55, feed: 1.65 }[act] || 1;
        const ch = .215, cwid = Math.min(cw * .9, ch * (720 / 1024) * H / W), cx = .08 + cw * j + (cw - cwid) / 2;
        if (sheet) el(cx, .03, cwid, ch, `background:url(${sheet}) 0 0/400% 100% no-repeat;z-index:302;pointer-events:none;${zWorn(s, i) ? "filter:saturate(.4) brightness(.8);" : ""}animation:zsa${i}${j} ${sec}s steps(4) infinite;@keyframes zsa${i}${j}{from{background-position:0% 0}to{background-position:133.333% 0}}`);
        el(.08 + cw * j, .248, cw, .035, `display:flex;align-items:center;justify-content:center;font:800 ${fs(.55)} sans-serif;color:#fff3d6;z-index:303;white-space:nowrap`, st.roles[j]);
      }
    }
    const made = zMade(s, i), worn = zWorn(s, i), days = Math.max(0, ZWORK.life - (absMin(s) - s.zBorn[i])) / 1440;
    const n = s.zSt[i], has = s.caught || s.machine > 0;
    el(.1, zy - .035, .8, .04, `font:700 ${fs(.58)} sans-serif;color:#f6ead2;z-index:302;white-space:nowrap;overflow:hidden`, worn ? "🧟 牠們跑不動了。" : `🧟×${n} 合作：${st.roles.slice(0, n).join("・")}・存 ${made}/${ZWORK.cap * n}・剩 ${days.toFixed(1)} 天`);
    if (!worn && n < st.max) button(.1, zy + .005, .8, .045, has ? `🪢 再綁一隻：${st.roles[n]}（每輪多 1 份）` : `再一隻能${st.roles[n]}：去村外公路抓`, () => {
      if (!has) { sfx("soft-error-buzz", .4); return toast("出門 → 公路近戰，最後一隻選活捉。"); }
      if (s.caught) s.caught = 0; else s.machine = 0;
      const m = absMin(s), done = Math.floor((m - s.zAt[i]) / ZWORK.every);
      if (done > 0) { const got = Math.min(ZWORK.cap, done) * s.zSt[i]; if (st.item >= 0) s.items[st.item] += got; else s.seeds[(s.day + i) % 3] += got; }
      s.zSt[i] += 1; s.zAt[i] = m;
      sfx("chain-rattle-metal-clank", .8); haptic("heavy"); toast(`第 ${s.zSt[i]} 隻上工：${st.roles[s.zSt[i] - 1]}！`); sub = ""; dirty = true;
    }, has ? "hot" : "main", 303, .72);
    button(.1, zy + .055, .39, .065, `領取 ×${made}`, () => {
      if (!made) { sfx("soft-error-buzz", .4); return toast("還沒做出東西"); }
      if (st.item >= 0) s.items[st.item] += made; else s.seeds[(s.day + i) % 3] += made;
      s.zAt[i] += made / s.zSt[i] * ZWORK.every; sfx("wooden-block-place-click", .6); toast(`${st.ic} 領了 ${made} 份`); dirty = true;
    }, made ? "hot" : "main", 303, .8);
    button(.51, zy + .055, .39, .065, worn ? "♻ 丟進堆肥（種子 +2）" : "♻ 提早放下來", () => {
      if (made) { if (st.item >= 0) s.items[st.item] += made; else s.seeds[0] += made; }
      s.zSt[i] = 0; if (worn) { s.seeds[(s.day + i) % 3] += 2; toast("堆肥桶多了一大坨……蘿蔔種子會長得很好。種子 +2"); } else toast("牠被解下來，拖回林子裡了");
      sfx("shovel-digging-dirt-compost", .6); dirty = true;
    }, "main", 303, .72);
  }
  button(.255,.692,.425,.061,"關閉",()=>sheet(""),"main",310,.85);
}

// ---------- 捏角色（創作者：自己捏角色外觀）：主角圖挖出頭髮／皮膚／外套／圍巾的灰階層，疊上去再染色。0 是原本的樣子；顏色是我的 ----------
const AV = [
  { n: "髮色", list: [["原本", "#6b3f2a", ""], ["烏黑", "#2a2428", "sepia(.4) saturate(.6) brightness(.5)"], ["淺金", "#e8c070", "sepia(1) saturate(2.2) hue-rotate(5deg) brightness(2.1)"], ["酒紅", "#9a2e2e", "sepia(1) saturate(4) hue-rotate(-35deg) brightness(1.15)"], ["櫻粉", "#f2a0bc", "sepia(1) saturate(2.6) hue-rotate(300deg) brightness(2)"], ["霧藍", "#5d7fb0", "sepia(1) saturate(2.4) hue-rotate(175deg) brightness(1.5)"], ["銀白", "#d9dbe2", "sepia(.15) brightness(2.3) contrast(.85)"], ["墨綠", "#3f6a48", "sepia(1) saturate(2) hue-rotate(80deg) brightness(1.1)"]] },
  { n: "膚色", list: [["原本", "#f8c8ac", ""], ["白皙", "#fbe2d2", "sepia(.25) saturate(1.4) brightness(1)"], ["小麥", "#d9a275", "sepia(1) saturate(1.3) brightness(.86)"], ["蜜糖", "#b07650", "sepia(1) saturate(1.5) brightness(.68)"], ["深棕", "#7a4a32", "sepia(1) saturate(1.5) brightness(.48)"]] },
  { n: "外套", list: [["原本", "#5a5a32", ""], ["磚紅", "#9a3a2a", "sepia(1) saturate(4) hue-rotate(-30deg) brightness(1.7)"], ["海軍藍", "#2e4a78", "sepia(1) saturate(3) hue-rotate(185deg) brightness(1.5)"], ["芥末黃", "#c49a2a", "sepia(1) saturate(3) hue-rotate(5deg) brightness(2.4)"], ["灰藍", "#6a7682", "sepia(.3) saturate(.8) hue-rotate(170deg) brightness(1.8)"], ["葡萄紫", "#5e3a72", "sepia(1) saturate(2.5) hue-rotate(240deg) brightness(1.5)"], ["炭黑", "#2c2a2a", "brightness(.9)"]] },
  { n: "圍巾", list: [["原本", "#f0d8b8", ""], ["紅", "#d0463a", "sepia(1) saturate(5) hue-rotate(-35deg) brightness(.85)"], ["天藍", "#7ab4e0", "sepia(1) saturate(3) hue-rotate(170deg) brightness(.95)"], ["草綠", "#8ab858", "sepia(1) saturate(3) hue-rotate(50deg) brightness(.85)"], ["粉紅", "#f2a6c0", "sepia(1) saturate(2.4) hue-rotate(300deg) brightness(1)"], ["深灰", "#5a5a60", "brightness(.45)"]] },
];
const avF = (k, i) => (AV[k].list[i] || AV[k].list[0])[2];
// 重新調色好的那一塊（只有那個部位的像素，照原本明暗換色，不是疊色）；0 是原本
const AVS = { hero4: "h4", heroActs: "ha", heroGather: "hg", faces: "hf" };
const avU = (sh, k, i) => { if(k===5){const a=liveLook();return a.hairdo?BUNS[(AVS[sh]||sh)+a.hairdo][a.av[0]]:'';} const r = ART.avR && ART.avR[AVS[sh] || sh]; return r && r[k] ? r[k][i] || "" : ""; };
// 每種組合在這台裝置上合成一次，之後直接用那張圖；合成好之前先用部位圖頂著
const avBake = {};
async function bakeAv(key, paths) {
  avBake[key] = "pending";
  try {
    const bms = await Promise.all(paths.map(async (p) => createImageBitmap(new Blob([await files.bytes(p)]))));
    const c = new OffscreenCanvas(bms[0].width, bms[0].height), x = c.getContext("2d");
    for (const bm of bms) x.drawImage(bm, 0, 0, bms[0].width, bms[0].height);
    const blob = await c.convertToBlob({ type: "image/png" });
    if (!blob || !blob.size) throw new Error("empty");
    avBake[key] = URL.createObjectURL(blob);
  } catch (e) { avBake[key] = "fail"; }
  dirty = true;
}
// 把主角的盒子（底圖是 ART[sheet]）換成合成好的整張圖；還沒好時照同樣位置疊上改色部位；跟著 clear() 一起收掉
function dress(b, sheet) {
  if (!own || b.style === undefined) return;
  const s = liveLook(), st = b.style || "";
  if (!b._ov) b._ov = [0, 1, 2, 3, 4, 5].map(() => el(0, 0, 0, 0, "display:none"));
  const night = /hue-rotate\(200deg\)/.test(st) ? " brightness(.7) hue-rotate(200deg) saturate(.8)" : "";
  const zm = /z-index:(\d+)/.exec(st), z = zm ? +zm[1] : 10;
  // 燒成一整張：底圖＋選好的改色部位在這台裝置上合成一張新圖，直接當主角的圖用（創作者：做出不一樣顏色的圖，不要疊上去）
  const lays = [0, 1, 2, 3, 4, 5].map((k) => avU(sheet, k, s.av[k >= 4 ? 0 : k])).filter(Boolean);
  if (lays.length && ART[sheet] && !draft && sheet!=="faces") {
    const key = sheet + ":" + lays.join("|"), got = avBake[key];
    if (got === undefined) bakeAv(key, [ART[sheet], ...lays]);
    else if (got !== "pending" && got !== "fail") {
      if (!/display:none|visibility:hidden/.test(st)) b.style = st.replace(/url\([^)]*\)/, `url(${got})`);
      for (const o of b._ov) if (o && o.style !== undefined && o._off !== 1) { o.style = "display:none"; o._off = 1; }
      return;
    }
  }
  for (let k = 0; k < 6; k++) {
    const o = b._ov[k]; if (!o || o.style === undefined) continue;
    const u = avU(sheet, k, s.av[k >= 4 ? 0 : k]); // 第 5 層是眼睛，跟著髮色（創作者：髮色跟眼睛會同步）
    if (!u || /display:none|visibility:hidden/.test(st)) { if (o._off !== 1) { o.style = "display:none"; o._off = 1; } continue; }
    o._off = 0;
    let ns = st.replace(/url\([^)]*\)/, `url(${u})`).replace(/filter:[^;]*;?/g, "").replace(/z-index:\d+/, `z-index:${z}`);
    o.style = ns + `;pointer-events:none${night ? ";filter:" + night : ""}`;
  }
}
let avDir = 0, avPv = null;
// 照鏡子（創作者：不要倒影，直接看鏡子，在鏡子裡環狀轉）：畫面拉近對著全身鏡，鏡裡就是自己；左右滑或 ◀ ▶ 轉一圈
const SPIN = [0, 2, 1, 3]; // 轉一圈的順序：正面 → 左 → 背面 → 右（hero4 列：0 正面 1 背面 2 左 3 右）
let avDrag = 0;
// 標題與鏡前都不寫進度：按下出發（舊檔還需最後確認）才存新角色。
let cover='title', coverOwner=null, draft=null, pen=null, nameHelp=null, editTab=0, reminder=false, lastHero='';
const namePool=['夏禾','南星','初晴','小滿','林鹿','阿岑','朝雨','暮川','拾光','春野','冬青','小嶼','晚梨','日和','星河','青葵','朝霧','安夏','清澄','禾風'];
const hasTrip=s=>!!(s.begun||s.roleName||s.step||s.day>1||s.dog||s.pick||s.minute!==480||s.gold!==40||s.company||s.wall||s.kills||s.furnOn||s.wet||s.region||s.lootGot||s.visited||s.decoOwn||s.freeS||s.played||s.freeE||s.chap||[0,1,2,3].some(i=>s.av[i]||s.cards[i]||s.plots[i]||s.campN[i]));
const role=()=>own.story.roleName || (me.name||'').replace(/[^\p{L}\p{N}]/gu,'').slice(0,12) || namePool[0];
const addressed=t=>t&&t.includes('「')?t.replace('「',()=>`「${role()}，`):t;
const liveLook=()=>draft||own.story;
function openMirror(fresh){
  const s=own.story;
  draft={fresh,name:fresh?'':(s.roleName||role().slice(0,8)),av:fresh?[0,0,0,0]:[0,1,2,3].map(i=>s.av[i]),gender:fresh?0:s.gender,hairdo:fresh?0:s.hairdo};
  avDir=0;avDrag=0;editTab=0;pen=null;
  cover='mirror';sheet('mirror');sfx('soft-paper-page-turn',.52);
}
function leaveMirror(){const fresh=draft.fresh; draft=null;pen=null;cover=fresh?'title':'';sheet('');}
function rememberPen(){if(pen&&draft&&pen.text!==undefined)draft.name=pen.text;}
function titleAction(x,y,w,h,txt,action,bright=true,z=520,k=1){
 const b=button(x,y,w,h,txt,action,'main',z,k);
 b.style=pos(x,y,w,h)+ink+`font-size:${fs(k)};z-index:${z};color:${bright?'#482311':'#fff3d0'};background:${bright?'linear-gradient(#fff1c4,#fac574 87%,#eba85f)':'linear-gradient(#482e2d,#2b1f28)'};border:2px solid ${bright?'#fff4c0':'#e2b574'};border-radius:${px(W*.038)};box-shadow:0 0 0 2px #683a25,0 5px 0 #321c1f,inset 0 0 0 2px ${bright?'#c68043':'#744a37'};&:active{transform:translateY(3px);filter:brightness(.93)}`;
 return b;
}
function coverPage(s){
 noStick=true;
 const prev=hasTrip(s);
 bg(ART.duskTitle,'image-rendering:auto;');
 el(0,.71,1,.29,'z-index:2;background:linear-gradient(transparent,#100e24cc);pointer-events:none');
 el(.03,.091,.94,.114,ink+`z-index:4;font-family:"Songti TC","Noto Serif TC",serif;font-weight:900;letter-spacing:${fs(.23)};font-size:${fs(3.92)};color:#fff1c8;text-shadow:0 3px #b46736,0 6px #40213a,0 8px 12px #1c0c28`,'暮光小鎮');
 el(.12,.202,.76,.046,ink+`z-index:4;letter-spacing:${fs(.16)};font-size:${fs(.8)};color:#ffe1a2;text-shadow:0 2px 4px #291425`,'✦　暮色裡，有盞燈等你　✦');
 el(.52,.54,.26,.19,'z-index:3;pointer-events:none;background:radial-gradient(ellipse,#ffc1455c,transparent 68%);animation:cglow 1.1s ease-in-out infinite alternate;@keyframes cglow{to{opacity:.28;transform:scale(.9)}}');
 for(let i=0;i<14;i++)el(.045+(i*.21)%.9,.41+(i*.123)%.33,.008,.0045,`z-index:5;pointer-events:none;border-radius:8px;background:#fff5ac;box-shadow:0 0 6px 2px #ffac1f;animation:duskflies ${3.1+i*.23}s ${-i*.89}s ease-in-out infinite;@keyframes duskflies{0%{opacity:0}40%{opacity:.96;transform:translate(9px,-17px)}100%{opacity:0;transform:translate(-8px,-52px)}}`);
 if(prev){
  el(.425,.716,.481,.052,brass+`font-size:${fs(.75)};z-index:9;`,`${role()}  ·  第 ${s.day} 日`);
  titleAction(.191,.806,.618,.075,'繼續遊戲',()=>{
    s.begun=true;cover='';returnFire();built=s.step;homeOwner=own;
    if(s.step<=I('reunion')||s.step===I('report'))resumeScene();
    sfx('soft-paper-page-turn',.45);
  },true,520,1.19);
  titleAction(.295,.903,.41,.053,'新遊戲',()=>openMirror(true),false,520,.9);
 }else titleAction(.188,.828,.624,.081,'開始遊戲',()=>openMirror(true),true,520,1.25);
}
function modal(title,body,no,yes,cancel,accept){
 btns=[];upd=null;
 el(0,0,1,1,'z-index:700;max-width:none;background:#180f23ad',undefined,true);
 el(.064,.292,.798,.375,'z-index:702;border-radius:18px;background:linear-gradient(#fff3d2,#eed2a1);border:3px solid #784229;box-shadow:0 5px 24px #241518,inset 0 0 0 3px #cb8d55');
 el(.101,.317,.724,.061,ink+`font-size:${fs(1.14)};color:#653221;z-index:703;`,title);
 el(.12,.389,.68,.158,`z-index:703;display:flex;align-items:center;justify-content:center;font:600 ${fs(.81)} sans-serif;color:#58331f;line-height:1.5;text-align:center;white-space:pre-line`,body);
 titleAction(.114,.563,.303,.067,no,cancel,false,705,.86);titleAction(.456,.563,.352,.067,yes,accept,true,705,.86);
}
function saveMirror(){
 rememberPen();const d=draft;d.name=d.name.trim();
 if(!/^[\p{L}\p{N}]{1,8}$/u.test(d.name)){
   sfx('soft-error-buzz',.5);nameHelp.text='請取 1～8 字角色名，限文字或數字';nameHelp.style+=';color:#ffb6a4';return;
 }
 if(d.fresh&&hasTrip(own.story)){cover='overwrite';dirty=true;return;}
 commitMirror();
}
function commitMirror(){
 const s=own.story,d=draft;
 if(d.fresh){
  // 單一旅人檔。付費領取、成就及登入提醒不能因重開再發一次。
  for(const key of Object.keys(storyFields)){
   if(['move','paid','sentWon','sentLost','saveHintSeen'].includes(key))continue;
   const kind=storyFields[key],init=storyStart[key],list=/\[(\d+)\]/.exec(kind);
   if(list){for(let j=0;j<Number(list[1]);j++)s[key][j]=init?init[j]:0;}
   else if(key!=='roleName')s[key]=init!==undefined?init:kind==='bool'?false:0;
  }
  heroU=.5;heroV=.55;face=1;walkT=0;farmSel=selCard=reveal=pickPlace=lastFor=farmerSeen=moveAskedDay=dDay=-1;
  mateSt=[null,null,null];campSt=[null,null,null];actAnim=cook=mini=mig=drv=mapTrip=ramB=gath=talesSel=null;
  chapterOpen=lessonOn=rearTalk=migPick=dbg=winHide=false;fightKey='';upstairs='dayhub';
 }
 s.roleName=d.name;s.gender=d.gender;s.hairdo=d.hairdo;for(let i=0;i<4;i++)s.av[i]=d.av[i];s.begun=true;
 draft=null;pen=null;cover='';lastLine='';lastHero=d.name;
 sfx('magical-card-reveal-sparkle-chime',.55);
 if(d.fresh){homeOwner=own;built=I('alley');resumeScene();}
 else {sheet('');toast(`${d.name}，新造型和名字已記在手帳裡。`);}
}
function mirrorControls(d){
 const on=(x,y,w,h,label,active,fn,k=.8)=>button(x,y,w,h,label,()=>{fn();sfx('soft-pop-bubble-ui',.36);dirty=true;},active?'hot':'main',337,k);
 button(.022,.021,.17,.046,d.fresh?'‹ 標題':'‹ 取消',leaveMirror,'ghost',339,.74);
 el(.036,.603,.837,.365,'z-index:328;background:linear-gradient(#563927,#311e1c);border:2px solid #d8a868;border-radius:18px;box-shadow:inset 0 0 0 3px #744429,0 5px 12px #28152599');
 nameHelp=el(.075,.614,.74,.035,`z-index:332;font:700 ${fs(.75)} sans-serif;color:#ffe7bc;display:flex;align-items:center`,'角色名  ·  必填，1～8 字');
 pen=spawn({text:d.name,textInput:{},style:pos(.07,.655,.491,.058)+`z-index:339;display:flex;align-items:center;padding:0 10px;background:#fff3d7;color:#4e2819;font:700 ${fs(.97)} sans-serif;border:2px solid #dbb36e;border-radius:10px;white-space:nowrap;overflow:hidden`});els.push(pen);
 button(.582,.655,.256,.056,'隨機名字',()=>{let i=Math.floor(Math.random()*namePool.length);if(namePool[i]===d.name)i=(i+1)%namePool.length;pen.text=d.name=namePool[i];nameHelp.text='角色名  ·  必填，1～8 字';sfx('soft-pop-bubble-ui',.55);},'main',339,.8);
 ['造型','髮色','膚色','外套','圍巾'].forEach((n,i)=>on(.066+i*.157,.732,.145,.047,n,i===editTab,()=>editTab=i,.76));
 if(!editTab){
  ['女','男'].forEach((n,i)=>on(.069+i*.103,.802,.095,.052,n,i===d.gender,()=>d.gender=i,.76));
  ['短髮','雙丸子','高髮髻'].forEach((n,i)=>on(.305+i*.181,.802,.17,.052,n,i===d.hairdo,()=>d.hairdo=i,.717));
 }else{
  const k=editTab-1;AV[k].list.forEach(([n,col],i)=>{
   const b=el(.075+i*.096,.805,.08,.08*W/H,ink+`z-index:338;background:${col};border:3px solid ${i===d.av[k]?'#fff5ac':'#97684c'};border-radius:50%;font-size:${fs(.95)};color:white;text-shadow:0 1px 3px #371912`,i===d.av[k]?'✓':'',true);
   btns.push([b,()=>{d.av[k]=i;sfx('soft-pop-bubble-ui',.4);dirty=true;}]);
  });
 }
 button(.069,.88,.308,.058,'預設外觀',()=>{d.av=[0,0,0,0];d.gender=0;d.hairdo=0;avDir=editTab=0;dirty=true;sfx('soft-paper-page-turn',.4);},'ghost',338,.81);
 titleAction(.407,.88,.431,.058,d.fresh?(hasTrip(own.story)?'下一步 ›':'進入序章 ›'):'儲存變更',saveMirror,true,338,.96);
}

function mirrorPanel() {
  noStick=true;
  if(!draft){openMirror(false);return;}
  const s = own.story, cw = canvas.width, ch = canvas.height;
  // 正面一面全身鏡，沒有房間透視（創作者：我就是一個鏡子要打扮自己，像廚房那樣）
  const full = spawn({ style: `position:absolute;left:0;top:0;width:${px(cw)};height:${px(ch)};background:radial-gradient(ellipse 70% 60% at 50% 38%,rgba(255,200,120,.18),rgba(20,10,4,.35) 100%),url(${ART.dressBg}) 50% ${px(-ch * .33)}/auto ${px(ch)} no-repeat,#3e2716;z-index:300` }); // 背景往上推：牆地交界在鏡子腰下，鏡腳踩在地毯上（創作者：鏡子飄起來很奇怪）
  els.push(full);
  const mH = .565, mW = mH * H / 1.5 / W, mx = .45 - mW / 2, my = .03;
  el(mx + mW * .08, my + mH * .955, mW * .84, mH * .06, "background:radial-gradient(ellipse 50% 50% at 50% 50%,rgba(20,10,4,.55),transparent 72%);z-index:301;pointer-events:none"); // 鏡腳落在地上的影子
  el(mx, my, mW, mH, `background:url(${ART.mirrorFlat}) center/100% 100% no-repeat;z-index:302;pointer-events:none;filter:drop-shadow(0 8px 10px rgba(0,0,0,.45))`);
  const gx0 = mx + mW * 272 / 1024, gx1 = mx + mW * 750 / 1024, gy0 = my + mH * 150 / 1536, gy1 = my + mH * 1345 / 1536; // 落地鏡的玻璃範圍
  el(gx0, gy0 + .01, gx1 - gx0, .045, `display:flex;align-items:center;justify-content:center;font:900 ${fs(.9)} sans-serif;color:#fff8e6;z-index:308;text-shadow:0 1px 3px #3a4a5a`, "左右滑・轉一圈");
  // 鏡子裡的自己：整個人放得進鏡框，腳下一點影子，站著輕輕呼吸
  // 鏡裡映著身後的換裝角落（左右相反、帶一點玻璃的冷光）：地板和地毯在鏡裡，鏡中的自己腳踩在地毯上（創作者：鏡子內的我是漂浮著的）
  { const gh = gy1 - gy0, S = gh * 1.1, yf = gy1 - gh * .04, top = (yf - .9 * S - gy0) * H;
    el(gx0, gy0, gx1 - gx0, gh, `background:linear-gradient(rgba(170,195,215,.22),rgba(150,175,200,.16)),url(${ART.dressBg}) 50% ${px(top)}/auto ${px(S * H)} no-repeat,#6a5038;transform:scaleX(-1);filter:saturate(.8) brightness(.92);z-index:303;pointer-events:none;border-radius:50% 50% 5% 5% / 20% 20% 2.5% 2.5%`); }
  el(gx0, gy1 - (gy1 - gy0) * .125, gx1 - gx0, (gy1 - gy0) * .1, "background:radial-gradient(ellipse 30% 28% at 50% 55%,rgba(30,18,8,.55),transparent 70%);z-index:304;pointer-events:none");
  const row = SPIN[avDir], hh = (gy1 - gy0) * .68, ww = hh * H / W, cx = (gx0 + gx1) / 2, ci = (50 - (gx1 - gx0) / ww * 50).toFixed(2);
  const pv = el(cx - ww / 2, gy1 - (gy1 - gy0) * .05 - hh, ww, hh, `background:url(${ART.hero4}) 0% ${row * 33.333}%/400% 400% no-repeat;z-index:305;pointer-events:none;clip-path:inset(0 ${ci}% 0 ${ci}%);transform-origin:50% 100%;animation:avbr 2.6s ease-in-out infinite;@keyframes avbr{0%,100%{transform:scale(1,1)}50%{transform:scale(1.008,1.016)}}`);
  dress(pv, "hero4"); avPv = null;
  el(gx0, gy0, gx1 - gx0, gy1 - gy0, "background:linear-gradient(125deg,rgba(255,255,255,.16),transparent 26%,transparent 72%,rgba(255,255,255,.09) 84%,transparent 94%);z-index:306;pointer-events:none;border-radius:6%/4%");
  button(.015, .36, .12, .06, "◀", () => { avDir = (avDir + 3) % 4; sfx("soft-pop-bubble-ui", .4); dirty = true; }, "ghost", 309, 1.1);
  button(.755, .36, .12, .06, "▶", () => { avDir = (avDir + 1) % 4; sfx("soft-pop-bubble-ui", .4); dirty = true; }, "ghost", 309, 1.1);
  mirrorControls(draft);
}
function F(u, v) { return [FL[0] + FA[0] * u + FB[0] * v, FL[1] + FA[1] * u + FB[1] * v]; }
function Finv(x, y) { const dx = x - FL[0], dy = y - FL[1], det = FA[0] * FB[1] - FB[0] * FA[1]; return [(dx * FB[1] - FB[0] * dy) / det, (FA[0] * dy - dx * FA[1]) / det]; }
// 鏡頭：平常拉近、跟著主角左右移（看不到車廂外緣太多），佈置時拉遠看整台、外面是素色底（創作者要求）
// 遊玩：拉近 3.8 倍，鏡頭只沿車廂斜線滑（量圖算出的範圍：畫面四角永遠在車廂裡，看不到背景）；佈置：拉遠看整台，外面素色底
const CAM = { z: 4.4, cx: .5, cy: .46 * R, follow: true };
const CAMLINE = { x0: .28, x1: .7, y0: .572, k: -.505 }; // 圖上比例：cx 在 x0～x1，中心 y = y0 + k(cx - x0)
// 特寫鏡頭跟著主角上下左右走，但畫面四邊不出車廂（牆頂線、近牆底線量自 vanIso）
function camAt(cx) {
  if (CAM.z < 3.95) { // 拉遠：不鎖在車廂裡，越遠越往整台車中間靠，看得到外面的公路（創作者：佈置完也要看整台）
    const t = Math.max(0, (CAM.z - .6) / 3.35), [gx, hy] = F(heroU, heroV);
    let x = .5 + (gx - .5) * t + PAN.x, y = .25 + (hy - .06 - .25) * t + PAN.y; // 拖拉看外面（創作者：外面也要能到處看）
    const k = VAN.s / OUTV, x0 = VAN.x + (MAP.x - OUTX) * k, x1 = VAN.x + (MAP.x + MAP.w - OUTX) * k, y0 = VAN.y + (MAP.y - OUTY) * k * R, y1 = VAN.y + (MAP.y + MAP.h - OUTY) * k * R, hw = .5 / CAM.z, hh = .5 / CAM.z;
    const cl = (v, a, b) => a > b ? (a + b) / 2 : Math.max(a, Math.min(b, v));
    const nx = cl(x, x0 + hw, x1 - hw), ny = cl(y, y0 + hh, y1 - hh); // 拖到地圖邊就停，畫面永遠在同一張高清地圖裡，不再露邊或接外圈（創作者：外圈接不上、畫質落差） // 上緣多拉一段，隊友房車能拖到畫面中間（創作者：地圖再往上拉）；下緣讓出背包列 PAN.x += nx - x; PAN.y += ny - y;
    return [nx, ny];
  }
  const hw = .5 / CAM.z, hh = .5 / CAM.z, [, hy] = F(heroU, heroV);
  cx = Math.max(.1 + hw, Math.min(.85 - hw, cx));
  const top = (x) => x < .468 ? .1686 - .2656 * (x - .0948) : .0695 + .2665 * (x - .468);
  const bot = (x) => x < .4152 ? .3119 + .3352 * (x - .0903) : .4208 - .284 * (x - .4152);
  const lim = (x) => [Math.max(top(x - hw), top(x + hw)) + hh + .005, Math.min(bot(x - hw), bot(x + hw)) - hh - .005];
  // 走到角落時鏡頭停在最近一個上下都還在車廂裡的位置，不露白底
  let best = cx, bd = 9; for (let i = 0; i <= 60; i++) { const x = .1 + hw + (.75 - 2 * hw) * i / 60, [l, h] = lim(x); if (l <= h && Math.abs(x - cx) < bd) { bd = Math.abs(x - cx); best = x; } }
  cx = best; const [lo, hi] = lim(cx);
  const cy = lo <= hi ? Math.max(lo, Math.min(hi, hy - .06)) : hi;
  return [cx, cy];
}
const DZ = { z: 1.05, cx: .47, cy: .25 }; // 佈置鏡頭：兩指縮放、拖曳（創作者要求）
const PZ = { z: 4.4 }; const PZMIN = .46; // 地圖變大，可以拉更遠 // 遊玩特寫也能兩指縮放（創作者：我縮放不了），範圍內不露車廂外
function camSet(decor) { CAM.follow = !decor; CAM.z = decor ? DZ.z : PZ.z; if (decor) { CAM.cx = DZ.cx; CAM.cy = DZ.cy; } else [CAM.cx, CAM.cy] = camAt(camGoal()); }
let pinch = null;
function pinchTick() {
  const ts = (typeof pointers !== "undefined" ? pointers : []).filter((q) => q && (q.buttons || q.down) && (q.x || q.y));
  if (ts.length < 2) { pinch = null; return; }
  const [a, b] = ts, d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
  if (!pinch) { pinch = { d, mx, my }; decorSel = -1; return; } // 兩指時放掉剛點到的家具
  const k = d / Math.max(1, pinch.d);
  if (sub !== "decor") { if (hearth && lens === "map") {pinch={d,mx,my};if(Math.abs(k-1)>.002)zoomCamp(PZ.z*k);return;} PZ.z = Math.max(PZMIN, Math.min(7, PZ.z * k));if(hearth&&PZ.z<3.95)lens="map"; pinch = { d, mx, my }; if (Math.abs(k - 1) > .002) dirty = true; return; }
  DZ.z = Math.max(.6, Math.min(3.2, DZ.z * k));
  DZ.cx = Math.max(.1, Math.min(.95, DZ.cx - (mx - pinch.mx) / W / DZ.z));
  DZ.cy = Math.max(.1 * R, Math.min(.9 * R, DZ.cy - (my - pinch.my) / H / DZ.z));
  pinch = { d, mx, my }; dirty = true;
}
// 手指在搖桿上時不算點地板或家具（創作者：沒點床卻去睡、靠近廚房就煮）
function onStick() { return !noStick && pointer.touch && Math.hypot(pointer.x - .219 * canvas.width, pointer.y - .863 * canvas.height) < Math.max(95, .26 * canvas.width); }
// 自己判斷點擊：手指放開、沒拖動、不在搖桿上、不是兩指，才算點；點到最前面的家具，否則是地板
let taps = [], tapFloor = null, tapS = null, btnT = -9; // btnT：剛按過按鈕的時間，這次放開不算點地板
function tapTick() {
  if (sub === "mirror") { tapS = null; return; } // 在鏡子前捏角色時，點哪裡都不會走路（創作者：底部也會按到移動）
  const ps = (typeof pointers !== "undefined" ? pointers : []).filter((q) => q && (q.buttons || q.down) && (q.x || q.y)).length;
  if (pointer.down) {
    const qx = (pointer.x - L) / W, qy = (pointer.y - T) / H, onBtn = btns.some(([b]) => b._r && b.style !== undefined && !/display:none/.test(b.style) && qx >= b._r[0] && qx <= b._r[0] + b._r[2] && qy >= b._r[1] && qy <= b._r[1] + b._r[3]) || now - btnT < .14 || btns.some(([b]) => b.style !== undefined && b.press && (b.press.held || b.press.pressed)); // 按在按鈕上（像「－」）不算點到底下的家具
    if (!tapS) tapS = { x: pointer.x, y: pointer.y, t: now, bad: onStick() || ps > 1 || onBtn };
    else if (onBtn) tapS.bad = true;
    else if (ps > 1 || Math.hypot(pointer.x - tapS.x, pointer.y - tapS.y) > 14) tapS.bad = true;
    return;
  }
  if (!tapS) return;
  const tp = tapS; tapS = null;
  if (tp.bad || now - tp.t > .6 || btnT >= tp.t) return;
  const px = (tp.x - L) / W, py = (tp.y - T) / H, ox = -(CAM.cx - panCx) * CAM.z, oy = -(CAM.cy - panCy) * CAM.z;
  let hit = null, hz = -1;
  for (const [r, z, fn] of taps) { const x = r.x + ox, y = r.y + oy; if (px > x + r.w * .1 && px < x + r.w * .9 && py > y + r.h * .1 && py < y + r.h && z > hz) { hz = z; hit = fn; } }
  if (hit) {touchEcho();hit();} else if (tapFloor) tapFloor(px, py);
}
function camGoal() { const [x] = F(heroU, heroV); return x; }
function P(x, y) { return [.5 + (x - CAM.cx) * CAM.z, .5 + (y - CAM.cy) * CAM.z]; }
function unP(px, py) { return Finv(CAM.cx + (px - .5) / CAM.z, CAM.cy + (py - .5) / CAM.z); }
let pan = [], panCx = 0, panCy = 0; // 跟著鏡頭平移的東西：[box, x, y, w, h, style]（位置是 panCx/panCy 時的）
function elP(x, y, w, h, style, text, press) { const b = el(x, y, w, h, style, text, press); pan.push([b, x, y, w, h, style]); return b; }
let mapTiles = [];
function tileStyle(base, url, x, y, w, h) { return x + w > -.6 && x < 1.6 && y + h > -.6 && y < 1.6 ? `background:url(${url}) center/100% 100% no-repeat;${base}` : base; }
function panTo(cx) { const [nx, ny0] = camAt(cx), ny = CAM.z < 3.95 ? ny0 : CAM.cy + (ny0 - CAM.cy) * .2; if (Math.abs(nx - CAM.cx) < .0008 && Math.abs(ny - CAM.cy) < .0008) return; CAM.cx = nx; CAM.cy = ny; const dx = -(nx - panCx) * CAM.z, dy = -(ny - panCy) * CAM.z; for (const t of mapTiles) { const [e, base, url] = t; e[5] = tileStyle(base, url, e[1] + dx, e[2] + dy, e[3], e[4]); }
  for (const [b, x, y, w, h, st] of pan) if (b.style !== undefined) move(b, x + dx, y + dy, w, h, st); }
// 佈置格子：地板切成 GRID 格，放下時對齊格子中心
const GRID = [11, 10];
const snap = (u, v) => [Math.min(GRID[0] - 1, Math.floor(u * GRID[0])) / GRID[0] + .5 / GRID[0], Math.min(GRID[1] - 1, Math.floor(v * GRID[1])) / GRID[1] + .5 / GRID[1]];
const FURN = [
  { k: "bed", img: "furnBed", w: .2246, ar: 384 / 511, def: [.12, .88], label: "🛏 床" }, // 大小、位置量自同一張帶家具的房車圖
  { k: "kitchen", img: "furnKitchen", w: .1494, ar: 421 / 340, def: [.23, .12], label: "🍲 小廚房" },
  { k: "plants", img: "furnPlants", w: .1063, ar: 349 / 242, def: [.07, .38], label: "🌱 種植架" },
  { k: "chair", img: "furnChair", w: .1244, ar: 335 / 283, def: [.9, .11], label: "📖 藤椅" },
  { k: "basket", img: "furnBasket", w: .1024, ar: 207 / 233, def: [.93, .47], label: "🧺 物資籃" },
  // 商城買的擺飾（story.js DECO 的順序）：沒有用途，只能擺
  { k: "rug", img: "deco0", w: .13, ar: 364 / 606, def: [.55, .5], label: "地毯", deco: 0, flat: true },
  { k: "shelf", img: "deco1", w: .06, ar: 593 / 449, def: [.12, .64], label: "書櫃", deco: 1 },
  { k: "plant", img: "deco2", w: .055, ar: 561 / 493, def: [.88, .32], label: "盆栽", deco: 2 },
  { k: "lamp", img: "deco3", w: .03, ar: 584 / 237, def: [.4, .06], label: "落地燈", deco: 3 },
];
const HATCH = { go: [.5, .9] };
const hasF = (s, i) => FURN[i].deco === undefined || ((s.decoOwn >> FURN[i].deco) & 1);
function furnUV(s, i) { const f = FURN[i]; if (f.deco !== undefined) { const a = s.deco[f.deco * 2], b = s.deco[f.deco * 2 + 1]; return a || b ? [a / 255, b / 255] : f.def; } if (!s.furnOn) return f.def; return [s.furn[i * 2] / 255, s.furn[i * 2 + 1] / 255]; }
function furnPut(s, i, u, v) { const f = FURN[i], a = Math.max(1, Math.round(u * 255)), b = Math.round(v * 255);
  if (f.deco !== undefined) { s.deco[f.deco * 2] = a; s.deco[f.deco * 2 + 1] = b; return; }
  if (!s.furnOn) { for (let k = 0; k < 5; k++) { const [x, y] = FURN[k].def; s.furn[k * 2] = Math.round(x * 255); s.furn[k * 2 + 1] = Math.round(y * 255); } s.furnOn = true; }
  s.furn[i * 2] = a; s.furn[i * 2 + 1] = b; }
function furnRect(s, i) { const f = FURN[i], [u, v] = furnUV(s, i), w = f.w * CAM.z, h = w * f.ar * W / H, [bx, by] = F(u, v), [fx, fy0] = P(bx, by), fy = fy0 + (f.flat ? h / 2 : h * .14); return { x: fx - w / 2, y: fy - h, w, h, fx, fy, u, v }; }
function furnGo(s, i) { const [u, v] = furnUV(s, i); return [Math.max(0, Math.min(1, u + (u > .5 ? -.28 : .28))), Math.max(0, Math.min(1, v))]; }
// 家具底座：畫面上家具圖下緣那一條（腳踩的地方），人的腳點進不去。地毯不擋
function furnHit(s, u, v) { if (outside) return false; const [x, y] = floorXY(u, v);
  for (let i = 0; i < FURN.length; i++) { const f = FURN[i]; if (f.flat || !hasF(s, i)) continue; const r = furnRect(s, i);
    // 腳點落在家具圖下面八成的範圍裡就擋：前面走不進去，後面也鑽不過去（創作者：還是可以穿過去）
    if (x > r.x + r.w * .08 && x < r.x + r.w * .92 && y > r.fy - r.h * .8 && y < r.fy + r.h * .02) return true; }
  return false; }
let decorSel = -1;
function floorXY(u, v) { if (outside) return [CAMP.x0 + CAMP.xw * u, CAMP.y0 + CAMP.yh * v, CAMP.k0 + CAMP.kv * v]; const [x, y] = P(...F(u, v)); return [x, y, .42 * CAM.z]; } // 人物跟家具、車窗同比例：窗台約在胸口（創作者：不要像小人國）。上一版 .265
function clampUV(u, v) { return [Math.max(0, Math.min(1, u)), Math.max(0, Math.min(1, v))]; }
function camper(goal, door, night) {
  if (outside && !sub.startsWith("cook") && sub !== "farm") return campScene(goal, door, night);
  noStick = true;
  if (sub === "cook") return kitchenScene(goal, night);
  if (sub === "farm") return farmScene(goal, night);
  const tint = night ? "filter:brightness(.55) saturate(.7) hue-rotate(200deg);" : "";
  view = 0;
  const lookF = (LOOKS[own.story.look] || LOOKS[0]).filter;
  const s0 = own.story, decor = sub === "decor";
  camSet(decor); pan = []; panCx = CAM.cx; panCy = CAM.cy; FAR = !decor && CAM.z < 3.95;
  el(0, 0, 1, 1, `background:radial-gradient(circle at 20% 30%,#3c5a2c 0 6%,transparent 7%),radial-gradient(circle at 70% 20%,#34502a 0 7%,transparent 8%),radial-gradient(circle at 45% 60%,#3c5a2c 0 6%,transparent 7%),linear-gradient(#24361c,#3a4e28);background-size:120px 120px,140px 140px,100px 100px,100% 100%;z-index:0;${night ? tint : ""}`); // 地圖外是松林色，往上拉不露空白
  { const tw = MAP.w / 4, sw = tw * CAM.z * VAN.s / OUTV, sh = tw * CAM.z * R * VAN.s / OUTV; mapTiles = []; // 4x4 高清分塊：舊營地在中間，外圍一圈新松林、公路兩頭延伸、居民木屋（創作者：地圖做大、不要擠）；只載入畫面附近的塊
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const [ox, oy] = OUT(MAP.x + i * tw, MAP.y + j * tw), base = `z-index:0;${night ? tint : ""}`; elP(ox, oy, sw * 1.002, sh * 1.002, tileStyle(base, (own.story.region ? ART.bigMap2 : ART.bigMap)[j * 4 + i], ox, oy, sw, sh)); mapTiles.push([pan[pan.length - 1], base, (own.story.region ? ART.bigMap2 : ART.bigMap)[j * 4 + i]]); } }
  zbs = []; mps = []; gathB = null; taps = [];
  if (CAM.z < 3.95) { campLife(night); gathB = el(0, 0, .1, .1, "display:none"); } // 拉遠才看得到：鄰居營地的人各忙各的（只看不能點）
  { const [bx, by] = P(VAN.x, VAN.y - 300 / 2048 * VAN.s * R), k = 2560 / 2048; elP(bx, by, CAM.z * VAN.s * k, CAM.z * R * VAN.s * k, `background:url(${ART.vanExt}) center/100% 100% no-repeat;z-index:0;${night ? tint : ""}`); } // 車頭、底盤、輪子：跟車廂同一張圖接起來
  { const [bx, by] = P(VAN.x, VAN.y); elP(bx, by, CAM.z * VAN.s, CAM.z * R * VAN.s, `background:url(${ART.vanIso}) center/100% 100% no-repeat;z-index:0;${night ? tint : lookF ? `filter:${lookF};` : ""}`); }
  // 地板和家具不放按壓層：按壓層會蓋住引擎的搖桿，手指推不到（創作者：走路卡住）。點擊改由 tapTick 自己判斷
  tapS = null;
  tapFloor = ((px, py) => { const [u, v] = unP(px, py);
    if (decor) { if (decorSel < 0) return toast("先點想移動的家具，再點地板放下。"); const [cu, cv] = snap(...clampUV(u, v)); furnPut(s0, decorSel, cu, cv); decorSel = -1; sfx("wooden-block-place-click", .6); haptic("soft"); dirty = true; return; }
    [goU, goV] = clampUV(u, v); pending = null; });
  // 車尾綁著活喪屍（machine 1）：從車尾後門的窗看得到牠在公路上追著吊肉跑
  // 車尾小窗（遊玩時固定在左邊）：看出去是公路，吊桿掛著肉，活捉的感染者在後面追（創作者：要清楚）
  winZ = null;
  outZ = null;
  if (s0.machine === 1) { outZ = { rope: el(0, 0, .1, .1, ""), pole: el(0, 0, .1, .1, ""), meat: el(0, 0, .1, .1, ""), zb: el(0, 0, .1, .1, ""), dust: el(0, 0, .1, .1, "") }; } // 車尾外面：吊桿掛肉，喪屍在公路上追
  // 車尾窗可以收起來，不擋視線（創作者：可以收畫面）：收起只剩右上一顆小鈕
  if (s0.machine === 1 && !decor && CAM.z >= 3.95 && winHide && !sub) button(.58, .265, .24, .045, "🚐 車尾窗", () => { winHide = false; sfx("soft-pop-bubble-ui", .4); dirty = true; }, "ghost", 230, .75);
  if (s0.machine === 1 && !decor && CAM.z >= 3.95 && !winHide && !sub) { // 車尾窗往後看：公路往遠方收，吊桿從窗頂伸出去掛肉，喪屍正面朝你跑、伸手搆肉（創作者：要看到肉在牠前面）
    const X = .55, Y = .265, Wd = .3, Hd = .145; // 縮小（創作者：特寫車尾窗可以縮小）。上一版 .45/.255/.4/.19
    el(X, Y, Wd, Hd, `z-index:205;pointer-events:none;border-radius:16px;overflow:hidden;border:4px solid #6b4423;box-shadow:inset 0 0 0 3px #c9a46a,0 4px 10px rgba(0,0,0,.5);background:url(${ART.rearWin}) center/cover no-repeat;${night ? "filter:brightness(.45) saturate(.7) hue-rotate(-15deg);" : ""}`);
    el(X + Wd * .495, Y, .007, Hd * .3, "z-index:209;pointer-events:none;background:#5b3a22;border-radius:3px");
    const zb = el(0, 0, .1, .1, ""), meat = el(0, 0, .1, .1, ""), rope = el(0, 0, .1, .1, ""), dust = el(0, 0, .1, .1, "");
    el(X + .012, Y + .006, Wd, .03, `z-index:211;pointer-events:none;font:900 ${fs(.62)} sans-serif;color:#fff3d6;text-shadow:0 1px 3px #000`, "🚐 車尾窗：牠在追肉");
    if (!sub) button(X + Wd - .075, Y + Hd - .045, .07, .04, "▾", () => { winHide = true; sfx("soft-pop-bubble-ui", .4); dirty = true; }, "ghost", 230, .8); // 收合鍵
    winZ = { X, Y, Wd, Hd, meat, zb, rope, dust };
  }
  // 車外近側的牆：拉近（2.6 倍以上）是實牆、看到車屁股；拉遠漸漸變半透明，看得到裡面的佈置（創作者要求）
  if (!decor && CAM.z < 3.95) { const [bx, by] = P(VAN.x, VAN.y - 300 / 2048 * VAN.s * R), k = 2560 / 2048, op = Math.max(.3, Math.min(1, .3 + (CAM.z - 1.2) / 1 * .7));
    elP(bx, by, CAM.z * VAN.s * k, CAM.z * R * VAN.s * k, `background:url(${ART.vanShell}) center/100% 100% no-repeat;z-index:140;pointer-events:none;opacity:${op.toFixed(2)};${night ? tint : ""}`); }
  // 家具：每件一張圖，照腳下的 y 排前後；點了走過去用（佈置模式：點了拿起）
  const ripe = [0, 1, 2, 3].some((i) => plotState(s0, i) === 3), thirsty = [0, 1, 2, 3].some((i) => plotState(s0, i) === 1);
  FURN.forEach((f, i) => {
    if (!hasF(s0, i)) return;
    const r = furnRect(s0, i), sel = decor && decorSel === i, call = !decor && (f.k === "kitchen" || (f.k === "plants" && (ripe || thirsty)));
    const b = elP(r.x, r.y, r.w, r.h, `background:url(${ART[f.img]}) center bottom/contain no-repeat;z-index:${f.flat ? 3 : 10 + Math.round(r.fy * 100)};filter:drop-shadow(0 ${f.flat ? 1 : 6}px 4px rgba(0,0,0,.35))${sel ? " drop-shadow(0 0 8px #ffd27a) brightness(1.15)" : ""}${night ? " brightness(.8)" : ""};${sel ? "transform:translateY(-8px);" : ""}pointer-events:none`);
    taps.push([r, f.flat ? 3 : 10 + Math.round(r.fy * 100), () => { if (decor) { decorSel = decorSel === i ? -1 : i; sfx("soft-pop-bubble-ui", .5); haptic("soft"); dirty = true; return; } if (f.deco !== undefined) { if (f.flat) { const px = (pointer.x - L) / W, py = (pointer.y - T) / H; [goU, goV] = clampUV(...unP(px, py)); pending = null; } else { sfx("soft-pop-bubble-ui", .3); toast(`${f.label}・在「佈置」裡可以搬`); } return; } if(s0.day<DAYS.daily&&['chair','basket','kitchen','plants'].includes(f.k))return dayHint(f.label,f.k==='chair'?DAYS.pages:DAYS.daily);
      [goU, goV] = furnGo(s0, i); pending = f.k;sfx('soft-pop-bubble-ui',.32); }]);
    if (f.deco !== undefined && !sel) return;
    if (!decor && CAM.z < 3.95) return; // 拉遠看營地時不掛家具牌子，畫面乾淨
    if(!FAR)taps.push([{x:r.fx-.124,y:r.fy-.001,w:.248,h:.041},191,taps[taps.length-1][2]]);
    const label = !decor&&s0.day<DAYS.daily&&['chair','basket','kitchen','plants'].includes(f.k)?'🔒 '+f.label:f.k === "plants" ? (ripe ? "🌱 可收成 ❗" : thirsty ? "🌱 要澆水 💧" : f.label) : f.label;
    const lx = r.fx;
    elP(lx - .1, r.fy + .004, .2, .026, `display:flex;align-items:center;justify-content:center;background:${sel ? "rgba(255,200,90,.95)" : call ? "rgba(200,100,60,.92)" : "rgba(40,27,18,.8)"};border-radius:8px;font:800 ${fs(.6)} sans-serif;color:${sel ? "#3b2516" : "#fff3d6"};z-index:190;pointer-events:none`, sel ? "✋ 點地板放下" : label);
  });
  // 研發器預留位（創作者：救回工程師後會配備）：先畫虛線空位，之後放機器
  const [rx0, ry0] = P(...F(.6, .3)), rw = .07 * CAM.z, rx = rx0 - rw / 2, ry = ry0 - .015 * CAM.z;
  if (!decor && CAM.z >= 3.95) { const rb = elP(rx, ry, rw, .03 * CAM.z, `z-index:4;border:3px dashed rgba(255,220,150,.75);border-radius:14px;background:rgba(255,220,150,.08);&:active{background:rgba(255,225,160,.22)}`, undefined, true);
    btns.push([rb, () => { sfx("wooden-block-place-click", .4); toast(s0.cards[2] ? "工程師說研發器還在組裝，這個位置留給它。" : "這裡留給研發器。救回工程師後，他會把它裝上來。"); }]);
    elP(rx, ry + .004 * CAM.z, rw, .035, `display:flex;align-items:center;justify-content:center;font:800 ${fs(.58)} sans-serif;color:#ffe6b8;text-shadow:0 1px 3px #000;z-index:190;pointer-events:none;white-space:nowrap`, "⚙ 研發器・預留位"); }
  if (decor) { // 地板格子：一個 100px 的方格圖，用 matrix 斜貼到地板的平行四邊形上
    const [ox, oy] = P(...F(0, 0)), a = FA[0] * CAM.z * W / 100, b = FA[1] * CAM.z * H / 100, c = FB[0] * CAM.z * W / 100, d = FB[1] * CAM.z * H / 100;
    elP(ox, oy, .1, .1, `width:100px;height:100px;z-index:2;pointer-events:none;transform-origin:0 0;transform:matrix(${a},${b},${c},${d},0,0);background:repeating-linear-gradient(90deg,rgba(255,236,190,.55) 0 1.2px,transparent 1.2px ${100 / GRID[0]}px),repeating-linear-gradient(0deg,rgba(255,236,190,.55) 0 1.2px,transparent 1.2px ${100 / GRID[1]}px);border:1.5px solid rgba(255,220,150,.8)`);
    el(.03, .13, .94, .07, `display:flex;align-items:center;justify-content:center;text-align:center;background:rgba(40,27,18,.9);border:2px solid #c9a46a;border-radius:12px;font:800 ${fs(.72)} sans-serif;color:#ffe6b8;z-index:400;pointer-events:none;padding:0 8px`, decorSel < 0 ? "🛋 佈置：點家具拿起來・兩指縮放拖曳看整台" : `✋ 拿著「${FURN[decorSel].label}」：點地板放下`);
    button(.55, .86, .4, .062, "✔ 佈置完成", () => { sub = ""; decorSel = -1; sfx("soft-pop-bubble-ui", .5); dirty = true; }, "hot", 420, .9);
    button(.03, .21, .12, .055, "＋", () => { DZ.z = Math.min(3.2, DZ.z * 1.3); sfx("soft-pop-bubble-ui", .4); dirty = true; }, "main", 420, 1.3);
    button(.03, .275, .12, .055, "－", () => { DZ.z = Math.max(.6, DZ.z / 1.3); sfx("soft-pop-bubble-ui", .4); dirty = true; }, "main", 420, 1.3);
    button(.05, .86, .4, .062, "↺ 還原擺法", () => { s0.furnOn = false; decorSel = -1; sfx("wooden-block-place-click", .5); dirty = true; }, "ghost", 420, .85);
  }
  const hero = el(0, 0, .1, .1, "", undefined);
  const ab = el(0, 0, .1, .1, "z-index:-1"), az = el(0, 0, .1, .1, "z-index:-1", ""), adim = el(0, 0, 1, 1, "z-index:-1;pointer-events:none");
  let pet = null;
  if (s0.day >= 2 && s0.dog && !FAR && !sub) { pet = el(0, 0, .1, .1, "", undefined, true); btns.push([pet, () => { sfx(s0.dog === 2 ? "soft-ghostly-whoosh" : "small-dog-happy-bark", .6); toast(s0.dog === 2 ? "鬼狗飄在窗邊，假裝沒看見你。……尾巴輕輕晃了一下。" : "小狗店長搖著尾巴，把你的鞋叼到門口。"); }]); }
  // 同住的隊友：自己在房車裡走動、做事、待機呼吸；點他們跳出圓形互動選單（模擬市民式）
  const mates = [];
  [0, 1, 2].forEach((c) => {
    if (FAR || !s0.cards[c] || STEPS[s0.step] === "waking" || !((s0.invited >> c) & 1)) return;
    if (!mateSt[c]) { const d = MATE_FAV[c][0], [u, v] = MATE_DO[d].at; mateSt[c] = { u, v, tu: u, tv: v, d, stay: 3 + c * 2, walk: false, react: 0, line: "", ok: true, burst: -9 }; }
    const st = mateSt[c], m = { c, st };
    m.b = el(0, 0, .1, .1, "", undefined, true);
    btns.push([m.b, () => { if (sub) return; pie = pie === c ? -1 : c; sfx("soft-pop-bubble-ui", .5); haptic("soft"); dirty = true; }]);
    const hearts = Math.floor(s0.bond[c] / 10), fresh = !((s0.talked >> c) & 1);
    m.lab = el(0, 0, .1, .1, "", `${fresh ? "💬 " : ""}${CARDS[c].name} ♥${hearts}`);
    m.pl = el(0, 0, .1, .1, "");
    m.bub = el(0, 0, .1, .1, "", "");
    m.sp = el(0, 0, .1, .1, "", "");
    m.col = s0.social[c] > 0 || hearts >= 6 ? "#5fe04a" : hearts >= 3 ? "#c8e04a" : "#f0a040";
    m.night = night;
    mates.push(m);
    if (now - st.burst < 1.6) { // 互動後飄起來的心（或怒氣）
      const [x, y, k] = floorXY(st.u, st.v), h = .19 * k;
      for (let i = 0; i < 5; i++) el(x - .05 + i * .025, y - h * .7, .04, .03, `z-index:180;pointer-events:none;font-size:${fs(1.2)};text-align:center;opacity:0;animation:hb 1.4s ${i * .09}s ease-out both;@keyframes hb{0%{transform:translateY(10px) scale(.4);opacity:0}25%{opacity:1;transform:translateY(-10px) scale(1.2)}100%{transform:translateY(-${60 + i * 12}px) translateX(${(i - 2) * 8}px) scale(.9);opacity:0}}`, st.ok ? "💗" : "💢");
    }
  });
  if (pie >= 0 && !sub) { const m = mates.find((q) => q.c === pie); if (m) piePanel(m); else pie = -1; }
  if (night) el(0, 0, 1, 1, "background:radial-gradient(ellipse at 50% 30%, rgba(255,190,110,.18), rgba(10,14,40,.45));z-index:150;pointer-events:none");
  if (FAR && hearth) {mapHome(s0);tapFloor=null;
    if(sweep==='map'&&now-sweepAt<.12){
      const who=companion(s0);
      el(.175,.26,.59,.455,`background:url(${fireImage(who)}) center bottom/contain no-repeat;z-index:193;pointer-events:none;transform-origin:50% 90%;animation:toCampFire .46s ease-in-out forwards;@keyframes toCampFire{0%{transform:scale(1)}85%{opacity:1}100%{transform:scale(.05);opacity:0}}`);
      el(.607,.577,.32,.18,`background:url(${ART.dog}) center bottom/contain no-repeat;z-index:194;pointer-events:none;transform-origin:50% 90%;animation:toDog .46s ease-in-out forwards;@keyframes toDog{to{transform:translateX(-81%) scale(.06);opacity:0}}`);
      el(0,0,1,1,`background:url(${campArt(s0)}) center/cover;z-index:192;pointer-events:none;transform-origin:50% 65%;animation:toMap .48s ease-out forwards;@keyframes toMap{to{transform:scale(.19);opacity:0}}`);
    }
  }
  if (!decor && !FAR) el(0, 0, 1, .075, "background:linear-gradient(#2a1c12,#3b2819);z-index:180;pointer-events:none");
  if(!FAR)hud(goal);
  if (door && !decor) button(.58, .79, .39, .062, door[0], door[1], "hot", 220, .95);
  if (!hearth && STEPS[s0.step] !== "waking" && !sub && STEPS[s0.step]!=="camper") dock();
  const crew = [0, 1, 2].filter((c) => s0.cards[c]);
  if (crew.length && STEPS[s0.step] !== "waking") {
    const ready = crew.some((c) => !((s0.invited >> c) & 1) && Math.floor(s0.bond[c] / 10) >= BOND.invite);
    void ready; // 隊友房車收進「夥伴」選單（創作者：類似功能放一起）
  }
  if (!decor && !sub && !FAR) { // 縮放：木頭圓鈕，左上一直在（創作者：選單要符合畫風）
    const KN = `display:flex;align-items:center;justify-content:center;font:900 ${fs(1.25)} serif;color:#fff3d6;text-shadow:0 2px 0 #3a2414;background:radial-gradient(circle at 35% 30%,#c8925a,#8a5a2e 60%,#5e3a1c);border:3px solid #3a2414;border-radius:50%;box-shadow:inset 0 2px 0 rgba(255,230,190,.45),0 3px 0 #3a2414;&:active{transform:translateY(2px);box-shadow:inset 0 2px 0 rgba(255,230,190,.45),0 1px 0 #3a2414}`;
    const kb = (y, t, fn) => { const b = el(.03, y, .1, .1 * W / H, KN + ";z-index:232", t, true); b._r = [.03, y, .1, .1 * W / H]; btns.push([b, fn]); };
    kb(.245, "＋", () => { PZ.z = Math.min(7, PZ.z * 1.4); sfx("soft-pop-bubble-ui", .4); dirty = true; });
    kb(.245 + .1 * W / H + .01, "－", () => { PZ.z = Math.max(PZMIN, PZ.z / 1.4); if(hearth&&PZ.z<3.95)lens="map"; sfx("soft-pop-bubble-ui", .4); dirty = true; });
    // 回到特寫：跟縮放同款的小木鈕，排在「－」下面（創作者：那顆橘色大按鈕太突兀）
    if (FAR) kb(.245 + 2 * (.1 * W / H + .01), "⌂", () => { PZ.z = 4.4; PAN.x = 0; PAN.y = 0; sfx("soft-pop-bubble-ui", .4); dirty = true; }); }
  if (sub === "quests") questBoard();
  if (sub === "rvs") rvsPanel();
  if (sub.startsWith("stn")) stationPanel(+sub.slice(3));
  if (sub === "home") homePanel();
  if (sub === "tales") talesPanel();
  if (sub === "shop") shopPanel();
  if (sub === "status") statusPanel();
  if (sub === "mirror") mirrorPanel();
  cook = null; cookTick = null;
  if (sub.startsWith("bond")) bondPanel(+sub.slice(4));
  upd = (dt) => {
    if (cookTick) cookTick(dt);
    firesTick(night); zbTick(); mpTick(); gatherTick();
    if (CAM.z < 3.95 && !sub && !actAnim && !dbg && !migPick && !gath) { // 一指拖拉看營地
      const ps = (typeof pointers !== "undefined" ? pointers : []).filter((q) => q && (q.buttons || q.down) && (q.x || q.y)).length;
      if (pointer.down && ps <= 1 && (dragS || !onStick())) { if (dragS) { PAN.x -= (pointer.x - dragS.x) / W / CAM.z; PAN.y -= (pointer.y - dragS.y) / H / CAM.z; } dragS = { x: pointer.x, y: pointer.y }; } else dragS = null;
    } else dragS = null;
    if (ripUntil && now > ripUntil) { ripUntil = 0; rip = ""; dirty = true; }
    if (winZ && winZ.zb.style !== undefined) { const { X, Y, Wd, Hd } = winZ, cyc = now * 1.5, f = Math.floor(cyc * 8) % 8, ph = cyc * Math.PI * 2, cx = X + Wd * .5,
        sw = Math.sin(now * 2.6) * 7 + Math.sin(now * 7.1) * 2, zx = cx + Math.sin(now * .9) * .025, zy = Y + Hd * .99 - Math.abs(Math.sin(ph)) * .006;
      // 鐵吊桿＋鉤子掛帶骨生肉，跟著車子顛簸晃（創作者：掛肉太陽春，要真實）
      move(winZ.rope, cx - .006, Y, .012, Hd * .1, "z-index:209;pointer-events:none;background:linear-gradient(90deg,#2c3034,#a9b2b8 45%,#5a6168);border-radius:2px;box-shadow:0 2px 3px rgba(0,0,0,.5)");
      const mw = Hd * .32 * H / W, mh = Hd * .5;
      move(winZ.meat, cx - mw / 2, Y + Hd * .08, mw, mh, `z-index:210;pointer-events:none;background:url(${ART.meathook}) center top/contain no-repeat;transform-origin:50% 0;transform:rotate(${sw.toFixed(2)}deg);filter:${night ? "brightness(.75) " : ""}drop-shadow(0 3px 3px rgba(0,0,0,.5))`);
      move(winZ.dust, zx - .06, zy - .014, .12, .024, `z-index:207;pointer-events:none;border-radius:50%;background:radial-gradient(rgba(30,20,10,.45),rgba(220,190,140,.35) 45%,transparent 72%);transform:scaleX(${(1 - Math.abs(Math.sin(ph)) * .25).toFixed(2)})`);
      zrun8At(winZ.zb, zx, zy, Hd * .74, 0, f, ph, `z-index:208;filter:${night ? "brightness(.75) " : ""}drop-shadow(0 2px 2px rgba(0,0,0,.5))`); }
    if (outZ && outZ.zb.style !== undefined) { // 拉遠：車尾整組插圖（吊桿焊在車尾、掛肉、輸送帶），喪屍在帶子上斜背影朝車頭跑（創作者：同畫風、同方向）
      const hh = HUMAN(), cyc = now * 1.4, f = Math.floor(cyc * 8) % 8, ph = cyc * Math.PI * 2, s = hh / 490, kx = s * H / W, dk = night ? "brightness(.75) " : "";
      let [ax, ay] = P(...F(.5, 1.45)); ay -= hh * .7;
      const rl = ax - 840 * kx, rt = ay - 80 * s;
      move(outZ.pole, rl + 16 * kx, rt - 277 * s, 1024 * kx, 1536 * s, `z-index:146;pointer-events:none;background:url(${ART.rearRig}) center/100% 100% no-repeat;filter:${dk}drop-shadow(0 4px 3px rgba(0,0,0,.35))`);
      // 喪屍跟人一樣高（創作者：比例錯了）：圖格 520 高裡身體佔 70～475，照身體高度放大；腳踩在帶子中線
      const fx = rl + 440 * kx, fy = rt + 824 * s, /* 退到帶子後段，伸手剛好搆到肉（創作者：肉跟喪屍沒對上）。上一版 560／764 */ /* 腳踩帶子正中間（圖格裡腳偏左約 60，補回來；創作者：沒在運輸帶上，歪掉了） */ /* 往帶子後段退一點，肉跟喪屍分開看得到（創作者：喪屍後退一點）。上一版 575／835 */ hz = hh * 520 / 405, wz = hz * 360 / 520 * H / W, bob = -Math.abs(Math.sin(ph)) * 3;
      move(outZ.zb, fx - wz / 2, fy - hz * 475 / 520, wz, hz, `z-index:151;pointer-events:none;background:url(${ART.zrunBack}) ${(f * 100 / 7).toFixed(3)}% 0%/800% 100% no-repeat;transform-origin:50% 100%;transform:translateY(${bob.toFixed(1)}px);filter:${dk}drop-shadow(0 3px 2px rgba(0,0,0,.4))`);
      // 肉吊在桿尾、帶子正上方，就在喪屍臉前面（創作者：肉在哪裡）
      const mh = 320 * s, mw = mh * .667 * H / W, sw = Math.sin(now * 2.4) * 6; // 放大，拉遠也看得出是肉（創作者：肉被擋住，看不出牠在做什麼）
      move(outZ.meat, rl + 674 * kx - mw / 2, rt + 255 * s, mw, mh /* 創作者：肉再拉高一點點。上一版 300 */, `z-index:149;pointer-events:none;background:url(${ART.meathook}) center top/contain no-repeat;transform-origin:50% 0;transform:rotate(${sw.toFixed(2)}deg);filter:${dk}drop-shadow(0 3px 2px rgba(0,0,0,.4))`);
      move(outZ.rope, rl + 674 * kx - 2 * kx, rt + 78 * s, 4 * kx, 183 * s, "z-index:149;pointer-events:none;background:repeating-linear-gradient(#5a6066 0 4px,#9aa2a8 4px 7px);border-radius:2px"); outZ.rope._off = 0; // 吊環到肉的短鏈子
      for (const k of ["dust"]) if (outZ[k].style !== undefined && outZ[k]._off !== 1) { move(outZ[k], 0, 0, 0, 0, "display:none"); outZ[k]._off = 1; } }
    if (!actAnim && (!sub || sub==="decor") && pie<0 && !gath && !dbg && !migPick) tapTick(); else tapS=null;
    if (CAM.follow) panTo(CAM.cx + (camGoal() - CAM.cx) * Math.min(1, dt * 3));
    if (FAR) {if(!sub&&!gath&&!dbg&&!migPick)pinchTick();return;}
    for (const m of mates) mateTick(m, dt);
    if (actAnim) { animTick(hero, ab, az, adim, night); return; }
    if (sub === "decor") pending = null;
    if (sub === "decor" || !sub) pinchTick();
    const st = sub === "mirror" ? null : own.story.move, sr = st ? st.right : 0, sf = st ? st.forward : 0;
    if (Math.abs(sr) + Math.abs(sf) > .15) { // 搖桿照畫面方向走：推上就往畫面上方，換算成斜地板的 u v（創作者：走路會卡住）
      const k = view ? -1 : 1, ex = sr * k, ey = -sf * k / R, det = FA[0] * FB[1] - FB[0] * FA[1];
      let du = (ex * FB[1] - FB[0] * ey) / det, dv = (FA[0] * ey - ex * FA[1]) / det; const n = Math.hypot(du, dv) || 1; du /= n; dv /= n;
      let nu = heroU + du * .12, nv = heroV + dv * .12;
      if (nu < 0 || nu > 1) { nu = Math.max(0, Math.min(1, nu)); nv = heroV + Math.sign(dv) * .12; } // 碰牆就沿著牆滑，不會停住
      if (nv < 0 || nv > 1) { nv = Math.max(0, Math.min(1, nv)); nu = heroU + Math.sign(du) * .12; }
      [goU, goV] = clampUV(nu, nv); pending = null; }
    const dx = goU - heroU, dy = goV - heroV, d = Math.hypot(dx, dy), sp = .55 * dt;
    let walking = false;
    if (d > .005) { walking = true; const k = Math.min(1, sp / d); // 家具擋路：腳踩不進家具底座，撞到就沿著邊滑（創作者：特寫走路會穿過家具）
      const nu = heroU + dx * k, nv = heroV + dy * k;
      if (!furnHit(s0, nu, nv) || furnHit(s0, heroU, heroV)) { heroU = nu; heroV = nv; }
      else if (!furnHit(s0, nu, heroV)) heroU = nu;
      else if (!furnHit(s0, heroU, nv)) heroV = nv;
      else { goU = heroU; goV = heroV; walking = false; if (pending) { const p = pending; pending = null; act(p); } } const sx = view ? -dx : dx, sy = view ? -dy : dy; if (Math.abs(sy) > Math.abs(sx) * 1.2 && Math.abs(sy) > .002) face = sy > 0 ? 2 : 3; else if (Math.abs(sx) > .002) face = sx < 0 ? 0 : 1; }
    else if (pending) { const p = pending; pending = null; act(p); }
    walkT += dt;
    const [x, y, k] = floorXY(heroU, heroV), h = .2 * k, w = h * H / W;
    const col = walking ? (face ? (Math.floor(walkT * 7) % 2 ? 3 : 5) : (Math.floor(walkT * 7) % 2 ? 0 : 2)) : (face ? 4 : 1);
    if (pet) { const gh = s0.dog === 2, pu = gh ? .45 + .25 * Math.sin(now * .4) : Math.max(0, Math.min(1, heroU - .12)), pv = gh ? .4 : Math.min(1, heroV + .06), [px2, py2, pk] = floorXY(pu, pv), ph = .09 * pk, pw = ph * H / W; move(pet, px2 - pw / 2, py2 - ph - (gh ? .03 + .01 * Math.sin(now * 2) : 0), pw, ph, `background:url(${ART.dog}) center bottom/contain no-repeat;z-index:${10 + Math.round(py2 * 100)};${gh ? "opacity:.55;filter:saturate(.3) brightness(1.4) hue-rotate(160deg);" : ""}`); }
    move(hero, x - w / 2, y - h * .96, w, h, `background:url(${ART.hero4}) ${(walking ? Math.floor(walkT * 7) % 4 : 0) * 33.333}% ${[2, 3, 0, 1][face] * 33.333}%/400% 400% no-repeat;z-index:${10 + Math.round(y * 100) + 1};image-rendering:pixelated;pointer-events:none;${gath ? "visibility:hidden;" : ""}transform-origin:50% 100%;transform:${walking ? `translateY(${-Math.abs(Math.sin(walkT * 7)) * 2}px)` : `scale(${1 + .01 * Math.sin(now * 1.8)},${1 + .022 * Math.sin(now * 2.4)})`};filter:${night ? "brightness(.7) hue-rotate(200deg) saturate(.8) " : ""}drop-shadow(0 4px 2px rgba(0,0,0,.35))`); dress(hero, "hero4");
  };
}

// ---------- 營地：下車看到自己的房車、隊友的房車，隊友在外面晃，點他們互動（數字、位置是我的）----------
// CAMP：腳下的地面（u 左到右、v 裡到外 → 畫面比例），RVS：可以點的房車（box、走過去的 u v、牌子）
const CAMP = { x0: .05, xw: .9, y0: .4, yh: .52, k0: .72, kv: .55, fire: [.497, .385] };
const CAMP_RV = [
  { k: "myrv", box: [0, .15, .41, .2], go: [.2, 0], lab: [.2, .355], label: "🚐 我的房車" },
  { k: "rv0", c: 0, box: [.47, .19, .21, .12], go: [.6, 0], lab: [.56, .165], label: "警察的房車" },
  { k: "rv1", c: 1, box: [.69, .2, .17, .13], go: [.78, 0], lab: [.83, .195], label: "廚師的房車" },
  { k: "rv2", c: 2, box: [.84, .28, .16, .17], go: [.86, .1], lab: [.7, .455], label: "工程師的房車" },
];
const CAMP_DO = [
  { at: [.3, .06], ic: "🔥" }, { at: [.7, .06], ic: "🍢" }, { at: [.45, .45], ic: "💭" }, { at: [.15, .35], ic: "🌲" },
  { at: [.6, .03], ic: "🚓" }, { at: [.78, .03], ic: "🍳" }, { at: [.88, .13], ic: "⚙" }, { at: [.32, .3], ic: "🎵" },
];
const CAMP_FAV = [[4, 3, 0], [5, 1, 0], [6, 7, 1]]; // 各自守在自己房車前，偶爾去營火邊
let campFx = 0;
function goOut() { outside = true; sub = ""; pie = -1; dockOpen = ""; heroU = .19; heroV = 0; goU = .24; goV = .15; pending = null; face = 2; sfx("car-door-close-thunk", .6); haptic("soft"); dirty = true; }
function goIn() { if(hearth)focusHome("van",false);outside = false; sub = ""; pie = -1; heroU = .5; heroV = .55; goU = .5; goV = .55; pending = null; sfx("car-door-close-thunk", .6); dirty = true; }
function campScene(goal, door, night) {
  noStick = true; // 營地也點哪裡走哪裡（創作者：搖桿暫時拿掉）
  const s0 = own.story;
  const tint = night ? "filter:brightness(.5) saturate(.75) hue-rotate(200deg);" : "";
  el(0, 0, 1, 1, `background:url(${campArt(s0)}) center/cover no-repeat;z-index:0;`);
  const floor = el(0, CAMP.y0 - .02, 1, 1 - CAMP.y0 + .02, "z-index:1", undefined, true);
  btns.push([floor, () => { const fx = (pointer.x - L) / W, fy = (pointer.y - T) / H; [goU, goV] = clampUV((fx - CAMP.x0) / CAMP.xw, (fy - CAMP.y0) / CAMP.yh); pending = null; }]);
  // 營火：卡通火舌＋暖光
  const [fx0, fy0] = CAMP.fire;
  el(fx0 - .2, fy0 - .1, .4, .16, `z-index:2;pointer-events:none;background:radial-gradient(ellipse at 50% 70%,rgba(255,170,70,${night ? .55 : .35}),transparent 70%);animation:gl 0.6s ease-in-out infinite alternate;@keyframes gl{from{opacity:.7}to{opacity:1}}`);
  const TONGUE = "clip-path:polygon(50% 0%,60% 22%,76% 42%,88% 64%,84% 84%,68% 97%,50% 100%,32% 97%,16% 84%,12% 64%,24% 42%,40% 22%);";
  for (let i = 0; i < 5; i++) { const off = Math.abs(i - 2) / 2, h = .045 * (1 - off * .45), w = .028; el(fx0 - .05 + i * .025 - w / 2, fy0 - h, w, h, `z-index:3;pointer-events:none;${TONGUE}background:linear-gradient(0deg,#fff6c8 0 22%,#ffd23f 22% 48%,#ff8a1f 48% 74%,#e8441c 74%);transform-origin:50% 100%;animation:fl ${.26 + (i % 3) * .07}s ${(i * .11) % .4}s ease-in-out infinite alternate;@keyframes fl{0%{transform:scale(.9,.75) skewX(-9deg)}50%{transform:scale(1.05,1.15) skewX(3deg)}100%{transform:scale(.95,.9) skewX(10deg)}}`); }
  for (let i = 0; i < 4; i++) el(fx0 - .006, fy0 - .06, .012, .012 * W / H, `z-index:3;pointer-events:none;border-radius:50%;background:#ffcf6a;box-shadow:0 0 6px #ff9a30;opacity:0;animation:em 1.8s ${i * .45}s ease-out infinite;@keyframes em{0%{transform:translate(0,0);opacity:0}15%{opacity:1}100%{transform:translate(${(i - 1.5) * 14}px,-${70 + i * 15}px);opacity:0}}`);
  // 房車：點了走過去
  for (const r of CAMP_RV) {
    if (r.c !== undefined && !s0.cards[r.c]) continue;
    const [x, y, w, h] = r.box, mine = r.k === "myrv";
    const b = el(x, y, w, h, "z-index:5;border-radius:18px;&:active{background:rgba(255,225,160,.22)}", undefined, true);
    btns.push([b, () => { [goU, goV] = r.go; pending = r.k; sfx("soft-pop-bubble-ui", .35); }]);
    const inv = r.c !== undefined && (s0.invited >> r.c) & 1, hearts = r.c !== undefined ? Math.floor(s0.bond[r.c] / 10) : 0, ready = r.c !== undefined && !inv && hearts >= BOND.invite;
    el(r.lab[0] - .13, r.lab[1], .26, .028, `display:flex;align-items:center;justify-content:center;background:${mine || ready ? "rgba(200,100,60,.92)" : "rgba(40,27,18,.82)"};border-radius:8px;font:800 ${fs(.6)} sans-serif;color:#fff3d6;z-index:190;pointer-events:none;white-space:nowrap`, mine ? "🚐 我的房車・回車上" : `${r.label}${inv ? "（搬來同住了）" : ready ? " ❗可邀請" : ` ♥${hearts}`}`);
  }
  // 隊友：每個救回來的人都在營地，各自在自己房車前或營火邊
  const mates = [];
  [0, 1, 2].forEach((c) => {
    if (!s0.cards[c]) return;
    if (!campSt[c]) { const d = CAMP_FAV[c][0], [u, v] = CAMP_DO[d].at; campSt[c] = { u, v, tu: u, tv: v, d, stay: 2 + c * 2, walk: false, react: 0, line: "", ok: true, burst: -9 }; }
    const st = campSt[c], m = { c, st };
    m.b = el(0, 0, .1, .1, "", undefined, true);
    btns.push([m.b, () => { pie = pie === c ? -1 : c; sfx("soft-pop-bubble-ui", .5); haptic("soft"); dirty = true; }]);
    const hearts = Math.floor(s0.bond[c] / 10), fresh = !((s0.talked >> c) & 1);
    m.lab = el(0, 0, .1, .1, "", `${fresh ? "💬 " : ""}${CARDS[c].name} ♥${hearts}`);
    m.pl = el(0, 0, .1, .1, ""); m.bub = el(0, 0, .1, .1, "", ""); m.sp = el(0, 0, .1, .1, "", "");
    m.col = s0.social[c] > 0 || hearts >= 6 ? "#5fe04a" : hearts >= 3 ? "#c8e04a" : "#f0a040";
    m.night = night; mates.push(m);
    if (now - st.burst < 1.6) { const [x, y, k] = floorXY(st.u, st.v), h = .19 * k; for (let i = 0; i < 5; i++) el(x - .05 + i * .025, y - h * .7, .04, .03, `z-index:180;pointer-events:none;font-size:${fs(1.2)};text-align:center;opacity:0;animation:hb 1.4s ${i * .09}s ease-out both;@keyframes hb{0%{transform:translateY(10px) scale(.4);opacity:0}25%{opacity:1;transform:translateY(-10px) scale(1.2)}100%{transform:translateY(-${60 + i * 12}px) translateX(${(i - 2) * 8}px) scale(.9);opacity:0}}`, st.ok ? "💗" : "💢"); }
  });
  if (!mates.length) el(.15, .9, .7, .04, `display:flex;align-items:center;justify-content:center;background:rgba(40,27,18,.8);border-radius:10px;font:700 ${fs(.68)} sans-serif;color:#f6ead2;z-index:190;pointer-events:none`, "營地還空空的。救回隊友，他們的房車就會停進來。");
  if (pie >= 0 && !sub) { const m = mates.find((q) => q.c === pie); if (m) piePanel(m); else pie = -1; }
  if (night) el(0, 0, 1, 1, "background:radial-gradient(ellipse at 50% 60%, rgba(255,170,90,.2), rgba(10,14,40,.5));z-index:150;pointer-events:none");
  hud(goal);
  if (door) button(.58, .79, .39, .062, door[0], door[1], "hot", 220, .95);
  if (!sub && !hearth) dock();
  if (sub === "quests") questBoard();
  if (sub === "status") statusPanel();
  if (sub === "mirror") mirrorPanel();
  if (sub === "rvs") rvsPanel();
  if (sub === "tales") talesPanel();
  if (sub === "shop") shopPanel();
  if (sub.startsWith("bond")) bondPanel(+sub.slice(4));
  const hero = el(0, 0, .1, .1, "");
  upd = (dt) => {
    for (const m of mates) mateTick(m, dt);
    const st = sub === "mirror" ? null : own.story.move, sr = st ? st.right : 0, sf = st ? st.forward : 0;
    if (Math.abs(sr) + Math.abs(sf) > .15) { [goU, goV] = clampUV(heroU + sr * .12, heroV - sf * .12); pending = null; }
    const dx = goU - heroU, dy = goV - heroV, d = Math.hypot(dx, dy), sp = .5 * dt;
    let walking = false;
    if (d > .005) { walking = true; const k = Math.min(1, sp / d); // 家具擋路：腳踩不進家具底座，撞到就沿著邊滑（創作者：特寫走路會穿過家具）
      const nu = heroU + dx * k, nv = heroV + dy * k;
      if (!furnHit(s0, nu, nv) || furnHit(s0, heroU, heroV)) { heroU = nu; heroV = nv; }
      else if (!furnHit(s0, nu, heroV)) heroU = nu;
      else if (!furnHit(s0, heroU, nv)) heroV = nv;
      else { goU = heroU; goV = heroV; walking = false; if (pending) { const p = pending; pending = null; act(p); } } if (Math.abs(dy) > Math.abs(dx) * 1.2 && Math.abs(dy) > .002) face = dy > 0 ? 2 : 3; else if (Math.abs(dx) > .002) face = dx < 0 ? 0 : 1; }
    else if (pending) { const p = pending; pending = null; act(p); }
    walkT += dt;
    const [x, y, k] = floorXY(heroU, heroV), h = .2 * k, w = h * H / W;
    move(hero, x - w / 2, y - h * .96, w, h, `background:url(${ART.hero4}) ${(walking ? Math.floor(walkT * 7) % 4 : 0) * 33.333}% ${[2, 3, 0, 1][face] * 33.333}%/400% 400% no-repeat;z-index:${10 + Math.round(y * 100) + 1};pointer-events:none;transform-origin:50% 100%;transform:${walking ? `translateY(${-Math.abs(Math.sin(walkT * 7)) * 2}px)` : `scale(${1 + .01 * Math.sin(now * 1.8)},${1 + .022 * Math.sin(now * 2.4)})`};filter:${night ? "brightness(.7) hue-rotate(200deg) saturate(.8) " : ""}drop-shadow(0 4px 2px rgba(0,0,0,.35))`); dress(hero, "hero4");
  };
}
// 背包列（創作者：選單太醜、要收納、同類放一起、符合畫風）：皮革背帶上五個手繪圖示，點了往上展開一張羊皮紙選單
// 出門（地圖、下車／回房車、車尾）・夥伴（角色、隊友房車、夜話）・手帳（任務、手帳、據點管理、手札）・房車（佈置、背包、急救針）・商城（直接開）
let dockOpen = "";
const DOCK = [
  ["out", 0, "出門", () => {
    const s = own.story, n = STEPS[s.step], ok = daylight(s)&&!sundown(s);
    return [["🗺", "打開地圖", ok ? "選地點出發、自由駕駛" : n === "evening" ? "夜深了，明天再出門" : "先看看手帳吧", () => { if (!ok) return toast(n === "evening" ? "夜深了，明天再出門。" : "先看看手帳吧。"); if (n === "morning") s.read = true; go("map"); }],
      outside ? ["🚐", "回房車", "回車廂裡", () => goIn()] : ["🏕", "下車到營地", "看隊友、採集、撿東西", () => goOut()],
      ...(migReady(s) ? [["🚚", `車隊上路，開往${REGIONS[nextRegion(s)].name}`, "大家都收拾好了", () => canRest(s)?logBook(true):toast('今晚守住防線後，就能安排明早上路。')]] : []),
      ...(s.day >= MILL.unlockDay ? [["🧟", "車尾", "吊肉跑步機", () => { outside = false; view = 0; act("hatch"); }]] : [])];
  }, () => false],
  ["mates", 1, "夥伴", () => {
    const s = own.story, any = [0, 1, 2].some((c) => s.cards[c]), ready = [0, 1, 2].some((c) => s.cards[c] && !((s.invited >> c) & 1) && Math.floor(s.bond[c] / 10) >= BOND.invite);
    return [["📋", "角色狀態", "體力、金幣、隊員", () => { sub = "status"; }],
      ["🚐", `隊友房車${ready ? " ❗" : ""}`, ready ? "有人可以邀請同住了" : "拜訪、送禮、聊天", () => { if (!any) return toast("還沒有隊友。先去救人吧。"); sub = "rvs"; }],
      ["🔥", "營火夜話", "聽隊友說自己的事", () => { if (!any) return toast("還沒有隊友。救回來的人，會在營火邊說起自己的事。"); sub = "tales"; talesSel = null; }]];
  }, () => { const s = own.story; return [0, 1, 2].some((c) => s.cards[c] && !((s.invited >> c) & 1) && Math.floor(s.bond[c] / 10) >= BOND.invite); }],
  ["book", 2, "手帳", () => {
    const s = own.story, [d, g] = qList(s), ready = [...d, ...g].filter((x) => x.ok).length, dd = d.filter((x) => x.got).length;
    return [["📋", `任務懸賞板 ${dd}/${d.length}${ready ? " ❗" : ""}`, ready ? `${ready} 個可以領獎` : "每日任務、長期目標", () => { sub = "quests"; }],
      ["📖", "旅行手帳", "日記、今天的情報", () => { sub = "diary"; }],
      ["🧺", "據點管理", "招募與編隊", () => { const n = STEPS[s.step]; if (n === "prep") sub = "supplies"; else if (n === "dayhub") go("prep"); else toast("據點管理在白天和整備時開。"); }],
      ];
  }, () => { const [d, g] = qList(own.story); return [...d, ...g].some((x) => x.ok); }],
  ["home", 3, "房車", () => {
    const s = own.story, n = STEPS[s.step];
    return [["🪴", "房車佈置", "搬家具、擺飾", () => { outside = false; sub = "decor"; decorSel = -1; }],
      ["🪞", "鏡子・捏角色", "髮色、膚色、外套、圍巾", () => { openMirror(false); }],
      ["🎒", "背包", "看帶了什麼", () => { sub = "bag"; }],
      ["💉", `急救針（${s.items[9]}）`, "打針小遊戲", () => startMini("jab")],
      ["↺", "還原擺法", "家具搬回原位", () => { own.story.furnOn = false; toast("家具搬回原本的位置了。"); }]];
  }, () => false],
  ["shop", 4, "商城", null, () => freeReady(own.story)],
];
const DK = { x: .2, y: .868, w: .6, h: .122 }; // 搖桿拿掉了，背包列回到正中間（創作者：房車和營地都點哪走哪）
function dock() {
  const n = DOCK.length, cw = DK.w / n;
  // 皮革背帶：深褐皮、車縫線、兩頭銅扣
  el(DK.x, DK.y, DK.w, DK.h, "z-index:215;pointer-events:none;border-radius:18px;background:linear-gradient(#7a4c28,#5a3519 55%,#4a2b14);border:3px solid #2a170b;box-shadow:inset 0 2px 0 rgba(255,210,150,.35),inset 0 -3px 0 rgba(0,0,0,.3),0 6px 12px rgba(0,0,0,.5);outline:2px dashed rgba(240,205,150,.55);outline-offset:-8px");
  for (const bx of [DK.x - .012, DK.x + DK.w - .02]) el(bx, DK.y + DK.h / 2 - .018, .032, .036, "z-index:216;pointer-events:none;border-radius:6px;background:linear-gradient(135deg,#f6d98a,#b8862e 55%,#7a5418);border:2px solid #4a3010;box-shadow:0 2px 2px rgba(0,0,0,.5)");
  DOCK.forEach(([k, ic, name, list, badge], i) => {
    const x = DK.x + i * cw, on = dockOpen === k, iw = cw * 1.08, ih = iw * W / H; // 圖示放大、頭頂探出背帶一點
    const b = el(x, DK.y, cw, DK.h, `z-index:217;border-radius:14px;${on ? "background:radial-gradient(ellipse at 50% 45%,rgba(255,214,140,.5),transparent 70%);" : ""}&:active{background:radial-gradient(ellipse at 50% 45%,rgba(255,214,140,.35),transparent 70%)}`, undefined, true);
    el(x + (cw - iw) / 2, DK.y - .016, iw, ih, `z-index:218;pointer-events:none;background:url(${ART.menuIcons}) ${ic * 25}% 0/500% 100% no-repeat;filter:drop-shadow(0 3px 2px rgba(0,0,0,.55));transform-origin:50% 90%;${on ? "transform:translateY(-6px) scale(1.12);" : ""}`);
    el(x, DK.y + DK.h - .036, cw, .03, `z-index:218;pointer-events:none;text-align:center;white-space:nowrap;font:900 ${fs(.66)} sans-serif;color:${on ? "#ffd98a" : "#f6e6c8"};text-shadow:0 2px 0 #2a170b,0 0 4px #2a170b`, name);
    if (badge && badge()) el(x + cw * .66, DK.y - .004, .042, .042 * W / H, `z-index:219;pointer-events:none;display:flex;align-items:center;justify-content:center;border-radius:50%;background:radial-gradient(circle at 35% 30%,#e8584a,#a8251c 70%);border:2px solid #fff0d0;font:900 ${fs(.62)} sans-serif;color:#fff;box-shadow:0 2px 3px rgba(0,0,0,.5);animation:bdg 1s ease-in-out infinite alternate;@keyframes bdg{to{transform:scale(1.15)}}`, k === "shop" ? "🎁" : "!");
    btns.push([b, () => { if (!list) { dockOpen = ""; sub = "shop"; sfx("soft-paper-page-turn", .4); dirty = true; return; } dockOpen = on ? "" : k; sfx("soft-paper-page-turn", .35); dirty = true; }]);
    if (on && list) {
      const items = list(), rh = .062, pw = .56, ph = .05 + items.length * (rh + .008) + .012, py = DK.y - ph - .016, px0 = Math.max(.03, Math.min(.97 - pw - .03, x + cw / 2 - pw / 2));
      // 羊皮紙卡：木框、車縫線，頂上一條標題緞帶，下方小三角指向圖示
      el(px0, py, pw, ph, "z-index:225;border-radius:14px;background:linear-gradient(#f6ead0,#ead6ac);border:4px solid #6b4423;box-shadow:inset 0 0 0 2px #c9a46a,0 8px 18px rgba(0,0,0,.55);outline:2px dashed rgba(107,68,35,.35);outline-offset:-10px;animation:dko .18s ease-out both;transform-origin:50% 100%;@keyframes dko{from{transform:scale(.85) translateY(12px);opacity:0}to{transform:none;opacity:1}}");
      el(x + cw / 2 - .02, py + ph - .012, .04, .04 * W / H, "z-index:224;pointer-events:none;background:#ead6ac;border-right:4px solid #6b4423;border-bottom:4px solid #6b4423;transform:rotate(45deg)");
      el(px0 + pw / 2 - .16, py - .018, .32, .042, `z-index:226;pointer-events:none;display:flex;align-items:center;justify-content:center;background:linear-gradient(#c8643c,#9a4424);border:2px solid #5a2410;border-radius:6px;clip-path:polygon(0 0,100% 0,94% 50%,100% 100%,0 100%,6% 50%);font:900 ${fs(.8)} sans-serif;color:#fff3d6;text-shadow:0 1px 0 #5a2410`, name);
      items.forEach(([emo, label, hint, fn], j) => {
        const y = py + .04 + j * (rh + .008), rb = el(px0 + .02, y, pw - .04, rh, `z-index:227;display:flex;align-items:center;gap:8px;padding:0 10px;border-radius:10px;background:linear-gradient(#fffaf0,#f3e3c3);border:2px solid #b08850;box-shadow:0 3px 0 #8a6236;&:active{transform:translateY(2px);box-shadow:0 1px 0 #8a6236;background:#ffe9b8}`, undefined, true);
        rb._r = [px0 + .02, y, pw - .04, rh];
        el(px0 + .03, y + .006, .07, rh - .012, `z-index:228;pointer-events:none;display:flex;align-items:center;justify-content:center;font-size:${fs(1.3)}`, emo);
        el(px0 + .11, y + .008, pw - .15, .028, `z-index:228;pointer-events:none;font:900 ${fs(.8)} sans-serif;color:#3b2516;white-space:nowrap;overflow:hidden`, label);
        el(px0 + .11, y + .036, pw - .15, .022, `z-index:228;pointer-events:none;font:700 ${fs(.58)} sans-serif;color:#8a6a48;white-space:nowrap;overflow:hidden`, hint);
        btns.push([rb, () => { dockOpen = ""; fn(); dirty = true; }]);
      });
    }
  });
}
function statusPanel() {
  const s = own.story; overlay("角色狀態");
  const rows = [["日期", `第 ${s.day} 日 ${hhmm(s.minute)}`], ["體力", `⚡ ${s.energy} / 100`], ["金幣", `🪙 ${s.gold}`], ["燃油", `⛽ ${s.fuel} / 12 格`], ["招募券", `🎟 ${s.tickets}`], ["隊員", `${CARDS.filter((c, i) => s.cards[i] > 0).length} 人`], ["防線", `Lv${s.wall}・${NIGHT.base + 3 * s.wall}`], ["撞飛感染者", `${s.kills} 隻`], ["車尾", s.machine&&oilBlocked(s)?"儲油空間不足":s.machine===2?"燃油可以領了":s.machine===1?"一隻在追肉":s.caught?"已活捉":"空著"]];
  el(.12, .21, .18, .1, `background:url(${ART.faces}) 0% 0%/600% 300% no-repeat;border:3px solid #c9a46a;border-radius:12px;background-color:#e9d6ae;z-index:320`);
  [0, 1, 2, 3, 4, 5].forEach((k) => { const u = avU("hf", k, s.av[k >= 4 ? 0 : k]); if (u) el(.12, .21, .18, .1, `background:url(${u}) 0% 0%/600% 300% no-repeat;border:3px solid transparent;border-radius:12px;z-index:320;pointer-events:none`); }); // 頭像也照捏好的顏色
  el(.34, .23, .5, .04, `font:900 ${fs(1.05)} sans-serif;color:#3b2516;z-index:320`, `${role()} · ${s.gender?'男':'女'}`);
  el(.34, .27, .5, .03, `font:700 ${fs(.72)} sans-serif;color:#7a6a55;z-index:320`, s.dog === 2 ? "身邊飄著一隻鬼狗" : s.dog ? "小狗店長跟著你" : "");
  rows.forEach(([a, b], i) => { const y = .34 + i * .055; el(.1, y, .8, .048, `display:flex;justify-content:space-between;align-items:center;padding:0 12px;background:#fff8e6;border:2px solid #c9a46a;border-radius:10px;font:800 ${fs(.82)} sans-serif;color:#4a2f1c;z-index:320`, `${a}　　${b}`); });
}
// 地圖鈕常駐上排右側（避開左下搖桿）
function topMap(before) { button(.6, .13, .37, .05, "🗺 地圖 ▸", () => { before && before(); go("map"); }, "hot", 210, .85); }
// ---------- 家具互動動畫：爬上床蓋被子、坐進藤椅翻書、在爐前攪鍋（演完才進下一步）----------
// 位置是新車廂圖上的畫面比例；ART.heroActs 是 4x3：列＝睡覺／看書／煮飯，欄＝四格。秒數是我的
const ACTS = {
  bed: { row: 0, x: .2, y: .5, w: .158, dur: 2.6, fps: 2.5, sfx: "soft-blanket-rustle-sigh", z: "💤" },
  chair: { row: 1, x: .83, y: .6, w: .142, dur: 1.9, fps: 2.6, sfx: "soft-paper-page-turn", z: "📖" },
  kitchen: { row: 2, x: .72, y: .49, w: .126, dur: 1.7, fps: 6, sfx: "soup-bubbling-pot-stir", z: "♨" },
};
let actAnim = null;
function animTick(hero, ab, az, adim, night) {
  const a = actAnim, A = ACTS[a.k], e = now - a.t, fi = FURN.findIndex((f) => f.k === a.k), fr = furnRect(own.story, fi);
  A.x = fr.fx; A.y = a.k === "kitchen" ? fr.fy + .02 : a.k === "bed" ? fr.y + fr.h * .75 : fr.fy - fr.h * .08;
  if (hero.style !== undefined) hero.style = "display:none";
  const h = A.w * CAM.z * W / H, f = A.row === 1 ? Math.min(3, Math.floor(e * A.fps)) : Math.floor(e * A.fps) % 4;
  const pop = Math.min(1, e / .25);
  move(ab, A.x - A.w * CAM.z / 2, A.y - h, A.w * CAM.z, h, `background:url(${ART.heroActs}) ${f * 33.333}% ${A.row * 50}%/400% 300% no-repeat;z-index:${10 + Math.round(A.y * 100) + 1};pointer-events:none;opacity:${pop};transform:scale(${.9 + .1 * pop});transform-origin:50% 100%;filter:${night ? "brightness(.75) hue-rotate(200deg) saturate(.85) " : ""}drop-shadow(0 4px 3px rgba(0,0,0,.35))`); dress(ab, "heroActs");
  const zy = A.y - h * .9 - (e * .03) % .05;
  move(az, A.x + A.w * .15, zy, .12, .05, `z-index:185;pointer-events:none;font-size:${fs(1.5)};opacity:${.5 + .5 * Math.sin(e * 5)};text-shadow:0 2px 4px rgba(0,0,0,.5)`);
  if (az.text !== A.z) az.text = A.z;
  if (a.k === "bed") move(adim, 0, 0, 1, 1, `z-index:160;pointer-events:none;background:rgba(8,10,30,${Math.min(.7, Math.max(0, (e - 1) / A.dur) * 1.2)})`);
  if (e >= A.dur) { actAnim = null; act(a.k, true); }
}
function act(k, played, sure) {
  const s = own.story, n = STEPS[s.step];
  if(k==='bed'&&!played&&!sure){
    pending=null;
    if(canRest(s))return logBook();
    return toast(s.day===1?'完成首次救援後可以睡覺。':'今晚守夜後就可以睡覺。');
  }
  if(s.day<DAYS.daily&&['chair','basket','kitchen','plants'].includes(k))return toast('第 3 日開放日常與劇情。');
  if (!played && ACTS[k] && !outside && !view) {
    actAnim = { k, t: now }; [goU, goV] = [heroU, heroV]; pending = null;
    if (k === "bed") sfx("soft-blanket-rustle-sigh", .6); else if (k === "chair") sfx("soft-paper-page-turn", .6); else { sfx("soup-bubbling-pot-stir", .6); sfx("stove-gas-burner-ignite-click", .5); }
    haptic("soft"); return;
  }
  sfx("wooden-floor-creak-soft", .4);
  if (k === "hatch") {
    if(hearth&&!atHome(n))return toast("回到營地後開放。");
    if (s.day < MILL.unlockDay&&!s.machine) toast("第 3 日開放車尾發電機。");
    else { upstairs = n; rearTalk=false;sfx("car-door-close-thunk", .6); go("basement"); }
  }
  else if (k === "myrv") { goIn(); }
  else if (k.startsWith("rv")) { sub = "bond" + k.slice(2); dirty = true; }
  else if (k === "social") { const q = socialQ; socialQ = null; if (q) doSocial(q.c, q.k); }
  else if (k === "chair") { sub = "diary"; dirty = true; }
  else if (k === "basket") { sub = n === "prep" ? "supplies" : "bag"; dirty = true; }
  else if (k === "kitchen") { sub = "cook"; cook = null; kFade = true; sfx("stove-gas-burner-ignite-click", .6); dirty = true; }
  else if (k === "bed") {
    if(canRest(s)){sfx('soft-blanket-rustle-sigh',.7);newMorning(s,false);}
  }
  else if (k === "plants") { sub = "farm"; farmSel = -1; sfx("digging-soil-small-trowel", .5); dirty = true; }
}
// 睡前確認：睡了就是下一天（體力 +30、每日的東西重置）
// 解鎖由遊戲日決定，入口與日結用同一張表；首救仍由玩家自己選。
const DAYS={guard:2,daily:3,pages:3,recruit:4,store:5};
function dayHint(label,day){
  sfx('soft-error-buzz',.3);
  toast(`🔒 ${label} · 第 ${day} 日開放\n${own.story.day===1?(day===2?'首次救援後睡一覺就開放。':'首救後睡到第 2 日，守夜後再睡一晚。'):'守夜後睡一覺就能換日。'}`);
}
const firstRest=s=>s.day===1&&daylight(s)&&!s.here;
const canRest=s=>firstRest(s)||nightAir(s);
const machineDay=s=>s.day>=MILL.unlockDay||s.zUnlock;
const dayTitles=day=>{
  const out=[];
  if(day===1)out.push('相處','出門');
  if(day===DAYS.guard)out.push('守夜・三路編隊');
  if(day===DAYS.daily)out.push('日常');
  if(day===DAYS.pages)out.push('劇情');
  if(day===MILL.unlockDay)out.push('活捉與車尾發電','營地手動採集');
  if(day===DAYS.recruit)out.push('守夜招募');
  if(day===DAYS.store)out.push('營火商城');
  return out;
};
function startLog(s){
  if(s.logDay===s.day)return;
  s.playGold=0;s.playFood=0;s.starsToday=0;s.victoryPick=0;
  s.logDay=s.day;s.dawnWall=s.wall;s.dawnCook=s.rcp;s.dawnWork=s.zUnlock;
  s.caughtToday=0;
  for(let i=0;i<4;i++)s.foundRare[i]=0;
  for(let i=0;i<3;i++)s.dawnBond[i]=s.bond[i];
  let roster=0;for(let i=0;i<CARDS.length;i++)if(s.cards[i])roster|=1<<i;
  s.dawnCards=roster;
}
// 在入帳時記下數量。之後送掉、賣掉或加進油箱都不會抹掉今天拿到過的東西。
function receive(s,i,n){
  if(!(n>0))return;
  const delta=Math.min(n,65535-s.items[i]);s.items[i]+=delta;
  if(i>=9&&i<=12)s.foundRare[i-9]+=delta;
}
function dailyLines(s){
  const lines=[], fresh=dayTitles(s.day);
  for(let i=0;i<3;i++){
    const a=s.dawnBond[i],b=s.bond[i],d=b-a,name=CARDS[i].name;
    if(!d)continue;
    lines.push(['好感',`${name}　${a} → ${b}　${d>0?'+':''}${d}`]);
    const unlock=[];
    for(let h=Math.floor(a/10)+1;h<=Math.floor(b/10);h++){
      for(const o of SOCIAL)if(o.need===h)unlock.push(o.n);
      if(h===BOND.invite)unlock.push('邀請同住');
      if(TALE_AT.includes(h))unlock.push('夜話 '+(TALE_AT.indexOf(h)+1));
    }
    if(unlock.length)fresh.push(name+'・'+unlock.join('、'));
  }
  if(s.wall!==s.dawnWall)lines.push(['防線',`耐久上限　${NIGHT.base+3*s.dawnWall} → ${NIGHT.base+3*s.wall}`]);
  CARDS.forEach((c,i)=>{if(s.cards[i]&&!(s.dawnCards&(1<<i)))fresh.push(c.name+'入隊');});
  DISHES.forEach((d,i)=>{if(((s.rcp&~s.dawnCook)>>i)&1)fresh.push('菜譜・'+d.name);});
  if(!s.dawnWork&&s.zUnlock)fresh.push('四台機器・喪屍代工');
  let text='';
  for(const entry of fresh){
    if(text&&text.length+entry.length>=14){lines.push(['新解鎖',text]);text='';}
    text+=(text?'、':'')+entry;
  }
  if(text)lines.push(['新解鎖',text]);
  if(s.victoryPick)lines.push(['守夜戰利品',['','弩塔強化・下次前 6 箭','修防線・下次自修 3 點','稀有武器零件 × 1','零件已滿・轉收藏分'][s.victoryPick]]);
  if(s.starsToday)lines.push(['收藏分',`+${s.starsToday}　累計 ${s.souvenir}`]);
  if(s.caughtToday)lines.push(['打工喪屍',`今天活捉了 ${s.caughtToday} 隻`]);
  for(let i=0;i<4;i++)if(s.foundRare[i])lines.push(['稀有物資',`${ITEMS[i+9]}　× ${s.foundRare[i]}`,i+9]);
  return lines;
}
let leaf=0;
function logBook(travel=false){leaf=0;sheet(travel?'roadLog':'sleep');sfx('soft-paper-page-turn',.6);}
function sleepAsk(){
  const s=own.story, travel=sub==='roadLog', lines=dailyLines(s), count=Math.max(1,Math.ceil(lines.length/7));
  leaf=Math.min(leaf,count-1);
  const rows=lines.slice(leaf*7,leaf*7+7),rh=.068,off=.5-(.388+Math.max(2,rows.length)*rh)*.5;
  const paper=(x,y,w,h,style,text)=>el(x,off+y,w,h,'z-index:411;pointer-events:none;max-width:none;'+style,text);
  const note=(x,y,w,h,t,f,col,bg='')=>paper(x,y,w,h,`${ink}font-size:${fs(f)};color:${col};${bg}`,t);
  el(0,0,1,1,'z-index:399;max-width:none;background:radial-gradient(ellipse at center,#4f271452,#160f20df)',undefined,true);
  paper(.052,0,.836,1-2*off,'background:linear-gradient(110deg,#fff4d7,#f6dfb2 84%,#ebcd99);border:3px solid #633920;box-shadow:inset 0 0 0 3px #ebbd77,0 8px 0 #4d2a1a,0 16px 24px #140c13a3;border-radius:16px;');
  paper(.094,-.014,.103,.132,'background:#ab4835;clip-path:polygon(0 0,100% 0,100% 100%,50% 82%,0 100%);');
  note(.094,.012,.103,.06,'☾',1.65,'#ffdf8c');
  note(.214,.019,.58,.036,`${role()}　·　第 ${s.day} 日`,.74,'#97572f');
  note(.214,.054,.58,.06,'今天變強清單',1.23,'#4e3025','font-family:serif;letter-spacing:1px');
  paper(.137,.13,.655,.004,'border-top:2px dashed #cc965c');
  rows.forEach(([title,body,it],j)=>{
    const y=.144+j*rh, col=title==='好感'?'#ad4051':title==='新解鎖'?'#487056':title==='稀有物資'?'#97591b':'#635581';
    paper(.092,y,.747,.059,`background:#fff9e8bc;border-radius:9px;animation:logIn .23s ${j*.048}s both;@keyframes logIn{from{opacity:0;transform:translateY(6px)}}`);
    note(.099,y+.007,.196,.045,title,.738,col,`background:${col}16;border-radius:7px;`);
    if(it!==undefined)paper(.321,y+.007,.08,.045,`background:url(${ART.items}) ${(it%4)*33.333}% ${Math.floor(it/4)*33.333}%/400% 400% no-repeat;image-rendering:pixelated;`);
    const x=it===undefined?.322:.416;
    note(x,y,.835-x,.059,body,Math.min(.83,11.7/body.length),'#51311e','justify-content:flex-start;');
  });
  if(!rows.length)note(.115,.157,.71,.09,'今天過得平靜。營火還暖著。',.82,'#754e33');
  const foot=.156+Math.max(2,rows.length)*rh;
  const tomorrow=dayTitles(s.day+1);
  note(.09,foot,.75,.058,travel?'明早出發　·　'+REGIONS[nextRegion(s)].name:'睡到明早 08:00　·　體力恢復最多 30',.75,'#69412a');
  note(.09,foot+.053,.75,.04,count>1?`第 ${leaf+1} ／ ${count} 頁`:tomorrow.length?'明日開放　'+(s.day+1===3?'日常、劇情、活捉與機器':tomorrow.join('、')):'✦　晚安　✦',.705,'#94632e');
  button(.105,off+foot+.115,.282,.069,leaf?'上一頁':'再等等',()=>{
    if(leaf){leaf--;dirty=true;}else sheet('');sfx('soft-paper-page-turn',.38);
  },'main',423,.83);
  button(.414,off+foot+.115,.404,.069,leaf+1<count?'下一頁　›':travel?'明早出發':'睡到明天',()=>{
    if(leaf+1<count){leaf++;dirty=true;sfx('soft-paper-page-turn',.5);return;}
    if(travel){sheet('');migGo(s);return;}
    if(migReady(s)&&moveAskedDay!==s.day){sheet('leave');return;}
    focusHome('van',false);act('bed',false,true);
  },'hot',423,.94);
}
function newMorning(s,travel){
  const old=s.day;
  if(old>=5&&s.region===0&&nightAir(s))s.chap|=1;
  if(!travel){s.energy=Math.min(100,s.energy+30);if(old<5){s.fuel=Math.max(s.fuel,3);s.tickets+=1;}}
  s.day=Math.min(250,old+1);s.minute=480;s.read=travel;s.scav=false;s.visited=0;s.rammed=0;s.talked=0;s.gifted=0;s.here=0;s.played=0;
  for(let q=0;q<3;q++)s.social[q]=0;
  s.logDay=0;startLog(s);moveAskedDay=-1;
  go(s.day===2?'day2':'morning');returnFire();
}

// ---------- 種植架：窗邊四個土盆（播種 → 澆水 → 睡一覺 → 收成）----------
const POTS = [.17, .39, .615, .837], POT_Y = .47; // 畫裡土盆的中心 x 和土面 y
let farmSel = -1, farmFx = [];
function farmScene(goal, night) {
  const s = own.story;
  if (!s.farmInit) { s.farmInit = true; for (let i = 0; i < 3; i++) s.seeds[i] = Math.max(s.seeds[i], FARM.init[i]); }
  const tint = night ? "filter:brightness(.6) saturate(.75) hue-rotate(200deg);" : "";
  el(0, 0, 1, 1, `background:url(${ART.farmScene}) center/cover no-repeat;z-index:0;${tint}`);
  el(0, .54, 1, .46, "background:linear-gradient(rgba(30,20,12,0),rgba(30,20,12,.55) 15%,rgba(30,20,12,.7));z-index:1;pointer-events:none");
  hud(goal);
  button(.03, .13, .3, .05, "◂ 回房間", () => { sub = ""; farmSel = -1; sfx("wooden-floor-creak-soft", .4); dirty = true; }, "ghost", 210, .85);
  const T = absMin(s);
  POTS.forEach((x, i) => {
    const st = plotState(s, i), c = s.plots[i] - 1;
    if (st > 0) {
      const g = st === 1 ? 0 : st === 3 ? 2 : (T - s.sown[i]) / FARM.crops[c].grow >= .4 ? 1 : 0;
      const w = g === 0 ? .1 : g === 1 ? .17 : .21, h = w * W / H;
      el(x - w / 2, POT_Y + .006 - h, w, h, `background:url(${ART.crops}) ${g * 50}% ${c * 50}%/300% 300% no-repeat;z-index:20;pointer-events:none;transform-origin:50% 100%;${tint}${st === 3 ? "animation:sway 1.6s ease-in-out infinite alternate;@keyframes sway{from{transform:rotate(-3deg)}to{transform:rotate(3deg)}}" : st === 1 ? "filter:saturate(.5) brightness(.9);" : "animation:sw2 2.4s ease-in-out infinite alternate;@keyframes sw2{from{transform:rotate(-1.5deg)}to{transform:rotate(1.5deg)}}"}`);
    }
    if (st === 2) el(x - .035, POT_Y + .012, .07, .012, "background:rgba(40,70,120,.35);border-radius:50%;z-index:19;pointer-events:none"); // 濕土
    const sel = farmSel === i;
    const hit = el(x - .1, POT_Y - .13, .2, .19, `z-index:25;border-radius:16px;${sel ? "box-shadow:0 0 0 3px #ffd27a,0 0 18px #ffb340;background:rgba(255,220,140,.12);" : st === 3 ? "animation:rp 1.1s ease-in-out infinite;@keyframes rp{50%{box-shadow:0 0 0 3px #ffd27a,0 0 20px #ffb340}}" : ""}&:active{background:rgba(255,225,160,.2)}`, undefined, true);
    btns.push([hit, () => { farmSel = i; sfx("wooden-block-place-click", .35); if (st === 3) harvest(i); else if (st === 1) water(i); dirty = true; }]);
    const lab = st === 0 ? "空盆" : st === 1 ? "💧 要澆水" : st === 3 ? "🧺 可以收！" : `${FARM.crops[c].name}・還要 ${Math.ceil((FARM.crops[c].grow - (T - s.sown[i])) / 60)} 時`;
    el(x - .1, POT_Y + .062, .2, .026, `display:flex;align-items:center;justify-content:center;background:${st === 3 ? "rgba(200,100,60,.95)" : st === 1 ? "rgba(60,110,180,.92)" : "rgba(40,27,18,.82)"};border-radius:8px;font:800 ${fs(.58)} sans-serif;color:#fff3d6;z-index:26;pointer-events:none;white-space:nowrap`, lab);
  });
  // 下方卡片：選中的盆能做什麼
  el(.05, .58, .9, .39, "background:rgba(241,226,194,.95);border:3px solid #6b4423;border-radius:16px;box-shadow:0 6px 18px rgba(0,0,0,.5);z-index:310");
  el(.09, .593, .82, .035, `font:900 ${fs(1)} sans-serif;color:#4a2f1c;z-index:320`, farmSel < 0 ? "🌱 種植架" : `🌱 第 ${farmSel + 1} 盆`);
  el(.09, .632, .82, .03, `font:800 ${fs(.72)} sans-serif;color:#6b4423;z-index:320`, `種子：蘿蔔 ×${s.seeds[0]}　藥草 ×${s.seeds[1]}　棉花 ×${s.seeds[2]}`);
  const st = farmSel < 0 ? -1 : plotState(s, farmSel);
  if (st === 0) {
    FARM.crops.forEach((c, k) => button(.09, .672 + k * .066, .82, .056, `播種：${c.name}（${Math.round(c.grow / 60)} 小時・收${ITEMS[c.item]}）${s.seeds[k] ? "" : " 🔒"}`, () => {
      if (!s.seeds[k]) { sfx("soft-error-buzz", .5); return toast(`沒有${c.name}種子了。收成時會還種子`); }
      s.seeds[k] -= 1; s.plots[farmSel] = k + 1; s.wet &= ~(1 << farmSel); s.minute = Math.min(1430, s.minute + FARM.act);
      sfx("digging-soil-small-trowel", .7); haptic("soft"); toast(`種下${c.name}，記得澆水`); dirty = true;
    }, s.seeds[k] ? "hot" : "main", 330, .78));
  } else if (st === 1) {
    el(.09, .675, .82, .04, `font:700 ${fs(.8)} sans-serif;color:#3b5a8a;z-index:320`, `${FARM.crops[s.plots[farmSel] - 1].name}的種子在土裡，澆了水才會長。`);
    button(.15, .725, .7, .07, "💧 澆水", () => water(farmSel), "hot", 330, 1.1);
  } else if (st === 2) {
    const c = FARM.crops[s.plots[farmSel] - 1], left = c.grow - (T - s.sown[farmSel]);
    el(.09, .675, .82, .08, `font:700 ${fs(.8)} sans-serif;color:#4a2f1c;z-index:320;line-height:1.5;white-space:pre-wrap`, `${c.name}正在長，還要約 ${Math.ceil(left / 60)} 小時。\n出門走走、或上床睡一覺，回來就長大了。`);
    const k = Math.min(1, (T - s.sown[farmSel]) / c.grow);
    el(.09, .765, .82, .025, "background:#d8c49a;border-radius:8px;z-index:320");
    el(.09, .765, .82 * k, .025, "background:linear-gradient(90deg,#7bbf5a,#b6e07a);border-radius:8px;z-index:321");
  } else if (st === 3) {
    button(.15, .675, .7, .07, `🧺 收成${FARM.crops[s.plots[farmSel] - 1].name}`, () => harvest(farmSel), "hot", 330, 1.1);
  } else el(.09, .675, .82, .08, `font:600 ${fs(.78)} sans-serif;color:#5b4330;z-index:320;line-height:1.5;white-space:pre-wrap`, "點一個土盆：空盆播種、澆水，睡一覺長大就能收。\n蘿蔔拿去小廚房煮湯，棉花變布料。");
  const anyWet = [0, 1, 2, 3].some((i) => plotState(s, i) === 1), anyRipe = [0, 1, 2, 3].some((i) => plotState(s, i) === 3);
  button(.09, .885, .4, .058, "💧 全部澆水", () => { let n = 0; for (let i = 0; i < 4; i++) if (plotState(s, i) === 1) { water(i, true); n++; } if (!n) toast("沒有要澆水的盆"); dirty = true; }, anyWet ? "hot" : "main", 330, .8);
  button(.51, .885, .4, .058, "🧺 全部收成", () => { let n = 0; for (let i = 0; i < 4; i++) if (plotState(s, i) === 3) { harvest(i, true); n++; } if (!n) toast("還沒有能收的"); dirty = true; }, anyRipe ? "hot" : "main", 330, .8);
  // 澆水水滴、收成飛起來的作物（一陣子就消失）
  farmFx = farmFx.filter((f) => now - f.t < 1.2);
  for (const f of farmFx) {
    const x = POTS[f.i];
    if (f.kind === "water") for (let d = 0; d < 6; d++) el(x - .06 + d * .024, POT_Y - .1, .012, .02, `z-index:30;pointer-events:none;background:#7fd0ff;border-radius:50% 50% 50% 50%/60% 60% 40% 40%;opacity:0;animation:dr .55s ${d * .07}s ease-in 2 both;@keyframes dr{0%{transform:translateY(-20px);opacity:0}20%{opacity:1}100%{transform:translateY(40px);opacity:0}}`);
    else {
      el(x - .07, POT_Y - .14, .14, .14 * W / H, `z-index:30;pointer-events:none;background:url(${ART.items}) ${(f.item % 4) * 33.333}% ${Math.floor(f.item / 4) * 33.333}%/400% 400% no-repeat;animation:up 1.1s ease-out both;@keyframes up{0%{transform:translateY(20px) scale(.5);opacity:0}25%{transform:translateY(-10px) scale(1.2);opacity:1}100%{transform:translateY(-70px) scale(1);opacity:0}}`);
      el(x - .08, POT_Y - .2, .16, .03, `z-index:31;pointer-events:none;text-align:center;font:900 ${fs(1)} sans-serif;color:#fff3d6;text-shadow:0 2px 4px #000;animation:up 1.1s ease-out both;@keyframes up{0%{opacity:0}25%{opacity:1}100%{transform:translateY(-50px);opacity:0}}`, `+${f.n}`);
    }
  }
  if (farmFx.length) upd = () => { if (farmFx.some((f) => now - f.t >= 1.2)) dirty = true; };
}
function water(i, quiet) {
  const s = own.story; if (plotState(s, i) !== 1) return;
  s.wet |= 1 << i; s.sown[i] = absMin(s); s.minute = Math.min(1430, s.minute + FARM.act);
  farmFx.push({ i, kind: "water", t: now }); if (!quiet) { sfx("watering-can-pouring-water-on-soil", .7); haptic("soft"); }
  else sfx("watering-can-pouring-water-on-soil", .4);
  dirty = true;
}
function harvest(i, quiet) {
  const s = own.story; if (plotState(s, i) !== 3) return;
  const k = s.plots[i] - 1, c = FARM.crops[k], n = c.yield[0] + Math.floor(Math.random() * (c.yield[1] - c.yield[0] + 1)), seed = 1 + (Math.random() < .5 ? 1 : 0);
  qInc(s, 1); s.items[c.item] += n; s.seeds[k] = Math.min(250, s.seeds[k] + seed); s.plots[i] = 0; s.wet &= ~(1 << i); s.minute = Math.min(1430, s.minute + FARM.act);
  farmFx.push({ i, kind: "crop", item: c.item, n, t: now });
  sfx("pulling-vegetable-from-soil-pop", .8); haptic("heavy");
  if (!quiet) toast(`收成 ${ITEMS[c.item]} ×${n}，還有 ${c.name}種子 ×${seed}`);
  dirty = true;
}
// ---------- 小廚房：火候料理（照雛形 cook.js：下鍋／慢燉／收火三段，指針進亮色區時按）----------
let cook = null, cookTick = null, kFade = true;
const cookPos = (t, sp) => { const p = ((t * sp) % 2 + 2) % 2; return p <= 1 ? p : 2 - p; };
const PREP_MAX = 5; // 一鍋最多幾份（我的數字）
const cookMin = (q) => COOK.minutes + 5 * (q - 1); // 多一份多 5 分鐘（我的數字）
const cookQuality = (sc) => sc < 30 ? "燒焦了" : sc >= COOK.perfect ? "完美火候" : sc >= COOK.good ? "香氣十足" : "家常滋味";
// 小廚房場景：點廚房整個畫面換成廚具區近景，在爐子前直接煮（不跳視窗）
function kitchenScene(goal, night) {
  const tint = night ? "filter:brightness(.6) saturate(.75) hue-rotate(200deg);" : "";
  el(0, 0, 1, 1, `background:url(${ART.kitchenScene}) center/cover no-repeat;z-index:0;${tint}`);
  el(0, .5, 1, .5, "background:linear-gradient(rgba(30,20,12,0),rgba(30,20,12,.55) 18%,rgba(30,20,12,.7));z-index:1;pointer-events:none");
  hud(goal);
  button(.03, .13, .3, .05, "◂ 回房間", () => { sub = ""; cook = null; cookTick = null; sfx("wooden-floor-creak-soft", .4); dirty = true; }, "ghost", 210, .85);
  cookPanel();
  if (kFade) { kFade = false; el(0, 0, 1, 1, "background:#1b1410;z-index:960;pointer-events:none;animation:kin .45s ease-out both;@keyframes kin{from{opacity:1}to{opacity:0}}"); }
  upd = (dt) => { if (cookTick) cookTick(dt); };
}
const KSTOVE = { x: .48, y: .435 }; // 畫裡爐火的位置（火焰、蒸氣跟著它）
function cookPanel() {
  const s = own.story, soup = 5;
  const card = (y, h) => el(.05, y, .9, h, "background:rgba(241,226,194,.95);border:3px solid #6b4423;border-radius:16px;box-shadow:0 6px 18px rgba(0,0,0,.5);z-index:310");
  // 2D 卡通爐火：一簇簇火舌各自跳（CSS 動畫自己跑），煮的時候大而橘、閒著小而藍；水壺嘴冒卡通蒸氣
  const strong = !!(cook && cook.phase === "play");
  const TONGUE = "clip-path:polygon(50% 0%,60% 22%,76% 42%,88% 64%,84% 84%,68% 97%,50% 100%,32% 97%,16% 84%,12% 64%,24% 42%,40% 22%);";
  const hot = "linear-gradient(0deg,#fff6c8 0 22%,#ffd23f 22% 48%,#ff8a1f 48% 74%,#e8441c 74%)";
  const cold = "linear-gradient(0deg,#e9fbff 0 25%,#7fd0ff 25% 60%,#3a78e8 60%)";
  el(KSTOVE.x - .11, KSTOVE.y - .01, .22, .05, `z-index:19;pointer-events:none;background:radial-gradient(ellipse at 50% 70%,${strong ? "rgba(255,150,50,.55)" : "rgba(90,160,255,.3)"},transparent 70%);animation:gl .5s ease-in-out infinite alternate;@keyframes gl{from{opacity:.65}to{opacity:1}}`);
  for (let i = 0; i < 7; i++) {
    const off = Math.abs(i - 3) / 3, h = (strong ? .04 : .017) * (1 - off * .45), w = strong ? .03 : .022, x = KSTOVE.x - .075 + i * .025, dur = .26 + (i % 3) * .07, del = (i * .11) % .4;
    el(x - w / 2, KSTOVE.y + .028 - h, w, h, `z-index:20;pointer-events:none;${TONGUE}background:${strong ? hot : cold};transform-origin:50% 100%;animation:fl ${dur}s ${del}s ease-in-out infinite alternate;@keyframes fl{0%{transform:scale(.9,.75) skewX(-9deg)}50%{transform:scale(1.05,1.15) skewX(3deg)}100%{transform:scale(.95,.9) skewX(10deg)}}`);
  }
  [0, 1, 2].forEach((i) => {
    const r = strong ? .045 : .03;
    el(.585 - r / 2, .385 - r * .5625, r, r * .5625 / .5625 * W / H * (1 / .5625) * .5625, `z-index:21;pointer-events:none;border-radius:50%;background:#fbf6ee;border:2px solid rgba(160,150,140,.8);opacity:0;animation:pf ${strong ? 1.4 : 2.4}s ${i * (strong ? .47 : .8)}s ease-out infinite;@keyframes pf{0%{transform:translate(0,0) scale(.4);opacity:0}15%{opacity:${strong ? .95 : .5}}100%{transform:translate(${12 + i * 6}px,-${strong ? 70 : 40}px) scale(1.3);opacity:0}}`);
  });
  if (!cook || cook.phase === "pick") {
    cook = { phase: "pick" };
    card(.53, .44);
    el(.09, .545, .82, .035, `font:900 ${fs(1)} sans-serif;color:#4a2f1c;z-index:320`, "🍲 今天煮什麼？");
    el(.09, .583, .82, .03, `font:800 ${fs(.7)} sans-serif;color:#6b4423;z-index:320`, `蘿蔔 ×${s.items[3]}　藥草 ×${s.items[4]}　罐頭 ×${s.items[6]}　水 ×${s.items[7]}　熱湯 ×${s.items[soup]}`);
    COOK.recipes.forEach((r, i) => {
      const ok = r.need.every(([it, n]) => s.items[it] >= n);
      button(.09, .62 + i * .062, .82, .054, `${r.name}（${r.need.map(([it, n]) => ITEMS[it] + "×" + n).join("＋")}）${ok ? "" : " 🔒"}`, () => {
        if (!ok) { sfx("soft-error-buzz", .5); toast('還缺'+r.need.filter(([it,n])=>s.items[it]<n).map(([it,n])=>ITEMS[it]+' ×'+(n-s.items[it])).join('、')); return; }
        cook = { phase: "prep", recipe: i, qty: 1 }; sfx("soft-paper-page-turn", .5); dirty = true;
      }, ok ? "hot" : "main", 330, .78);
    });
    const known = DISHES.filter((d, i) => (s.rcp >> i) & 1).length, y1 = .62 + COOK.recipes.length * .062;
    button(.09, y1, .4, .054, `📖 菜譜 ${known}/${DISHES.length}`, () => { cook = { phase: "book" }; sfx("soft-paper-page-turn", .5); dirty = true; }, "main", 330, .8);
    button(.51, y1, .4, .054, `🧪 研發新菜${chefFree(s) ? " ❗" : ""}`, () => { cook = { phase: "lab", pot: {}, fb: "" }; sfx("soft-paper-page-turn", .5); dirty = true; }, "hot", 330, .8);
    button(.09, y1 + .062, .82, .054, "🔥 練習（不用材料，也不出湯）", () => { cook = { phase: "play", recipe: 0, practice: true, t: 0, scores: [], fb: "練習：抓三次火候看看" }; sfx("stove-gas-burner-ignite-click", .7); dirty = true; }, "main", 330, .78);
    button(.09, y1 + .124, .82, .054, s.items[soup] > 0 ? `🥣 喝一碗熱湯 ⚡+${COOK.eat}（有 ${s.items[soup]} 碗）` : "🥣 還沒有熱湯", () => {
      if (s.items[soup] <= 0) return toast("還沒有熱湯，兩根蘿蔔就能煮蔬菜湯。"); s.items[soup] -= 1; s.energy = Math.min(100, s.energy + COOK.eat); s.minute = Math.min(1430, s.minute + 10);
      sfx("slurping-hot-soup-from-spoon", .7); toast(`熱湯下肚，暖到指尖 · ⚡ +${COOK.eat}`); dirty = true;
    }, "main", 330, .78);
    cookTick = null;
  } else if (cook.phase === "prep") { // 備料：菜譜帶過來的材料、選要煮幾份
    const c = cook, dsh = c.dish !== undefined, r = dsh ? DISHES[c.dish] : COOK.recipes[c.recipe];
    const most = Math.max(0, Math.min(PREP_MAX, ...r.need.map(([it, n]) => Math.floor(s.items[it] / n))));
    c.qty = Math.max(1, Math.min(c.qty, most || 1));
    card(.45, .52);
    el(.09, .465, .82, .045, `font:900 ${fs(1.1)} sans-serif;color:#4a2f1c;z-index:320`, `${dsh ? r.ic + " " : "🍲 "}${r.name}`);
    el(.09, .51, .82, .03, `font:700 ${fs(.68)} sans-serif;color:#7a5a3a;z-index:320`, dsh ? `一份 ⚡+${r.eat}・材料已經從菜譜放上檯面` : `一份 ${1 + (r.bonus || 0)} 碗熱湯起・材料已經放上檯面`);
    r.need.forEach(([it, n], j) => {
      const x = .09 + j * .275, need = n * c.qty, ok = s.items[it] >= need;
      el(x, .55, .255, .1, `background:${ok ? "#fff8e6" : "#ffe0d8"};border:2px solid ${ok ? "#c9a46a" : "#b8432c"};border-radius:12px;z-index:320`);
      el(x + .01, .555, .09, .09 * W / H, `background:url(${ART.items}) ${(it % 4) * 33.333}% ${Math.floor(it / 4) * 33.333}%/400% 400% no-repeat;z-index:321;pointer-events:none`);
      el(x + .1, .56, .15, .08, `font:800 ${fs(.66)} sans-serif;color:${ok ? "#3b2516" : "#b8432c"};z-index:321;line-height:1.35;white-space:pre-wrap;pointer-events:none`, `${ITEMS[it]}\n${need} / 有 ${s.items[it]}`);
    });
    // 份數
    el(.09, .668, .3, .06, `display:flex;align-items:center;font:900 ${fs(.9)} sans-serif;color:#4a2f1c;z-index:320`, "要煮幾份？");
    button(.4, .668, .13, .06, "－", () => { if (c.qty > 1) { c.qty--; sfx("wooden-block-place-click", .35); } else sfx("soft-error-buzz", .3); dirty = true; }, "main", 330, 1.4);
    el(.54, .668, .14, .06, `display:flex;align-items:center;justify-content:center;font:900 ${fs(1.5)} sans-serif;color:#b8432c;z-index:320`, `${c.qty}`);
    button(.69, .668, .13, .06, "＋", () => { if (c.qty < most) { c.qty++; sfx("wooden-block-place-click", .35); } else { sfx("soft-error-buzz", .3); toast(most >= PREP_MAX ? `一鍋最多 ${PREP_MAX} 份` : "材料只夠這些"); } dirty = true; }, "main", 330, 1.4);
    el(.09, .735, .82, .03, `font:700 ${fs(.64)} sans-serif;color:#7a6a55;z-index:320`, `火候抓一次，${c.qty} 份一起出鍋・${cookMin(c.qty)} 分鐘`);
    button(.09, .775, .82, .075, most ? `🔥 開始煮 ×${c.qty}` : "材料不夠 🔒", () => {
      if (!most) { sfx("soft-error-buzz", .5); return toast("材料不夠：去菜園收、或去市集買"); }
      cook = { phase: "play", recipe: c.recipe || 0, dish: c.dish, qty: c.qty, practice: false, t: 0, scores: [], fb: `${r.name} ×${c.qty}：指針進到亮色區中間，按「🔥 掌握火候」` }; sfx("stove-gas-burner-ignite-click", .7); dirty = true;
    }, most ? "hot" : "main", 330, 1.05);
    button(.09, .86, .4, .055, "📖 菜譜", () => { cook = { phase: "book" }; dirty = true; }, "main", 330, .8);
    button(.51, .86, .4, .055, "◂ 換別的", () => { cook = null; dirty = true; }, "main", 330, .8);
    cookTick = null;
  } else if (cook.phase === "book") { bookPanel(); cookTick = null;
  } else if (cook.phase === "lab") { labPanel(); cookTick = null;
  } else if (cook.phase === "found") { foundPanel(); cookTick = null;
  } else if (cook.phase === "play") {
    const c = cook, stp = () => COOK.steps[Math.min(2, c.scores.length)];
    card(.53, .44);
    const label = el(.09, .545, .82, .04, `display:flex;justify-content:space-between;font:900 ${fs(1)} sans-serif;color:#3b2516;z-index:320`, "");
    el(.09, .595, .82, .055, "background:linear-gradient(90deg,#4a6aa0,#e0b050 50%,#c8402a);border:3px solid #6b4423;border-radius:10px;z-index:320");
    const zone = el(0, 0, .1, .1, ""), mid = el(0, 0, .1, .1, ""), ptr = el(0, 0, .1, .1, "");
    [0, 1, 2].forEach((i) => el(.12 + i * .26, .665, .24, .042, `display:flex;align-items:center;justify-content:center;background:#fff8e6;border:2px solid #c9a46a;border-radius:10px;font:800 ${fs(.8)} sans-serif;color:#4a2f1c;z-index:320`, c.scores[i] === undefined ? "—" : `${c.scores[i]} 分`));
    el(.09, .715, .82, .05, `display:flex;align-items:center;justify-content:center;text-align:center;font:800 ${fs(.8)} sans-serif;color:#b8432c;z-index:320`, c.fb);
    button(.15, .775, .7, .09, "🔥 掌握火候", () => {
      const st = stp(), p = cookPos(c.t, st.speed), sc = Math.max(0, Math.min(100, Math.round(100 - Math.abs(p - st.center) / COOK.tol * 100)));
      c.scores.push(sc); c.t = 0; haptic(sc >= 85 ? "heavy" : "soft");
      sfx(sc >= 85 ? "sizzling-pan-frying-burst" : "soup-bubbling-pot-stir", .7);
      c.fb = `${st.name} ${sc} 分 · ${sc >= 85 ? "剛剛好！" : sc >= 55 ? "香氣出來了。" : "沒關係，下一次抓準一點。"}`;
      if (c.scores.length === 3) {
        const avg = Math.round(c.scores.reduce((a, b) => a + b, 0) / 3), dsh = c.dish !== undefined, r = dsh ? DISHES[c.dish] : COOK.recipes[c.recipe];
        const q = c.qty || 1;
        let bowls = avg < 30 ? 0 : ((avg >= COOK.perfect ? 2 : 1) + (r.bonus || 0)) * q; // 平均不到 30 分燒焦，材料用掉、沒有湯（我的數字）
        if (!c.practice) { if (!r.need.every(([it, n]) => s.items[it] >= n * q)) { toast("材料不見了，這鍋沒煮成"); cook = null; dirty = true; return; } for (const [it, n] of r.need) s.items[it] -= n * q; if (dsh) s.dish[c.dish] = Math.min(250, s.dish[c.dish] + bowls); else s.items[soup] += bowls; qInc(s, 2); s.minute = Math.min(1430, s.minute + cookMin(q)); }
        cook = { phase: "done", avg, bowls, practice: c.practice, scores: c.scores, name: r.name, dish: c.dish };
        sfx("magical-card-reveal-sparkle-chime", .7);
      }
      dirty = true;
    }, "hot", 330, 1.3);
    button(.3, .88, .4, .05, "取消，保留材料", () => { cook = c.practice ? null : { phase: "prep", recipe: c.recipe, dish: c.dish, qty: c.qty || 1 }; dirty = true; }, "main", 330, .78);
    cookTick = (dt) => {
      if (label.style === undefined || cook !== c) return;
      c.t += dt; const st = stp(), p = cookPos(c.t, st.speed);
      label.text = `${st.name}　${c.scores.length + 1} / 3`;
      move(zone, .095 + .81 * Math.max(0, st.center - COOK.tol), .6, .81 * (Math.min(1, st.center + COOK.tol) - Math.max(0, st.center - COOK.tol)), .045, "background:rgba(170,255,200,.55);border-radius:6px;box-shadow:0 0 12px #8fffc0;z-index:321;pointer-events:none");
      move(mid, .095 + .81 * st.center - .002, .6, .004, .045, "background:#fff;z-index:322;pointer-events:none");
      move(ptr, .095 + .81 * p - .012, .585, .024, .075, "background:#3b2516;border:2px solid #fff3d6;border-radius:6px;z-index:323;pointer-events:none;box-shadow:0 2px 4px rgba(0,0,0,.5)");
    };
  } else {
    const c = cook;
    card(.53, .44);
    el(.09, .555, .82, .06, `font:900 ${fs(1.5)} sans-serif;color:${c.avg >= COOK.perfect ? "#c0405a" : "#b8432c"};text-align:center;z-index:320;animation:pop .5s both;@keyframes pop{0%{transform:scale(.5);opacity:0}70%{transform:scale(1.15)}100%{transform:none;opacity:1}}`, `${cookQuality(c.avg)}！`);
    el(.09, .625, .82, .04, `font:800 ${fs(.9)} sans-serif;color:#4a2f1c;text-align:center;z-index:320`, `${c.scores.join("・")} → 平均 ${c.avg} 分`);
    if (!c.practice && c.dish !== undefined) el(.36, .672, .12, .06, `display:flex;align-items:center;justify-content:center;font-size:${fs(2.2)};z-index:321;animation:pop .5s .2s both`, DISHES[c.dish].ic);
    else if (!c.practice) el(.38, .675, .1, .1 * W / H, `background:url(${ART.items}) ${(soup % 4) * 33.333}% ${Math.floor(soup / 4) * 33.333}%/400% 400% no-repeat;z-index:321;animation:pop .5s .2s both`);
    el(.5, .69, .4, .05, `font:900 ${fs(1.05)} sans-serif;color:#3b2516;z-index:320`, c.practice ? "（練習，不出湯）" : !c.bowls ? "鍋底焦黑 0 碗" : c.dish !== undefined ? `${c.name} +${c.bowls}` : `熱湯 +${c.bowls}`);
    el(.09, .77, .82, .05, `font:500 ${fs(.78)} sans-serif;color:#7a6a55;text-align:center;z-index:320`, c.practice ? "抓到手感了，就用真材料煮一鍋吧。" : !c.bowls ? "指針停在亮綠色區裡再按，平均 30 分以上才煮得成。" : `${c.name}煮好了，香味飄滿整台房車。`);
    button(.25, .84, .5, .07, "收下 ▸", () => { cook = c.dish !== undefined ? { phase: "book" } : null; dirty = true; }, "hot", 330, 1);
    cookTick = null;
  }
}
// ---------- 菜譜研發：自己配材料試做（慢），廚師每天多給一條提示 ----------
const ING_IC = { 0: "🪵", 3: "🥕", 4: "🌿", 6: "🥫", 7: "💧" };
const chefFree = (s) => s.cards[1] > 0 && s.chefDay !== s.day && DISHES.some((d, i) => !((s.rcp >> i) & 1) && s.rHint[i] <= d.need.length);
function hintText(i, lv) {
  const d = DISHES[i], n = d.need.length, full = lv > n;
  return d.need.map(([it, k], j) => j < lv ? (full ? `${ITEMS[it]}×${k}` : ITEMS[it]) : "？").join("＋");
}
function hintUp(s, i) { s.rHint[i] = Math.min(DISHES[i].need.length + 1, s.rHint[i] + 1); }
const recipeCard = (y, h) => el(.05, y, .9, h, "background:rgba(241,226,194,.97);border:3px solid #6b4423;border-radius:16px;box-shadow:0 6px 18px rgba(0,0,0,.5);z-index:310");
function bookPanel() {
  const s = own.story, known = DISHES.filter((d, i) => (s.rcp >> i) & 1).length;
  recipeCard(.2, .77);
  el(.09, .213, .82, .04, `font:900 ${fs(1.05)} sans-serif;color:#4a2f1c;z-index:320`, `📖 菜譜　已解鎖 ${known} / ${DISHES.length}`);
  DISHES.forEach((d, i) => {
    const y = .262 + i * .094, has = (s.rcp >> i) & 1, lv = s.rHint[i];
    el(.08, y, .84, .086, `background:${has ? "#fff8e6" : "#e6d3ad"};border:2px solid ${has ? "#c9a46a" : "#b39566"};border-radius:12px;z-index:315`);
    el(.09, y + .008, .1, .07, `display:flex;align-items:center;justify-content:center;font-size:${fs(1.8)};z-index:320;${has ? "" : "filter:grayscale(1) brightness(.6)"}`, has ? d.ic : "❓");
    el(.2, y + .01, .44, .03, `font:900 ${fs(.82)} sans-serif;color:${has ? "#3b2516" : "#6b5a44"};z-index:320;white-space:nowrap;overflow:hidden`, has ? `${d.name}　⚡+${d.eat}` : lv ? `${d.name}（沒做過）` : "？？？");
    el(.2, y + .043, .44, .036, `font:700 ${fs(.62)} sans-serif;color:#7a5a3a;z-index:320;line-height:1.3`, has ? d.need.map(([it, k]) => ITEMS[it] + "×" + k).join("＋") : lv ? `線索：${hintText(i, lv)}` : "去研發試做，或問廚師");
    if (has) {
      const ok = d.need.every(([it, k]) => s.items[it] >= k);
      const row = el(.08, y, .56, .086, "z-index:325;border-radius:12px;&:active{background:rgba(255,215,120,.3)}", undefined, true);
      const toStove = () => { cook = { phase: "prep", dish: i, qty: 1 }; sfx("soft-paper-page-turn", .5); haptic("soft"); dirty = true; };
      btns.push([row, toStove]);
      button(.65, y + .012, .13, .062, ok ? "🔥 煮" : "備料", toStove, ok ? "hot" : "main", 330, .7);
      button(.79, y + .012, .12, .062, `🍽${s.dish[i]}`, () => {
        if (!s.dish[i]) { sfx("soft-error-buzz", .5); return toast("還沒有做好的，先煮一鍋"); }
        s.dish[i] -= 1; s.energy = Math.min(100, s.energy + d.eat); s.minute = Math.min(1430, s.minute + 10);
        sfx("slurping-hot-soup-from-spoon", .7); haptic("soft"); toast(`${d.ic} ${d.line} ⚡+${d.eat}`); dirty = true;
      }, "main", 330, .7);
    }
  });
  button(.08, .86, .41, .065, "🧪 去研發", () => { cook = { phase: "lab", pot: {}, fb: "" }; dirty = true; }, "hot", 330, .85);
  button(.51, .86, .41, .065, "◂ 回爐子", () => { cook = null; dirty = true; }, "main", 330, .85);
}
function labPanel() {
  const s = own.story, c = cook, pot = c.pot, used = Object.values(pot).reduce((a, b) => a + b, 0);
  recipeCard(.2, .77);
  el(.09, .213, .82, .04, `font:900 ${fs(1.05)} sans-serif;color:#4a2f1c;z-index:320`, "🧪 菜譜研發");
  el(.09, .253, .82, .05, `font:600 ${fs(.62)} sans-serif;color:#6b4423;z-index:320;line-height:1.35`, `點材料放進鍋裡（最多 ${LAB.max} 份），按試做。全對就解鎖新菜；不對會扣每樣 1 個、記一筆研究筆記。`);
  LAB.pantry.forEach((it, i) => {
    const x = .08 + i * .168, have = s.items[it], inPot = pot[it] || 0, left = have - inPot;
    button(x, .31, .155, .1, "", () => {
      if (left <= 0) { sfx("soft-error-buzz", .5); return toast(`${ITEMS[it]}不夠了`); }
      if (used >= LAB.max) { sfx("soft-error-buzz", .5); return toast(`鍋子滿了（最多 ${LAB.max} 份）`); }
      pot[it] = inPot + 1; sfx("wooden-block-place-click", .4); haptic("soft"); dirty = true;
    }, left > 0 ? "main" : "ghost", 330, .7);
    el(x, .315, .155, .05, `display:flex;align-items:center;justify-content:center;font-size:${fs(1.6)};z-index:335;pointer-events:none;${left > 0 ? "" : "filter:grayscale(1);opacity:.5"}`, ING_IC[it]);
    el(x, .365, .155, .04, `display:flex;align-items:center;justify-content:center;font:800 ${fs(.58)} sans-serif;color:#4a2f1c;z-index:335;pointer-events:none;white-space:nowrap`, `${ITEMS[it].slice(0, 2)} ${left}`);
  });
  // 鍋子：點鍋裡的一份拿出來
  el(.08, .425, .84, .1, `background:radial-gradient(ellipse at 50% 40%,#5a4a3e,#2e241d);border:3px solid #6b4423;border-radius:40px 40px 18px 18px;z-index:315`);
  const chips = []; for (const it of LAB.pantry) for (let n = 0; n < (pot[it] || 0); n++) chips.push(it);
  if (!chips.length) el(.1, .455, .8, .04, `display:flex;align-items:center;justify-content:center;font:700 ${fs(.7)} sans-serif;color:#d8c49a;z-index:320;pointer-events:none`, "鍋子空空的，點上面的材料");
  chips.forEach((it, j) => { const x = .5 - chips.length * .065 + j * .13; button(x, .438, .12, .074, ING_IC[it], () => { pot[it] -= 1; if (!pot[it]) delete pot[it]; sfx("soft-pop-bubble-ui", .35); dirty = true; }, "main", 330, 1.3); });
  el(.09, .535, .82, .065, `display:flex;align-items:center;justify-content:center;text-align:center;font:800 ${fs(.72)} sans-serif;color:#b8432c;z-index:320;line-height:1.35;${c.flash && now - c.flash < .3 ? "animation:pop .4s both;@keyframes pop{0%{transform:scale(.7)}70%{transform:scale(1.08)}100%{transform:none}}" : ""}`, c.fb || "");
  const notes = "●".repeat(s.rNote) + "○".repeat(Math.max(0, LAB.notes - s.rNote));
  el(.09, .605, .82, .035, `font:800 ${fs(.7)} sans-serif;color:#4a2f1c;z-index:320`, `📒 研究筆記 ${notes}　寫滿得一條線索`);
  const chefIn = s.cards[1] > 0, free = chefFree(s);
  button(.09, .645, .82, .058, !chefIn ? "👨‍🍳 救回廚師後，能請他給提示 🔒" : free ? "👨‍🍳 問廚師（今天還能問 1 次）" : "👨‍🍳 廚師今天已經教過了", () => {
    if (!chefIn) return toast("廚師還沒回來。自己慢慢試也解得開。");
    if (!free) return toast("「明天再問我吧，今天的靈感用完了。」");
    const open = DISHES.map((d, i) => i).filter((i) => !((s.rcp >> i) & 1) && s.rHint[i] <= DISHES[i].need.length);
    const i = open.sort((a, b) => s.rHint[b] - s.rHint[a])[0], d = DISHES[i];
    hintUp(s, i); s.chefDay = s.day; const lv = s.rHint[i];
    c.fb = lv > d.need.length ? `廚師：「${d.name}？份量是關鍵——${hintText(i, lv)}。」` : `廚師：「想做${d.name}的話……一定要有${ITEMS[d.need[lv - 1][0]]}。」`;
    c.flash = now; sfx("magical-card-reveal-sparkle-chime", .5); haptic("soft"); dirty = true;
  }, free ? "hot" : "main", 330, .78);
  button(.09, .715, .82, .075, `🧪 試做（${LAB.minutes} 分鐘）`, () => labTry(), used ? "hot" : "main", 330, 1.05);
  button(.08, .86, .41, .065, "📖 菜譜", () => { cook = { phase: "book" }; dirty = true; }, "main", 330, .85);
  button(.51, .86, .41, .065, "◂ 回爐子", () => { cook = null; dirty = true; }, "main", 330, .85);
  el(.09, .8, .82, .05, `font:600 ${fs(.6)} sans-serif;color:#7a6a55;z-index:320;line-height:1.35`, "菜譜之後還會更新。解鎖的菜在「📖 菜譜」裡用火候煮、吃了回體力。");
}
function labTry() {
  const s = own.story, pot = cook.pot, kinds = Object.keys(pot).map(Number).filter((k) => pot[k] > 0);
  if (!kinds.length) { sfx("soft-error-buzz", .5); return toast("先點上面的材料放進鍋裡"); }
  for (const k of kinds) if (s.items[k] < pot[k]) { sfx("soft-error-buzz", .5); return toast(`${ITEMS[k]}不夠了`); }
  s.minute = Math.min(1430, s.minute + LAB.minutes);
  const hit = DISHES.findIndex((d) => d.need.length === kinds.length && d.need.every(([it, n]) => pot[it] === n));
  if (hit >= 0) {
    for (const k of kinds) s.items[k] -= pot[k];
    const fresh = !((s.rcp >> hit) & 1);
    s.rcp |= 1 << hit; s.dish[hit] = Math.min(250, s.dish[hit] + 1); s.rHint[hit] = DISHES[hit].need.length + 1; qInc(s, 2);
    cook = { phase: "found", dish: hit, fresh, t: now };
    sfx("magical-card-reveal-sparkle-chime", .8); sfx("sizzling-pan-frying-burst", .5); haptic("heavy"); dirty = true; return;
  }
  for (const k of kinds) s.items[k] -= 1;
  let best = -1, bs = -99, right = 0, amt = 0;
  DISHES.forEach((d, i) => {
    if ((s.rcp >> i) & 1) return;
    let r = 0, a = 0; for (const [it, n] of d.need) if (pot[it]) { r++; if (pot[it] === n) a++; }
    const extra = kinds.filter((k) => !d.need.some(([it]) => it === k)).length, sc = r * 2 + a - extra;
    if (sc > bs) { bs = sc; best = i; right = r; amt = a; }
  });
  let fb = best < 0 ? "所有菜譜都解開了！這鍋只是普通的亂燉。" : right === 0 ? "味道完全不對……這幾樣好像不搭。" : `有點像樣了：${right} 樣材料對了${amt ? `，${amt} 樣份量剛好` : ""}。`;
  if (best >= 0) { s.rNote += 1; if (s.rNote >= LAB.notes) { s.rNote = 0; hintUp(s, best); fb += `\n📒 筆記寫滿：想到「${DISHES[best].name}」的線索（看菜譜）`; } }
  cook.fb = fb; cook.flash = now; cook.pot = {};
  sfx("soup-bubbling-pot-stir", .6); haptic("soft"); dirty = true;
}
function foundPanel() {
  const c = cook, d = DISHES[c.dish];
  recipeCard(.3, .6);
  for (let i = 0; i < 10; i++) el(.5 - .02, .42, .04, .03, `z-index:340;pointer-events:none;font-size:${fs(1.3)};text-align:center;opacity:0;animation:sp${i} 1.3s ${i * .05}s ease-out both;@keyframes sp${i}{0%{transform:scale(.3);opacity:0}20%{opacity:1}100%{transform:translate(${Math.cos(i * .63) * 140}px,${Math.sin(i * .63) * 120 - 30}px) scale(1.1);opacity:0}}`, i % 2 ? "✨" : "⭐");
  el(.09, .32, .82, .05, `font:900 ${fs(1.25)} sans-serif;color:#c0405a;text-align:center;z-index:320`, c.fresh ? "✨ 新菜譜解鎖！" : "又做了一份");
  el(.35, .38, .3, .12, `display:flex;align-items:center;justify-content:center;font-size:${fs(4)};z-index:321;animation:pop .6s both;@keyframes pop{0%{transform:scale(.3) rotate(-20deg);opacity:0}70%{transform:scale(1.2) rotate(5deg)}100%{transform:none;opacity:1}}`, d.ic);
  el(.09, .51, .82, .05, `font:900 ${fs(1.2)} sans-serif;color:#3b2516;text-align:center;z-index:320`, d.name);
  el(.09, .565, .82, .035, `font:800 ${fs(.78)} sans-serif;color:#6b4423;text-align:center;z-index:320`, `${d.need.map(([it, k]) => ITEMS[it] + "×" + k).join("＋")}　⚡+${d.eat}`);
  el(.1, .61, .8, .07, `font:600 ${fs(.78)} sans-serif;color:#5b4330;text-align:center;z-index:320;line-height:1.45`, `「${d.line}」\n做好一份，收進菜譜。`);
  button(.09, .78, .4, .07, "📖 看菜譜", () => { cook = { phase: "book" }; dirty = true; }, "hot", 330, .9);
  button(.51, .78, .4, .07, "繼續研發", () => { cook = { phase: "lab", pot: {}, fb: "" }; dirty = true; }, "main", 330, .9);
}
// ---------- 隊友的日常與互動（模擬市民式）----------
// 隊友在房車裡自己挑事做：走過去、頭上冒泡泡、待著一陣子再換。點他們出圓形選單，你走過去互動，好感跳心。數字是我的
const MATE_DO = [
  { at: [.62, .24], ic: "🍳" }, { at: [.6, .6], ic: "📖" }, { at: [.4, .7], ic: "🌱" }, { at: [.62, .88], ic: "📦" },
  { at: [.5, .45], ic: "💭" }, { at: [.45, 1], ic: "🙆" }, { at: [.38, .32], ic: "💤" }, { at: [.5, .12], ic: "🎵" },
];
const MATE_FAV = [[3, 4, 5], [0, 2, 7], [1, 3, 6]]; // 警察愛顧物資和門口、廚師愛廚房和盆栽、工程師愛藤椅看圖紙
const SOCIAL_CAP = 4; // 每人每天前 4 次互動會加好感（我的數字）
const SOCIAL = [
  { k: "chat", ic: "💬", n: "聊天", gain: 4 },
  { k: "joke", ic: "😂", n: "說笑話", gain: 3 },
  { k: "five", ic: "✋", n: "擊掌", gain: 2 },
  { k: "hug", ic: "🤗", n: "擁抱", gain: 6, need: 3 },
  { k: "meal", ic: "🍲", n: "一起喝湯", gain: 8 },
  { k: "praise", ic: "🌟", n: "讚美", gain: 3 },
  { k: "dance", ic: "💃", n: "跳支舞", gain: 5, need: 2 },
  { k: "ghost", ic: "👻", n: "講鬼故事", gain: 4 },
  { k: "more", ic: "🎁", n: "送禮・心事", gain: 0 },
];
const SOC_LINE = {
  joke: { police: "「哈！這個我要記下來，明天講給狗店長聽。」", chef: "「噗——湯差點噴出來！再說一個！」", engineer: "「哈哈哈，邏輯有洞，但我喜歡。」" },
  flop: { police: "「……」他禮貌地點點頭。空氣安靜了三秒。", chef: "「嗯……我煮的湯都比它好笑。」", engineer: "「我在想這笑話的原理……沒想通。」" },
  five: { police: "啪！「好手勁，今晚守夜靠你了。」", chef: "啪！「耶～今天也一起加油！」", engineer: "啪！「這力道，能拿來發動發電機了。」" },
  hug: { police: "他愣了一下，輕輕拍你的背。「……謝謝，我需要這個。」", chef: "她抱得很緊。「你身上有營火的味道。」", engineer: "「欸、欸！……好啦，一下下就好。」他耳朵紅了。" },
  nohug: { police: "他往後退半步。「呃……先握手就好？」", chef: "「哈哈，太突然了吧！」她輕輕推開你。", engineer: "「等、等一下，我手上都是機油！」" },
  praise: { police: "「我？……謝了。很久沒人這樣說了。」他把警帽壓低，藏住笑。", chef: "「嘿嘿，我知道～但你再說一次。」", engineer: "「是、是嗎？那我把這顆螺絲鎖得更漂亮一點。」" },
  dance: { police: "他僵硬地踏了兩步，然後放棄矜持，轉了一圈。「別告訴任何人。」", chef: "她拉著你的手在小地板上轉圈，鍋鏟當麥克風。「啦～啦～」", engineer: "「我只會機器人舞。」……他跳得意外地好。" },
  nodance: { police: "「……現在？在這裡？」他退到門邊。", chef: "「再熟一點我就陪你跳～」她眨眨眼。", engineer: "「我的關節還沒上油。下次。」" },
  ghost: { police: "「……好，我承認，剛才窗外那個聲音我也聽到了。」他把燈調亮。", chef: "「哇啊——！」她跳起來，又笑著打你。「再講一個！」", engineer: "「理論上鬼不存在。」他說完，悄悄坐得離你近一點。" },
  meal: { police: "你們分著喝湯。「以前值班都吃便當，熱湯真好。」", chef: "「嗯，火候不錯嘛。下次讓我調味。」", engineer: "他捧著碗暖手。「吃飽了，腦袋才轉得動。」" },
};
const SOC_SFX = { praise: "magical-card-reveal-sparkle-chime", dance: "cheerful-ukulele-strum-short", nodance: "awkward-silence-crickets-chirp", ghost: "spooky-wind-howl-short", chat: "friendly-chatter-two-people-short", joke: "warm-group-laugh-short", flop: "awkward-silence-crickets-chirp", five: "high-five-hand-clap", hug: "warm-hug-cloth-rustle-sigh", nohug: "awkward-silence-crickets-chirp", meal: "slurping-hot-soup-from-spoon" };
let outZ = null, mateSt = [null, null, null], campSt = [null, null, null], outside = false, pie = -1, socialQ = null, winZ = null;
function pickDo(st, c) {
  const DO = outside ? CAMP_DO : MATE_DO, fav = outside ? CAMP_FAV[c] : MATE_FAV[c], others = (outside ? campSt : mateSt).filter((o, i) => o && i !== c).map((o) => o.d);
  let d = st.d;
  for (let n = 0; n < 6 && (d === st.d || others.includes(d)); n++) d = Math.random() < .6 ? fav[Math.floor(Math.random() * fav.length)] : Math.floor(Math.random() * DO.length);
  st.d = d; [st.tu, st.tv] = DO[d].at; st.tu += (Math.random() - .5) * .06; st.stay = 6 + Math.random() * 7;
}
function mateTick(m, dt) {
  const st = m.st, c = m.c;
  if (m.b.style === undefined) return;
  if (st.react > 0) st.react -= dt;
  const busy = pie === c || st.react > 0 || (socialQ && socialQ.c === c);
  st.walk = false;
  if (!busy) {
    const dx = st.tu - st.u, dy = st.tv - st.v, d = Math.hypot(dx, dy);
    if (d > .01) { const k = Math.min(1, .2 * dt / d); st.u += dx * k; st.v += dy * k; st.walk = true; }
    else { st.stay -= dt; if (st.stay <= 0) pickDo(st, c); }
  }
  const [x, y, k] = floorXY(st.u, st.v), h = .19 * k, w = h * .8 * H / W, t = now * 1 + c * 1.7, z = 10 + Math.round(y * 100);
  // 待機：慢慢呼吸、身體輕晃；走路：一顛一顛
  const tf = st.walk ? `translateY(${-Math.abs(Math.sin(t * 8)) * 5}px) rotate(${Math.sin(t * 8) * 3}deg)`
    : st.react > 0 ? `translateY(${-Math.abs(Math.sin(t * 6)) * (st.ok ? 4 : 1)}px) scale(1,${1 + .02 * Math.sin(t * 3)})`
    : `scale(${1 + .01 * Math.sin(t * 1.6)},${1 + .025 * Math.sin(t * 2.2)}) rotate(${Math.sin(t * .8) * 1.4}deg)`;
  move(m.b, x - w / 2, y - h, w, h, `background:url(${ART[PICK[c + 1]]}) center bottom/contain no-repeat;z-index:${z};transform-origin:50% 100%;transform:${tf};filter:${m.night ? "brightness(.65) hue-rotate(200deg) saturate(.7) " : ""}drop-shadow(0 4px 2px rgba(0,0,0,.35))${pie === c ? " drop-shadow(0 0 6px #ffd27a)" : ""}`);
  move(m.lab, x - .1, y - h - .028, .2, .026, `display:flex;align-items:center;justify-content:center;background:rgba(40,27,18,.8);border-radius:8px;font:800 ${fs(.58)} sans-serif;color:#ffb3c0;white-space:nowrap;z-index:${z + 1};pointer-events:none`);
  // 頭頂的綠鑽石：心情（綠＝開心、黃綠＝普通、橘＝冷淡）
  const pw = .028, ph = pw * W / H;
  move(m.pl, x - pw / 2, y - h - .07 + .006 * Math.sin(now * 2.5 + c), pw, ph, `background:linear-gradient(135deg,#f4ffe0,${m.col} 55%,#2c7a20);border:1px solid rgba(0,0,0,.35);transform:scaleY(1.5) rotate(45deg);box-shadow:0 0 10px ${m.col};z-index:${z + 2};pointer-events:none`);
  // 在做事時頭旁冒想法泡泡；互動時換成說話框
  const thinking = !st.walk && st.react <= 0 && pie !== c;
  const ic = (outside ? CAMP_DO : MATE_DO)[st.d].ic;
  if (m.bub.text !== ic) m.bub.text = ic;
  move(m.bub, x + w * .3, y - h - .02 + .004 * Math.sin(now * 2 + c), .07, .07 * W / H * .8, `display:${thinking ? "flex" : "none"};align-items:center;justify-content:center;background:#fffaf0;border:2px solid #c9a46a;border-radius:50%;font-size:${fs(1.1)};z-index:${z + 3};pointer-events:none;box-shadow:-6px 8px 0 -3px #fffaf0,-10px 13px 0 -6px #fffaf0`);
  const talk = st.react > 0 && st.line;
  if (talk && m.sp.text !== st.line) m.sp.text = st.line;
  const sx = Math.max(.03, Math.min(.43, x - .27));
  move(m.sp, sx, Math.max(.19, y - h - .15), .54, .075, `display:${talk ? "flex" : "none"};align-items:center;padding:4px 8px;background:#fffaf0;color:#3b2516;border:2px solid ${st.ok ? "#c9a46a" : "#b8432c"};border-radius:12px;font:700 ${fs(.62)} sans-serif;line-height:1.35;z-index:260;pointer-events:none;box-shadow:0 4px 10px rgba(0,0,0,.4)`);
}
function piePanel(m) {
  const s = own.story, c = m.c, st = m.st, [x, y, k] = floorXY(st.u, st.v), h = .19 * k;
  const cx = m.hearth?.456:Math.max(.4, Math.min(.5, x)), cy = m.hearth?.5:Math.max(.32, Math.min(.64, y - h * .55)), r = .245, hearts = Math.floor(s.bond[c] / 10);
  const close = el(0, 0, 1, 1, "background:rgba(10,8,6,.35);z-index:240", undefined, true);
  btns.push([close, () => { pie = -1; if(m.hearth)sub=""; dirty = true; }]);
  el(cx - .13, cy - .03, .26, .06, `display:flex;flex-direction:column;align-items:center;justify-content:center;background:rgba(40,27,18,.92);border:2px solid #c9a46a;border-radius:12px;font:900 ${fs(.8)} sans-serif;color:#fff3d6;z-index:250;pointer-events:none;line-height:1.25;white-space:pre-line`, `${CARDS[c].name}\n♥${hearts}・今天 ${Math.min(s.social[c], SOCIAL_CAP)}/${SOCIAL_CAP}`);
  SOCIAL.forEach((o, i) => {
    const a = -Math.PI / 2 + i * Math.PI * 2 / SOCIAL.length, bw2 = .148, bh2 = bw2 * W / H;
    const bx = cx + Math.cos(a) * r - bw2 / 2, by = cy + Math.sin(a) * r * W / H - bh2 / 2;
    const locked = (o.need && hearts < o.need) || (o.k === "meal" && s.items[5] <= 0);
    const b = el(bx, by, bw2, bh2, `display:flex;flex-direction:column;align-items:center;justify-content:center;border-radius:50%;background:${locked ? "#d8ccb4" : "#fff8e6"};border:3px solid ${locked ? "#9a8a70" : "#6b4423"};box-shadow:0 4px 0 #6b4423,0 6px 14px rgba(0,0,0,.4);z-index:251;font:800 ${fs(.6)} sans-serif;color:#4a2f1c;white-space:pre-line;line-height:1.15;text-align:center;animation:pi .28s ${i * .035}s both;@keyframes pi{from{transform:scale(.2);opacity:0}to{transform:none;opacity:1}}&:active{transform:translateY(3px);box-shadow:0 1px 0 #6b4423}`, `${o.ic}\n${o.n}${o.k === "meal" ? `(${s.items[5]})` : ""}`, true);
    btns.push([b, () => {
      if (o.k === "more") { pie = -1; sub = "bond" + c; sfx("soft-paper-page-turn", .4); dirty = true; return; }
      if (o.k === "meal" && s.items[5] <= 0) { sfx("soft-error-buzz", .5); toast("沒有熱湯：先去小廚房煮一鍋"); return; }
      if(m.hearth){
        if(!mateSt[c]){const d=MATE_FAV[c][0], [u,v]=MATE_DO[d].at;mateSt[c]={u,v,tu:u,tv:v,d,stay:3,walk:false,react:0,line:"",ok:true,burst:-9};}
        sheet('');doSocial(c,o.k);return;
      }
      pie = -1; socialQ = { c, k: o.k };
      const side = heroU < st.u ? -1 : 1; [goU, goV] = clampUV(st.u + side * .1, st.v + .02); pending = "social";
      sfx("soft-pop-bubble-ui", .4); dirty = true;
    }]);
  });
}
// 獎勵鏡頭：只讀一拍的資料，不碰背包、戰鬥、亂數或存檔。跨過翻牌、好感頁重繪。
const stamp = {
  heart:'cdn/value.94c303ab7697f608fdd6fb7a99c3e1502573997ebd505fe08e308c35f0daea4a.png',
  coin:'cdn/value.0ac052cee0565494e63bcfe23138c345742d6610b82adbc6159e5f261495cae1.png',
  star:'cdn/value.95dedd96871642258edda17c5eea61b40168c3c9513f1e29a26c006d41574147.png',
  guard:'cdn/value.197d3e0fcefb9ca488b325c386eb2fdbda784b9a102babb28e3b6e0a1f8b5a7b.png',
  heal:'cdn/value.b1bc4caae4d7742c7ac5d8db691de64dd5c8b66531e1e4778d619223a467c7db.png',
  burst:'cdn/value.6dfa950244b52f0ca3f07a1407d0f8e19e2903c471106e0e30a0a7518d74fc32.png',
  fire:'cdn/value.6364ea18c46046b976c76e9a159b72eefc0f4ac2bb2e77e9df741b2ccb222bf6.png'
};
const flourishes=[], filmed=new Set();
function keepsake(key,title){if(!filmed.has(key)){filmed.add(key);page.moment(title,4,3);}}
function cutPaper(which,len,layer=940){
  const kids=[];
  const add=(x,y,w,h,css,text)=>kids.push({style:`position:absolute;pointer-events:none;left:${px((x-w/2)*W)};top:${px((y-h/2)*H)};width:${px(w*W)};height:${px(h*H)};${css}`,...(text===undefined?{}:{text})});
  const pic=(id,x,y,w,css='')=>add(x,y,w,w*R,(typeof id==='number'?icoStyle(id):`background:url(${stamp[id]}) center/contain no-repeat;`)+`image-rendering:pixelated;${css}`);
  const say=(x,y,w,h,k,text,color,css='')=>add(x,y,w,h,`display:flex;align-items:center;justify-content:center;text-align:center;font:900 ${fs(k)} sans-serif;color:${color};white-space:nowrap;${css}`,text);
  const who=(c,x,y,w,css)=>add(x,y,w,w*R*1.3,`background:url(${fireImage(c)}) center bottom/contain no-repeat;image-rendering:pixelated;filter:drop-shadow(0 3px 1px #2e1029aa);${css}`);
  const flash=(x,y,w,color)=>add(x,y,w,w*R,`background:radial-gradient(closest-side,#fff6bbcf,${color}88 46%,transparent);animation:rBloom .63s ease-out both;@keyframes rBloom{0%{opacity:0;transform:scale(.1)}25%{opacity:1}100%{opacity:0;transform:scale(1.4)}}`);
  const cast=(n,x,y,r,items,size,fall,delay)=>{
    for(let i=0;i<n;i++){
      const a=i*2.4-.4, f=.57+.43*((i*17)%13)/12, dx=Math.cos(a)*r*f, dy=Math.sin(a)*r*f*(fall? .65:1)-(fall?.29:0), d=delay+i%5*.027;
      const id=items[i%items.length], name='toss'+which+i;
      pic(id,x,y,size*(.45+f*.67)*(id==='star'?.65:1),`filter:drop-shadow(0 2px 1px #57142b77);animation:${name} ${fall?1.04:.83}s ${d}s ease-out both;@keyframes ${name}{0%{opacity:0;transform:scale(.1)}12%{opacity:1}48%{opacity:1;transform:translate(${px(W*dx*.74)},${px(W*dy*.86)}) rotate(${i%2?26:-32}deg) scale(1.18)}100%{opacity:0;transform:translate(${px(W*dx)},${px(W*(dy+(fall?.44:-.13)))}) rotate(${i%2?65:-65}deg) scale(.42)}}`);
    }
  };
  const show=()=>{
    for(let i=flourishes.length-1;i>=0;i--)if(flourishes[i].which===which){destroy(flourishes[i].root);flourishes.splice(i,1);}
    const root=spawn({style:pos(0,0,1,1)+`overflow:hidden;pointer-events:none;z-index:${layer};animation:rExit ${len}s linear both;@keyframes rExit{0%,82%{opacity:1}100%{opacity:0}}`,children:kids});
    flourishes.push({which,until:now+len+.05,root});
  };
  return {add,pic,say,who,flash,cast,show};
}
function sweepPaper(){for(let i=flourishes.length-1;i>=0;i--){const q=flourishes[i];if(now>=q.until||(q.which==='loot'||q.which.startsWith('haul'))&&!mini&&STEPS[own.story.step]!=='loot'||q.which.startsWith('night')&&STEPS[own.story.step]!=='night'||q.which==='love'&&(mini||STEPS[own.story.step]==='night')){destroy(q.root);flourishes.splice(i,1);}}}
const popPaper='animation:rPop .43s ease-out both;@keyframes rPop{0%{opacity:0;transform:scale(.25)}55%{transform:scale(1.18)}80%{transform:scale(.94)}100%{opacity:1;transform:scale(1)}}';
const hopPaper='animation:rHop .72s ease-out both;transform-origin:center bottom;@keyframes rHop{0%{transform:scale(.8,.5)}30%{transform:translateY(-17%) rotate(-7deg)}54%{transform:scale(1.07,.9)}75%{transform:translateY(-7%) rotate(5deg)}100%{transform:none}}';
const glintInk='text-shadow:0 3px #652436,0 0 8px #531514,1px 0 #43132a,-1px 0 #43132a;';
const warmer=[
 ['我巡完最後一圈，就來找你。','這支舞……能先教我嗎？','盾先放下。現在換我抱你。','我偷留了兩個看星星的位子。','副駕那個位置，還空著嗎？','有些事，我只敢跟你說。','肩膀借你。我替你看著路。','我好像知道家在哪了。','下次換你來牽我的手吧。','這次，我想陪你到最後一站。'],
 ['鍋底那顆蛋是特地留給你的。','一二三，跟著湯勺轉個圈！','手上還有麵粉，也可以抱嗎？','你一笑，我又忘了放鹽。','我能把圍裙掛在你車上嗎？','今晚的湯，陪我慢慢喝吧。','我記得，你喜歡多一點蔥。','以後都給你留個碗，好嗎？','這鍋甜湯，只有你能試味。','以後每頓飯，都一起吃吧。'],
 ['耳朵紅？引擎太熱啦。','扳手放下了。手借我一下？','糟了，心跳聲比馬達還大。','我畫了一張我們的車。','你車裡放得下我的工具箱嗎？','有張舊圖紙，我想給你看。','剛才那顆星，我們都看到了！','下一張圖，我們一起畫吧。','兩個人的秋千，快做好了。','不管去哪，我都坐你旁邊。']
];
function heartBeat(c,before,after){
  const id=PICK[c+1], unlocked=[];
  for(let h=before+1;h<=after;h++){
    for(const o of SOCIAL)if(o.need===h)unlocked.push(o.n);
    if(h===BOND.invite)unlocked.push('邀請同住');
    const j=TALE_AT.indexOf(h);if(j>=0)unlocked.push('夜話〈'+TALE_NAME[id][j]+'〉');
  }
  const p=cutPaper('love',3.25), rose='#ff5b88';
  p.add(.5,.225,1,.45,'background:linear-gradient(#310f2388,#62163793 47%,transparent)');
  p.flash(.46,.188,.86,rose);
  p.pic('heart',.46,.18,.36,'animation:bigHeart .59s ease-in both;filter:drop-shadow(0 0 12px #ff6f99);@keyframes bigHeart{0%{transform:scale(.12)}48%{transform:scale(1.03)}68%{transform:scale(.85)}100%{opacity:0;transform:scale(1.55)}}');
  p.cast(24,.46,.19,.57,['heart','star','heart'],.089,false,.32);
  const enter='animation:heartNote .34s .39s ease-out both;@keyframes heartNote{0%{opacity:0;transform:translateY(20px)}100%{opacity:1;transform:none}}';
  p.add(.465,.147,.844,.158,`border-radius:17px;background:linear-gradient(115deg,#68273e,#391927 70%);border:3px solid #ffcf99;box-shadow:inset 0 0 0 2px #953c54,0 5px 0 #37162299;${enter}`);
  p.who(c,.167,.125,.243,hopPaper+'animation-delay:.41s;');
  p.say(.567,.103,.55,.041,role().length>5?.66:.85,`${role()} × ${CARDS[c].name}  ♥ ${before} → ${after}`,'#ffadc3',enter);
  p.say(.566,.149,.61,.04,.81,warmer[c][after-1],'#fff6dd',enter);
  const msg=unlocked.length?'解鎖 · '+unlocked.join('、'):after===10?'十顆心都亮了':'♥  '+after+' ／ 10';
  p.say(.47,.219,.803,.052,msg.length>18?.72:.83,msg,'#63223e','background:linear-gradient(#fff6ce,#ffcb92);border:2px solid #9f4856;border-radius:26px;box-shadow:0 3px #492138;'+popPaper+'animation-delay:.61s;');
  for(let j=0;j<3;j++)p.pic(j===1?'heart':'star',[.046,.834,.886][j],[.089,.055,.203][j],.076,popPaper+'animation-delay:.55s;');
  p.show();sfx('magical-card-reveal-sparkle-chime',.7);haptic('heavy');keepsake('heart',CARDS[c].name+'的第'+after+'顆心');
}
// 陪伴隊友的歡呼與守夜特寫，分開兩套動作。連鎖讀取原本的時間窗，不發獎。
const beats=['cdn/value.782669a8e83545b0cc407f252df8f84863d8f88d027a295c975f0721f572990a.png', 'cdn/value.3e8be1155a77a6146fb6b1a70e22d3f66fbaeeacca668970f8271842bd2b0c01.png', 'cdn/value.2c3bd4b4e22206aaaf9d55bee12cc70b34d2ca83d698f08520f3bee810fa15d6.png', 'cdn/value.97366c00631b24488e6f678f2f68ecb47eb61897b7e06d618733602161b9ac4d.png', 'cdn/value.a27214c2a8a7f599102e3c3386de0c4972bad62093f2685e2093b3729143da19.png', 'cdn/value.a5da826582ff093a235675adc24fc8e7f530fc36e37dbdb24087b8289ac2401c.png'];
function reactionArt(c,ult=false){
  const art=beats[c+(ult?3:0)];
  return `background:url(${art||fireImage(c)}) center ${art?'center':'top'} / ${art?'contain':'100% auto'} no-repeat;image-rendering:pixelated;`;
}
// 預覽只讀本局，同一張獎勵表也供結算使用。沒清櫃時金幣條只算進度。
function flipLoot(m){
  const D=FLIP_DIFF[m.diff], c={};
  for(const it of m.found)c[it]=(c[it]||0)+1;
  const all=!m.tiles.some(q=>q.alive), items=Object.entries(c).map(([k,n])=>[+k,Math.ceil(n*D.mult)]);
  if(m.w.id==='rain'&&m.found.length)items.push([7,1]);
  return {all,items,gold:(all?D.clear:0)+(m.w.id==='fog'&&m.found.length>=4?10:0)};
}
function flipMeter(m,s){
  const n=m.found.length,total=m.tiles.length/3,rep=m.search&&m.search.repeat;
  if(rep)return {bag:'已消 '+n+' 組',coins:'收藏 ＋'+n,extra:'每組 1 收藏分',n,total};
  const {items,gold}=flipLoot(m);
  const cash=Math.min(gold,PLAY_GOLD-s.playGold,65535-s.gold);
  let stars=gold-cash,food=0,bag=0;
  for(const [i,k] of items){
    if(i<3||i>7){bag+=Math.min(65535-s.items[i],k);continue;}
    const a=Math.min(k,PLAY_FOOD-s.playFood-food,65535-s.items[i]);
    food+=a;stars+=(k-a)*5;
  }
  return {bag:`食材 +${food}  物資 +${bag}`,coins:`+${cash}  ·  ${n}/${total}組`,extra:stars?`✦ 收藏 +${stars}`:`清空 +${FLIP_DIFF[m.diff].clear} 金幣`,n,total};
}
// 大跳字前幾組差距最明顯，之後仍隨組數增長，兩位數不撞左右牌堆。
const chainSize=n=>n<=1?1:1.17+.31*(1-Math.exp(-(n-2)*.4))+.003*(n-2);
const heatInk=n=>n<3?'#ffdf64':n<5?'#ff9336':'#ff5143';
function chainPocket(m){
  const streak=m.combo>0&&now-m.pop<2.5;
  const left=streak?2.5-(now-m.pop):0;
  const color=heatInk(m.combo);
  const css='pointer-events:none;z-index:121;';
  const style=css+ink+glintInk;
  const label=el(.286,.195,.328,.062,style+`font-size:${fs(streak?chainSize(m.combo):.76)};color:${streak?color:'#ffe8b7'};`,streak?'連消 ×'+m.combo:'連消挑戰');
  el(.309,.257,.282,.011,css+'border:1px solid #cba05f;border-radius:8px;background:#241421');
  const bar=el(.313,.259,.274*left/2.5,.007,css+`border-radius:6px;background:linear-gradient(90deg,#e77033,${color});transform-origin:left;animation:comboGlass ${Math.max(.01,left)}s linear both;@keyframes comboGlass{from{transform:scaleX(1)}to{transform:scaleX(0)}}`);
  const hint=flipMeter(m,own.story).extra;
  el(.297,.711,.306,.047,css+ink+`border:1px solid #977047;border-radius:12px;background:#211422ef;color:#ffda79;font-size:${fs(.68)};`,hint);
  upd=()=>{
    if(m.tallyAt&&now>=m.tallyAt){
      if(mini!==m)return;
      m.tallyAt=0;upd=null;
      if(m.search)return settleSearch(m,own.story,false);
      m.res=MINI.flip.finish(m,own.story);dirty=true;return;
    }
    if(streak&&now-m.pop>=2.5&&label.text!=='連消挑戰'){
      label.text='連消挑戰';move(label,.286,.195,.328,.062,style+`font-size:${fs(.76)};color:#ffe8b7;`);bar.style='display:none';
    }
  };
}
// 每個消除各跑一次飛行；下一組可以馬上接，不會把空中的前一組截掉。
function shower(m,s,t,slot){
  const it=t.it, n=m.combo, c=companion(s),big=n>1, x=t.cx,y=t.cy;
  const slotX=.03+(slot-.5)*.84/m.cap,ty=m.trayY;
  const p=cutPaper('loot',big?1.02:.86);
  const q=cutPaper('haul'+(m.found.length%4),1.03);
  const repeat=m.search&&m.search.repeat;
  for(const j of [-1,0,1])p.pic(it,slotX+j*.84/m.cap,ty,.097,`animation:joinLoot${j+1} .22s ease-in both;@keyframes joinLoot${j+1}{0%{transform:scale(1)}45%{transform:translateY(-20%) scale(1.13)}100%{transform:translateX(${-j*110}%) scale(.1);opacity:0}}`);
  p.flash(x,y,big?.39:.27,'#ffb137');
  p.cast(Math.max(3,Math.round((big?9:5)*detail*detail)),x,y,.208,['star'],.06,false,0);
  // 與上方兩個欄位的圖示對齊，飛行只顯示，不結算。
  for(let j=0;j<2;j++){
    const dest=j?.435:.078, gold=j===1, icon=repeat?'star':gold?'coin':it;
    const dx=(dest-x)*W,dy=(.1-y)*H;
    const count=big&&detail>.72?2:1;
    for(let k=0;k<count;k++){
      const a='stash'+m.found.length+'j'+j+'k'+k;
      const side=(gold?1:-1)*(x>.76&&gold?-1:x<.18&&!gold?-1:1);
      const arc=side*W*(.144-.045*k), delay=.018+.061*k+.04*j;
      // 先彈出牌面，沿貝茲弧先緩後急再煞住。兩顆尾光同軌晚到。
      let path='';
      for(let r=0;r<=12;r++){
        const u=r/12, v=u*u*(3-2*u),b=1-v;
        const X=dx*v+arc*(.53*b*b+3.1*b*v), Y=dy*v-W*(.125*b*b+.26*b*v);
        path+=`${19+r*6}%{opacity:1;transform:translate(${px(X)},${px(Y)}) rotate(${side*(22-38*v)}deg) scale(${1.23-.56*v})}`;
      }
      const keys=`@keyframes ${a}{0%{opacity:.45;transform:scale(.46)}9%{opacity:1;transform:translate(${px(.34*arc)},${px(-W*.095)}) scale(1.1)}${path}100%{opacity:0;transform:translate(${px(dx)},${px(dy)}) scale(.17)}}`;
      if(!k&&detail>.44)for(let h=2;h>0;h--)q.add(x,y,.029-h*.006,(.029-h*.006)*R,`background:#fff6bd;border-radius:50%;box-shadow:0 0 6px #ffb22a;animation:${a} .61s ${delay+.026*h}s linear both;`+keys);
      q.pic(icon,x,y,.105,`filter:drop-shadow(0 2px 1px #54261a) drop-shadow(0 0 4px #ffd978);animation:${a} .61s ${delay}s linear both;`+keys);
    }
    q.add(dest,.1,.102,.102*R,`border:3px solid #fff5a7;border-radius:50%;box-shadow:0 0 10px #ffbf4a,inset 0 0 12px #ffbf4a;animation:purseGlow .31s ${.56+.045*j}s both;@keyframes purseGlow{from{opacity:0;transform:scale(.24)}32%{opacity:1}to{opacity:0;transform:scale(1.52)}}`);
    q.pic(gold?(repeat?'star':'coin'):it,dest,.1,.076,'animation:purseHit .33s .56s both;@keyframes purseHit{from{opacity:0;transform:scale(.44)}43%{opacity:1;transform:scale(1.17)}to{opacity:0;transform:scale(.59)}}');
  }
  q.show();
  // 第一組也起跳，後續連消逐級加大。角落同伴不佔用任何牌堆。
  const punch=chainSize(n)+.065;
  p.say(.45,.225,big?.384:.292,big?.067:.052,punch,'連消 ×'+n,n>2?'#ffed8f':'#fff9e5',glintInk+`background:linear-gradient(104deg,#59251c,${n>=5?'#b41430':big?'#ce461a':'#965732'},#59251c);border:2px solid #ffc258;box-shadow:0 3px #58221b,0 0 10px #ff9f24;border-radius:13px;animation:chainPunch .77s ease-out both;@keyframes chainPunch{0%{opacity:0;transform:scale(.38)}17%{opacity:1;transform:scale(${big?1.22+.15*(1-Math.exp(-(n-2)*.3)):1.11}) rotate(-5deg)}33%{transform:scale(.94)}49%,83%{opacity:1;transform:scale(1)}100%{opacity:0;transform:translateY(-20%)}}`);
  if(big){
    p.say(.722,.157,.229,.045,.66,[['漂亮！','繼續衝！'],['加菜啦！','太棒了！'],['接得好！','完美！']][c][n%2],'#582a17','background:#fff0c6;border:2px solid #c88139;border-radius:15px 15px 2px 15px;'+popPaper);
    for(let i=0;i<3;i++)p.pic('star',.854+.057*i,.132-.012*(i%2),.04,popPaper+`animation-delay:${.08+i*.07}s;`);
    sound('cdn/sfx-coins-clinking-purchase.mp3',undefined,{gain:.49,rate:1+.065*Math.min(6,n-2)});keepsake('combo','翻櫃子連消！');
  }
  p.show();
}

function bondGain(c, n) {
  const s = own.story, before = Math.floor(s.bond[c] / 10);
  s.bond[c] = Math.max(0, Math.min(100, s.bond[c] + n));
  const after = Math.floor(s.bond[c] / 10);
  if (after > before) {
    heartBeat(c,before,after);
    for(let j=TALE_AT.length-1;j>=0;j--)if(before<TALE_AT[j] && after>=TALE_AT[j])return BOND_STORY[PICK[c+1]][j];
  }
  return null;
}
function doSocial(c, k) {
  const s = own.story, id = PICK[c + 1], st = (outside ? campSt : mateSt)[c], o = SOCIAL.find((q) => q.k === k), hearts = Math.floor(s.bond[c] / 10);
  if (!st) return;
  let line = "", n = o.gain, ok = true, snd = k;
  if (k === "chat") { line = BOND_TALK[id][(s.day + c + s.social[c]) % 3]; s.talked |= 1 << c; }
  else if (k === "joke") { if (Math.random() < .35) { ok = false; n = -1; snd = "flop"; line = SOC_LINE.flop[id]; } else line = SOC_LINE.joke[id]; }
  else if (k === "hug") { if (hearts < o.need) { ok = false; n = 0; snd = "nohug"; line = SOC_LINE.nohug[id] + `（要 ♥${o.need}）`; } else line = SOC_LINE.hug[id]; }
  else if (k === "meal") { if (s.items[5] <= 0) return toast("沒有熱湯了"); s.items[5] -= 1; s.energy = Math.min(100, s.energy + 15); line = SOC_LINE.meal[id] + "　⚡+15"; }
  else if (k === "five") line = SOC_LINE.five[id];
  else if (k === "praise") line = SOC_LINE.praise[id];
  else if (k === "dance") { if (hearts < o.need) { ok = false; n = 0; snd = "nodance"; line = SOC_LINE.nodance[id] + `（要 ♥${o.need}）`; } else line = SOC_LINE.dance[id]; }
  else if (k === "ghost") { line = SOC_LINE.ghost[id]; if (id === "police") n = 2; }
  if (n > 0) { if (s.social[c] >= SOCIAL_CAP) { n = 0; line += "\n（今天聊很多了，好感不再加）"; } else s.social[c] += 1; }
  if (n) bondGain(c, n);
  s.minute = Math.min(1430, s.minute + 10);
  st.react = 4.2; st.line = addressed(line); st.ok = ok; st.burst = now;
  sfx(SOC_SFX[snd] || "soft-pop-bubble-ui", .7); haptic(ok ? "heavy" : "soft");
  if (n > 0) toast(`${o.ic} ${CARDS[c].name} 好感 +${n}`); else if (n < 0) toast(`😅 冷場了… 好感 ${n}`);
  dirty = true;
}
// ---------- 好感 ----------
const BOND_TALK = {
  police: ["「巡邏時看到你家那隻狗在追蝴蝶。……我沒笑，是真的很可愛。」", "「以前當警察，每天都在等下班。現在每天都在等天亮。」", "「你做飯的時候會哼歌，你知道嗎？」"],
  chef: ["「我在想今晚煮什麼。你有想吃的嗎？」", "「妹妹小時候只吃煎蛋，我就學了十幾種煎蛋。」", "「刀要常磨，人也是。……你今天休息夠了嗎？」"],
  engineer: ["「弩塔的齒輪我又調了一下，你等著看今晚。」", "「我弟說長大要蓋一台會飛的房車。……我們先讓它會跑吧。」", "「這把扳手給你拿著。不是禮物，是借你。」"],
};
const BOND_STORY = {
  police: ["3 顆心・「其實我記得你。在那天之前，你每天早上都會跟我說早安。」", "6 顆心・「我以前覺得保護別人是工作。現在……我只是不想再失去任何人。」", "8 顆心・「一路走到這裡，我發現自己最想回去的地方，是有你在的房車。」"],
  chef: ["3 顆心・「謝謝你沒問我為什麼一直找妹妹。……我只是還沒準備好說。」", "6 顆心・「那天我們吵架，她跑出門。我最後跟她說的話，是『隨便你』。」", "8 顆心・「以後每頓飯，我都會多留一份給你。這是我的承諾。」"],
  engineer: ["3 顆心・「我畫的圖紙，有一半是我弟塗的。我捨不得擦掉。」", "6 顆心・「你知道嗎，我第一次覺得修東西不是為了逃避。」", "8 顆心・「這輛房車，我會讓它帶我們去任何地方。……你、我，大家一起。」"],
};
function bondPanel(c) {
  const s = own.story, id = PICK[c + 1], name = CARDS[c].name, b = s.bond[c], hearts = Math.floor(b / 10);
  overlay(`${name} · 好感`);
  el(.09, .2, .3, .26, `background:url(${ART[id]}) center bottom/contain no-repeat;z-index:320`);
  el(.42, .21, .5, .035, `font:900 ${fs(1)} sans-serif;color:#c0405a;z-index:320;letter-spacing:1px`, "♥".repeat(hearts) + "♡".repeat(10 - hearts));
  el(.42, .25, .5, .03, `font:700 ${fs(.7)} sans-serif;color:#7a6a55;z-index:320`, `好感 ${b}/100・守夜戰力 +${Math.round(hearts * BOND.perHeart * 100)}%`);
  el(.42, .29, .5, .03, `font:700 ${fs(.7)} sans-serif;color:#7a6a55;z-index:320`, `喜歡：${ITEMS[BOND.likes[c]]}`);
  const say = el(.42, .33, .49, .14, `font:500 ${fs(.8)} sans-serif;color:#3b2516;line-height:1.45;z-index:320;white-space:pre-wrap`, (s.talked >> c) & 1 ? "（今天已經聊過了）" : "點「聊聊」和他說說話。");
  const gain = n => { story = bondGain(c,n); };
  let story = null;
  button(.09, .49, .4, .06, (s.talked >> c) & 1 ? "今天聊過了" : "💬 聊聊（+5）", () => {
    if ((s.talked >> c) & 1) return toast("今天聊過了，明天再聊。還能玩互動輪盤。"); s.talked |= 1 << c; gain(BOND.talk); s.minute += 10;
    lastLine = story || BOND_TALK[id][(s.day + c) % 3]; sfx("soft-paper-page-turn", .5); dirty = true;
  }, (s.talked >> c) & 1 ? "main" : "hot", 330, .85);
  el(.09, .57, .82, .035, `font:800 ${fs(.8)} sans-serif;color:#4a2f1c;z-index:320`, (s.gifted >> c) & 1 ? "今天送過禮了" : "送一樣東西（每天一次）");
  if (!((s.gifted >> c) & 1)) {
    let k = 0;
    for (let i = 0; i < 13 && k < 8; i++) if (s.items[i] > 0) {
      const x = .09 + (k % 4) * .205, y = .615 + Math.floor(k / 4) * .095, like = i === BOND.likes[c];
      const g = el(x, y, .19, .085, `background:${like ? "#ffe3ea" : "#fff8e6"};border:2px solid ${like ? "#d0607a" : "#c9a46a"};border-radius:10px;z-index:320;&:active{filter:brightness(1.1)}`, undefined, true);
      el(x + .05, y + .004, .09, .09 * W / H, `background:url(${ART.items}) ${(i % 4) * 33.333}% ${Math.floor(i / 4) * 33.333}%/400% 400% no-repeat;z-index:321;pointer-events:none`);
      el(x, y + .057, .19, .025, `font:700 ${fs(.6)} sans-serif;color:#4a2f1c;text-align:center;z-index:321;pointer-events:none`, `${like ? "♥ " : ""}${ITEMS[i]} ×${s.items[i]}`);
      btns.push([g, () => { s.items[i] -= 1; s.gifted |= 1 << c; gain(like ? BOND.like : BOND.gift); lastLine = story || (like ? `「${ITEMS[i]}！你怎麼知道我喜歡這個？」` : "「謝謝，我會好好用的。」"); sfx(like ? "magical-card-reveal-sparkle-chime" : "soft-paper-page-turn", .5); dirty = true; }]);
      k++;
    }
  }
  // 商城買的好感道具：不占每天一次的送禮
  const gs = GIFTS.map((g, i) => i).filter((i) => s.gifts[i] > 0);
  gs.forEach((gi, k) => { const g = GIFTS[gi];
    button(.09 + k * .275, .815, .26, .05, `${g.ic}${g.name}×${s.gifts[gi]}`, () => { s.gifts[gi] -= 1; gain(g.bond); lastLine = story || `「${g.name}……給我的？」他愣了一下，笑了。`; sfx("magical-card-reveal-sparkle-chime", .6); haptic("soft"); dirty = true; }, "hot", 330, .62); });
  if (lastLine && lastFor === c) {say.text=addressed(lastLine);if(say.text.length>36)say.style+=`;font-size:${fs(.68)};line-height:1.34`;}  else { lastLine = ""; lastFor = c; }
}
let lastLine = "", lastFor = -1;
// 營火夜話：好感劇情冊。每個救回來的隊友三段心事（♥3／♥6／♥8 解鎖），在「劇情」欄翻看（章名是我取的）
const TALE_NAME = { police: ["早安的記憶", "不想再失去", "有你在的房車"], chef: ["沒問出口的事", "最後一句話", "多留一份"], engineer: ["塗鴉的圖紙", "不是為了逃避", "去任何地方"] };
const TALE_AT = [3, 6, 8];
let talesSel = null;
function talesPanel() {
  const s = own.story;
  overlay("🔥 營火夜話");
  el(.09, .195, .82, .03, `font:600 ${fs(.68)} sans-serif;color:#7a6a55;z-index:320`, "好感到 ♥3、♥6、♥8，他們會在營火邊說起自己的事。");
  const crew = [0, 1, 2].filter((c) => s.cards[c]);
  crew.forEach((c, k) => {
    const id = PICK[c + 1], y = .235 + k * .135, hearts = Math.floor(s.bond[c] / 10);
    el(.08, y, .84, .125, "background:#fff8e6;border:2px solid #c9a46a;border-radius:12px;z-index:320");
    el(.09, y + .01, .14, .105, `background:url(${ART[id]}) center top/180% auto no-repeat;background-color:#e9d6ae;border-radius:10px;z-index:321`);
    el(.25, y + .01, .3, .03, `font:900 ${fs(.85)} sans-serif;color:#3b2516;z-index:321`, CARDS[c].name);
    el(.5, y + .012, .4, .03, `font:900 ${fs(.62)} sans-serif;color:#c0405a;z-index:321;text-align:right`, "♥".repeat(hearts) + "♡".repeat(10 - hearts));
    TALE_AT.forEach((need, j) => {
      const open = hearts >= need, on = talesSel && talesSel[0] === c && talesSel[1] === j;
      button(.25 + j * .222, y + .052, .21, .062, open ? `${on ? "▸ " : ""}${j + 1}・${TALE_NAME[id][j]}` : `🔒 ♥${need}`, () => {
        if (!open) { sfx("soft-error-buzz", .4); return toast(`${CARDS[c].name}還要 ${need - hearts} 顆心才肯說`); }
        talesSel = [c, j]; sfx("soft-paper-page-turn", .5); dirty = true;
      }, on ? "hot" : "main", 330, .58);
    });
  });
  const y0 = .235 + crew.length * .135 + .01;
  el(.08, y0, .84, .895 - y0, "background:#3a2618;border:2px solid #c9a46a;border-radius:12px;z-index:320");
  if (talesSel) {
    const [c, j] = talesSel, id = PICK[c + 1];
    el(.11, y0 + .015, .78, .035, `font:900 ${fs(.85)} sans-serif;color:#ffd99a;z-index:321`, `🔥 ${CARDS[c].name}・第 ${j + 1} 夜「${TALE_NAME[id][j]}」`);
    el(.11, y0 + .06, .78, .895 - y0 - .07, `font:500 ${fs(.85)} sans-serif;color:#f6ead2;line-height:1.6;z-index:321;white-space:pre-wrap;animation:tin .5s ease-out both;@keyframes tin{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}`, `營火劈啪響了一聲。${CARDS[c].name}看著火，慢慢開口：\n\n${addressed(BOND_STORY[id][j].replace(/^\d+ 顆心・/, ""))}`);
  } else el(.11, y0 + .02, .78, .1, `font:600 ${fs(.78)} sans-serif;color:#d8c49a;line-height:1.5;z-index:321;white-space:pre-wrap`, "點一段已解鎖的心事來讀。\n還鎖著的，多陪他們聊聊、送喜歡的東西。");
}
// 隊友各住自己的房車（停在營地旁），好感夠了才能邀來同住
const RV_TINT = ["hue-rotate(190deg) saturate(1.2)", "hue-rotate(320deg) saturate(1.3)", "hue-rotate(60deg) saturate(1.1)"];
const MOVE_IN = {
  police: "「……真的可以？」他把警帽拿在手上轉了兩圈。「那我睡門邊，有動靜我第一個醒。」",
  chef: "「那廚房歸我管喔。」她拎著鍋子走進來，第一件事是把你的調味料重新排好。",
  engineer: "「我順便把你的暖氣修一下。」他抱著工具箱擠進來，一邊碎念一邊笑。",
};
function rvsPanel() {
  const s = own.story;
  overlay("隊友的房車・停在營地旁");
  el(.09, .2, .82, .04, `font:600 ${fs(.72)} sans-serif;color:#7a6a55;z-index:320`, `每個人住自己的房車。拜訪聊天、送禮，♥${BOND.invite} 顆心就能邀來同住。`);
  let k = 0;
  [0, 1, 2].forEach((c) => {
    if (!s.cards[c]) return;
    const id = PICK[c + 1], y = .25 + k * .205, hearts = Math.floor(s.bond[c] / 10), inv = (s.invited >> c) & 1, can = hearts >= BOND.invite;
    el(.09, y, .82, .19, `background:#fff8e6;border:2px solid ${inv ? "#5b9a5a" : "#c9a46a"};border-radius:12px;z-index:320`);
    el(.1, y + .03, .26, .26 * W / H * .75, `background:url(${ART.roadside}) ${(8 % 4) * 33.333}% ${Math.floor(8 / 4) * 50}%/400% 300% no-repeat;image-rendering:pixelated;z-index:321;filter:${inv ? "grayscale(.6) opacity(.5)" : RV_TINT[c]}`);
    el(.22, y + .02, .14, .12, `background:url(${ART[id]}) center bottom/contain no-repeat;z-index:322`);
    el(.38, y + .015, .5, .035, `font:900 ${fs(.95)} sans-serif;color:#3b2516;z-index:321`, `${CARDS[c].name}的房車`);
    el(.38, y + .052, .5, .03, `font:900 ${fs(.75)} sans-serif;color:#c0405a;z-index:321`, "♥".repeat(hearts) + "♡".repeat(10 - hearts));
    el(.38, y + .085, .5, .03, `font:700 ${fs(.65)} sans-serif;color:#7a6a55;z-index:321`, inv ? "已經住進你的房車" : can ? "可以邀請了！" : `再 ${BOND.invite - hearts} 顆心可以邀請`);
    button(.38, y + .12, .24, .055, "拜訪 ▸", () => { sub = "bond" + c; dirty = true; }, "main", 330, .8);
    if (!inv) button(.64, y + .12, .25, .055, can ? "🏠 邀請同住" : "🔒 邀請", () => {
      if (!can) { sfx("soft-error-buzz", .5); toast(`要 ♥${BOND.invite} 顆心（現在 ${hearts}）`); return; }
      s.invited |= 1 << c; sfx("magical-card-reveal-sparkle-chime", .8); haptic("heavy"); sub = ""; dirty = true;
      toast(`${CARDS[c].name}搬進來了！`); lastLine = MOVE_IN[id]; lastFor = c; sub = "bond" + c;
    }, can ? "hot" : "main", 330, .8);
    k++;
  });
}
// 房車上的小窗：手帳、背包、據點管理
function overlay(title) {
  el(0, 0, 1, 1, "background:rgba(10,8,6,.55);z-index:300");
  el(.05, .13, .9, .78, "background:#f1e2c2;border:4px solid #6b4423;border-radius:16px;box-shadow:0 8px 24px rgba(0,0,0,.6);z-index:310");
  el(.09, .145, .7, .05, `font:900 ${fs(1.15)} sans-serif;color:#4a2f1c;z-index:320`, title);
  button(.8, .145, .11, .05, "✕", () => { sub = ""; dirty = true; }, "main", 330, 1);
}
// 旅行手帳：一本皮面線圈本，一頁一則情報。點右半頁往後翻、左半頁往回翻（翻頁動畫每次重畫時播放）
let dPage = 0, dDir = 0, dDay = -1;
function diary() {
  const s = own.story;
  if (dDay !== s.day) { dDay = s.day; dPage = 0; dDir = 0; }
  const cards = [stationCard(s), ["", "#2c4a7a", "今日情報", "", "", true], ["?", "#7a6a55", "夾在頁間的散頁", s.day >= 4 ? "「這次，記得……」後半行被撕掉了。字跡很像你自己的。" : "字跡未乾，落款空白。筆跡很像你自己的。", "重生前"]], n = cards.length;
  dPage = Math.max(0, Math.min(n - 1, dPage));
  if(s.day>=DAYS.pages){if(dPage===0)s.bookSeen|=(s.region===1?8192:4096);if(dPage===2&&s.day>=4)s.bookSeen|=16384;}
  const turn = (d) => { const p = dPage + d; if (p < 0 || p >= n) return toast(p<0?"已經是第一頁了。":"已經翻到最後一頁了。"); dPage = p; dDir = d; sfx("soft-paper-page-turn", .7); haptic("soft"); dirty = true; };
  const SER = `"Noto Serif TC","Songti TC","PMingLiU",serif`;
  el(0, 0, 1, 1, "background:rgba(10,8,6,.6);z-index:300");
  // 皮面封面
  el(.03, .11, .82, .8, "z-index:305;border-radius:14px 18px 18px 14px;background:radial-gradient(ellipse at 30% 20%,#7a4a2a,#4a2a16 75%);box-shadow:0 14px 30px rgba(0,0,0,.65),inset 0 0 0 3px #2e190c,inset 0 0 0 7px #6b4423,inset 0 0 0 8px rgba(255,220,160,.25)");
  // 底下兩張紙（書的厚度）
  el(.085, .135, .735, .745, "z-index:306;background:#e6d3ab;border-radius:4px 10px 10px 4px;transform:translate(6px,5px)");
  el(.085, .135, .735, .745, "z-index:307;background:#efdfbc;border-radius:4px 10px 10px 4px;transform:translate(3px,2.5px)");
  // 這一頁
  const pg = el(.085, .135, .735, .745, `z-index:310;border-radius:4px 10px 10px 4px;background:linear-gradient(90deg,rgba(120,80,40,.22),transparent 7%),repeating-linear-gradient(transparent 0 ${px(H * .034 - 1)},rgba(110,140,170,.28) ${px(H * .034 - 1)} ${px(H * .034)}),#fbf1da;box-shadow:inset -10px 0 18px rgba(120,80,40,.12);transform-origin:0 50%;${dDir ? `animation:pgin .45s ease-out both;@keyframes pgin{from{transform:scaleX(.55);filter:brightness(.82)}to{transform:scaleX(1);filter:brightness(1)}}` : ""}`);
  // 線圈
  for (let k = 0; k < 9; k++) el(.062, .175 + k * .078, .055, .024, "z-index:332;pointer-events:none;border-radius:12px;border:3px solid #b9b2a4;border-left-color:#7d776c;border-bottom-color:#8d877b;background:transparent;box-shadow:1px 2px 2px rgba(0,0,0,.35)");
  // 紅色邊線
  el(.165, .135, .004, .745, "z-index:311;pointer-events:none;background:rgba(200,80,80,.45)");
  const [c, col, t, d, stampTx] = cards[dPage];
  el(.19, .155, .6, .04, `z-index:312;pointer-events:none;font:900 ${fs(1.05)} ${SER};color:#4a2f1c`, `旅行手帳・第 ${s.day} 日`);
  el(.19, .198, .6, .03, `z-index:312;pointer-events:none;font:600 ${fs(.66)} ${SER};color:#9a7e5c`, role()+'  ／  '+(dPage === 0 ? '日記' : cards[dPage][5] ? '今日情報' : '夾在頁間'));
  // 印章
  if (dPage && !cards[dPage][5]) el(.52, .245, .25, .07, `z-index:313;pointer-events:none;display:flex;align-items:center;justify-content:center;font:900 ${fs(1.05)} ${SER};color:${col};border:3px double ${col};border-radius:8px;transform:rotate(-9deg);opacity:.82;letter-spacing:2px;mix-blend-mode:multiply;${dDir ? "animation:stp .35s .35s ease-out both;@keyframes stp{from{transform:rotate(-9deg) scale(1.8);opacity:0}to{transform:rotate(-9deg) scale(1);opacity:.82}}" : ""}`, stampTx || `可信 ${c}`);
  if (cards[dPage][5]) intelPage(s, SER);
  else if (dPage === 0) {
    el(.19, .25, .5, .05, `z-index:312;pointer-events:none;font:900 ${fs(1.15)} ${SER};color:#3b2516`, t);
    el(.19, .305, .6, .5, `z-index:312;pointer-events:none;font:500 ${fs(.8)} ${SER};color:#5b4330;white-space:pre-line;line-height:${px(H * .034)}`, d);
  } else {
  el(.19, .34, .6, .12, `z-index:312;pointer-events:none;font:900 ${fs(1.45)} ${SER};color:#3b2516;line-height:1.35`, t);
  el(.19, .47, .6, .25, `z-index:312;pointer-events:none;font:500 ${fs(.98)} ${SER};color:#5b4330;white-space:pre-line;line-height:${px(H * .034)}`, d);
  }
  // 頁角捲起
  el(.74, .8, .08, .08 * W / H * 1.0, `z-index:314;pointer-events:none;background:linear-gradient(135deg,transparent 50%,#e2cc9e 50%,#c9ad7a);border-radius:0 0 10px 0;box-shadow:-2px -2px 4px rgba(0,0,0,.15);${dPage < n - 1 ? "animation:curl 1.4s ease-in-out infinite;@keyframes curl{50%{transform:scale(1.25);transform-origin:100% 100%}}" : "opacity:.5"}`);
  // 翻頁點擊區
  const lh = el(.085, .23, .37, .6, "z-index:320;&:active{background:linear-gradient(90deg,rgba(160,110,60,.12),transparent)}", undefined, true); btns.push([lh, () => turn(-1)]);
  const rh = el(.455, .23, .365, .6, "z-index:320;&:active{background:linear-gradient(270deg,rgba(160,110,60,.12),transparent)}", undefined, true); btns.push([rh, () => turn(1)]);
  // 頁碼點
  for (let k = 0; k < n; k++) el(.4525 - (n - 1) * .025 + k * .05 - .009, .842, .018, .018 * W / H, `z-index:321;pointer-events:none;border-radius:50%;background:${k === dPage ? "#8a5a32" : "rgba(138,90,50,.3)"}`);
  if (dPage < n - 1) el(.19, .805, .5, .03, `z-index:321;pointer-events:none;font:600 ${fs(.62)} ${SER};color:#a88a66`, "點右半頁翻下一頁 ▸");
  button(.72, .125, .11, .05, "✕", () => { if(!hearth)return returnFire();sub = ""; dirty = true; }, "main", 340, 1);
  if (!hearth && STEPS[s.step] === "camper") button(.12, .925, .66, .06, "出門，去狗店長的店 ▸", () => { sub = ""; go("dog"); }, "hot", 340, 1);
  if (!hearth && STEPS[s.step] === "morning") button(.12, .925, .66, .06, "開始今天 ▸", () => { sub = ""; s.read = true; go("dayhub"); }, "hot", 340, 1);
  dDir = 0;
}
// 今日情報＝筆記（創作者：像畫圖做筆記，每天做了什麼導致什麼結果；前世寫的跟現在哪裡不一樣，現在的直接覆蓋）
// 每條：[前世寫的, 這次的結果或 null]。這次改了：前世那行紅筆劃掉、底下深藍墨水寫新的；沒改：過了那天就打「＝ 跟前世一樣」；今天還沒發生：鉛筆寫著等
const NOTES = {
  1: (s) => [["沒救那隻狗，牠後來成了鬼魂店長", s.dog === 1 ? "把狗從紙箱抱出來 → 牠活著當店長" : null],
    ["傍晚三個人被咬，一個也沒救到", s.pick ? `血清給了${CARDS[s.pick - 1].name} → 活下來了` : null],
    ["巷口的小女孩一個人走掉了", s.helped ? "分了她餅乾 → 她說知道一條近路" : null],
    ["第一夜，防線被衝破", s.day>1?"第一晚平安睡過去了":null]],
  2: (s) => [["車尾什麼也沒綁，油一直不夠", s.caught || s.machine || s.zSt.some((n) => n) ? "活捉一隻綁上車尾 → 追著肉跑產油" : null],
    ["第二夜，防線破了一角", s.won >= 1 && s.day > 2 ? "第二夜守住了 → 牆還完整" : null]],
  3: (s) => [["超市被洗劫，雜貨店沒罐頭", null],
    ["16:00 又有人被咬，我遲到了", s.day >= 3 && s.cards.slice(0, 3).filter((n) => n).length >= 2 ? "準時趕到 → 房車多一個人" : null],
    ["疾跑者衝得比誰都快", s.won >= 2 && s.day > 3 ? "第三夜擋下疾跑者" : null]],
  4: (s) => [["跳躍者翻過了防線", s.won >= 3 && s.day > 4 ? "第四夜沒讓牠們跳進來" : null],
    ["雨前沒囤夠東西", s.day > 4 && s.items[6] + s.items[7] >= 4 ? "雨前囤了罐頭和水" : null]],
  5: (s) => [["雨後雜貨店找不到繃帶", null],
    ["最後一個人沒救到，房車空一個位子", s.cards[0] && s.cards[1] && s.cards[2] ? "三個人都救回來 → 房車坐滿了" : null],
    ["第五夜之後，就再也沒有字了", s.day > 5 || storyDone(s) ? "熬過第五夜 → 手帳往下寫" : null]],
};
function intelPage(s, SER) {
  const ink = "#1f3a6b", pencil = "#a08e72", red = "#b8432c", LH = .029, END = .8;
  let y = .245;
  const line = (x, text, css) => { el(x, y, .79 - x, LH, `z-index:312;pointer-events:none;font:${css} ${SER};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:${px(H * LH)}`, text); y += LH; };
  const top = Math.min(5, s.day);
  if (s.day > 5) { line(.19, `第 ${s.day} 日・前世沒寫到這裡`, `900 ${fs(.72)}`); el(.2, y, .58, LH, `z-index:312;pointer-events:none;font:italic 600 ${fs(.6)} ${SER};color:${ink}`, "接下來的每一頁，都是我自己寫的。"); y += LH * 1.6; }
  for (let d = top; d >= 1; d--) {
    const rows = NOTES[d](s), today = d === s.day;
    if (y + LH * 2 > END) { line(.19, "⋯ 更早的筆記寫不下了", `italic 600 ${fs(.58)}`); break; }
    el(.19, y + .002, .6, LH, `z-index:312;pointer-events:none;font:900 ${fs(.74)} ${SER};color:${today ? ink : "#5b4330"};border-bottom:1.5px solid ${today ? "rgba(31,58,107,.35)" : "rgba(91,67,48,.2)"}`, today ? `✒ 第 ${d} 日・今天` : `第 ${d} 日`);
    y += LH + .004;
    for (const [past, now] of rows) {
      if (y + LH > END) break;
      if (now) {
        // 前世那行紅筆劃掉，底下寫這次的
        el(.2, y, .58, LH, `z-index:312;pointer-events:none;font:500 ${fs(.56)} ${SER};color:${pencil};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:${px(H * LH)};text-decoration:line-through;text-decoration-color:${red};text-decoration-thickness:2px`, `前世：${past}`);
        y += LH * .85;
        if (y + LH > END) break;
        line(.2, `↳ ${now}`, `800 ${fs(.62)}`); els[els.length - 1].style += `;color:${ink}`;
      } else if (today) {
        line(.2, `前世：${past}　…這次呢？`, `italic 500 ${fs(.58)}`); els[els.length - 1].style += `;color:${pencil}`;
      } else {
        line(.2, `前世：${past}　＝ 跟前世一樣`, `500 ${fs(.58)}`); els[els.length - 1].style += `;color:#7a6a55`;
      }
    }
    y += .008;
  }
}
function bag() {
  const s = own.story; overlay("背包");
  el(.09,.731,.78,.05,ink+`z-index:322;pointer-events:none;border-radius:9px;background:#593643;color:#ffe6ac;font-size:${fs(.735)};`,`✦ 收藏分 ${s.souvenir}　・　武器零件 ${s.upg[2]}　・　今日 +${s.starsToday} 分`);
  let k = 0;
  for (let i = 0; i < 13; i++) if (s.items[i] > 0) {
    const x = .1 + (k % 4) * .205, y = .209 + Math.floor(k / 4) * .13;
    el(x, y, .19, .125, "background:#fff8e6;border:2px solid #c9a46a;border-radius:10px;z-index:320");
    el(x + .035, y + .008, .12, .12 * W / H, `background:url(${ART.items}) ${(i % 4) * 33.333}% ${Math.floor(i / 4) * 33.333}%/400% 400% no-repeat;z-index:321`);
    el(x, y + .085, .19, .035, `font:700 ${fs(.72)} sans-serif;color:#4a2f1c;text-align:center;z-index:321`, `${ITEMS[i]} ×${s.items[i]}`);
    k++;
  }
  button(.09, .79, .4, .06, (s.played & 16) ? "🗄 今天整理過了" : "🗄 整理物資櫃", () => startMini("cab"), (s.played & 16) ? "main" : "hot", 330, .78);
  button(.51, .79, .4, .06, `💉 急救針（急救包 ${s.items[9]}）`, () => startMini("jab"), s.items[9] ? "hot" : "main", 330, .72);
}
function cardFace(i, x, y, w, h, sel, fn) {
  const c = CARDS[i], rare = c.rarity === "特別" ? "#c08a1e" : c.rarity === "稀有" ? "#4f7fae" : c.rarity === "主線" ? "#b8432c" : "#7a6a55";
  const b = el(x, y, w, h, `background:#fff8e6;border:3px solid ${sel ? "#e8902c" : rare};border-radius:10px;z-index:320;${sel ? "box-shadow:0 0 0 3px #ffd27a;" : ""}&:active{filter:brightness(1.1)}`, undefined, !!fn);
  if (fn) btns.push([b, fn]);
  if (ART[c.id]) el(x + .01, y + .005, w - .02, h * .62, `background:url(${ART[c.id]}) center top/contain no-repeat;z-index:321;pointer-events:none`);
  else el(x, y + .01, w, h * .55, `display:flex;align-items:center;justify-content:center;font:900 ${fs(2.2)} sans-serif;color:${rare};z-index:321;pointer-events:none`, c.symbol);
  el(x, y + h * .64, w, h * .18, `font:900 ${fs(.82)} sans-serif;color:#3b2516;text-align:center;z-index:321;pointer-events:none`, `${c.name}${own.story.cards[i] > 1 ? " Lv" + own.story.cards[i] : ""}`);
  el(x, y + h * .8, w, h * .18, `font:700 ${fs(.62)} sans-serif;color:${rare};text-align:center;z-index:321;pointer-events:none`, `${c.rarity}・${c.role}`);
}
function supplies() {
  const s = own.story; overlay('防線 · 三路編隊');
  el(.05,.766,.9,.207,'background:#f1e2c2;border:4px solid #6b4423;border-top:0;border-radius:0 0 16px 16px;z-index:311;pointer-events:none');
  if(s.day>=DAYS.recruit){
  el(.09, .2, .82, .04, `font:700 ${fs(.82)} sans-serif;color:#5b4330;z-index:320`, `招募券 ${s.tickets}　木材 ${s.items[0]}　防線 Lv${s.wall}　耐久 ${NIGHT.base+s.wall*3}`);
  button(.09, .245, .4, .055, s.tickets > 0 ? "招募 · 抽卡" : "沒有招募券", () => {
    if (s.tickets === 0) return toast("招募需要 1 張招募券，目前沒有存券。");
    let total = 0; for (const c of CARDS) if (c.weight) total += c.weight;
    let r = Math.random() * total, got = 3; for (let i = 0; i < CARDS.length; i++) { if (!CARDS[i].weight) continue; r -= CARDS[i].weight; if (r <= 0) { got = i; break; } }
    s.tickets -= 1; if (s.cards[got] > 0) { s.shards[got] += 1; toast(`${CARDS[got].name} 重複，轉為碎片（${s.shards[got]}）`); } else s.cards[got] = 1;
    reveal = got; sfx("magical-card-reveal-sparkle-chime", .8); haptic("soft"); dirty = true;
  }, s.tickets > 0 ? "hot" : "main", 330, .9);
  const count=CARDS.filter((_,i)=>s.cards[i]).length;
  pageCards=Math.min(pageCards,Math.max(0,Math.ceil(count/4)-1));
  if(count>4)button(.52,.245,.34,.055,`換頁 ${pageCards+1} / ${Math.ceil(count/4)}`,()=>{pageCards=(pageCards+1)%Math.ceil(count/4);dirty=true;},'main',330,.77);
  else el(.52, .25, .4, .05, `font:500 ${fs(.65)} sans-serif;color:#7a6a55;z-index:320;line-height:1.3`, "普通 70%・稀有 25%・特別 5%\n重複隊員轉成碎片");
  } else {
    const count=CARDS.filter((_,i)=>s.cards[i]).length;
    pageCards=Math.max(0,Math.min(pageCards,Math.ceil(count/4)-1));
    el(.09,.212,.76,.06,`font:800 ${fs(.8)} sans-serif;color:#674430;z-index:320`,`木材 ${s.items[0]}　・　防線 Lv${s.wall}　耐久 ${NIGHT.base+s.wall*3}　・　${count} 人`);
    button(.09,.255,.397,.045,'🔒 招募 · 第 '+DAYS.recruit+' 日',()=>dayHint('招募抽卡',DAYS.recruit),'main',330,.72);
    if(count>4)button(.55,.255,.33,.05,`換頁 ${pageCards+1} / ${Math.ceil(count/4)}`,()=>{pageCards=(pageCards+1)%Math.ceil(count/4);dirty=true;},'main',330,.75);
  }
  el(.09, .31, .82, .035, `font:800 ${fs(.82)} sans-serif;color:#4a2f1c;z-index:320`, "隊員（點一張，再點下方的路）");
  let k = 0;
  for (let i = 0; i < CARDS.length; i++) if (s.cards[i] > 0) { if(Math.floor(k/4)===pageCards)cardFace(i, .09 + (k%4) * .21, .35, .19, .17, selCard === i, () => { selCard = selCard === i ? -1 : i; dirty = true; }); k++; }
  el(.09, .535, .82, .035, `font:800 ${fs(.82)} sans-serif;color:#4a2f1c;z-index:320`, s.guardGift?`✦ ${giftName[s.guardGift]}　・　${giftNote[s.guardGift]}`:'今晚三路防線（各有一座免費弩塔）');
  ["左路", "中路", "右路"].forEach((nm, l) => {
    const x = .09 + l * .28, c = s.lanes[l] - 1;
    const b = el(x, .575, .26, .16, `background:#e7d3a8;border:3px dashed #8a6a3a;border-radius:10px;z-index:320`, undefined, true);
    btns.push([b, () => { if (selCard >= 0) { for (let j = 0; j < 3; j++) if (s.lanes[j] === selCard + 1) s.lanes[j] = 0; s.lanes[l] = selCard + 1; selCard = -1; sfx("wooden-block-place-click", .6); } else if(c<0)return toast("先選一張隊員卡，再點要守的路。");else s.lanes[l] = 0; dirty = true; }]);
    el(x, .58, .26, .03, `font:800 ${fs(.72)} sans-serif;color:#6b4423;text-align:center;z-index:321;pointer-events:none`, nm);
    el(x + .06, .605, .14, .07, `background:url(${ART.crossbow}) center/contain no-repeat;z-index:321;pointer-events:none`);
    el(x, .68, .26, .05, `font:800 ${fs(.72)} sans-serif;color:${c >= 0 ? "#b8432c" : "#8a7a60"};text-align:center;z-index:321;pointer-events:none;white-space:pre-line;line-height:1.2`, c >= 0 ? `${CARDS[c].symbol} ${CARDS[c].name}\n${(CARDS[c].skill || CARDS[c].role).split("：").pop()}` : "空位");
  });
  if (selCard >= 0 && s.cards[selCard] > 0) {
    const lv = s.cards[selCard], useShards = s.shards[selCard] >= 2, cost = lv * 25;
    button(.09, .743, .378, .047, lv >= 5 ? `${CARDS[selCard].name} 已滿級` : `升 Lv${lv + 1} · ${useShards ? "2 碎片" : cost + " 金幣"}`, () => {
      if (lv >= 5) return toast("隊員已滿級，不會再消耗碎片或金幣。"); if (useShards) s.shards[selCard] -= 2; else if (s.gold >= cost) s.gold -= cost; else { toast("金幣不夠"); return; }
      s.cards[selCard] = lv + 1; sfx("magical-card-reveal-sparkle-chime", .6); toast(`${CARDS[selCard].name} 升到 Lv${lv + 1}`); dirty = true;
    }, "main", 330, .72);
  }
  button(.489, .743, .375, .047, s.wall >= 3 ? "防線已滿級" : `加固防線 · 木材 6`, () => {
    if (s.wall >= 3) return toast("防線耐久已達上限。"); if (s.items[0] < 6) { toast(`木材不夠（${s.items[0]}/6）`); return; }
    s.items[0] -= 6; s.wall += 1; sfx("hammering-wooden-planks", .7); toast(`防線 +3，現在 ${NIGHT.base + 3 * s.wall}`); dirty = true;
  }, "main", 330, .72);
  wallBrief(s);
  if (reveal >= 0) {
    el(0, 0, 1, 1, "background:rgba(20,10,0,.75);z-index:600;max-width:none",undefined,true);
    el(.15, .17, .7, .06, `font:900 ${fs(1.3)} sans-serif;color:#ffd27a;text-align:center;z-index:601;text-shadow:0 0 12px #c86a1c`, "招募成功！");
    const b = el(.25, .25, .5, .4, "z-index:601;animation:pop .5s ease-out;@keyframes pop{0%{transform:scale(.2) rotate(-20deg);opacity:0}100%{transform:scale(1);opacity:1}}");
    cardFace(reveal, .27, .26, .46, .38, false, null);
    for (const e of els.slice(-4)) e.style = e.style.replace("z-index:32", "z-index:60");
    el(.1, .66, .8, .05, `font:700 ${fs(.9)} sans-serif;color:#f6ead2;text-align:center;z-index:602`, CARDS[reveal].rarity + "・" + CARDS[reveal].role + "・戰力 " + CARDS[reveal].power);
    button(.3, .73, .4, .065, "收下", () => { reveal = -1; dirty = true; }, "hot", 610, 1);
  }
}

// ---------- 各段落 ----------
const LINES = {
  alley: "實驗室的燈剛熄。巷口，一隻狗被感染者追得縮進紙箱，朝你發抖。你只來得及做一個選擇。",
  bitten: "你還是被咬了。倒數 3……2……1……視線變灰，一切轉黑。",
  waking: "……窗外還是那個早晨。口袋裡多了一本破舊手帳，頁角的筆跡很像你自己。",
  shop: "架上只剩一支血清。你一眼認出它：「這支，真的有用。」",
  dossier: "第 1 日傍晚，有三個人會被咬。血清只有一支，先救下誰？其餘隊友仍有後續救援機會。",
  girl: "小女孩抱著自製的小背包：「我……在找我姐姐。」她不是戰鬥隊員，只是需要幫忙的孩子。",
  dog_living: "「汪！我是店長！」牠叼來你的工作證。你望著牠：「奇怪，我們以前……見過嗎？」",
  dog_ghost: "「……你醒了。這裡是商城，別亂摸。」牠忽然低聲說：「你以前也沒救我——算了，當我沒說。」",
  girl_other: "她點點頭，一個人走進巷子。你記住了她的樣子。",
  girl_helped: "她把餅乾分你一半，小聲說：「謝謝。」她似乎知道一條近路。",
  girl_chef: "你繞了遠路，路邊找到一袋零錢（已收下 30 金幣）。她還在找姐姐。",
  rescued_police: "「是你啊！這下欠你一頓飯了。」他又低聲補了一句：「……這次你來得比較快。」",
  rescued_chef: "「……我妹妹呢？」她醒來後，第一眼仍在找人。",
  rescued_engineer: "「我弟呢？」他勉強撐起身體，指向角落那些孩子塗鴉般的圖紙。",
  reunion_false: "廚師仍四處找妹妹。妹妹的故事還沒有結束，之後仍有重逢與修補信任的機會。",
  reunion_true: "「姐姐！！」小女孩撲了上去。兩個人抱在一起，你終於鬆了一口氣。",
  night_police: "「今晚還算安靜。……下次換我守最前面。」",
  night_chef: "「明天我煮點熱的。……妹妹她，也會餓吧。」",
  night_engineer: "「弩塔的扳機有點鬆，我明天修。……我弟最愛看這種機關。」",
  outcome: "手帳上「第一夜，防線被衝破」那行，你拿筆劃掉，在旁邊寫下：守住了。",
};
const PICK = ["", "police", "chef", "engineer"];
// 車尾喪屍 8 格跑步（art.js zrun8）：格子之外再加身體前傾、每步一顛、肩膀左右晃，跑起來不會一格一格跳（創作者：動畫要精緻）
// 拉遠的車尾喪屍：側面（勞工圖第一列，同一個格子衫喪屍）翻成面朝右上的車子，肉就在牠臉前（創作者：跑的方向不對）
function zworkAt(b, x, y, h, f, ph, extra = "") { const w = h * H / W, bob = -Math.abs(Math.sin(ph)) * 3, lean = 4 + Math.sin(ph * 2) * 1.5, sq = 1 + Math.abs(Math.cos(ph)) * .025;
  move(b, x - w / 2, y - h, w, h, `background:url(${ART.zwork8}) ${(f * 100 / 7).toFixed(3)}% 0%/800% 400% no-repeat;pointer-events:none;image-rendering:pixelated;transform-origin:50% 100%;transform:scaleX(-1) translateY(${bob.toFixed(1)}px) rotate(${(-lean).toFixed(2)}deg) scale(${(2 - sq).toFixed(3)},${sq.toFixed(3)});${extra}`); }
function zisoAt(b, x, y, h, f, ph, extra = "") { const w = h * .5 * H / W, bob = -Math.abs(Math.sin(ph)) * 3, sq = 1 + Math.abs(Math.cos(ph)) * .025; // 斜背影朝車頭跑
  move(b, x - w / 2, y - h, w, h, `background:url(${ART.zrunIso}) ${(f * 100 / 7).toFixed(3)}% 0%/800% 100% no-repeat;pointer-events:none;image-rendering:pixelated;transform-origin:50% 100%;transform:translateY(${bob.toFixed(1)}px) rotate(${(3 + Math.sin(ph * 2) * 1.5).toFixed(2)}deg) scale(${(2 - sq).toFixed(3)},${sq.toFixed(3)});${extra}`); }
function zrun8At(b, x, y, h, row, f, ph, extra = "") { const w = h * .5 * H / W, bob = -Math.abs(Math.sin(ph)) * 3, lean = Math.sin(ph * 2) * 1.5 + (row ? 0 : 3), sq = 1 + Math.abs(Math.cos(ph)) * .025;
  move(b, x - w / 2, y - h, w, h, `background:url(${ART.zrun8}) ${(f * 100 / 7).toFixed(3)}% ${row * 100}%/800% 200% no-repeat;pointer-events:none;image-rendering:pixelated;transform-origin:50% 100%;transform:translateY(${bob.toFixed(1)}px) rotate(${lean.toFixed(2)}deg) scale(${(2 - sq).toFixed(3)},${sq.toFixed(3)});${extra}`); }
function zrun2At(b, x, y, h, row, f, extra = "") { const w = h * H / W; move(b, x - w / 2, y - h, w, h, `background:url(${ART.zrun2}) ${f * 33.333}% ${row * 100}%/400% 200% no-repeat;pointer-events:none;${extra}`); } // 格子 512 方形，腳在格底
function zrunAt(b, x, y, h, f, extra = "") { const w = h * .744 * H / W; move(b, x - w / 2, y - h, w, h, `background:url(${ART.zrun}) ${f * 33.333}% 0%/400% 100% no-repeat;pointer-events:none;${extra}`); }
function zombieAt(b, x, y, h, f, extra = "") { const w = h * .744 * H / W; move(b, x - w / 2, y - h, w, h, `background:url(${ART.zombie}) ${f * 33.333}% 0%/400% 100% no-repeat;image-rendering:pixelated;pointer-events:none;${extra}`); }

function rescueDue(s) { if (s.day !== 3 && s.day !== 5) return 0; const missing = [1, 2, 3].filter((c) => !s.cards[c - 1]); if (missing.length === 0 || missing.length < (s.day === 3 ? 2 : 1)) return 0; return missing[0]; }
const mainName = (s) => CARDS[s.pick - 1].name;
// 一站一章（創作者：主線劇情走完、這個地方搜刮完，不論結果如何都要到下一張地圖）。進度寫在旅行手帳第一頁
// 每張地圖自己的地點名字、搜刮點與區域地圖（創作者：每站有自己的主線和搜刮）。PLACES／SITES 依 story.region 換上這站的
const BASE_P = PLACES.map((p) => ({ ...p })), BASE_S = SITES.map((x) => ({ ...x })), MAP0 = ART.map;
const REGION_OVER = {
  1: { map: ART.mapGrass,
    places: { 0: { desc: "草原上的空地，風把車篷吹得鼓鼓的。" }, 1: { name: "草原農莊", purpose: "老農・推磨・市集", desc: "石磨轉個不停，老農坐在磨坊邊抽菸。" }, 2: { name: "農莊麥田", desc: "麥子高到腰，田邊種著蘿蔔。" }, 4: { name: "草原公路", desc: "筆直的公路穿過麥浪，感染者在路肩晃。" },
      5: { name: "紅穀倉", purpose: "木材・布料", desc: "褪色的紅穀倉，門口堆著乾草。" }, 6: { name: "路邊加油站", purpose: "燃油・金屬", desc: "只剩一支油槍的加油站，招牌褪成白色。" }, 7: { name: "風車屋", purpose: "食物・種子", desc: "破掉的風車葉還在慢慢轉。" } },
    sites: { 2: { name: "紅穀倉", art: "siteBarn", text: "乾草堆後面蓋著帆布的舊拖拉機，木箱和麻袋都還沒人翻過。" }, 0: { name: "路邊加油站", art: "siteGas", text: "油槍還滴得出幾滴，櫃台後面堆著機油罐。", sure: [[1, 2, 4], [7, 1, 2]], drops: [[12, .55, 1, 1], [6, .5, 1, 2], [8, .25, 1, 1]] }, 1: { name: "風車屋", art: "siteMill", text: "門口推車上還有半袋麵粉，閣樓上掛著一串串種子。", sure: [[6, 1, 3], [3, 2, 4]], drops: [[4, .6, 1, 2], [7, .6, 1, 2], [2, .4, 1, 2]] } } },
};
let regionNow = -1;
function applyRegion(s) {
  if (regionNow === s.region) return; regionNow = s.region;
  const o = REGION_OVER[s.region] || {};
  PLACES.forEach((p, i) => Object.assign(p, BASE_P[i], (o.places || {})[i] || {}));
  SITES.forEach((x, i) => Object.assign(x, BASE_S[i], (o.sites || {})[i] || {}));
  ART.map = o.map || MAP0; dirty = true;
}
// 草原主線：老農用喪屍推石磨。帶一隻活捉的感染者給他看 → 學會綁喪屍工作（營地四台機器解鎖）。chap 位元：2 見過老農、4 學會了
let farmerSeen = -1;
function farmerQuest(s, p, back) {
  if(!(s.chap&2))s.bookSeen|=1024;else if(s.caught||s.machine)s.bookSeen|=2048;
  const has = s.caught || s.machine > 0, open = () => { farmerSeen = s.day * 16 + s.here; dirty = true; };
  crop(p, "filter:saturate(1.05)"); el(0, 0, 1, 1, "background:linear-gradient(rgba(0,0,0,0) 40%, rgba(20,12,6,.6));z-index:1;pointer-events:none"); hud("主線：草原農莊的石磨");
  if (!(s.chap & 2)) return dialog("老農", null, "磨坊邊，一隻被鐵鍊拴住的感染者推著石磨繞圈，眼睛一直盯著吊在前面的肉。\n老農吐了口菸：「別怕，牠只追肉。……想學？帶一隻活的來，我教你綁。」", [["我去抓一隻", () => { s.chap |= 2; sfx("soft-paper-page-turn", .5); toast("主線：去草原公路活捉一隻感染者，帶回農莊"); back(); }], ["先看看市集", () => { s.chap |= 2; open(); }]]);
  if (has) return dialog("老農", null, "老農繞著你帶來的那隻走了一圈：「瘦是瘦了點，腿還有力。」\n他教你怎麼打繩結、肉要吊多高、多久要換一塊。", [["🪢 學綁法", () => {
    if (s.caught) s.caught = 0; else s.machine = 0;
    s.chap |= 4; s.zUnlock = true; s.gold += 30; sfx("chain-rattle-metal-clank", .8); haptic("heavy");
    toast("學會了！營地四台機器都能綁感染者工作・🪙 +30"); open(); }], ["◂ 回地圖", back]]);
  return dialog("老農", null, "「空手來的？」老農指指公路：「活的。打倒最後一隻時別下死手。」", [["去抓", back], ["先看看市集", open]]);
}
// 偵錯用：出發時自己選下一站（創作者：這是偵錯用的，遊玩時不需要）
let migPick = false;
function migChooser(s) {
  const opts = REGIONS.map((r, i) => i).filter((i) => i !== s.region);
  if (opts.length <= 1) { migGoTo(s, opts[0] ?? 0); return; }
  migPick = true; dirty = true;
}
function migPickUI(s) {
  el(0, 0, 1, 1, "background:rgba(10,8,6,.6);z-index:395");
  el(.08, .22, .84, .06, `display:flex;align-items:center;justify-content:center;font:900 ${fs(1.1)} sans-serif;color:#ffd99a;z-index:396;text-shadow:0 2px 4px #000`, "下一站，開去哪裡？");
  REGIONS.forEach((r, i) => { if (i === s.region) return; const k = REGIONS.slice(0, i).filter((x, j) => j !== s.region).length;
    button(.1, .3 + k * .1, .8, .085, `🚐 ${r.name}\n${r.sub}`, () => { migPick = false; migGoTo(s, i); }, "main", 420, .78); });
  button(.3, .3 + (REGIONS.length - 1) * .1 + .02, .4, .055, "再想想", () => { migPick = false; dirty = true; }, "ghost", 420, .8);
}
const SWEEP = [5, 6, 7]; // 要搜刮的地點：林間補給點、廢棄雜貨店、公路廢車（PLACES 序號）
const nextRegion = (s) => (s.region + 1) % REGIONS.length;
const storyDone = (s) => s.region === 0 ? ((s.chap & 1) !== 0 || (s.day >= 5 && ["evening","outcome","chapter2end"].includes(STEPS[s.step]))) : s.region === 1 ? (s.chap & 4) !== 0 : true; // 草原：學會老農的綁法
const sweptN = (s) => SWEEP.filter((i) => (s.swept >> i) & 1).length;
const migReady = (s) => storyDone(s) && sweptN(s) >= SWEEP.length;
function stationReady(s) { return migReady(s); }
// 上路：隔天一早出發（換日、清當天的進度），再播車隊動畫
function migGo(s) { migGoTo(s, nextRegion(s)); } // 正常遊玩直接開往下一站；選站只在偵錯（創作者：選站是偵錯用的）
function migGoTo(s, to) { newMorning(s,true); migStart(to); }
// 營火邊有人開口說該走了（創作者：要沉浸式，不要「做完就走」）。再待一天：今晚不再問
let moveAskedDay = -1;
const MOVE_ASK = {
  police: "「公路那頭的動靜，一晚比一晚近。」他把警帽壓低。「這裡守得住，但守不久。明天一早，我們往前開吧。」",
  chef: "「罐頭剩最後幾個了，菜園也挖得差不多。」她攪著鍋子，沒抬頭。「……明天上路好不好？我想看看下一個地方長什麼菜。」",
  engineer: "「引擎我調好了，油也抽滿。」他把扳手插回腰間。「這裡能拆的都拆了。明天出發？」",
  dog: "小狗店長叼著你的鞋子走到門口，放下，回頭看你，又看看公路。",
};
function moveAsk(s) {
  if (!migReady(s) || moveAskedDay === s.day || sub) return;
  const c = [s.pick - 1, 0, 1, 2].find((k) => k >= 0 && s.cards[k]), id = c === undefined ? "dog" : PICK[c + 1];
  el(0, 0, 1, 1, "background:radial-gradient(ellipse at 50% 70%, rgba(255,170,80,.25), rgba(10,8,20,.55));z-index:390;pointer-events:none");
  dialog(c === undefined ? "小狗店長" : CARDS[c].name, c === undefined ? "dog" : id, MOVE_ASK[id], [["明天一早出發", () => { sub=""; moveAskedDay = s.day; logBook(true); }], ["再待一天", () => { sub="";moveAskedDay = s.day; logBook(); }]]);
}
// 本站日記（創作者：要沉浸式，不要清單感、不要「做完就走」）：主角用自己的話寫這一站，去過的地方是回憶，沒去過的是聽來的傳聞
const SWEEP_MEM = {
  5: ["林子深處那間小木屋，門口的原木還留著新的斧痕。我們搬了一車木頭回來，屋裡的茶杯還擺在桌上，像主人剛出門。", "聽說林子深處有間小木屋，煙囪很久沒冒煙了。不知道還有沒有人。"],
  6: ["雜貨店的遮雨棚塌了一半。貨架後面還藏著幾個罐頭，收銀機裡塞著一張小孩的畫。", "村口那間雜貨店的門半掩著，誰也說不準裡面還剩什麼。"],
  7: ["公路邊那排廢車，油箱一台一台抽乾了。後座有只玩具熊，我沒拿，讓它繼續看著路。", "南邊公路停著一排廢車，風吹過的時候，車門會自己吱呀響。"],
};
const SWEEP_MEM1 = {
  5: ["紅穀倉的乾草堆後面，蓋著一台帆布下的舊拖拉機。我們搬走了木箱，留下一個褪色的稻草人。", "聽說草原北邊有座紅穀倉，門一直開著，風吹進去會發出口哨聲。"],
  6: ["加油站的油槍還滴得出油。牆上的日曆停在出事那一天，有人在上面畫了個圈。", "公路邊那間加油站，招牌已經褪成白色了。不知道地下油槽還剩多少。"],
  7: ["風車屋閣樓掛著一串串種子。風車葉轉一圈，就有一隻麻雀飛出來。", "南邊山坡有間風車屋，聽說磨坊主人很早就走了，風車還在轉。"],
};
function stationCard(s) {
  const r = REGIONS[s.region].name, crew = [0, 1, 2].filter((c) => s.cards[c]).map((c) => CARDS[c].name);
  const story = s.region === 0 ? (storyDone(s) ? "五個夜晚都熬過來了。手帳最後一頁被撕掉，只剩半行：「這次，記得……」" : s.day >= 4 ? "外面的東西一晚比一晚多。手帳說，要撐到第五個夜晚。" : "房車停在林邊，營火燒得劈啪響。我還在想，那支血清為什麼是我的筆跡寫的。")
    : s.region === 1 ? ((s.chap & 4) ? "老農教會了我綁法。現在那些感染者不只是威脅，也是力氣。石磨轉一圈，我就想起車尾那一隻。" : (s.chap & 2) ? "農莊的老農用感染者推石磨。他說，帶一隻活的去，他就教我。" : "草原的風很大，吹得車篷一直響。聽說農莊那邊有座石磨，日夜都在轉。") : "這裡安靜得讓人不習慣。";
  const places = SWEEP.map((i) => (s.region === 1 ? SWEEP_MEM1 : SWEEP_MEM)[i][(s.swept >> i) & 1 ? 0 : 1]).join("\n");
  const end = migReady(s) ? `\n${r}能給的，大概都給我們了。${crew.length ? crew[0] + "這兩天常盯著公路的盡頭看。" : ""}` : "";
  return ["", "#8a5a32", `${r}・第 ${s.day} 天`, `${story}\n${places}${end}`, "日記"];
}
const DIARY = {
  1: () => [["高", "#b8432c", "入夜有感染者接近", "守備所需物資與編隊可在據點管理整理。"], ["中", "#b8862c", "雜貨店仍可能找到補給", "出征前查看剩餘額度與體力。"], ["低", "#5b7a4a", "狗店長的店還開著", "頁角的筆跡很像你自己：「去拿那支血清。」"]],
  2: () => [["高", "#b8432c", "今晚仍需留意防線", "數量比昨晚多。木材可以加固防線。"], ["中", "#b8862c", "車尾的吊肉桿裝好了", "活捉一隻感染者綁在車尾，牠追著肉跑就能幫你產汽油。"], ["低", "#5b7a4a", "第 3 日・超市被洗劫", "明天雜貨店的罐頭會被搬空。另一個人也會出事。"]],
  3: () => [["高", "#b8432c", "今晚出現疾跑者", "黃色的感染者，跑得比別人快。"], ["中", "#b8862c", "第 3 日・超市被洗劫", "罐頭價格 ×3，雜貨店今天找不到罐頭。"], ["低", "#5b7a4a", "16:00 又有人會被咬", "狗店長替你留了血清。這次別遲到。"]],
  4: () => [["高", "#b8432c", "今晚出現跳躍者", "紫色的感染者會一口氣跳過一段路。"], ["中", "#b8862c", "雜貨店仍可能找到補給", "明天下雨，今天能囤就囤。"], ["低", "#5b7a4a", "前世寫的正在改變", "被劃掉的字越來越多。"]],
  5: () => [["高", "#b8432c", "今晚出現沼氣者", "綠色的感染者，打在防線上特別痛。"], ["中", "#b8862c", "雨後藥局缺貨", "繃帶價格 ×3，雜貨店今天找不到繃帶。"], ["低", "#5b7a4a", "16:00 最後一個人", "三個人都救回來，房車就滿了。"]],
};
const EVENINGS = {
  2: (s) => [[mainName(s), PICK[s.pick], ({ police: "「今天巡了一圈，鄰居家的狗屋還在。……你家這隻也不錯。」", chef: "「我煮了蘿蔔湯。妹妹以前最討厭蘿蔔。」", engineer: "「我把弩塔的扳機修好了。弟弟以前總愛搶我的扳手。」" })[PICK[s.pick]]], [s.dog === 2 ? "鬼狗店長" : "小狗店長", s.dog === 2 ? "ghostdog" : "dog", s.dog === 2 ? "鬼狗飄在窗邊發呆，月光穿過牠的身體。「……明天，超市會被搬空。我只是隨便說說。」" : "小狗店長把一根骨頭推到你腳邊，趴在門口守著。牠望向超市的方向，低低吠了一聲。"], ["手帳", null, "手帳又多了一行字：「第三天，有人在等你。」"]],
  3: (s) => [["隊員", null, "新來的隊員坐在角落，盯著房車的燈看了很久。「……這裡，好像以前也來過。」"], [mainName(s), PICK[s.pick], "「多一個人，多一雙手。不過湯要煮兩鍋了。」"], ["手帳", null, "手帳的字跡寫著：「雨會下到第五天。」"]],
  4: (s) => [["小女孩", "girl", s.cards[1] ? (s.helped ? "小女孩幫廚師洗碗，一邊哼歌。「姐姐說，下雨天要早點睡。」" : "小女孩一直在擦地板。你叫她休息，她愣了很久，小聲說：「我……我想休息。」") : "你又夢到那個抱著背包的小女孩。她還在找姐姐。"], [mainName(s), PICK[s.pick], "「外面有東西在跳。……今晚大家輪流睡吧。」"], ["手帳", null, "你翻開手帳，前世寫的又被劃掉一行。旁邊是你今天的字。"]],
  5: (s) => [["旁白", null, "三個人第一次坐在同一張桌子吃飯。警察搶最後一塊餅乾，廚師敲了他的手，工程師笑出聲。"], [s.dog === 2 ? "鬼狗店長" : "小狗店長", s.dog === 2 ? "ghostdog" : "dog", s.dog === 2 ? "「……熱鬧死了。」牠嘴上這麼說，卻沒有飄走。" : "小狗店長在三個人腳邊轉圈，最後趴在你的鞋子上睡著了。"], ["手帳", null, "你想翻到下一頁。最後一頁被撕掉了，只剩半行：「這次，記得……」"]],
};
const SCENE = {
  alley() { // 抵達的那一刻：喪屍從巷底晃過來，小狗在紙箱裡發抖
    const back = bg(ART.alley);
    const glow = el(.1, .1, .35, .25, "background:radial-gradient(circle, rgba(255,170,70,.55), transparent 70%);z-index:2;pointer-events:none");
    const dog = el(.7, .58, .2, .12, `background:url(${ART.dog}) center bottom/contain no-repeat;z-index:3`);
    const box = el(.72, .63, .28, .14, "z-index:4;background:linear-gradient(transparent 30%, rgba(120,85,50,.0))");
    const zs = [0, 1, 2].map(() => el(0, 0, .1, .1, "z-index:5"));
    const shade = el(0, 0, 1, 1, "z-index:6;pointer-events:none");
    let asked = false, groaned = false;
    upd = (dt) => {
      const t = now - t0;
      glow.style = pos(.08, .1, .38, .26) + `background:radial-gradient(circle, rgba(255,170,70,${Math.random() < .08 ? .1 : .55}), transparent 70%);z-index:2;pointer-events:none`;
      move(dog, .69 + Math.sin(t * 40) * .004, .585, .2, .12, `background:url(${ART.dog}) center bottom/contain no-repeat;z-index:3`);
      zs.forEach((b, i) => {
        const k = Math.min(1, Math.max(0, (t - i * .7) / 5.5)), e = 1 - (1 - k) * (1 - k);
        const x = .5 + (i - 1) * .04 + ((.38 + i * .2) - (.5 + (i - 1) * .04)) * e, y = .52 + (.86 - i * .03 - .52) * e, h = .07 + .2 * e;
        zombieAt(b, x, y, h, Math.floor(t * 5 + i) % 4, `z-index:${5 + i};filter:brightness(${.55 + .3 * e}) saturate(.8)`);
      });
      const lunge = t > 5.2 && t < 5.6;
      shade.style = pos(0, 0, 1, 1) + `z-index:9;pointer-events:none;background:radial-gradient(ellipse at 50% 55%, transparent 40%, rgba(10,5,30,.7));${lunge ? "box-shadow:inset 0 0 160px rgba(200,20,20,.8)" : ""}`;
      if (!groaned && t > .6) { groaned = true; sfx("zombie-low-raspy-groan", .8); sfx("small-dog-whimpering-scared", .6); }
      if (t > 5.2 && t < 5.25) { haptic("heavy"); sfx("zombie-snarl-lunge", .8); }
      if (!asked && t > 6) { asked = true; dialog("序章 · "+role(), "dog", LINES.alley, [["救下小狗", () => { own.story.dog = 1; go("bitten"); }], ["避開，先顧自己", () => { own.story.dog = 2; go("bitten"); }]]); }
    };
  },
  bitten() {
    bg(ART.alley);
    const z = el(0, 0, .1, .1, "z-index:5");
    const gray = el(0, 0, 1, 1, "z-index:8;pointer-events:none");
    const num = el(0, .3, 1, .2, `display:flex;align-items:center;justify-content:center;font:900 ${fs(5)} sans-serif;color:#fff;text-shadow:0 0 30px #c00;z-index:9;pointer-events:none`, "");
    let shown = false;
    upd = () => {
      const t = now - t0;
      zombieAt(z, .5, 1.05, .75, Math.floor(t * 4) % 4, "z-index:5;filter:brightness(.7)");
      const g = Math.min(1, t / 4);
      gray.style = pos(0, 0, 1, 1) + `z-index:8;pointer-events:none;backdrop-filter:grayscale(${g});background:rgba(0,0,0,${Math.max(0, (t - 3) / 1.5) * .92});box-shadow:inset 0 0 200px rgba(150,0,0,${.6 * (1 - g)})`;
      num.text = t < 1 ? "3" : t < 2 ? "2" : t < 3 ? "1" : "";
      if (t > .02 && t < .06) { haptic("heavy"); sfx("zombie-bite-crunch-scream", .8); }
      if (!shown && t > 4.2) { shown = true; dialog("你", "heroSad", LINES.bitten); btns[btns.length - 1][1] = () => go("waking"); }
    };
  },
  waking() {
    const room = el(0, 0, 1, 1, `background:url(${ART.room0}) center 64%/cover no-repeat;z-index:0`);
    const fade = el(0, 0, 1, 1, "z-index:300;background:#000;pointer-events:none");
    let shown = false;
    upd = () => { const t = now - t0; fade.style = pos(0, 0, 1, 1) + `z-index:300;pointer-events:none;background:rgba(0,0,0,${Math.max(0, 1 - t / 2.5)})`; if (!shown && t > 1.6) { shown = true; sfx("birds-chirping-morning-window", .5); dialog("你", "heroWow", LINES.waking); btns[btns.length - 1][1] = () => { heroU = .5; heroV = .55; goU = .5; goV = .55; go("camper"); }; } };
  },
  camper() { noStick=true;bg(ART.room0);diary(); },
  dog() { const s = own.story; bg(ART.shop); el(.27, .3, .46, .26, `${PORTRAIT[s.dog === 2 ? "ghostdog" : "dog"]()};z-index:3`); dialog(s.dog === 2 ? "鬼狗店長" : "小狗店長", s.dog === 2 ? "ghostdog" : "dog", s.dog === 2 ? LINES.dog_ghost : LINES.dog_living); btns[btns.length - 1][1] = () => go("shop"); },
  shop() {
    const s = own.story; bg(ART.shop);
    const glow = el(.25, .38, .24, .2, "z-index:2;pointer-events:none");
    el(.5, .3, .34, .2, `${PORTRAIT[s.dog === 2 ? "ghostdog" : "dog"]()};z-index:3`);
    upd = () => { glow.style = pos(.25, .38, .24, .2) + `z-index:2;pointer-events:none;background:radial-gradient(circle, rgba(90,190,255,${.35 + .25 * Math.sin(now * 3)}), transparent 65%)`; };
    const take = () => { s.serum = 1; sfx("glass-vial-clink-pickup", .8); toast(`${role()} 取得血清 ×1`); go("dossier"); };
    dialog("狗店長", s.dog === 2 ? "ghostdog" : "dog", LINES.shop + `\n（血清 60 金幣，你有 ${s.gold}）`, s.gold >= 60 ? [["買下（60 金幣）", () => { s.gold -= 60; take(); }]] : [["金幣不足 · 教學援助", take]]);
  },
  dossier() {
    const s = own.story; bg(ART.shop, "filter:brightness(.5)");
    el(.05, .06, .9, .62, "background:#f1e2c2;border:4px solid #6b4423;border-radius:14px;z-index:10");
    el(.09, .08, .82, .05, `font:900 ${fs(1.15)} sans-serif;color:#4a2f1c;z-index:11`, "死者檔案 · 先救下誰？");
    el(.09, .13, .82, .1, `font:500 ${fs(.85)} sans-serif;color:#5b4330;line-height:1.45;z-index:11`, LINES.dossier);
    [0, 1, 2].forEach((i) => {
      const c = CARDS[i], x = .08 + i * .285;
      cardFace(i, x, .25, .265, .32, false, () => { s.pick = i + 1; s.target = i + 1; if (s.minute < 960) s.minute = 960; sfx("soft-paper-page-turn", .6); go(i === 1 ? "girl" : "jab"); });
      el(x, .575, .265, .09, `font:600 ${fs(.62)} sans-serif;color:#6b4423;text-align:center;line-height:1.3;z-index:321`, c.skill);
    });
    el(.05, .7, .9, .06, `font:700 ${fs(.85)} sans-serif;color:#f6ead2;text-align:center;z-index:11;text-shadow:0 2px 4px #000`, "點一張卡 → 16:00 前往教學救援");
  },
  girl() {
    const s = own.story; bg(ART.alley, "filter:brightness(1.1) sepia(.2)");
    el(.3, .36, .4, .34, `background:url(${ART.girl}) center bottom/contain no-repeat;z-index:3`);
    dialog("小女孩", "girl", LINES.girl, [["分她餅乾，陪她一下", () => { s.helped = 1; go("girlres"); }], ["現在沒空，先救人", () => { s.helped = 0; if (s.pick === 2) s.gold += 30; go("girlres"); }]]);
  },
  girlres() {
    const s = own.story; bg(ART.alley, "filter:brightness(1.1) sepia(.2)");
    el(.3, .36, .4, .34, `background:url(${ART.girl}) center bottom/contain no-repeat;z-index:3;${s.helped ? "" : "opacity:.7"}`);
    dialog("小女孩", "girl", s.helped ? LINES.girl_helped : s.pick === 2 ? LINES.girl_chef : LINES.girl_other);
    btns[btns.length - 1][1] = () => go(s.pick === 2 ? "jab" : "dayhub");
  },
  jab() { // 注射：指針左右跑，停在亮色區域按下
    const s = own.story, tgt = s.target || s.pick, who = PICK[tgt], win = tgt === 2 && !s.helped && s.day === 1 ? 7 : 10;
    bg(ART.alley, "filter:brightness(.8)");
    el(.22, .26, .56, .4, `background:url(${ART[who]}) center bottom/contain no-repeat;z-index:3;filter:saturate(.35) brightness(.85) hue-rotate(60deg);transform:rotate(-8deg)`);
    el(.05, .06, .9, .08, `display:flex;align-items:center;justify-content:center;text-align:center;font:900 ${fs(1.1)} sans-serif;color:#fff;background:rgba(40,27,18,.85);border:2px solid #c9a46a;border-radius:12px;z-index:10`, `救援 · ${CARDS[tgt - 1].name}：看準亮色區域，按下注射`);
    const clock = el(.05, .15, .9, .05, `font:800 ${fs(1)} sans-serif;color:#ffd99a;text-align:center;z-index:10;text-shadow:0 2px 4px #000`, "");
    el(.08, .7, .84, .06, "background:#2b1d14;border:3px solid #c9a46a;border-radius:10px;z-index:10");
    el(.08 + .84 * .38, .705, .84 * .24, .05, "background:linear-gradient(#9ff0c8,#3fbf86);border-radius:6px;z-index:11;box-shadow:0 0 14px #5fe0a0");
    const needle = el(.1, .69, .02, .08, "z-index:12");
    let p = 0, dir = 1, left = win;
    button(.25, .8, .5, .09, "💉 注射", () => {
      if (p >= .38 && p <= .62) { if(!crewAt(s).length&&!s.saveHintSeen){reminder=!!me.guest;s.saveHintSeen=true;} s.cards[tgt - 1] = Math.max(1, s.cards[tgt - 1]); if (s.lanes[1] === 0) s.lanes[1] = tgt; else if (s.lanes[0] === 0) s.lanes[0] = tgt; else if (s.lanes[2] === 0) s.lanes[2] = tgt; s.serum = 0; sfx("syringe-injection-hiss-click", .9); haptic("heavy"); go("rescued"); }
      else { sfx("soft-error-buzz", .5); toast("再靠近亮色區域一些；教學不會消耗額外血清。"); }
    }, "hot", 420, 1.4);
    upd = (dt) => {
      p += dir * dt * .9; if (p > 1) { p = 2 - p; dir = -1; } if (p < 0) { p = -p; dir = 1; }
      left -= dt; if (left <= 0) { left = win; toast("時間到了，再試一次（教學可重試）"); }
      clock.text = `剩 ${left.toFixed(1)} 秒`;
      move(needle, .08 + .84 * p - .01, .685, .02, .09, "background:#fff;border:2px solid #4a2f1c;border-radius:4px;z-index:12;box-shadow:0 0 8px #fff");
    };
  },
  rescued() {
    const s = own.story, tgt = s.target || s.pick, who = PICK[tgt];
    bg(ART.alley, "filter:brightness(1.05)");
    el(.22, .24, .56, .44, `background:url(${ART[who]}) center bottom/contain no-repeat;z-index:3;animation:up .6s ease-out;@keyframes up{0%{transform:translateY(40px) scale(.9);opacity:.3}100%{transform:none;opacity:1}}`);
    el(.05, .08, .9, .07, `display:flex;align-items:center;justify-content:center;font:900 ${fs(1.2)} sans-serif;color:#ffd27a;background:rgba(40,27,18,.85);border:2px solid #e0b46a;border-radius:12px;z-index:10`, `取得戰鬥卡：${CARDS[tgt - 1].symbol} ${CARDS[tgt - 1].name}`);
    dialog(CARDS[tgt - 1].name, who, LINES["rescued_" + who]);
    btns[btns.length - 1][1] = () => go(s.day === 1 ? (tgt === 2 ? "reunion" : "girl") : tgt === 2 ? "reunion" : "dayhub");
  },
  reunion() {
    const s = own.story;
    el(0, 0, 1, 1, `background:url(${ART.room0}) center 64%/cover no-repeat;z-index:0`);
    el(.12, .34, .4, .36, `background:url(${ART.chef}) center bottom/contain no-repeat;z-index:3`);
    if (s.helped) el(.5, .44, .3, .26, `background:url(${ART.girl}) center bottom/contain no-repeat;z-index:4;animation:hop .5s ease-out;@keyframes hop{0%{transform:translateX(80px)}100%{transform:none}}`);
    dialog("廚師", "chef", s.helped ? LINES.reunion_true : LINES.reunion_false);
    btns[btns.length - 1][1] = () => go("dayhub");
  },
  dayhub() {
    const s = own.story, due = rescueDue(s);
    s.here = 0;
    if (s.day === 1 && !(s.lesson & 1)) { go("fight1"); return; }
    if (s.day >= MILL.unlockDay && !(s.lesson & 4)) { upstairs = "dayhub"; go("basement"); return; }
    if (due) camper(`16:00 手帳說的人會被咬：去救${CARDS[due - 1].name}`, ["16:00 救援 ▸", () => { s.target = due; go("rescue2"); }]);
    else if (s.minute < 1020) camper(millGoal(s) || (s.visited ? "還有時間再出門，或回物資籃整備今晚" : "打開地圖，出門走走"), [s.visited ? "今晚整備 ▸" : "直接整備 ▸", () => go("prep")]);
    else camper("天快黑了，回營地全圖查看防線", null);
    if (sub === "diary") diary(); else if (sub === "bag") bag(); },
  map() { mapScene(); },
  fight1() { fightLesson(); },
  basement() { basementScene(); },
  drive() { driveScene(); },
  place() { placeScene(); },
  expedition() {
    const s = own.story; bg(ART.road, "filter:brightness(.6)");
    hud("選一個地點搜刮（只去一次）");
    SITES.forEach((site, i) => {
      const y = .15 + i * .24;
      const b = el(.05, y, .9, .22, "background:#f1e2c2;border:3px solid #6b4423;border-radius:14px;z-index:10;&:active{filter:brightness(1.08)}", undefined, true);
      btns.push([b, () => {
        if (s.energy < site.energy) { toast("體力不夠"); return; }
        openSearch(s,i,true);
      }]);
      el(.07, y + .012, .3, .196, `background:url(${ART[site.art]}) center/cover;border-radius:10px;z-index:11;pointer-events:none`);
      el(.4, y + .02, .53, .045, `font:900 ${fs(1.1)} sans-serif;color:#3b2516;z-index:11;pointer-events:none`, site.name);
      el(.4, y + .07, .53, .07, `font:500 ${fs(.78)} sans-serif;color:#5b4330;line-height:1.4;z-index:11;pointer-events:none`, site.text);
      el(.4, y + .15, .53, .04, `font:800 ${fs(.8)} sans-serif;color:#b8432c;z-index:11;pointer-events:none`, `⏱ ${site.minutes} 分   ⚡ -${site.energy}`);
    });
    if (s.day === 3 || s.day === 5) el(.05, .845, .9, .035, `font:700 ${fs(.75)} sans-serif;color:#ffd99a;text-align:center;text-shadow:0 2px 3px #000;z-index:220`, s.day === 3 ? "第 3 日・超市被洗劫：雜貨店今天沒有罐頭" : "第 5 日・雨後藥局缺貨：雜貨店今天沒有繃帶");
    button(.3, .88, .4, .06, "◂ 回房車", () => go("dayhub"), "ghost", 220, .9);
  },
  loot() {
    searchReceipt(own.story);
  },
  prep() { camper("整備今晚：背包列「手帳」→ 據點管理（招募與編隊）", null); if (sub === "diary") diary(); else if (sub === "bag") bag(); else if (sub === "supplies") supplies(); },
  night() { nightScene(); },
  morning() { const s = own.story; camper(`第 ${s.day} 日早晨：翻手帳，或直接開始今天`, ["開始今天・🗺 ▸", () => { sub = ""; s.read = true; go("dayhub"); }]); if (sub === "diary") diary(); else if (sub === "bag") bag(); },
  rescue2() {
    const s = own.story, tgt = s.target, who = PICK[tgt];
    bg(ART.alley, "filter:brightness(1.15) sepia(.25)");
    el(.25, .3, .5, .38, `background:url(${ART[who]}) center bottom/contain no-repeat;z-index:3;filter:saturate(.5) brightness(.9)`);
    s.minute = Math.max(s.minute, 960);
    dialog("手帳", null, `第 ${s.day} 日 16:00。手帳寫的時間到了，${CARDS[tgt - 1].name}倒在巷口。狗店長替你留了一支血清（主線保底）。`, [["拿出血清 ▸", () => go("jab")]]);
  },
  chapter2end() {
    const s = own.story;
    el(0, 0, 1, 1, `background:url(${ART.room0}) center 64%/cover no-repeat;z-index:0;filter:brightness(.5) hue-rotate(200deg) saturate(.7)`);
    [1, 2, 3].forEach((c, i) => { if (s.cards[c - 1]) el(.05 + i * .3, .58, .3, .2, `background:url(${ART[PICK[c]]}) center bottom/contain no-repeat;z-index:3`); });
    el(.08, .1, .84, .44, "background:rgba(241,226,194,.96);border:4px solid #6b4423;border-radius:16px;z-index:10");
    el(.1, .13, .8, .06, `font:900 ${fs(1.3)} sans-serif;color:#4a2f1c;text-align:center;z-index:11`, "第二章・共同生活　完");
    const owned = CARDS.filter((c, i) => s.cards[i] > 0).map((c, i) => c.name).join("、");
    el(.12, .21, .76, .25, `font:500 ${fs(.85)} sans-serif;color:#5b4330;line-height:1.6;z-index:11;white-space:pre-wrap`, `我們一起走到了第五夜。\n隊員：${owned}\n防線 Lv${s.wall}・金幣 ${s.gold}・招募券 ${s.tickets}\n\n手帳最後一頁被撕掉了，只剩半行：\n「這次，記得……」\n\n營火還在燒。大家都沒說話，但好像都在想同一件事。`);
    if (!(s.chap & 1)) { s.chap |= 1; }
    button(.15, .62, .7, .065, "闔上手帳 ▸", () => closeEvening(s), "hot", 420, 1);
    button(.25, .47, .5, .055, "從序章重新開始", () => {cover="title";dirty=true;}, "ghost", 420, .85);
  },
  report() { victoryPage(own.story); },
  outcome() {
    const s = own.story, who = PICK[s.pick];
    el(0, 0, 1, 1, `background:url(${ART.room0}) center 64%/cover no-repeat;z-index:0;filter:brightness(.5) hue-rotate(200deg) saturate(.7)`);
    el(0, 0, 1, 1, "background:radial-gradient(ellipse at 50% 40%, rgba(255,190,110,.25), rgba(10,14,40,.5));z-index:1");
    el(.3, .36, .4, .34, `background:url(${ART[who]}) center bottom/contain no-repeat;z-index:3;filter:brightness(.85)`);
    const seq = s.day === 1 ? [[CARDS[s.pick - 1].name, who, LINES["night_" + who]], ["手帳", null, "手帳上「入夜有感染者接近」那一行，墨跡慢慢變深了。預告應驗了。"], ["手帳", null, LINES.outcome]] : EVENINGS[Math.min(5, s.day)](s);
    let i = 0;
    const show = () => { const [sp, w, t] = seq[i]; for (const e of els.splice(3)) destroy(e); btns = []; types = []; dialog(sp, w, t); if (i === 2 && s.day === 1) el(.2, .18, .6, .12, `display:flex;align-items:center;justify-content:center;font:italic 700 ${fs(1.3)} serif;color:#3a2a20;background:#efe0bd;border-radius:6px;transform:rotate(-4deg);box-shadow:0 4px 12px rgba(0,0,0,.6);z-index:5`, "第一夜，防線被衝破。"); btns[btns.length - 1][1] = () => { i++; if (i < seq.length) { sfx("soft-paper-page-turn", .5); show(); } else go("evening"); }; };
    show();
  },
  evening() { camper("夜深了，上床睡覺", null, true); if (sub === "diary") diary(); else if (sub === "bag") bag(); else if (sub === "sleep") sleepAsk(); else if (migPick) migPickUI(own.story); else moveAsk(own.story); },
  day2() {
    const s = own.story;
    el(0, 0, 1, 1, `background:url(${ART.room0}) center 64%/cover no-repeat;z-index:0`);
    const fade = el(0, 0, 1, 1, "z-index:2;background:#000;pointer-events:none");
    el(.08, .2, .84, .44, "background:rgba(241,226,194,.96);border:4px solid #6b4423;border-radius:16px;z-index:10");
    el(.1, .23, .8, .06, `font:900 ${fs(1.4)} sans-serif;color:#4a2f1c;text-align:center;z-index:11`, "第 2 日 08:00");
    el(.1, .3, .8, .05, `font:800 ${fs(1)} sans-serif;color:#b8432c;text-align:center;z-index:11`, "第一章 · 重生與救援　完");
    const owned = CARDS.filter((c, i) => s.cards[i] > 0).map((c) => c.name).join("、");
    el(.12, .37, .76, .18, `font:500 ${fs(.85)} sans-serif;color:#5b4330;line-height:1.6;z-index:11;white-space:pre-wrap`, `小狗：${s.dog === 1 ? "活狗店長" : "鬼狗店長"}\n小女孩：${s.helped ? "幫了她" : "沒停下"}\n隊員：${owned}\n體力 ${s.energy}・金幣 ${s.gold}・招募券 ${s.tickets}\n\n第二章・共同生活（第 2～5 日）`);
    button(.2, .56, .6, .06, "開始第 2 日 ▸", () => go("morning"), "hot", 420, 1);
    button(.25, .66, .5, .05, "從序章重新開始", () => {cover="title";dirty=true;
    }, "ghost", 420, .8);
    upd = () => { fade.style = pos(0, 0, 1, 1) + `z-index:2;pointer-events:none;background:rgba(0,0,0,${Math.max(0, 1 - (now - t0) / 2)})`; };
  },
};

// ---------- 地圖：松林地區 ----------
const MX = .01, MW = .84, MAPY = .125, MAPH = .84 * .5625; // 地圖正方形，讓出右側 Spawn 工具列
const SY = .61, SH = .135;          // 下排：公路動畫
const mapXY = (u, v) => [MX + u * MW, MAPY + v * MAPH];
let pickPlace = -1, mapTrip = null, roadOff = 0, ramB = null, ramRing = null;
const spr = (f) => `background:url(${ART.roadside}) ${(f % 4) * 33.333}% ${Math.floor(f / 4) * 50}%/400% 300% no-repeat;image-rendering:pixelated;`;
function crop(p, extra = "") { return el(0, 0, 1, 1, `background:url(${ART.map}) ${p.u * 100}% ${p.v * 100}%/330% auto no-repeat;image-rendering:pixelated;z-index:0;${extra}`); }
// A live board is local. Only the transition to the receipt commits a visit and its one payout.
function openSearch(s,i,legacy=false){
  if(mini)return;
  if(sundown(s))return shutRoad();
  if(s.energy<SITES[i].energy)return toast('體力不夠，先回房車煮湯或休息');
  mini={kind:'flip',t0:now,res:null,stars:0,search:{i,legacy,bit:legacy?0:1<<s.here,repeat:!!(s.played&4)}};
  MINI.flip.init(mini,s);sub='';dockOpen='';dbg=false;dirty=true;
  sfx('rummaging-through-wooden-crate',.8);
}
function settleSearch(m,s,skip){
  if(m!==mini||m.committed)return;
  m.committed=true;
  const a=m.search,full=!skip&&!m.tiles.some(t=>t.alive), n=skip?0:m.found.length;
  const start=s.minute;
  s.visited|=a.bit;s.swept|=a.bit;
  scav(s,a.i);
  if(a.legacy)s.minute=Math.min(1060,Math.max(start,600)+SITES[a.i].minutes);
  s.haulKind=skip?1:a.repeat?3:2;s.haulGroups=n;s.haulClear=full;s.haulGold=0;s.haulStars=0;
  for(let j=0;j<13;j++)s.haulExtra[j]=0;
  if(!skip){
    if(a.repeat){
      collectScore(s,n);s.haulStars=n;
      s.minute=Math.max(s.minute,Math.min(1070,s.minute+20));
    }else{
      const old=Array.from({length:13},(_,i)=>s.items[i]),cash=s.gold;
      s.played|=4;
      MINI.flip.finish(m,s,false);
      for(let i=0;i<13;i++)s.haulExtra[i]=s.items[i]-old[i];
      s.haulGold=s.gold-cash;s.haulStars=m.stars||0;
    }
  }
  sfx('coins-and-wood-reward-jingle',.64);haptic(full?'heavy':'soft');
  if(skip)for(const f of flourishes)if(f.which==='loot'||f.which.startsWith('haul'))f.until=0;
  if(full)keepsake('cleared','把'+SITES[a.i].name+'翻了個底朝天！');
  mini=null;dirty=true;go('loot');
}
function searchReceipt(s){
  noStick=true;
  const site=SITES[s.site],kind=s.haulKind,c=companion(s);
  bg(ART[site.art],'filter:brightness(.63)');hud('');
  const write=(x,y,w,h,t,k,col,style='')=>el(x,y,w,h,ink+`font-size:${fs(k)};color:${col};pointer-events:none;z-index:216;${style}`,t);
  const mode=kind<2?'基本物資':s.haulClear?'全櫃清空！':'暫存格滿了';
  el(.042,.155,.822,.641,`background:linear-gradient(#fff0c9,#ebca92);border-radius:15px;border:4px solid #65351f;box-shadow:0 6px #32150e,inset 0 0 0 3px #ffecc7;z-index:201`);
  el(.105,.09,.173,.156,`z-index:212;background:url(${fireImage(c)}) center bottom/contain no-repeat;image-rendering:pixelated;filter:drop-shadow(0 4px #633c3355);${hopPaper}`);
  write(.26,.172,.57,.047,site.name+' · 戰利品',1,'#532e20');
  write(.265,.219,.56,.039,(kind===1?'速通 ・ ':'')+mode+(kind>=2?'  /  '+s.haulGroups+' 組':''),.78,'#ae4624');
  const row=(y,t)=>write(.084,y,.739,.04,t,.78,'#fff0c6','border-radius:7px;background:#76472c;letter-spacing:1px;');
  function goods(list,y,base){
    const ids=Array.from({length:13},(_,i)=>i).filter(i=>list[i]>0);
    const cols=base?3:4,dy=base?.077:.057;
    ids.forEach((id,j)=>{
      const x=.079+(j%cols)*.75/cols,yy=y+Math.floor(j/cols)*dy,w=base?.087:.061;
      const anim=popPaper+`animation-delay:${.08+j*.039}s;`;
      el(x,yy+(dy-w*R)/2,w,w*R,icoStyle(id)+'pointer-events:none;image-rendering:pixelated;z-index:215;'+anim);
      write(x+w,yy,.75/cols-w,dy,ITEMS[id]+'\n×'+list[id],base?.71:.605,'#552b1c','text-align:center;white-space:pre;line-height:1.13;'+anim);
    });return ids.length;
  }
  row(.27,'本站搜刮');goods(s.got,.311,true);
  row(.473,kind===3?'翻櫃子  ·  收藏局':'翻櫃子  ·  額外收穫');
  if(kind<2)write(.08,.54,.75,.093,'這趟只帶走基本物資',.87,'#784a31');
  else if(!goods(s.haulExtra,.52,false))write(.08,.539,.75,.087,kind===3?'每組 1 收藏分':s.haulGroups?'物資額度已滿，改記收藏分':'沒有湊成三張',.79,'#754127');
  const extra=[s.haulGold?'金幣 +'+s.haulGold:'',s.haulStars?'✦ 收藏分 +'+s.haulStars:''].filter(Boolean).join('　');
  write(.08,.696,.75,.045,extra||(kind<2&&!(s.played&4)?'今日翻櫃子獎勵還在':'物資已放進背包'),.82,'#a53820');
  write(.08,.741,.75,.036,playMeter(s),.69,'#643925');
  const next=()=>sundown(s)?backAtDusk(s):go('map');
  button(.159,.832,.6,.075,s.minute<1020?'收好，回地圖 ▸':'收好，回營地 ▸',next,'hot',420,.95);
}
function scav(s, i) { // 搜刮：照雛形 sites 的保底與機率
  const site = SITES[i];
  for (let j = 0; j < 13; j++) s.got[j] = 0;
  for (const [it, a, z] of site.sure) s.got[it] += a + Math.floor(Math.random() * (z - a + 1));
  for (const [it, pr, a, z] of site.drops) if (Math.random() < pr) s.got[it] += a + Math.floor(Math.random() * (z - a + 1));
  if (s.day === 3 && i === 0) s.got[6] = 0; // 超市被洗劫：今天沒有罐頭
  if (s.day === 5 && i === 0) s.got[8] = 0; // 雨後藥局缺貨：今天沒有繃帶
  for (let j = 0; j < 13; j++) {s.got[j]=Math.min(s.got[j],65535-s.items[j]);receive(s,j,s.got[j]);}
  qInc(s, 0); s.site = i; s.scav = true; s.minute = Math.min(1070, s.minute + site.minutes); s.energy -= site.energy;
}
// 路線上經過的地點（雛形 roadItinerary：路邊 0.075 圖寬內的都算）
function itinerary(path, a, b) {
  const out = [];
  PLACES.forEach((p, i) => {
    if (i === a) out.push({ i, prog: 0 }); else if (i === b) out.push({ i, prog: 1 });
    else if (p.kind !== "outpost") { const q = project(path, [p.u, p.v]); if (q.d < .075 && q.prog > .025 && q.prog < .975) out.push({ i, prog: q.prog }); }
  });
  return out.sort((x, y) => x.prog - y.prog);
}
function routeNeed(s){
  return pickPlace>0&&pickPlace!==s.here?tripFuel(s.here,pickPlace):1;
}
function fuelHint(s,need,where='map'){
  const gap=need-s.fuel, cans=s.items[12],home=where==='home',drive=where==='drive';
  const title=gap>0?`油料不足，還差 ${gap} 格`:'沒有備用燃油罐';
  const cost=gap>0?`需要 ${need} 格，油箱有 ${s.fuel} 格`:`油箱有 ${s.fuel} 格，已夠出發`;
  const road=home?'出門 → 地圖搜刮 → ':drive?'推車返營 → 地圖搜刮 → ':s.here?'免費返營 → 地圖搜刮 → ':'';
  const market=!s.fuel?road+'步行到市集':`${s.here?'免費返營後，':''}出門 → 市集`;
  const at=drive?'右下「加油 +3」':(home?'出門 → 地圖搜刮 → ':'')+'右上「加油 +3」';
  sfx('soft-error-buzz',.38);
  toast(`${title}　·　${cost}\n${cans?`有 ${cans} 罐備用油，點${at}`:`${market}\n買燃油罐，回地圖點右上「加油 +3」`}`,4.6);
}
function addFuel(s,need,where='map'){
  if(s.fuel>OIL_CAP-3)return toast(s.fuel===OIL_CAP?'油箱已滿，無需加油。':`一罐要空出 3 格，再用 ${s.fuel+3-OIL_CAP} 格才能加油。`);
  if(!s.items[12])return fuelHint(s,need,where);
  s.items[12]-=1;s.fuel=Math.min(OIL_CAP,s.fuel+3);dirty=true;
  sfx('liquid-pouring-into-metal-tank',.7);
  if(s.fuel<need)return fuelHint(s,need,where);
  toast(`加油成功 ＋3 格　·　油箱 ${s.fuel}/${OIL_CAP}\n備用 ${s.items[12]} 罐`);
}
function mapScene() {
  ramB = null; ramRing = null;
  if (mapTrip) { chaseScene(); return; }
  const s = own.story, from = s.here < PLACES.length ? s.here : 0;
  const dest = mapTrip ? mapTrip.to : pickPlace >= 0 && pickPlace !== from ? pickPlace : -1;
  const path = dest >= 0 ? (mapTrip ? mapTrip.path : route(from, dest)) : null;
  el(0, 0, 1, 1, "background:linear-gradient(#5a3d26,#3a2618);z-index:0");
  el(MX, MAPY, MW, MAPH, `background:url(${ART.map}) center/100% 100% no-repeat;image-rendering:pixelated;z-index:1;box-shadow:0 6px 20px rgba(0,0,0,.6)`);
  if (s.minute >= DUSK) el(MX, MAPY, MW, MAPH, `background:linear-gradient(rgba(255,120,60,.12),rgba(60,20,80,${s.minute >= 1020 ? .4 : .22}));z-index:2;pointer-events:none`);
  hud(mapTrip ? `開往${PLACES[mapTrip.to].name}…` : "17:00 收車　·　點地點，再按出發");
  el(.03, .13, .62, .035, `font:800 ${fs(.72)} sans-serif;color:#fff3d6;text-shadow:0 1px 3px #000;z-index:205;pointer-events:none`, `⛽ ${s.fuel}/12　備用 ${s.items[12]} 罐　撞飛 ${s.kills}`);
  if (!mapTrip) button(.626, .124, .218, .044, "加油 +3", () => addFuel(s,routeNeed(s)), "main", 210, .7);
  if(pickPlace>=0)button(.038,.075,.286,.046,'免費返營',()=>safeHome(s),'main',212,.73);
  // 沒油、沒油罐也能在原市集買賣，不改售價、不憑空發油。
  if(!from&&!s.fuel&&!s.items[12])button(.34,.075,.315,.046,'步行到市集',()=>{
    const min=tripMinutes(0,1);
    if(s.minute+min>=DUSK)return toast('市集快收攤了，明早 08:00 再去。');
    s.minute+=min;s.here=1;pickPlace=-1;farmerSeen=-1;go('place');toast(`步行 ${min} 分鐘 · 可買賣物資換燃油罐`);
  },'hot',212,.72);
  // 返回：選了地點就取消選擇；沒選就回房車（在營地）或回到所在地點
  if (!mapTrip) button(.76, .078, .21, .045, "◂ 返回", () => { if (pickPlace >= 0) { pickPlace = -1; dirty = true; return; } sfx("car-door-close-thunk", .5); if (from === 0) go("dayhub"); else go("place"); }, "ghost", 210, .8);
  // 路線：沿公路的虛線
  if (path) {
    const len = pathLen(path), n = Math.max(6, Math.round(len / .022));
    for (let k = 0; k <= n; k++) { const [u, v] = along(path, k / n), [x, y] = mapXY(u, v), d = .014; el(x - d / 2, y - d * W / H / 2, d, d * W / H, `background:#ffd27a;border:2px solid #7a3218;border-radius:50%;z-index:25;pointer-events:none;box-shadow:0 0 6px rgba(255,200,90,.8)`); }
  }
  PLACES.forEach((p, i) => {
    if (p.kind === "outpost") return; // 居民搬到營地地圖上了（創作者：不要另外的居民據點）
    const [x, y] = mapXY(p.u, p.v), here = i === from, done = p.kind !== "home" && (s.visited >> i) & 1, sel = i === pickPlace;
    // 營地和市集在同一條街，觸控範圍以道路中點為界；名牌也各自可以點。
    const choose=()=>{if(mapTrip)return toast('行車中，抵達後可以換路線。');pickPlace=i;sfx('soft-paper-page-turn',.4);dirty=true;};
    const split=mapXY((PLACES[0].u+PLACES[1].u)/2,0)[0];
    const left=i===1?split:x-.105,right=i===0?split:x+.105;
    const b=el(left,y-.05,right-left,.1,`border-radius:14px;z-index:${sel?40:30};${sel?'background:rgba(255,215,120,.35);box-shadow:0 0 0 3px #ffd27a,0 0 16px #ffb340;':'background:rgba(255,245,220,.12);'}&:active{background:rgba(255,215,120,.4)}`,undefined,true);
    btns.push([b,choose]);
    const lx=i===0?.014:i===1?split+.006:Math.max(.01,Math.min(MX+MW-.2,x-.1));
    const tag=el(lx,y+.016,.2,.033,`display:flex;align-items:center;justify-content:center;background:${here?'#c8643c':done?'rgba(70,60,50,.85)':'rgba(40,27,18,.85)'};color:#fff3d6;border-radius:8px;font:800 ${fs(.6)} sans-serif;z-index:43;&:active{filter:brightness(1.3)}`,`${done?'✓ ':''}${p.name}`,true);
    btns.push([tag,choose]);
  });
  // 遊蕩屍群：公路上晃來晃去的紅色小群
  const hz = HORDES.map((h, i) => ({ h, i, halo: el(0, 0, .1, .1, "display:none"), zs: Array.from({ length: h.n }, () => el(0, 0, .1, .1, "display:none")) }));
  const drawHordes = () => {
    for (const o of hz) {
      if ((s.rammed >> o.i) & 1) { o.halo.style = "display:none"; for (const b of o.zs) b.style = "display:none"; continue; }
      const [u, v] = hordeAt(o.h, now), [x, y] = mapXY(u, v), r = .05;
      move(o.halo, x - r / 2, y - r * W / H * .7, r, r * W / H, `border-radius:50%;background:radial-gradient(circle,rgba(230,40,30,${.45 + .2 * Math.sin(now * 5 + o.i)}),transparent 70%);z-index:44;pointer-events:none`);
      o.zs.forEach((b, j) => zombieAt(b, x + (j - (o.h.n - 1) / 2) * .014, y + (j % 2) * .006 + .008, .034, Math.floor(now * 5 + j) % 4, "z-index:45;filter:drop-shadow(0 1px 1px #000)"));
    }
  };
  const rvW = .1, rvH = rvW * W / H;
  const rv = el(0, 0, rvW, rvH, "");
  const placeRv = (u, v, left, bob) => { const [x, y] = mapXY(u, v); move(rv, x - rvW / 2, y - rvH * .85 - bob, rvW, rvH, spr(8) + `z-index:50;pointer-events:none;filter:drop-shadow(0 3px 2px rgba(0,0,0,.5));${left ? "transform:scaleX(-1);" : ""}`); };
  placeRv(PLACES[from].u, PLACES[from].v, false, 0);
  // 下排：公路動畫（房車固定，路邊的建築從右邊過來、往左離開；停著時路不動）
  el(0, SY, 1, SH, "background:linear-gradient(#b9dde0 0%,#e4eccf 52%,#9fbf73 53%,#86a85e 100%);z-index:150;border-top:3px solid #6b4423;border-bottom:3px solid #6b4423;overflow:hidden");
  const props = [0, 1, 2, 3, 4, 5].map((i) => ({ b: el(0, 0, .1, .1, ""), f: i % 3 === 1 ? 10 : 9, x: i * .26 }));
  el(0, SY + SH * .66, 1, SH * .26, "background:#77716a;border-top:2px solid #5a554f;border-bottom:2px solid #5a554f;z-index:153");
  const lane = el(0, SY + SH * .78, 1, SH * .035, "");
  const evs = (path ? itinerary(path, from, dest) : [{ i: from, prog: 0 }]).map((e) => ({ ...e, b: el(0, 0, .1, .1, ""), tag: el(0, 0, .22, .026, `display:flex;align-items:center;justify-content:center;background:rgba(40,27,18,.85);color:#fff3d6;border-radius:6px;font:800 ${fs(.55)} sans-serif;z-index:158;pointer-events:none`, PLACES[e.i].name) }));
  const car = el(0, 0, .1, .1, "");
  const packs = (mapTrip ? mapTrip.enc : []).map((c) => Array.from({ length: c.n }, () => el(0, 0, .1, .1, "display:none")));
  const warn = el(0, 0, .1, .1, "display:none");
  const rod = el(0, 0, .1, .1, "display:none"), meat = el(0, 0, .1, .1, "display:none"), tail = el(0, 0, .1, .1, "display:none"); const belt = el(0, 0, .1, .1, "display:none"), hitch = el(0, 0, .1, .1, "display:none"); // 開車時車尾的跑步機跟著車走（創作者：停車固定、發動跟著走）
  const flash = el(0, SY, 1, SH, "display:none");
  const packX = (c, k) => .3 + (c.q - k) * 2.4;
  const roadLabel = el(.02, SY + .006, .7, .026, `font:800 ${fs(.6)} sans-serif;color:#4a2f1c;z-index:160;pointer-events:none`, "");
  const drawRoad = (k, running, dt) => {
    if (running) roadOff += dt * .55;
    const sw = W * .05, gap = W * .11;
    lane.style = pos(0, SY + SH * .78, 1, SH * .035) + `background:repeating-linear-gradient(90deg,#f6ead2 0 ${px(sw)},transparent ${px(sw)} ${px(gap)});background-position:${px(-roadOff * W)} 0;z-index:154;pointer-events:none`;
    for (const p of props) { let x = ((p.x - roadOff * .6) % 1.56 + 1.56) % 1.56 - .2, h = SH * (p.f === 9 ? .55 : .3), w = h * H / W; move(p.b, x, SY + SH * .68 - h, w, h, spr(p.f) + "z-index:152;pointer-events:none;opacity:.9"); }
    for (const e of evs) {
      const x = .3 + (e.prog - k) * 2.4, h = SH * .74, w = h * H / W;
      move(e.b, x - w / 2, SY + SH * .7 - h, w, h, spr(ROADSIDE[e.i]) + "z-index:155;pointer-events:none");
      move(e.tag, x - .11, SY + SH * .7 - h - .004, .22, .026, `display:flex;align-items:center;justify-content:center;background:${e.i === dest ? "#c8643c" : "rgba(40,27,18,.85)"};color:#fff3d6;border-radius:6px;font:800 ${fs(.55)} sans-serif;z-index:158;pointer-events:none;${x < -.15 || x > 1.15 ? "display:none;" : ""}`);
    }
    const ch = SH * .5, cw = ch * H / W, bob = running ? Math.abs(Math.sin(now * 14)) * .003 : 0;
    const shake = mapTrip && mapTrip.enc.some((c) => c.done === 2 && now < c.off) ? Math.sin(now * 50) * .004 : 0;
    move(car, .3 - cw / 2 + shake, SY + SH * .96 - ch - bob, cw, ch, spr(8) + `z-index:157;pointer-events:none;filter:drop-shadow(0 3px 1px rgba(0,0,0,.35))${mapTrip && mapTrip.boost > 0 ? " drop-shadow(-10px 0 4px rgba(255,200,90,.8))" : ""}`);
    // 車尾：活捉的感染者追著吊肉跑（machine 1）
    if (s.machine === 1) {
      const vx = .3 - cw / 2 + shake, gy = SY + SH * .96, run = running || (mapTrip && mapTrip.boost > 0);
      move(rod, vx - .07, gy - ch * .62 - bob, .08, .006, "background:#5b3a22;border-radius:3px;z-index:157;pointer-events:none;transform:rotate(-8deg)");
      const sw = Math.sin(now * (run ? 12 : 3)) * .006;
      move(meat, vx - .085 + sw, gy - ch * .55 - bob, .03, .03 * W / H, "background:radial-gradient(circle at 40% 40%,#e88a7a,#b8433a 60%,#7a2a22);border:2px solid #f3e3c3;border-radius:45% 55% 50% 50%;z-index:158;pointer-events:none");
      const zh = SH * .6, zb = run ? Math.abs(Math.sin(now * 12)) * .006 : 0;
      zombieAt(tail, vx - .13, gy - .006 - zb, zh, Math.floor(now * (run ? 12 : 4)) % 4, "z-index:157;transform:scaleX(-1)");
      move(belt, vx - .175, gy - .012, .09, .014, `z-index:156;pointer-events:none;border-radius:6px;border:2px solid #8a5a2b;background:repeating-linear-gradient(90deg,#2b2f33 0 6px,#454b51 6px 9px);background-position:${(run ? -now * 60 : 0).toFixed(1)}px 0;box-shadow:0 3px 0 #6b4423,0 6px 3px rgba(0,0,0,.4)`);
      move(hitch, vx - .085, gy - .01, .09, .005, "z-index:155;pointer-events:none;background:#4a4f55;border-radius:3px");
    } else { belt.style = "display:none"; hitch.style = "display:none"; rod.style = "display:none"; meat.style = "display:none"; tail.style = "display:none"; }
    let warnOn = false;
    (mapTrip ? mapTrip.enc : []).forEach((c, ci) => (packs[ci] || []).forEach((b, j) => {
      if (c.done === 1 || (c.done === 2 && now > c.off)) { b.style = "display:none"; return; }
      const zh = SH * .62;
      if (c.done === 2) { zombieAt(b, .26 + j * .035 + Math.sin(now * 30 + j) * .004, SY + SH * .9 - j * .01, zh * .9, Math.floor(now * 9 + j) % 4, "z-index:158;filter:brightness(.8) sepia(.5) hue-rotate(-30deg)"); return; }
      const x = packX(c, k) + j * .055;
      if (x < 1.2) warnOn = true;
      zombieAt(b, x, SY + SH * .95 + (j % 2) * .006, zh, Math.floor(now * 6 + j) % 4, `z-index:156;transform:scaleX(-1);${x > 1.1 ? "display:none;" : ""}`);
    }));
    move(warn, .45, SY + SH * .08, .5, .03, warnOn ? `display:flex;align-items:center;justify-content:center;background:#b8282a;color:#fff;border-radius:8px;font:900 ${fs(.68)} sans-serif;z-index:161;pointer-events:none;opacity:${.7 + .3 * Math.sin(now * 12)}` : "display:none", );
    warn.text = "❗ 前方屍群：按左下「🚐 加速撞」";
    const passing = evs.filter((e) => e.prog > k && e.prog < 1)[0];
    roadLabel.text = running ? `🚐 ${PLACES[from].name} → ${PLACES[dest].name}${passing ? `　途經 ${PLACES[passing.i].name}` : ""}` : `停靠：${PLACES[from].name}`;
  };
  drawRoad(0, false, 0);
  // 最下方：選到的地點
  el(.03, .76, .84, .225, "background:#f1e2c2;border:4px solid #6b4423;border-radius:16px;z-index:200");
  if (mapTrip) {
    const p = PLACES[mapTrip.to];
    el(.07, .78, .76, .05, `font:900 ${fs(1.15)} sans-serif;color:#3b2516;z-index:201`, `開往 ${p.name}`);
    if (!mapTrip.enc.length) el(.07, .835, .76, .04, `font:700 ${fs(.82)} sans-serif;color:#6b4423;z-index:201`, `沿公路 ${mapTrip.min} 分　⛽ -${mapTrip.fuel}`);
    if (mapTrip.enc.length) {
      el(.07, .835, .76, .04, `font:700 ${fs(.72)} sans-serif;color:#b8432c;z-index:201`, `路上有 ${mapTrip.enc.length} 群遊蕩感染者・撞上前按加速`);
      ramRing = el(.05, .875, .42, .095, "display:none");
      ramB = button(.07, .885, .38, .075, "🚐 加速撞！", () => { const T = mapTrip; if (!T) return toast("已抵達目的地。"); if(T.cd>0)return toast(`加速還要 ${T.cd.toFixed(1)} 秒`); T.boost = .8; T.cd = .9; sfx("old-van-engine-rev-roar-boost", .8); haptic("soft"); const c = T.enc.find((q) => !q.done && packX(q, T.e || 0) < .8); if (c) resolve(c); }, "hot", 210, 1.05);
      button(.5, .9, .33, .065, "跳過 ▸", () => { if (mapTrip) mapTrip.t = 1; }, "ghost", 210, .85);
    } else button(.45, .9, .38, .065, "跳過 ▸", () => { if (mapTrip) mapTrip.t = 1; }, "ghost", 210, .85);
  } else if (pickPlace < 0) {
    el(.07, .78, .76, .1, `font:700 ${fs(.88)} sans-serif;color:#5b4330;line-height:1.5;z-index:201`, `${role()}在：${PLACES[from].name}\n點地點出發，或按「自由駕駛」\n自己開車到處撞感染者。`);
    button(.07, .9, .4, .065, "🚐 自由駕駛", () => {  if (!s.fuel && !s.items[12]) { return fuelHint(s,1); } drv = null; sfx("old-van-engine-start-drive", .7); go("drive"); }, "hot", 210, .85);
    if (from !== 0) button(.5,.9,.33,.065,s.fuel?"免費返營":"推車返營",()=>safeHome(s),"main",210,.85);
    else button(.5, .9, .33, .065, "◂ 回房車", () => { sfx("car-door-close-thunk", .5); go("dayhub"); }, "main", 210, .85);
  } else {
    const p = PLACES[pickPlace], here = pickPlace === from, min = here ? 0 : tripMinutes(from, pickPlace), fuel = here || !pickPlace ? 0 : tripFuel(from, pickPlace);
    const done = p.kind !== "home" && (s.visited >> pickPlace) & 1;
    el(.07, .772, .5, .045, `font:900 ${fs(1.1)} sans-serif;color:#3b2516;z-index:201`, p.name);
    el(.5, .778, .33, .03, `font:800 ${fs(.65)} sans-serif;color:#b8432c;z-index:201;text-align:right`, p.purpose);
    el(.07, .818, .76, .05, `font:500 ${fs(.76)} sans-serif;color:#5b4330;line-height:1.35;z-index:201`, p.desc);
    const site = p.kind === "scav" ? SITES[p.site] : null;
    const cost = here ? "你就在這裡" : !pickPlace ? `免費返營・${min} 分\n不扣油或體力` : `🚐 ${min} 分　⛽ -${fuel}${site ? `\n搜刮 ${site.minutes} 分 ⚡-${site.energy}` : p.kind === "road" ? "\n戰鬥 ⚡-15" : ""}`;
    el(.07, .895, .37, .07, `font:800 ${fs(.7)} sans-serif;color:#6b4423;z-index:201;line-height:1.4;white-space:pre-wrap`, done ? "今天已經去過了" : cost);
    const late = sundown(s);
    const launch=(confirmed=false)=>{
      if (mapTrip) return toast("房車已在路上了。");
      if (sundown(s)) return backAtDusk(s);
      if(!pickPlace&&(!s.fuel||here))return safeHome(s);
      if (fuel > s.fuel) return fuelHint(s,fuel);
      if (pickPlace!==0 && s.minute+min>=DUSK) return toast(`預計 ${hhmm(s.minute+min)} 抵達，17:00 已收車。\n可先回營地準備。`);
      if (here) { pickPlace = -1; if (p.kind === "home") go("dayhub"); else go("place"); return; }
      if(pickPlace&&!confirmed){
        const reserve=tripFuel(pickPlace,0),total=fuel+reserve;
        if(s.fuel<total){
          modal('油料可能不夠回來',`去程 ${fuel} 格＋回程預留 ${reserve} 格，還差 ${total-s.fuel} 格。\n${s.items[12]?`備用 ${s.items[12]} 罐，可點右上「加油 +3」。`:'可去市集買燃油罐，再回地圖加油。'}\n仍可免費返營，沒油就一起推車。`,'先不出發','照樣出發',()=>{dirty=true;},()=>launch(true));
          return;
        }
      }
      const path = route(from, pickPlace);
      const enc = [];
      HORDES.forEach((h, i) => { if ((s.rammed >> i) & 1) return; const q = project(path, hordeAt(h, now)); if (q.d < .04 && q.prog > .06 && q.prog < .94) enc.push({ i, n: h.n, q: Math.max(.18, Math.min(.82, q.prog)), done: 0, off: 0 }); });
      enc.sort((a, b) => a.q - b.q); for (let j = 1; j < enc.length; j++) enc[j].q = Math.max(enc[j].q, enc[j - 1].q + .12);
      s.fuel -= fuel; mapTrip = { t: 0, path, to: pickPlace, min, fuel, dur: 2.2 + pathLen(path) * 3, enc, boost: 0, cd: 0 };
      sfx("old-van-engine-start-drive", .7); dirty = true;
    };
    button(.45,.895,.38,.07,late?'天黑了，回營地':!pickPlace?'免費返營':here?'進入此處 ▸':'出發 ▸',()=>launch(),late?'main':'hot',210,1);
  }
  const ease = (k) => k < .1 ? 5 * k * k : k > .9 ? 1 - 5 * (1 - k) * (1 - k) : k - .05;
  const fly = [];
  let flashT = 0, flashCol = "";
  const resolve = (c) => {
    s.rammed |= 1 << c.i;
    if (mapTrip.boost > 0) {
      c.done = 1; s.kills += c.n; s.gold += RAM.gold; s.items[1] += RAM.metal;
      sfx("car-crash-heavy-thump-body-hit", .9); sfx("zombie-snarl-lunge", .5); haptic("heavy");
      flashT = .25; flashCol = "rgba(255,250,230,.85)";
      for (let j = 0; j < c.n; j++) fly.push({ b: el(0, 0, .1, .1, "display:none"), t: 0, vx: .1 + j * .14 + Math.random() * .08, rot: (j % 2 ? 1 : -1) * (500 + Math.random() * 400), f: j % 4 });
      const boom = el(.18, SY - .03, .28, .1, `display:flex;align-items:center;justify-content:center;font:900 ${fs(2.2)} sans-serif;color:#ffd27a;text-shadow:0 3px 0 #7a3218,0 0 16px #ff8a30;z-index:262;pointer-events:none;animation:bm .9s ease-out forwards;@keyframes bm{0%{transform:scale(.3)}25%{transform:scale(1.3)}100%{transform:translateY(-50px) scale(1);opacity:0}}`, "💥 撞飛！");
      fly.push({ b: boom, t: 0, keep: true });
      toast(`撞飛 ${c.n} 隻！🪙 +${RAM.gold}　金屬廢料 +${RAM.metal}`);
    } else {
      c.done = 2; c.off = now + 2.6; s.minute = Math.min(1070, s.minute + RAM.slowMin); s.energy = Math.max(0, s.energy - RAM.slowEnergy);
      sfx("zombie-hands-slapping-on-metal-van", .9); sfx("zombie-low-raspy-groan", .6); haptic("heavy");
      flashT = .5; flashCol = "rgba(200,20,20,.5)";
      toast(`沒加速，被屍群扒住車身！拖慢 ${RAM.slowMin} 分・⚡-${RAM.slowEnergy}`);
    }
  };
  const stepFx = (dt) => {
    flashT = Math.max(0, flashT - dt);
    flash.style = flashT > 0 ? pos(0, SY, 1, SH) + `background:${flashCol};opacity:${flashT * 3};z-index:159;pointer-events:none` : "display:none";
    for (let i = fly.length - 1; i >= 0; i--) {
      const f = fly[i]; f.t += dt;
      if (f.keep) { if (f.t > 1) { destroy(f.b); fly.splice(i, 1); } continue; }
      const T = 1.2, q = f.t / T, arc = Math.sin(Math.PI * Math.min(1, q)), h = .05 + .24 * arc, x = .3 + f.vx * q * 2.2, y = SY + SH * .9 - .5 * arc;
      zombieAt(f.b, x, y + h * .5, h, f.f, `z-index:261;transform:rotate(${Math.round(f.rot * q)}deg);opacity:${q > .8 ? (1 - q) * 5 : 1};filter:drop-shadow(0 6px 6px rgba(0,0,0,.5))`);
      if (q >= 1) { destroy(f.b); fly.splice(i, 1); }
    }
  };
  upd = (dt) => {
    drawHordes(); stepFx(dt);
    if (!mapTrip) { drawRoad(0, false, dt); return; }
    const TR = mapTrip; TR.boost = Math.max(0, TR.boost - dt); TR.cd = Math.max(0, TR.cd - dt);
    const e0 = ease(Math.min(1, TR.t)), near = TR.enc.some((c) => !c.done && packX(c, e0) < 1.25);
    let rate = near ? .3 : 1; if (TR.boost > 0) rate = near ? 1.5 : 2.2; if (TR.enc.some((c) => c.done === 2 && now < c.off)) rate *= .6;
    TR.t += dt * rate / TR.dur; const k = Math.min(1, TR.t), e = ease(k); TR.e = e;
    for (const c of TR.enc) if (!c.done && packX(c, e) <= .37) resolve(c);
    if (ramB) ramB.text = TR.boost > 0 ? "💨 衝啊！" : near ? "🚐 加速撞！❗" : "🚐 加速撞";
    if (ramRing) ramRing.style = near && TR.boost <= 0 ? pos(.05, .875, .42, .095) + `border:4px solid #ffd27a;border-radius:16px;z-index:219;pointer-events:none;box-shadow:0 0 20px #ffb340;opacity:${.5 + .5 * Math.sin(now * 12)}` : "display:none";
    const [u, v, dx] = along(TR.path, e);
    placeRv(u, v, dx < -.0005, Math.abs(Math.sin(now * 14)) * .004);
    drawRoad(e, k < 1, dt * rate * (k < .1 || k > .9 ? .5 : 1));
    if (k >= 1) { const to = mapTrip.to, min = mapTrip.min; mapTrip = null; if (s.machine === 1&&!oilBlocked(s)) { s.mstart = Math.max(0, s.mstart - min); ripen(s); } s.here = to; s.minute = Math.min(1070, s.minute + min); pickPlace = -1; sfx("car-door-close-thunk", .6); if (PLACES[to].kind === "home") go("dayhub"); else go("place"); }
  };
}
// ---------- 過地圖：從房車後面看出去開車，左右閃、加速撞飛屍群 ----------
// 數字是我的：底速每秒 14、加速 30（1.1 秒，冷卻 2.2）；路長 (6 + 路程×16) 秒的底速距離
const LW = .62; // 三道：左中右的間距（路半寬的比例，我的數字）
const CH = { base: 14, boost: 30, hor: .4, zNear: 2, far: 70, hw: .62, rows: 40, steer: 1.9 };
function chaseScene() {
  const s = own.story, TR = mapTrip, D = DRIVE;
  const from = s.here < PLACES.length ? s.here : 0, dest = TR.to;
  if (!TR.run) {
    const Lt = (6 + pathLen(TR.path) * 16) * CH.base, objs = [];
    TR.enc.forEach((c, ci) => { for (let j = 0; j < c.n; j++) objs.push({ at: c.q * Lt + j * 2.2, ox: ((j + ci) % 3 - 1) * LW, pack: ci, f: j }); });
    const loose = Math.max(3, Math.floor(Lt / 30 * (s.minute >= 990 ? 1.5 : 1))); // 夜路多一半（我的數字）
    for (let i = 0; i < loose; i++) objs.push({ at: Lt * (.12 + .8 * Math.random()), ox: (Math.floor(Math.random() * 3) - 1) * LW, pack: -1, f: i, hop: Math.random() < .45 });
    objs.forEach((o) => { o.done = 0; o.wob = Math.random() * 6; });
    TR.run = { Lt, gas: 1, lane: 0, cam: 0, px: 0, sp: CH.base, boost: 0, cd: 0, slow: 0, objs, trees: Array.from({ length: 18 }, (_, i) => ({ at: i * 4 + 3, side: i % 2 ? 1 : -1, d: 1.5 + Math.random() * 1.2, f: Math.random() < .7 ? 9 : 10 })), hits: 0, curve: 0 };
    if (s.minute >= NIGHTFALL) { sfx("car-headlight-switch-click", .6); sfx("night-crickets-and-distant-owl-ambience", .45); toast("天黑了，只剩車燈照路……小心兩邊的紅眼睛"); }
  }
  const R = TR.run, dusk = s.minute >= DUSK, late = s.minute >= NIGHTFALL;
  // 車燈和天色依時鐘，屍群數量與戰鬥規則維持原值。
  const nk = Math.max(0, Math.min(1, (s.minute - DUSK) / 60)), lights = late;
  const sky = lights ? "linear-gradient(#05061a,#141634 70%,#2a2244)" : late ? "linear-gradient(#2a2148,#7a4a6a 70%,#e08a5a)" : dusk ? "linear-gradient(#5a6aa0,#e7a07a 75%,#f6c88a)" : "linear-gradient(#7ec4e0,#cfe8e6 80%,#e9efd2)";
  el(0, 0, 1, CH.hor + .01, `background:${sky};z-index:0`);
  const hills = el(0, CH.hor - .07, 1, .08, "");
  const rows = Array.from({ length: CH.rows }, () => el(0, 0, 1, .02, ""));
  const pool = (n) => Array.from({ length: n }, () => el(0, 0, .1, .1, "display:none"));
  const tb = pool(R.trees.length), zb = pool(R.objs.length);
  const evs = itinerary(TR.path, from, dest).filter((e) => e.prog > 0).map((e) => ({ ...e, b: el(0, 0, .1, .1, "display:none"), tag: el(0, 0, .3, .03, "display:none", PLACES[e.i].name) }));
  const rod = el(0, 0, .1, .1, "display:none"), meat = el(0, 0, .1, .1, "display:none"), tail = el(0, 0, .1, .1, "display:none"); const belt = el(0, 0, .1, .1, "display:none"), hitch = el(0, 0, .1, .1, "display:none"); // 開車時車尾的跑步機跟著車走（創作者：停車固定、發動跟著走）
  const van = el(0, 0, .1, .1, ""), dust = el(0, 0, .1, .1, "display:none");
  const flash = el(0, 0, 1, 1, "display:none"), speedL = el(0, 0, 1, 1, "display:none");
  if (lights) { el(.12, .05, .12, .12 * W / H, "background:radial-gradient(circle at 40% 40%,#fffbe6,#e9dfb8 55%,transparent 62%);z-index:1;pointer-events:none;filter:drop-shadow(0 0 12px #fff3c0)"); el(0, 0, 1, CH.hor - .06, "background:radial-gradient(1px 1px at 20% 30%,#fff,transparent),radial-gradient(1px 1px at 70% 15%,#fff,transparent),radial-gradient(1.5px 1.5px at 45% 22%,#fff,transparent),radial-gradient(1px 1px at 85% 35%,#fff,transparent),radial-gradient(1px 1px at 33% 10%,#fff,transparent),radial-gradient(1.5px 1.5px at 60% 32%,#fff,transparent);z-index:1;pointer-events:none"); }
  const dark = lights ? el(0, 0, 1, 1, "") : null, beam = lights ? el(0, 0, 1, 1, "") : null, tailL = lights ? el(0, 0, .1, .1, "") : null;
  const eyes = lights ? pool(R.objs.length) : [];
  const shade = !lights && (late || dusk) ? el(0, 0, 1, 1, `background:${late ? "rgba(30,20,70,.32)" : "rgba(120,60,40,.12)"};z-index:170;pointer-events:none`) : null;
  hud(`開往${PLACES[dest].name}`);
  const bar = el(.05, .135, .9, .022, "background:rgba(40,27,18,.7);border:2px solid #c9a46a;border-radius:8px;z-index:205;pointer-events:none");
  const barFill = el(.055, .139, .1, .014, "");
  const info = el(.05, .162, .62, .032, `font:800 ${fs(.7)} sans-serif;color:#fff3d6;text-shadow:0 1px 3px #000;z-index:205;pointer-events:none`, "");
  button(.7, .162, .25, .04, "跳過 ▸", () => { R.skip = true; }, "ghost", 210, .75);
  const combo = el(.1, .23, .8, .08, "display:none");
  const warn = el(.2, .3, .6, .04, "display:none", "❗ 前方感染者：按住下面「💨 按住衝」撞飛");
  const ring = el(.53, .835, .44, .12, "display:none");
  const shift = (d) => { const nl = Math.max(-1, Math.min(1, R.lane + d)); if (nl === R.lane) { haptic("soft"); return toast("已經是最外側車道了。"); } R.lane = nl; sfx("quick-whoosh-swing", .45); haptic("soft"); };
  const lB = button(.165, .875, .175, .085, "◀", () => shift(-1), "main", 220, 1.6);
  const rB = button(.66, .875, .175, .085, "▶", () => shift(1), "main", 220, 1.6);
  const boostB = button(.37, .85, .26, .115, "💨 衝撞", () => { if (R.gas > .08) { sfx("old-van-engine-rev-roar-boost", .8); haptic("soft"); } }, "hot", 220, 1.1);
  const gasBar = el(.39, .838, .22, .008, "");
  boostB.style += ";border-radius:50%;";
  el(.02, .965, .96, .025, `font:700 ${fs(.6)} sans-serif;color:#fff3d6;text-shadow:0 1px 3px #000;z-index:205;pointer-events:none;text-align:center`, "◀ ▶ 換道・按住衝撞（也能按著左右小滑）");
  const fly = []; let flashT = 0, flashCol = "", comboN = 0, comboT = 0;
  const yOf = (z) => CH.hor + (1 - CH.hor) * CH.zNear / z;
  const hwOf = (z) => CH.hw * CH.zNear / z;
  const curveAt = (z) => R.curve * Math.pow(z / CH.far, 2) * .9;
  const cxOf = (z) => .5 + curveAt(z) - R.px * hwOf(z);
  const packDone = (ci) => { const ms = R.objs.filter((o) => o.pack === ci); if (ms.some((o) => !o.done)) return; s.rammed |= 1 << TR.enc[ci].i; if (ms.every((o) => o.done === 1)) { s.items[1] += RAM.metal; s.gold += RAM.gold; toast(`整群撞飛！🪙 +${RAM.gold}　金屬廢料 +${RAM.metal}`); sfx("coins-and-wood-reward-jingle", .6); } };
  function smash(o) {
    o.done = 1; s.kills += 1; s.gold += D.gold; R.hits += 1; comboN = comboT > 0 ? comboN + 1 : 1; comboT = 1.8;
    sfx("car-crash-heavy-thump-body-hit", .85); if (comboN > 1) sfx("zombie-snarl-lunge", .45); haptic("heavy");
    flashT = .16; flashCol = "rgba(255,250,230,.55)";
    const side = o.ox - R.px >= 0 ? 1 : -1;
    fly.push({ b: el(0, 0, .1, .1, ""), t: 0, x: .5 + (o.ox - R.px) * .3, vx: side * (.35 + Math.random() * .3), rot: side * (600 + Math.random() * 500), f: o.f % 4 });
    if (o.pack >= 0) packDone(o.pack);
  }
  function grab(o) {
    o.done = 2; R.slow = 1.2; const pk = o.pack >= 0; if (pk) s.energy = Math.max(0, s.energy - D.hurt);
    sfx("zombie-hands-slapping-on-metal-van", .9); sfx("zombie-low-raspy-groan", .5); haptic("heavy");
    flashT = .45; flashCol = "rgba(200,20,20,.45)"; toast(pk ? `沒衝撞，被屍群扒住車身・⚡-${D.hurt}　按住下面「💨」` : "被一隻扒了一下，車慢下來了・按住「💨」撞飛牠");
    if (o.pack >= 0) packDone(o.pack);
  }
  upd = (dt) => {
    // 換道：左右箭頭、左右滑、或搖桿往左右推一下
    const st = s.move, sr = st ? st.right : 0;
    if (Math.abs(sr) > .55 && !R.sl) { R.sl = true; shift(sr > 0 ? 1 : -1); } else if (Math.abs(sr) < .3) R.sl = false;
    if (pointer.down && !R.pd) { R.pd = true; R.sx = pointer.x; R.sw = false; }
    if (pointer.down && R.pd && !R.sw && Math.abs(pointer.x - R.sx) > W * .09) { R.sw = true; shift(pointer.x > R.sx ? 1 : -1); }
    if (!pointer.down) R.pd = false;
    const steer = Math.max(-1, Math.min(1, (R.lane * LW - R.px) * 3));
    // 衝撞：按住一直衝，油條 3 秒用完，放開 2.5 秒回滿（我的數字）
    const hold = boostB.press && boostB.press.held;
    // 單手：按住衝撞往左右滑就換道（每滑 0.12 畫面寬一道，我的數字）
    if (hold) { if (R.hx === undefined) R.hx = pointer.x; else if (Math.abs(pointer.x - R.hx) > W * .07) { shift(pointer.x > R.hx ? 1 : -1); R.hx = pointer.x; } } else R.hx = undefined;
    if (hold && R.gas > 0) { R.gas = Math.max(0, R.gas - dt / 3); R.boost = .12; if (R.gas === 0) { sfx("old-van-engine-sputter-stall", .4); } } else if (!hold) R.gas = Math.min(1, R.gas + dt / 2.5);
    R.boost = Math.max(0, R.boost - dt); R.cd = 0; R.slow = Math.max(0, R.slow - dt); comboT = Math.max(0, comboT - dt);
    const off = false;
    const want = (R.boost > 0 ? CH.boost : CH.base) * (R.slow > 0 ? .5 : 1) * (off ? .7 : 1);
    R.sp += (want - R.sp) * Math.min(1, dt * (R.boost > 0 ? 6 : 2.5));
    R.cam += R.sp * dt;
    R.curve = Math.sin(R.cam * .013) * .8 + Math.sin(R.cam * .031 + 1) * .35;
    R.px += (R.lane * LW - R.px) * Math.min(1, dt * 14);
    const k = Math.min(1, R.cam / R.Lt);
    // 遠山
    hills.style = pos(0, CH.hor - .07, 1, .08) + `background:radial-gradient(ellipse 18% 100% at ${50 - R.curve * 30}% 100%,#4e7a4a 60%,transparent 62%),radial-gradient(ellipse 25% 90% at ${15 - R.curve * 20}% 100%,#5d8a55 60%,transparent 62%),radial-gradient(ellipse 22% 80% at ${85 - R.curve * 25}% 100%,#5d8a55 60%,transparent 62%);z-index:1;pointer-events:none;${late ? "filter:brightness(.55) hue-rotate(20deg);" : ""}`;
    // 路：一條條橫帶
    const hgt = (1 - CH.hor) / CH.rows;
    rows.forEach((b, i) => {
      const y = CH.hor + i * hgt, z = CH.zNear * (1 - CH.hor) / (y + hgt / 2 - CH.hor), band = Math.floor((z + R.cam) / 3.2) % 2;
      const cx = cxOf(z) * 100, hw = hwOf(z) * 100, rum = hw * .1, ln = hw * .035;
      const g1 = band ? "#7fa85a" : "#749e50", rm = band ? "#e9e2d0" : "#b8432c", rd = band ? "#77716a" : "#716b64";
      const L0 = cx - hw, R0 = cx + hw;
      const lane = band ? `${rd} ${cx - ln}%,#f6ead2 ${cx - ln}%,#f6ead2 ${cx + ln}%,${rd} ${cx + ln}%,` : "";
      b.style = `position:absolute;left:${px(L)};top:${px(T + y * H)};width:${px(W)};height:${px(hgt * H + 1)};z-index:2;pointer-events:none;background:linear-gradient(90deg,${g1} ${L0 - rum}%,${rm} ${L0 - rum}%,${rm} ${L0}%,${rd} ${L0}%,${lane}${rd} ${R0}%,${rm} ${R0}%,${rm} ${R0 + rum}%,${g1} ${R0 + rum}%)`;
    });
    // 路邊的樹
    R.trees.forEach((t, i) => {
      let z = t.at - R.cam; if (z < 1) { t.at += 72; t.d = 1.5 + Math.random() * 1.2; z = t.at - R.cam; }
      const b = tb[i]; if (z > CH.far) { b.style = "display:none"; return; }
      const y = yOf(z), hw = hwOf(z), x = cxOf(z) + t.side * t.d * hw, h = (t.f === 9 ? .75 : .45) * hw * 1.4, w = h * H / W;
      move(b, x - w / 2, y - h, w, h, spr(t.f) + `z-index:${100 + Math.round((CH.far - z) * 1.2)};pointer-events:none;${late ? "filter:brightness(.6);" : ""}`);
    });
    // 途經的地點
    for (const e of evs) {
      const z = e.prog * R.Lt - R.cam;
      if (z < 1.2 || z > CH.far) { e.b.style = "display:none"; e.tag.style = "display:none"; continue; }
      const y = yOf(z), hw = hwOf(z), x = cxOf(z) + (e.i === dest ? 0 : 1.9) * hw, h = 1.1 * hw * 1.4, w = h * H / W;
      move(e.b, x - w / 2, y - h, w, h, spr(ROADSIDE[e.i]) + `z-index:${100 + Math.round((CH.far - z) * 1.2)};pointer-events:none`);
      move(e.tag, x - .15, y - h - .035, .3, .03, `display:flex;align-items:center;justify-content:center;background:${e.i === dest ? "#c8643c" : "rgba(40,27,18,.85)"};color:#fff3d6;border-radius:6px;font:800 ${fs(.6)} sans-serif;z-index:${101 + Math.round((CH.far - z) * 1.2)};pointer-events:none`);
    }
    // 感染者
    let near = false;
    R.objs.forEach((o, i) => {
      const b = zb[i], z = o.at - R.cam;
      if (o.done === 1 || z < .9 || z > CH.far) { b.style = "display:none"; if (eyes[i]) eyes[i].style = "display:none"; if (!o.done && z < .9) { o.done = 3; if (o.pack >= 0) packDone(o.pack); } return; }
      o.wob += dt; if (o.hop && !o.hopped && z < 32 && !o.done) { o.hopped = true; o.tx = R.lane * LW; } if (o.tx !== undefined) o.ox += (o.tx - o.ox) * Math.min(1, dt * 4); // 有些會換到你這道
      if (!o.done && z < 22 && Math.abs(o.ox - R.px) < .6) near = true;
      if (!o.done && z < 2.9 && z > 1.6 && Math.abs(o.ox - R.px) < .35) { if (R.boost > 0) smash(o); else grab(o); if (o.done === 1) { b.style = "display:none"; if (eyes[i]) eyes[i].style = "display:none"; return; } }
      const y = yOf(z), hw = hwOf(z), x = cxOf(z) + o.ox * hw, h = .6 * hw * 1.4, gone = o.done === 2;
      zombieAt(b, x, y, h, Math.floor(o.wob * 5 + o.f) % 4, `z-index:${100 + Math.round((CH.far - z) * 1.2)};${o.ox > R.px ? "transform:scaleX(-1);" : ""}filter:${gone ? "brightness(.7) sepia(.4)" : "drop-shadow(0 3px 2px rgba(0,0,0,.4))" + (z < 22 && Math.abs(o.ox - R.px) < .6 ? " drop-shadow(0 0 5px #ff3a20)" : "")}${late ? " brightness(.75)" : ""}`);
      if (eyes[i]) { const ew = Math.max(.012, h * .35 * W / H); move(eyes[i], x - ew / 2, y - h * .86, ew, ew * .4 * W / H, gone ? "display:none" : `background:radial-gradient(circle at 25% 50%,#ff4a2a 0 18%,transparent 30%),radial-gradient(circle at 75% 50%,#ff4a2a 0 18%,transparent 30%);z-index:195;pointer-events:none;filter:drop-shadow(0 0 3px #ff2a10);opacity:${.6 + .4 * Math.sin(o.wob * 3 + i)}`); }
    });
    // 房車（從後面看）
    const vw = .44, vh = vw * W / H, tilt = steer * 6, bob = Math.abs(Math.sin(now * 15)) * .004 * (R.sp / CH.base), sh = flashT > 0 ? Math.sin(now * 60) * .006 : 0;
    const vx = .5 - vw / 2 + sh, vy = .9 - vh - bob;
    move(van, vx, vy, vw, vh, (ART.vanRear ? `background:url(${ART.vanRear}) center bottom/contain no-repeat;` : spr(8)) + `z-index:900;pointer-events:none;transform:rotate(${tilt}deg);filter:drop-shadow(0 8px 4px rgba(0,0,0,.45))${R.boost > 0 ? " drop-shadow(0 0 14px rgba(255,190,80,.9))" : ""}`);
    move(dust, .5 - vw * .6, .86, vw * 1.2, .07, R.boost > 0 || off ? `background:radial-gradient(ellipse,rgba(230,210,170,${R.boost > 0 ? .75 : .5}),transparent 70%);z-index:901;pointer-events:none;transform:scale(${1 + .15 * Math.sin(now * 30)})` : "display:none");
    if (lights) { // 夜路：四周黑，車燈往前照出一個光區
      const bx = 50 + steer * 7 + R.curve * 5, ly = (vy + vh * .45) * 100, a = .78 + .17 * nk, fl = Math.random() < .015 ? .5 : 0;
      dark.style = pos(0, 0, 1, 1) + `background:radial-gradient(ellipse 30% 21% at ${bx}% 61%,rgba(0,0,0,0) 0%,rgba(0,0,0,0) 42%,rgba(4,6,22,${a * .8}) 78%,rgba(2,3,14,${a}) 100%);z-index:192;pointer-events:none`;
      beam.style = pos(0, 0, 1, 1) + `background:linear-gradient(rgba(255,236,170,0) 40%,rgba(255,236,170,${.2 - fl * .3 + (R.boost > 0 ? .08 : 0)}) 85%);clip-path:polygon(${bx - 9}% ${ly}%,${bx + 9}% ${ly}%,${bx + 30}% 44%,${bx - 30}% 44%);z-index:193;pointer-events:none`;
      const tr = px(W * vw * .07); move(tailL, vx, vy + vh * .58, vw, vh * .22, `background:radial-gradient(circle ${tr} at 15% 50%,rgba(255,60,40,.95),rgba(255,40,30,.35) 45%,transparent),radial-gradient(circle ${tr} at 85% 50%,rgba(255,60,40,.95),rgba(255,40,30,.35) 45%,transparent);z-index:905;pointer-events:none;transform:rotate(${tilt}deg)`);
    }
    if (s.machine === 1) { // 車尾：活捉的感染者追著吊肉跑
      const sw = Math.sin(now * 12) * .01;
      move(rod, .5 + .02, vy + vh * .55, .012, .1, "background:#5b3a22;border-radius:3px;z-index:902;pointer-events:none;transform:rotate(25deg);transform-origin:top");
      move(meat, .5 + .04 + sw, vy + vh * .55 + .085, .045, .045 * W / H, "background:radial-gradient(circle at 40% 40%,#e88a7a,#b8433a 60%,#7a2a22);border:2px solid #f3e3c3;border-radius:45% 55% 50% 50%;z-index:903;pointer-events:none");
      zombieAt(tail, .56 + sw * .5, 1.0 + Math.abs(Math.sin(now * 12)) * .006, .16, Math.floor(now * 12) % 4, "z-index:904;filter:brightness(.8)");
      move(hitch, .555, vy + vh * .8, .01, .2, "z-index:902;pointer-events:none;background:linear-gradient(90deg,#2c3034,#8a9298,#2c3034);border-radius:3px");
      move(belt, .45, .955, .22, .05, `z-index:903;pointer-events:none;border-radius:8px;border:3px solid #8a5a2b;background:repeating-linear-gradient(0deg,#2b2f33 0 7px,#454b51 7px 11px);background-position:0 ${(now * 90).toFixed(1)}px;box-shadow:0 5px 0 #6b4423`);
    } else { belt.style = "display:none"; hitch.style = "display:none"; rod.style = "display:none"; meat.style = "display:none"; tail.style = "display:none"; }
    speedL.style = R.boost > 0 ? pos(0, 0, 1, 1) + "background:radial-gradient(ellipse at 50% 42%,transparent 45%,rgba(255,240,210,.35) 100%);z-index:160;pointer-events:none" : "display:none";
    flashT = Math.max(0, flashT - dt);
    flash.style = flashT > 0 ? pos(0, 0, 1, 1) + `background:${flashCol};opacity:${Math.min(1, flashT * 4)};z-index:930;pointer-events:none` : "display:none";
    for (let i = fly.length - 1; i >= 0; i--) {
      const f = fly[i]; f.t += dt; const q = f.t / 1.1, arc = Math.sin(Math.PI * Math.min(1, q)), h = .22 + .3 * arc;
      zombieAt(f.b, f.x + f.vx * q, .82 - .45 * arc + h * .3, h, f.f, `z-index:940;transform:rotate(${Math.round(f.rot * q)}deg);opacity:${q > .8 ? (1 - q) * 5 : 1};filter:drop-shadow(0 8px 6px rgba(0,0,0,.5))`);
      if (q >= 1) { destroy(f.b); fly.splice(i, 1); }
    }
    move(combo, .1, .23, .8, .08, comboT > 0 ? `display:flex;align-items:center;justify-content:center;font:900 ${fs(comboN > 2 ? 2.3 : 1.8)} sans-serif;color:#ffd27a;text-shadow:0 3px 0 #7a3218,0 0 16px #ff8a30;z-index:950;pointer-events:none;opacity:${Math.min(1, comboT * 2)}` : "display:none");
    combo.text = comboN > 1 ? `💥 連撞 ×${comboN}！` : "💥 撞飛！";
    move(warn, .2, .3, .6, .04, near && R.boost <= 0 ? `display:flex;align-items:center;justify-content:center;background:#b8282a;color:#fff;border-radius:8px;font:900 ${fs(.7)} sans-serif;z-index:951;pointer-events:none;opacity:${.7 + .3 * Math.sin(now * 12)}` : "display:none");
    ring.style = near && R.boost <= 0 && R.gas > .08 ? pos(.355, .84, .29, .135) + `border:4px solid #ffd27a;border-radius:16px;z-index:219;pointer-events:none;box-shadow:0 0 20px #ffb340;opacity:${.5 + .5 * Math.sin(now * 12)}` : "display:none";
    boostB.text = R.boost > 0 ? "💨 衝啊！" : R.gas < .08 ? "💨 回氣中" : "💨 按住衝";
    gasBar.style = pos(.39, .838, .22 * R.gas, .008) + `background:${R.gas < .25 ? "#ff6a3a" : "#ffd27a"};border-radius:4px;z-index:230;pointer-events:none;box-shadow:0 0 4px rgba(0,0,0,.5)`;
    barFill.style = pos(.055, .139, .89 * k, .014) + "background:linear-gradient(90deg,#ffd27a,#c8643c);border-radius:6px;z-index:206;pointer-events:none";
    info.text = `🚐 → ${PLACES[dest].name}　🧟 這趟 ${R.hits}　⚡${s.energy}`;
    if (k >= 1 || R.skip) {
      const min = TR.min; mapTrip = null;
      if (s.machine === 1&&!oilBlocked(s)) { s.mstart = Math.max(0, s.mstart - min); ripen(s); }
      s.here = dest; s.minute = Math.min(1070, s.minute + min); pickPlace = -1; sfx("car-door-close-thunk", .6);
      if (R.hits) toast(`這趟撞飛 ${R.hits} 隻・🪙 +${R.hits * D.gold}`);
      if (PLACES[dest].kind === "home") go("dayhub"); else go("place");
    }
  };
}
let fightKey = "";
function placeScene() {
  const s = own.story, p = PLACES[s.here] || PLACES[0], bit = 1 << s.here, done = (s.visited & bit) !== 0;
  const back = () => go("map");
  if(!s.here||!PLACES[s.here]){safeHome(s);return;}
  if(p.kind!=='road'||fightKey!==s.day+':'+s.here)button(.034,.076,.265,.048,'免費返營',()=>safeHome(s),'ghost',215,.74);
  if(sundown(s)&&(!done||p.kind==='scav')){backAtDusk(s);return;}
  if (p.kind === "scav") {
    const site = SITES[p.site];
    bg(ART[site.art]); hud(`${p.name}：搜刮一次`);
    if (done) { dialog(p.name, null, "這裡今天已經翻過了，明天再來。", [...(s.day>=DAYS.daily && !(s.played & 4) ? [["🃏 翻後面的櫃子", () => startMini("flip")]] : []), ["◂ 回地圖", back]]); return; }
    dialog(p.name, null, `${site.text}\n搜刮要 ${site.minutes} 分鐘、體力 ${site.energy}（你有 ${s.energy}）。`, [["開始搜刮", () => openSearch(s,p.site)], ["◂ 回地圖", back]]);
    return;
  }
  crop(p, "filter:saturate(1.05)");
  el(0, 0, 1, 1, "background:linear-gradient(rgba(0,0,0,0) 45%, rgba(20,12,6,.55));z-index:1;pointer-events:none");
  hud(p.name);
  if (p.kind === "farm") {
    const crops = [[3, 2, 3], [4, 1, 1], [3, 1, 2]];
    if (done) { dialog(p.name, null, "今天的菜已經收過了。土裡的蘿蔔還在長，明天再來。", [["◂ 回地圖", back]]); return; }
    dialog(p.name, null, s.day === 1 ? "柵欄裡的蘿蔔剛冒出頭，有幾根已經可以拔了。村民說：「拔吧，大家分著吃。」" : "雨水讓菜長得很快。蘿蔔、藥草，挑熟的收。", [["收成（20 分）", () => {
      s.visited |= bit; s.minute = Math.min(1070, s.minute + 20); for (let j = 0; j < 13; j++) s.got[j] = 0;
      for (const [it, a, z] of crops) s.got[it] += a + Math.floor(Math.random() * (z - a + 1));
      for (let j = 0; j < 13; j++) receive(s,j,s.got[j]);
      sfx("pulling-vegetables-from-soil", .8); toast(`收成：${s.got.map((n, j) => n ? ITEMS[j] + " +" + n : "").filter(Boolean).join("、")}`); dirty = true;
    }], ["◂ 回地圖", back]]);
    return;
  }
  if (p.kind === "outpost") {
    const yard = !(s.played & 8) ? [["🧟 幫忙守院子", () => startMini("zuma")]] : [];
    if (done) { dialog("居民據點", null, yard.length ? "鄰居大叔跑過來：「圍籬外面又排了一串感染者，幫我們守一下院子！」（體力 10）" : "院子裡晾著衣服，鄰居們正在午睡。明天再來坐坐吧。", [...yard, ["◂ 回地圖", back]]); return; }
    const gift = s.day % 2 ? [7, 2] : [2, 2];
    dialog("鄰居阿姨", null, s.day === 1 ? "「新來的？房車停營地那邊對吧。拿去，水要省著喝。」她塞給你兩瓶水，又看了你很久：「……你好像不是第一次來。」" : `「又是你呀。」她笑著遞來${ITEMS[gift[0]]}。「晚上關好門，外面的東西越來越多了。」`, [["道謝收下", () => { s.visited |= bit; s.items[gift[0]] += gift[1]; s.minute = Math.min(1070, s.minute + 20); sfx("soft-paper-page-turn", .5); toast(`${ITEMS[gift[0]]} +${gift[1]}`); dirty = true; }], ...yard, ["◂ 回地圖", back]]);
    return;
  }
  if (p.kind === "market" && s.day>=6 && s.region === 1 && !(s.chap & 4)) {
    if(farmerSeen===-2){farmerQuest(s,p,()=>{farmerSeen=-1;back();});return;}
    button(.32,.075,.38,.05,"老農 · 綁法",()=>{farmerSeen=-2;dirty=true;},"main",220,.8);
  }
  if (p.kind === "market") {
    el(.05, .14, .9, .52, "background:rgba(241,226,194,.96);border:4px solid #6b4423;border-radius:14px;z-index:10");
    el(.09, .16, .82, .045, `font:900 ${fs(1.1)} sans-serif;color:#4a2f1c;z-index:11`, `${p.name}市集　🪙${s.gold}`);
    el(.09, .205, .82, .03, `font:600 ${fs(.7)} sans-serif;color:#7a6a55;z-index:11`, s.day === 3 ? "超市被洗劫，罐頭漲到三倍" : s.day === 5 ? "雨後藥局缺貨，繃帶漲到三倍" : "賣出是買價的一半");
    MARKET.forEach(([it, base], r) => {
      const y = .245 + r * .08, pr = price(it, base, s.day), sell = Math.floor(pr / 2);
      el(.09, y, .82, .07, "background:#fff8e6;border:2px solid #c9a46a;border-radius:10px;z-index:11");
      el(.11, y + .007, .1, .1 * W / H, `background:url(${ART.items}) ${(it % 4) * 33.333}% ${Math.floor(it / 4) * 33.333}%/400% 400% no-repeat;z-index:12`);
      el(.23, y + .008, .28, .055, `font:800 ${fs(.78)} sans-serif;color:#3b2516;z-index:12;line-height:1.3`, `${ITEMS[it]} ×${s.items[it]}\n${pr} 🪙`);
      button(.52, y + .012, .18, .046, "買", () => { if (s.gold < pr) { toast("金幣不夠"); return; } s.gold -= pr; receive(s,it,1); sfx("coins-and-wood-reward-jingle", .4); dirty = true; }, "hot", 13, .8);
      button(.72, y + .012, .17, .046, `賣 ${sell}`, () => { if (!s.items[it]) { toast("沒有可以賣的"); return; } s.items[it] -= 1; s.gold += sell; sfx("coins-and-wood-reward-jingle", .4); dirty = true; }, "main", 13, .72);
    });
    button(.3, .88, .4, .065, "◂ 回地圖", back, "ghost", 220, .9);
    return;
  }
  if (p.kind === "road") { roadFight(s, p, bit, done, back); return; }
}
// ---------- 打怪：點牠打、看到 ❗ 按防守、防守成功就反擊（雛形的攻擊／防守反擊）----------
// o: { n, hp, lesson, onEnd(lastDowned) }  lesson：一隻、不扣體力，牠撲之前會慢動作等你按防守
function brawl(o) {
  const s = own.story;
  let over = false, wait = 0, hits = 0, stage = 0, sCd = 0, hurtT = 0, hurtX = .5;
  const pops = [];
  const hurt = el(0, 0, 1, 1, "z-index:190;pointer-events:none");
  const info = el(.05, .135, .9, .045, `display:flex;align-items:center;justify-content:center;font:800 ${fs(.9)} sans-serif;color:#fff3d6;text-align:center;text-shadow:0 2px 3px #000;background:rgba(40,27,18,.6);border-radius:10px;z-index:200;pointer-events:none`, "");
  const zs = [];
  for (let i = 0; i < o.n; i++) {
    const b = el(0, 0, .1, .1, "", undefined, true);
    const z = { b, hp: o.hp, y: 0, x: o.n === 1 ? .5 : .25 + i * .25, t: -i * 1.6, flash: 0, wind: 0, idle: 1.4 + i * .9, dead: false, down: false,
      bang: el(0, 0, .1, .06, `display:none`, "❗"), bar: el(0, 0, .1, .012, "display:none") };
    btns.push([b, () => hit(z)]);
    zs.push(z);
  }
  const ring = el(.54, .825, .44, .11, "display:none");
  const shield = button(.56, .835, .4, .09, "🛡 防守", () => block(), "hot", 220, 1.25);
  const pop = (x, y, t, c = "#fff") => { const f = el(x - .15, y, .3, .05, `display:flex;align-items:center;justify-content:center;font:900 ${fs(1.3)} sans-serif;color:${c};text-shadow:0 2px 0 #3b2516,0 0 10px #000;z-index:180;pointer-events:none;animation:pp .7s ease-out forwards;@keyframes pp{0%{transform:scale(.4);opacity:1}30%{transform:scale(1.2)}100%{transform:translateY(-40px);opacity:0}}`, t); pops.push([f, now + .8]); };
  const zxy = (z) => { const e = z.y, h = .14 + .26 * e; return [.5 + (z.x - .5) * (.4 + .6 * e), .42 + .4 * e, h]; };
  const fell = (z) => {
    const alive = zs.filter((q) => q.hp > 0).length;
    if (alive === 0 && o.down) { z.down = true; sfx("body-falling-on-dirt-thud", .7); }
    else { z.dead = true; destroy(z.b); destroy(z.bang); destroy(z.bar); sfx("cartoon-poof-small", .6); }
    if (alive === 0) { over = true; sfx("victory-fanfare-short-brass", .6); haptic("heavy"); }
  };
  function hit(z) {
    if (over || z.hp <= 0 || z.t < 0) return;
    z.hp -= BRAWL.hit; z.flash = .15; z.y = Math.max(0, z.y - .03); hits++;
    sfx("heavy-melee-whack-hit", .7); haptic("soft");
    const [x, y, h] = zxy(z); pop(x, y - h * .8, "-1");
    if (z.hp <= 0) fell(z);
  }
  function block() {
    if (over) return;
    const z = zs.find((q) => q.hp > 0 && q.wind > 0);
    if (z) {
      z.wind = 0; z.idle = 2 + Math.random() * 1.2; z.hp -= BRAWL.counter; z.flash = .3; z.y = Math.max(.25, z.y - .14);
      sfx("metal-shield-block-clang", .8); sfx("heavy-melee-whack-hit", .8); haptic("heavy");
      const [x, y, h] = zxy(z); pop(x, y - h, "反擊！-2", "#ffd27a");
      if (o.lesson && stage === 2) stage = 3;
      if (z.hp <= 0) fell(z);
      return;
    }
    if (sCd > 0) return toast("等驚嘆號亮起再反擊。"); sCd = .6; sfx("quick-whoosh-swing", .5); toast("太早了：看到 ❗ 再按防守");
  }
  function strike(z) {
    z.idle = 1.8 + Math.random() * 1.4;
    sfx("zombie-snarl-lunge", .7); haptic("heavy");
    hurtT = .9; hurtX = zxy(z)[0];
    if (!o.lesson) { s.energy = Math.max(0, s.energy - BRAWL.hurt); toast(`被抓傷了・體力 -${BRAWL.hurt}`); }
  }
  upd = (rdt) => {
    for (let i = pops.length - 1; i >= 0; i--) if (now > pops[i][1]) { if (pops[i][0].style !== undefined) destroy(pops[i][0]); pops.splice(i, 1); }
    hurtT = Math.max(0, hurtT - rdt);
    hurt.style = pos(0, 0, 1, 1) + `z-index:190;pointer-events:none;${hurtT > 0 ? `background:radial-gradient(ellipse at ${Math.round(hurtX * 100)}% 60%, transparent 35%, rgba(200,20,20,${hurtT * .7}) 100%)` : ""}`;
    if (over) { wait += rdt; if (wait > .9 && wait < 9) { wait = 99; o.onEnd(zs.find((z) => z.down)); } }
    const dt = o.lesson && stage === 2 ? rdt * .25 : rdt;
    sCd -= rdt;
    let winding = zs.some((z) => z.hp > 0 && z.wind > 0);
    for (const z of zs) {
      if (z.dead) continue;
      z.t += dt; z.flash = Math.max(0, z.flash - rdt);
      if (z.down) { const [x, y, h] = zxy(z), w = h * .744 * H / W; move(z.b, x - w / 2, y - h * .55, w, h, `background:url(${ART.zombie}) 0% 0%/400% 100% no-repeat;image-rendering:pixelated;pointer-events:none;z-index:60;transform:rotate(82deg);filter:brightness(.65) saturate(.6);`); z.bang.style = "display:none"; z.bar.style = "display:none"; continue; }
      if (z.t < 0) { z.b.style = "display:none"; continue; }
      if (!over) {
        if (z.y < .62) z.y = Math.min(.62, z.y + dt * .12);
        else if (z.wind > 0) { if (!o.lesson) { z.wind -= dt; if (z.wind <= 0) strike(z); } }
        else { z.idle -= dt; if (z.idle <= 0 && !winding && (!o.lesson || hits >= 2)) { z.wind = BRAWL.windup; winding = true; sfx("zombie-low-raspy-groan", .8); if (o.lesson) stage = 2; } }
      }
      const [x, y, h] = zxy(z), w = h * .744 * H / W, wd = z.wind > 0, sh = wd ? Math.sin(now * 40) * .004 : 0;
      move(z.b, x - w / 2 + sh, y - h, w, h, `background:url(${ART.zombie}) ${(Math.floor(z.t * 5) % 4) * 33.333}% 0%/400% 100% no-repeat;image-rendering:pixelated;z-index:${20 + Math.round(z.y * 50)};${z.flash > 0 ? "filter:brightness(2.4) saturate(.2);" : wd ? "filter:sepia(1) saturate(5) hue-rotate(-35deg) brightness(1.05) drop-shadow(0 0 8px #ff3a20);transform:scale(1.1);" : "filter:brightness(.95);"}`);
      move(z.bang, x - .05, y - h - .07, .1, .06, wd ? `display:flex;align-items:center;justify-content:center;font:900 ${fs(2)} sans-serif;z-index:95;pointer-events:none;transform:scale(${1 + .2 * Math.sin(now * 20)})` : "display:none");
      move(z.bar, x - .06, y - h - .012, .12 * Math.max(0, z.hp) / o.hp, .012, `background:#e04a3a;border:1px solid #3b2516;border-radius:4px;z-index:94;pointer-events:none`);
    }
    const alive = zs.filter((z) => z.hp > 0).length;
    ring.style = pos(.54, .825, .44, .11) + (o.lesson && stage === 2 ? `border:4px solid #ffd27a;border-radius:16px;z-index:219;pointer-events:none;box-shadow:0 0 20px #ffb340;opacity:${.5 + .5 * Math.sin(now * 10)}` : "display:none");
    info.text = over ? (o.down ? "倒下了……牠還在動" : "打退了！")
      : o.lesson ? (stage === 2 ? "❗ 牠要撲了！快按右下「🛡 防守」" : stage === 3 ? "反擊成功！再點牠，收尾" : hits >= 2 ? "很好。注意牠的動作……" : "① 點感染者打牠")
      : `點牠打・看到 ❗ 按防守　還剩 ${alive} 隻　⚡${s.energy}`;
  };
}

let upstairs = "dayhub", lessonOn = false, rearTalk=false;
function fightLesson() {
  const s = own.story, who = PICK[s.pick] || "police", name = s.pick ? CARDS[s.pick - 1].name : "隊友";
  bg(ART.alley, "filter:brightness(.85)");
  hud("第一章教學：打怪");
  if (!lessonOn) {
    el(.6, .4, .36, .3, `background:url(${ART[who]}) center bottom/contain no-repeat;z-index:3`);
    dialog(name, who, `回房車的路上，一隻感染者從垃圾桶後面爬出來。\n${name}：「別慌，我教你。點牠打，看牠要撲就擋，擋住了順手還一下。」`, [["上前 ▸", () => { lessonOn = true; dirty = true; }]]);
    return;
  }
  el(.72, .52, .26, .24, `background:url(${ART[who]}) center bottom/contain no-repeat;z-index:15;pointer-events:none;opacity:.95`);
  brawl({ n: 1, hp: 5, lesson: true, onEnd: () => {
    lessonOn = false; clear(); bg(ART.alley, "filter:brightness(.9)"); hud("第一章教學：打怪");
    el(.05, .15, .9, .2, "background:rgba(241,226,194,.96);border:4px solid #6b4423;border-radius:14px;z-index:10");
    el(.08, .165, .84, .17, `font:800 ${fs(.95)} sans-serif;color:#3b2516;line-height:1.7;z-index:11;white-space:pre-wrap`, "打怪三件事\n① 點感染者：-1\n② 看到 ❗：按「🛡 防守」\n③ 擋住了自動反擊：-2");
    dialog(name, who, "「漂亮。白天去村外公路就是這樣打。晚上的弩塔會自己射，你只要補刀。」", [["回房車 ▸", () => { s.lesson |= 1; go("dayhub"); }]]);
  } });
}

function captureReason(s) {
  if (s.day < MILL.unlockDay) return "第 3 日開放活捉";
  if (s.caught || s.machine) return "車尾只綁得下一隻";
  return "";
}
function millGoal(s) {
  if (s.day < MILL.unlockDay || (s.lesson & 2)) return "";
  if(s.machine&&oilBlocked(s))return oilTip(s);
  if (s.machine === 2) return "車尾汽油裝滿了：點「🚐 車尾」領";
  if (s.machine === 1) return "車尾的感染者追著肉跑：開車出門跑更快";
  if (s.caught) return "後車廂有一隻感染者：點「🚐 車尾」把牠綁上去";
  return "村外公路：打倒感染者，選「活捉」";
}
// 實際油箱 12。車尾按完整一罐預留，外來戰利品及付費罐不被吞掉。
const OIL_CAP=12;
const oilTotal=s=>s.fuel+3*s.items[12];
const oilBlocked=s=>oilTotal(s)+3>OIL_CAP;
function oilTip(s){return (oilTotal(s)>=OIL_CAP?'油已滿':'不足一罐空間')+'，行車或遷徙消耗 '+(oilTotal(s)+3-OIL_CAP)+' 格後可產油';}
function ripen(s){
  if(s.machine!==1){s.oilPaused=false;s.oilWorked=0;return;}
  if(oilBlocked(s)){
    if(!s.oilPaused){s.oilWorked=Math.min(MILL.minutes,Math.max(0,absMin(s)-((s.mday-1)*1440+s.mstart)));s.oilPaused=true;}
    return;
  }
  if(s.oilPaused){s.mday=s.day;s.mstart=Math.max(0,s.minute-s.oilWorked);s.oilPaused=false;s.oilWorked=0;}
  if(s.day>s.mday||s.minute>=s.mstart+MILL.minutes)s.machine=2;
}

function roadFight(s, p, bit, done, back) {
  bg(ART.road, "filter:brightness(.8) saturate(.9)");
  hud("村外公路");
  if (done) { dialog("村外公路", null, "路上安靜下來了。今天別再往南走。", [["◂ 回地圖", back]]); return; }
  const key = s.day + ":" + s.here;
  if (fightKey !== key) {
    dialog("村外公路", null, `南邊的路牌下晃著三個感染者。點牠們打，看到 ❗ 按防守反擊。${s.day >= MILL.unlockDay ? "最後一隻可以活捉。" : ""}\n要體力 15（你有 ${s.energy}）。`, [["上前戰鬥", () => { if (s.energy < 15) { toast("體力不夠"); return; } s.energy -= 15; fightKey = key; dirty = true; }], ["◂ 回地圖", back]]);
    return;
  }
  brawl({ n: 3, hp: 3, down: true, onEnd: () => downedChoice(s, bit, back) });
}
function downedChoice(s, bit, back) {
  clear(); bg(ART.road, "filter:brightness(.8)"); hud("村外公路");
  const zh = .3, zw = zh * .744 * H / W;
  el(.5 - zw / 2, .42, zw, zh, `background:url(${ART.zombie}) 0% 0%/400% 100% no-repeat;image-rendering:pixelated;z-index:5;transform:rotate(82deg);filter:brightness(.65) saturate(.6);animation:br 1.4s ease-in-out infinite;@keyframes br{50%{transform:rotate(82deg) scale(1.03)}}`);
  el(.05, .14, .9, .07, `display:flex;align-items:center;justify-content:center;text-align:center;font:800 ${fs(.9)} sans-serif;color:#fff3d6;background:rgba(40,27,18,.85);border:2px solid #c9a46a;border-radius:12px;z-index:10;line-height:1.4`, "最後一隻倒在地上，胸口還在起伏。\n牠的去向由你決定。");
  const reason = captureReason(s);
  const finish = (text) => { clear(); bg(ART.road, "filter:brightness(.85)"); hud("村外公路"); dialog("村外公路", null, text, [["◂ 回地圖", back]]); };
  const card = (x, title, line, small, art, ok, fn) => {
    const b = el(x, .56, .42, .25, `background:#fff8e6;border:3px solid ${ok ? "#6b4423" : "#a99a80"};border-radius:14px;z-index:20;${ok ? "" : "filter:grayscale(.8);opacity:.7;"}&:active{filter:brightness(1.1)}`, undefined, true);
    btns.push([b, () => { if (!ok) { sfx("soft-error-buzz", .5); toast(reason); return; } fn(); }]);
    el(x, .57, .42, .08, `display:flex;align-items:center;justify-content:center;font:900 ${fs(2.4)} sans-serif;z-index:21;pointer-events:none`, art);
    el(x, .655, .42, .045, `font:900 ${fs(1.15)} sans-serif;color:#3b2516;text-align:center;z-index:21;pointer-events:none`, title);
    el(x, .7, .42, .035, `font:800 ${fs(.8)} sans-serif;color:#b8432c;text-align:center;z-index:21;pointer-events:none`, line);
    el(x + .02, .74, .38, .06, `font:600 ${fs(.66)} sans-serif;color:#6b4423;text-align:center;line-height:1.35;z-index:21;pointer-events:none`, small);
  };
  card(.06, "打死", "立即拿物資", "金屬廢料・可能有燃油罐、小刀\n＋15 金幣", "🧰", true, () => {
    s.visited |= bit; s.minute = Math.min(1070, s.minute + 40); fightKey = "";
    for (let j = 0; j < 13; j++) s.got[j] = 0; s.got[1] = 2 + Math.floor(Math.random() * 2); if (Math.random() < .5) s.got[12] = 1; if (Math.random() < .4) s.got[10] = 1;
    for (let j = 0; j < 13; j++) receive(s,j,s.got[j]); s.gold += 15; sfx("coins-and-wood-reward-jingle", .7);
    finish(`收拾乾淨了。\n撿到：${s.got.map((n, j) => n ? ITEMS[j] + " +" + n : "").filter(Boolean).join("、")}、金幣 +15`);
  });
  card(.52, "活捉", "綁上車尾", reason || "放棄這批戰利品\n牠追著吊肉跑就產汽油", "🪢", !reason, () => {
    s.visited |= bit; s.minute = Math.min(1070, s.minute + 40); fightKey = ""; s.caughtToday+=1; s.caught = 0; s.machine = 1; s.mstart = s.minute; s.mday = s.day; sfx("rope-tying-tight-pull", .8); sfx("chain-rattle-metal-clank", .6); haptic("heavy");
    finish(oilBlocked(s)?"牠已綁在車尾。"+oilTip(s):"你把牠綁在房車車尾，桿子前吊一塊肉。牠盯著肉低吼，腳已經開始動了。\n開車時牠跑得更起勁。跑滿 60 分鐘，回房車點「🚐 車尾」領汽油。");
  });
  if (reason) el(.06, .82, .88, .04, `font:700 ${fs(.72)} sans-serif;color:#ffd99a;text-align:center;text-shadow:0 2px 3px #000;z-index:20`, `活捉：${reason}`);
}

// ---------- 車尾：活捉的感染者綁在房車後面，追著吊肉跑，帶動發電機產汽油（60 分鐘一桶）----------
function basementScene() {
  const s = own.story; ripen(s);
  const who = PICK[s.pick] || "engineer", name = s.pick ? CARDS[s.pick - 1].name : "隊友";
  const late = s.minute >= 1020;
  el(0, 0, 1, .42, `background:${lightPhase(s)===2?"linear-gradient(#080b22,#283061)":late ? "linear-gradient(#2a2148,#7a4a6a 70%,#e08a5a)" : "linear-gradient(#7ec4e0,#cfe8e6 80%,#e9efd2)"};z-index:0`);
  el(0, .34, 1, .1, `background:radial-gradient(ellipse 22% 100% at 20% 100%,#4e7a4a 60%,transparent 62%),radial-gradient(ellipse 30% 90% at 75% 100%,#5d8a55 60%,transparent 62%);z-index:1;${late ? "filter:brightness(.6);" : ""}`);
  el(0, .42, 1, .58, `background:linear-gradient(#7fa85a,#6a9548);z-index:1;${late ? "filter:brightness(.6);" : ""}`);
  el(0, .42, 1, .58, `background:linear-gradient(#8a847c,#6e6861);clip-path:polygon(44% 0,56% 0,100% 100%,0 100%);z-index:2;${late ? "filter:brightness(.6);" : ""}`);
  const lane = el(0, .42, 1, .58, "");
  [[.04, .3, .3], [.78, .29, .32], [.15, .36, .18], [.66, .35, .2]].forEach(([x, y, h]) => el(x, y, h * H / W, h, spr(9) + `z-index:3;pointer-events:none;${late ? "filter:brightness(.6);" : ""}`));
  hud(s.machine === 1 ? `車尾的感染者追著肉跑（${hhmm(s.mstart)} 綁上）` : s.machine === 2 ? "車尾：汽油裝滿了！" : "房車車尾");
  const vw = .64, vh = vw * W / H, vx = .5 - vw / 2, vy = .2;
  el(vx, vy, vw, vh, `background:url(${ART.vanRear}) center bottom/contain no-repeat;z-index:10;filter:drop-shadow(0 10px 6px rgba(0,0,0,.45))`);
  // 發電機與油量表（掛在保險桿上）
  const genX = .5 + vw * .22, genY = vy + vh * .78;
  el(genX - .06, genY, .12, .07, "background:linear-gradient(#5a6066,#3a4046);border:3px solid #23272b;border-radius:8px;z-index:12;box-shadow:inset 0 0 0 2px #7a8288");
  const gauge = el(0, 0, .1, .1, "");
  const fan = el(genX - .045, genY + .008, .03, .03 * W / H, "");
  // 吊肉桿：從車頂往後伸出來，肉吊在前面
  const rodY = vy + vh * .18;
  el(.5 - .01, rodY, .02, .26, "background:linear-gradient(90deg,#7a5232,#5b3a22);border-radius:4px;z-index:13;transform:rotate(-14deg);transform-origin:top center;box-shadow:0 3px 3px rgba(0,0,0,.3)");
  const string = el(0, 0, .1, .1, ""), meat = el(0, 0, .1, .1, "");
  const rope = el(0, 0, .1, .1, ""), z = el(0, 0, .1, .1, ""), sweat = el(0, 0, .1, .1, "");
  const belt = el(0, 0, .1, .1, ""), wheels = [el(0, 0, .1, .1, ""), el(0, 0, .1, .1, "")];
  // 下方面板
  el(.04, .7, .92, .28, "background:rgba(40,27,18,.93);border:3px solid #c9a46a;border-radius:16px;z-index:300");
  const blocked=oilBlocked(s),left = s.oilPaused?MILL.minutes-s.oilWorked:Math.max(0, s.mstart + MILL.minutes - s.minute);
  const st = blocked?(s.machine===2?'燃油已裝好 · 保留待領':s.machine===1?`車尾暫停 · 還差 ${left} 分鐘`:'車尾 · 儲油空間不足'):s.machine === 2 ? "✅ 燃油罐 ×1 裝滿了，可以領" : s.machine === 1 ? `⛽ 追肉中：再 ${left} 分鐘裝滿` : s.caught ? "🪢 後車廂捆著一隻感染者" : "⚙ 車尾空著：去村外公路活捉一隻";
  el(.07, .715, .86, .04, `font:900 ${fs(1)} sans-serif;color:#ffd99a;z-index:301`, st);
  el(.07, .758, .86, .07, `font:500 ${fs(.76)} sans-serif;color:#f6ead2;line-height:1.45;z-index:301;white-space:pre-wrap`, blocked?oilTip(s)+'。\n備用罐每罐算 3 格，加進油箱不算消耗。':'車尾 60 分鐘產 1 罐，行車時間算兩倍。\n含備用需空出 3 格，儲油不足時自動暫停。' );
  const act = (label, fn, kind = "hot") => button(.07, .84, .52, .07, label, fn, kind, 320, .95);
  if(blocked)act('儲油空間不足',()=>toast(oilTip(s)),'ghost');
  else if (s.caught && s.machine === 0) act("綁到車尾 ▸", () => { s.caught = 0; s.machine = 1; s.mstart = s.minute; s.mday = s.day; sfx("chain-rattle-metal-clank", .8); haptic("heavy"); toast("牠被綁上車尾，盯著那塊肉開始跑！"); dirty = true; });
  else if (s.machine === 1) act(`等待 ${left} 分 ▸`, () => { if (s.minute + left > 1070) { toast("太晚了：睡一覺，明早就裝滿"); return; } s.minute += left; ripen(s); sfx("clock-ticking-fast", .5); dirty = true; });
  else if (s.machine === 2) act("領取燃油罐 ▸", () => { if(s.machine!==2||oilBlocked(s))return toast(oilTip(s)); s.machine = 0; receive(s,12,1); const first = !(s.lesson & 2); s.lesson |= 2; sfx("liquid-pouring-into-metal-tank", .8); haptic("heavy"); toast(oilBlocked(s)?`燃油罐 +1！再用 ${oilTotal(s)-9} 格可產油`:first ? "燃油罐 +1！第二章教學完成：活捉 → 車尾追肉 → 汽油" : "燃油罐 +1"); dirty = true; });
  else act(s.day >= MILL.unlockDay ? "去村外公路活捉一隻" : "還沒開放", () => toast(s.day<MILL.unlockDay?'第 3 日開放活捉。':'出門 → 公路近戰，最後一隻選活捉。'), "main");
  button(.6, .13, .37, .05, (s.played & 2) ? "🔧 今天修過了" : "🔧 修發電機（2048）", () => startMini("m2048"), (s.played & 2) ? "ghost" : "hot", 210, .78);
  button(.62, .84, .31, .07, "◂ 回房車", () => { sfx("car-door-close-thunk", .5); go(upstairs || "dayhub"); }, "main", 320, .9);
  el(.07, .92, .86, .035, `font:700 ${fs(.7)} sans-serif;color:#c9b48a;z-index:301`, `⛽ 油箱 ${s.fuel}/12　備用 ${s.items[12]} 罐　・　產油可用 ${Math.max(0,OIL_CAP-oilTotal(s))} 格`);
  if (!(s.lesson & 4) && !rearTalk)button(.06,.13,.32,.05,"車尾說明",()=>{rearTalk=true;dirty=true;},"main",210,.8);
  if (!(s.lesson & 4) && rearTalk) {
    dialog(name, who, `${name}帶你繞到房車後面：「我在車尾裝了吊肉桿，接上發電機。感染者綁在這，會一直追著肉跑。」\n「去村外公路打倒一隻，別打死，活捉了直接綁上來。跑一小時就是一桶汽油。」`, [["懂了 ▸", () => { s.lesson |= 4;rearTalk=false; dirty = true; }]]);
  }
  let groan = 1.5;
  upd = (dt) => {
    const run = s.machine === 1&&!blocked, full = s.machine === 2, has = !!s.machine;
    const sp = run ? 12 : 3, sw = Math.sin(now * (run ? 4.5 : 1.5)) * (run ? .035 : .012);
    lane.style = pos(0, .42, 1, .58) + `background:repeating-linear-gradient(transparent 0 26px,#f6ead2 26px 52px);background-size:3% 52px;background-position:center ${run ? Math.round((now * 120) % 52) : 0}px;background-repeat:repeat-y;clip-path:polygon(49.5% 0,50.5% 0,52% 100%,48% 100%);z-index:3;pointer-events:none;${late ? "filter:brightness(.6);" : ""}`;
    // 肉：吊在桿尾，跟著晃
    const tipX = .5 + Math.sin(14 * Math.PI / 180) * .26 * (H / W) * -1 * .0 + .063, tipY = rodY + .25;
    move(string, tipX - .002, tipY, .004, .06, "background:#d8c8a0;z-index:21;pointer-events:none;transform-origin:top;transform:rotate(" + Math.round(-sw * 400) + "deg)");
    const mx = tipX + Math.sin(-sw * 7) * .06, my = tipY + .015;
    move(meat, mx - .035, my, .07, .07 * 1.5 * W / H, `background:url(${ART.meathook}) center top/contain no-repeat;z-index:22;pointer-events:none;filter:drop-shadow(0 4px 3px rgba(0,0,0,.35))`); // 可愛帶骨肉，跟拉遠同一塊
    if (has) {
      // 牠站在跑步機上：跑步機用拖桿焊在保險桿，停車時固定、開車時整台跟著走（創作者：要輪子、跟車走）
      const h = .34, w = h * .744 * H / W, bob = run ? Math.abs(Math.sin(now * sp)) * .015 : 0, zx = .5 + (run ? Math.sin(now * 2.1) * .006 : 0), zy = .66 - bob;
      move(belt, .5 - .17, .615, .34, .075, `z-index:18;pointer-events:none;border-radius:10px;border:5px solid #8a5a32;box-shadow:0 6px 0 #5b3a22,0 10px 6px rgba(0,0,0,.35);background:repeating-linear-gradient(0deg,#3a3a3e 0 9px,#2a2a2e 9px 18px);background-position:0 ${run ? Math.round(now * 90) % 18 : 0}px`);
      for (const [i, wx] of [[0, .36], [1, .64]]) move(wheels[i], wx - .025, .695, .05, .05 * W / H, `z-index:17;pointer-events:none;border-radius:50%;background:radial-gradient(#c9ccd0 25%,#2a2a2e 30% 70%,#151517 72%);transform:rotate(${run ? Math.round(now * 400) % 360 : 0}deg)`);
      zombieAt(z, zx, zy, h, run ? Math.floor(now * sp) % 4 : 0, `z-index:20;${zx < mx ? "" : "transform:scaleX(-1);"}filter:drop-shadow(0 8px 4px rgba(0,0,0,.4))${full ? " brightness(.85)" : ""}`);
      // 繩子：從保險桿拉到牠腰上
      const ax = .5, ay = vy + vh * .82, bx = .5, by = .62, len = Math.hypot((bx - ax) * W, (by - ay) * H), ang = Math.atan2((by - ay) * H, (bx - ax) * W);
      rope.style = `position:absolute;left:${px(L + ax * W)};top:${px(T + ay * H)};width:${px(len)};height:10px;background:linear-gradient(#9aa2a8,#4a5056);border:2px solid #23272b;border-radius:3px;transform-origin:0 50%;transform:rotate(${ang}rad);z-index:19;pointer-events:none`;
      move(sweat, zx + .05, zy - h * .95, .06, .04, full ? `display:flex;align-items:center;justify-content:center;font:900 ${fs(1.2)} sans-serif;z-index:21;pointer-events:none;opacity:${.5 + .5 * Math.sin(now * 3)}` : "display:none");
      sweat.text = "💦";
      if (run) { groan -= dt; if (groan <= 0) { groan = 3 + Math.random() * 3; sfx("zombie-low-raspy-groan", .35); } }
    } else { z.style = "display:none"; sweat.style = "display:none"; belt.style = "display:none"; wheels[0].style = "display:none"; wheels[1].style = "display:none"; rope.style = pos(.5 - vw * .1, vy + vh * .8, .006, .12) + "background:#c9a46a;border-radius:2px;z-index:19;pointer-events:none;transform:rotate(8deg);transform-origin:top"; }
    const k = full ? 1 : has ? Math.min(1, 1 - left / MILL.minutes) : 0;
    move(gauge, genX + .005, genY + .012, .045 * k + .001, .045, `background:linear-gradient(90deg,#f2b83a,#ffdf7a);border-radius:3px;z-index:13;pointer-events:none;${full ? `box-shadow:0 0 ${8 + 6 * Math.sin(now * 5)}px #ffcc55` : ""}`);
    move(fan, genX - .045, genY + .008, .03, .03 * W / H, `background:conic-gradient(#9aa2a8 0 25%,#3a4046 0 50%,#9aa2a8 0 75%,#3a4046 0);border-radius:50%;z-index:13;pointer-events:none;transform:rotate(${run ? Math.round(now * 900) % 360 : 0}deg)`);
  };
}

// ---------- 自由駕駛：搖桿開房車，在松林地圖上到處撞感染者 ----------
let drv = null;
function driveScene() {
  const s = own.story, D = DRIVE;
  const VY = .17, VH = .63, ZW = .34, ZH = ZW * VH * H / W; // 鏡頭看見的地圖範圍（圖寬的比例）
  if (!drv) {
    const p = PLACES[s.here] || PLACES[0];
    drv = { u: p.u, v: p.v, vu: 0, vv: 0, face: 1, boost: 0, cd: 0, dist: 0, combo: 0, comboT: 0, run: 0, zs: [] };
    for (let i = 0; i < D.zombies; i++) drv.zs.push(newZ(drv, true));
  }
  const S = drv;
  hud("搖桿開車・按加速衝進感染者");
  const view = el(0, VY, 1, VH, "z-index:1;overflow:hidden;border-top:3px solid #6b4423;border-bottom:3px solid #6b4423");
  const dusk = s.minute >= DUSK ? el(0, VY, 1, VH, `background:linear-gradient(rgba(255,120,60,.12),rgba(60,20,80,${s.minute >= 1020 ? .4 : .22}));z-index:60;pointer-events:none`) : null;
  const stats = el(.03, .128, .6, .035, `font:800 ${fs(.72)} sans-serif;color:#fff3d6;text-shadow:0 1px 3px #000;z-index:205;pointer-events:none`, "");
  button(.034,.074,.285,.049,"免費返營",()=>safeHome(s),"main",220,.77);
  button(.66, .124, .31, .042, "🅿 停車", () => park(), "main", 210, .75);
  const marks = PLACES.map((p) => el(0, 0, .2, .026, `display:none`, p.name));
  const zb = S.zs.map(() => el(0, 0, .1, .1, "display:none"));
  const skid = Array.from({ length: 14 }, () => el(0, 0, .02, .02, "display:none")); let skidI = 0, skidT = 0;
  const rv = el(0, 0, .1, .1, "");
  const dBelt = el(0, 0, .1, .1, "display:none"), dZ = el(0, 0, .1, .1, "display:none"), dMeat = el(0, 0, .1, .1, "display:none"), dRod = el(0, 0, .1, .1, "display:none"); // 車尾的跑步機跟著車走（創作者：發動跟著走）
  const dust = el(0, 0, .1, .1, "display:none");
  const flash = el(0, VY, 1, VH, "display:none");
  const comboB = el(.1, VY + .04, .8, .07, "display:none");
  const fly = [];
  let flashT = 0, flashCol = "";
  const ring = el(.53, .835, .44, .12, "display:none");
  const boostB = button(.55, .845, .4, .1, "💨 加速", () => { if(S.out)return safeHome(s);if(S.cd>0)return toast(`加速還要 ${S.cd.toFixed(1)} 秒`); S.boost = D.boost; S.cd = D.boostCd; sfx("old-van-engine-rev-roar-boost", .8); haptic("soft"); }, "hot", 220, 1.2);
  const hint = el(.03, .8, .5, .03, `font:700 ${fs(.62)} sans-serif;color:#fff3d6;text-shadow:0 1px 3px #000;z-index:205;pointer-events:none`, "左下搖桿轉向・夠快才撞得飛");
  let refuel = null;
  const toScr = (u, v, cu, cv) => [.5 + (u - cu) / ZW, VY + VH / 2 + (v - cv) / ZW * W / H];
  function park() {
    let best = 0, bd = 9; PLACES.forEach((p, i) => { if (p.kind === "outpost") return; const d = Math.hypot(p.u - S.u, p.v - S.v); if (d < bd) { bd = d; best = i; } });
    s.here = best; pickPlace = -1; drv = null; sfx("car-door-close-thunk", .6); toast(`停在${PLACES[best].name}附近・這趟撞飛 ${S.run} 隻`); go("map");
  }
  function hit(z, sp) {
    z.dead = 1.2; z.t = 0; z.fu = (z.u - S.u) || .001; z.fv = (z.v - S.v); const n = Math.hypot(z.fu, z.fv) || 1; z.fu /= n; z.fv /= n; z.rot = (Math.random() < .5 ? -1 : 1) * (500 + Math.random() * 500);
    s.kills += 1; S.run += 1; s.gold += D.gold; if (s.kills % D.metalEvery === 0) s.items[1] += 1;
    S.combo = S.comboT > 0 ? S.combo + 1 : 1; S.comboT = 2;
    S.vu *= .82; S.vv *= .82;
    sfx("car-crash-heavy-thump-body-hit", .8); if (S.combo > 1) sfx("zombie-snarl-lunge", .4); haptic("heavy");
    flashT = .18; flashCol = "rgba(255,250,230,.6)";
  }
  upd = (dt) => {
    const st = s.move, sr = st ? st.right : 0, sf = st ? st.forward : 0;
    S.boost = Math.max(0, S.boost - dt); S.cd = Math.max(0, S.cd - dt); S.comboT = Math.max(0, S.comboT - dt);
    // 方向：搖桿（或手指按在畫面上）
    let du = sr, dv = -sf;
    if (pointer.down && pointer.y > T + VY * H && pointer.y < T + (VY + VH) * H) { const [cx, cy] = [(pointer.x - L) / W, (pointer.y - T) / H], [vx, vy] = toScr(S.u, S.v, S.cu ?? S.u, S.cv ?? S.v); du = cx - vx; dv = (cy - vy) * H / W; const n = Math.hypot(du, dv); if (n > .02) { du /= n; dv /= n; } else { du = 0; dv = 0; } }
    const mag = Math.min(1, Math.hypot(du, dv));
    S.out = s.fuel <= 0;
    const max = S.out ? 0 : S.boost > 0 ? D.boostMax : D.max * mag;
    if (S.boost > 0 && mag < .2) { const n = Math.hypot(S.vu, S.vv) || 1; du = S.vu / n || S.face; dv = S.vv / n; }
    const n0 = Math.hypot(du, dv) || 1, tu = du / n0 * max, tv = dv / n0 * max, a = (S.boost > 0 ? 2.2 : 1) * D.accel * dt;
    const ddu = tu - S.vu, ddv = tv - S.vv, dl = Math.hypot(ddu, ddv);
    if (dl > a) { S.vu += ddu / dl * a; S.vv += ddv / dl * a; } else { S.vu = tu; S.vv = tv; }
    S.u = Math.max(.03, Math.min(.97, S.u + S.vu * dt)); S.v = Math.max(.03, Math.min(.97, S.v + S.vv * dt));
    const sp = Math.hypot(S.vu, S.vv);
    if (Math.abs(S.vu) > .01) S.face = S.vu < 0 ? -1 : 1;
    S.dist += sp * dt;
    if (S.dist >= D.fuelPer) { S.dist -= D.fuelPer; s.fuel = Math.max(0, s.fuel - 1); if (!s.fuel) { sfx("old-van-engine-sputter-stall", .7); fuelHint(s,1,'drive'); dirty = true; } }
    S.minAcc = (S.minAcc || 0) + sp * dt * D.minPer; if (S.minAcc >= 5) { const m = Math.floor(S.minAcc / 5) * 5; S.minAcc -= m; s.minute = Math.min(1070, s.minute + m); if (s.machine === 1&&!oilBlocked(s)) { s.mstart = Math.max(0, s.mstart - m); ripen(s); } if (sundown(s)) { backAtDusk(s); return; } }
    // 鏡頭跟著車
    const cu = Math.max(ZW / 2, Math.min(1 - ZW / 2, S.u)), cv = Math.max(ZH / 2, Math.min(1 - ZH / 2, S.v)); S.cu = cu; S.cv = cv;
    const shake = flashT > 0 ? Math.sin(now * 60) * 4 : 0;
    view.style = pos(0, VY, 1, VH) + `background:url(${ART.map}) ${px((.5 - cu / ZW) * W + shake)} ${px(VH * H / 2 - cv / ZW * W)}/${px(W / ZW)} ${px(W / ZW)} no-repeat #3a5a2a;image-rendering:pixelated;z-index:1;border-top:3px solid #6b4423;border-bottom:3px solid #6b4423`;
    PLACES.forEach((p, i) => { const [x, y] = toScr(p.u, p.v, cu, cv); move(marks[i], x - .1, y + .02, .2, .026, p.kind === "outpost" || y < VY || y > VY + VH - .03 || x < -.1 || x > 1.1 ? "display:none" : `display:flex;align-items:center;justify-content:center;background:rgba(40,27,18,.8);color:#fff3d6;border-radius:8px;font:800 ${fs(.58)} sans-serif;z-index:30;pointer-events:none`); });
    // 胎痕
    skidT -= dt; if (sp > .05 && skidT <= 0) { skidT = .07; const b = skid[skidI++ % skid.length]; b.mu = S.u; b.mv = S.v + .006; b.age = 0; }
    for (const b of skid) { if (b.mu === undefined) continue; b.age += dt; const [x, y] = toScr(b.mu, b.mv, cu, cv); move(b, x - .01, y, .02, .02 * W / H * .5, b.age > 1 || y < VY || y > VY + VH ? "display:none" : `background:rgba(50,35,20,${.35 * (1 - b.age)});border-radius:50%;z-index:20;pointer-events:none`); }
    // 感染者
    S.zs.forEach((z, i) => {
      const b = zb[i];
      if (z.dead) {
        z.t += dt; const q = Math.min(1, z.t / z.dead), arc = Math.sin(Math.PI * q);
        const [x, y] = toScr(z.u + z.fu * .12 * q, z.v + z.fv * .12 * q, cu, cv), h = .07 + .07 * arc;
        zombieAt(b, x, y - arc * .12, h, i % 4, `z-index:80;transform:rotate(${Math.round(z.rot * q)}deg);opacity:${q > .8 ? (1 - q) * 5 : 1};filter:drop-shadow(0 8px 4px rgba(0,0,0,.4))`);
        if (q >= 1) Object.assign(z, newZ(S, false));
        return;
      }
      // 晃來晃去，車靠近時慢慢靠過來
      z.wt -= dt; if (z.wt <= 0) { z.wt = 1.5 + Math.random() * 2.5; const ang = Math.random() * 6.283; z.wu = Math.cos(ang); z.wv = Math.sin(ang); }
      const ddx = S.u - z.u, ddy = S.v - z.v, d = Math.hypot(ddx, ddy);
      const chase = d < .12 ? 1 : 0, zs = .012 + chase * .01;
      z.u = Math.max(.02, Math.min(.98, z.u + (chase ? ddx / d : z.wu) * zs * dt)); z.v = Math.max(.02, Math.min(.98, z.v + (chase ? ddy / d : z.wv) * zs * dt));
      z.cd = Math.max(0, z.cd - dt); z.f += dt * 5;
      if (d < .022) {
        if (sp >= D.hitSpeed) hit(z, sp);
        else if (z.cd <= 0) { z.cd = 1.5; z.u -= ddx / d * .02; z.v -= ddy / d * .02; s.energy = Math.max(0, s.energy - D.hurt); sfx("zombie-hands-slapping-on-metal-van", .8); haptic("heavy"); flashT = .35; flashCol = "rgba(200,20,20,.45)"; toast(`太慢了，被扒住車身・⚡-${D.hurt}　開快一點再撞！`); }
      }
      const [x, y] = toScr(z.u, z.v, cu, cv);
      zombieAt(b, x, y, .07, Math.floor(z.f) % 4, y < VY + .05 || y > VY + VH + .02 || x < -.05 || x > 1.05 ? "display:none" : `z-index:${40 + Math.round(y * 30)};${z.u > S.u ? "transform:scaleX(-1);" : ""}filter:drop-shadow(0 2px 1px rgba(0,0,0,.5))${chase ? " drop-shadow(0 0 4px #ff3a20)" : ""}`);
    });
    // 房車
    const [rx, ry] = toScr(S.u, S.v, cu, cv), rw = .13, rh = rw * W / H, bob = sp > .02 ? Math.abs(Math.sin(now * 16)) * .004 : 0;
    move(rv, rx - rw / 2, ry - rh * .8 - bob, rw, rh, spr(8) + `z-index:${40 + Math.round(ry * 30)};pointer-events:none;transform:scaleX(${S.face < 0 ? -1 : 1}) rotate(${Math.round(Math.max(-12, Math.min(12, S.vv * 60)) * S.face)}deg);filter:drop-shadow(0 4px 2px rgba(0,0,0,.5))${S.boost > 0 ? " drop-shadow(0 0 10px rgba(255,190,80,.95))" : sp >= D.hitSpeed ? " drop-shadow(0 0 5px rgba(255,230,150,.7))" : ""}`);
    if (s.machine === 1) { const bk = -(S.face < 0 ? -1 : 1), bx = rx + bk * rw * .78, mv = sp > .05 || S.boost > 0, zh = rh * 1.05;
      move(dRod, Math.min(rx + bk * rw * .45, bx), ry - rh * .55 - bob, Math.abs(bk * rw * .33), .004, `z-index:${41 + Math.round(ry * 30)};pointer-events:none;background:#5b3a22;border-radius:2px`);
      move(dMeat, rx + bk * rw * .62 - .007, ry - rh * .55 - bob, .014, .014 * W / H, `z-index:${42 + Math.round(ry * 30)};pointer-events:none;border-radius:50%;background:radial-gradient(circle at 40% 40%,#e88a7a,#b8433a 60%,#7a2a22);border:1px solid #f3e3c3`);
      move(dBelt, bx - rw * .32, ry - rh * .12 - bob, rw * .64, rh * .16, `z-index:${40 + Math.round(ry * 30)};pointer-events:none;border-radius:4px;border:1px solid #8a5a2b;background:repeating-linear-gradient(90deg,#2b2f33 0 3px,#454b51 3px 5px);background-position:${(mv ? -now * 40 * bk : 0).toFixed(1)}px 0;box-shadow:0 2px 0 #6b4423`);
      zombieAt(dZ, bx, ry - rh * .08 - bob - (mv ? Math.abs(Math.sin(now * 12)) * .003 : 0), zh, Math.floor(now * (mv ? 12 : 3)) % 4, `z-index:${41 + Math.round(ry * 30)};transform:scaleX(${bk > 0 ? -1 : 1})`);
    } else for (const b of [dBelt, dZ, dMeat, dRod]) b.style = "display:none";
    move(dust, rx - rw / 2 - S.face * rw * .45, ry - rh * .35, rw * .7, rh * .5, S.boost > 0 || sp > .1 ? `background:radial-gradient(circle,rgba(230,210,170,${S.boost > 0 ? .8 : .45}),transparent 70%);z-index:39;pointer-events:none;transform:scale(${1 + .2 * Math.sin(now * 30)})` : "display:none");
    flashT = Math.max(0, flashT - dt);
    flash.style = flashT > 0 ? pos(0, VY, 1, VH) + `background:${flashCol};opacity:${Math.min(1, flashT * 4)};z-index:90;pointer-events:none` : "display:none";
    move(comboB, .1, VY + .03, .8, .07, S.comboT > 0 && S.combo > 0 ? `display:flex;align-items:center;justify-content:center;font:900 ${fs(S.combo > 2 ? 2.2 : 1.7)} sans-serif;color:#ffd27a;text-shadow:0 3px 0 #7a3218,0 0 16px #ff8a30;z-index:95;pointer-events:none;opacity:${Math.min(1, S.comboT * 2)};transform:scale(${1 + .15 * Math.max(0, S.comboT - 1.7) * 6})` : "display:none");
    comboB.text = S.combo > 1 ? `💥 連撞 ×${S.combo}！` : "💥 撞飛！";
    stats.text = `⛽ ${s.fuel}/12　🧟 這趟 ${S.run}・總共 ${s.kills}　🪙${s.gold}　${hhmm(s.minute)}`;
    boostB.text = S.out ? "推車返營" : S.boost > 0 ? "💨 衝啊！" : S.cd > 0 ? `💨 ${S.cd.toFixed(1)}` : "💨 加速";
    const near = S.zs.some((z) => !z.dead && Math.hypot(z.u - S.u, z.v - S.v) < .07);
    ring.style = near && S.cd <= 0 && !S.out ? pos(.53, .835, .44, .12) + `border:4px solid #ffd27a;border-radius:16px;z-index:219;pointer-events:none;box-shadow:0 0 20px #ffb340;opacity:${.5 + .5 * Math.sin(now * 12)}` : "display:none";
    if(S.out&&!refuel)refuel=button(.55,.74,.4,.07,'加油 +3',()=>addFuel(s,1,'drive'),'main',220,.9);
  };
}
function newZ(S, first) {
  let u, v, k = 0;
  do { u = .05 + Math.random() * .9; v = .05 + Math.random() * .9; k++; } while (k < 20 && Math.hypot(u - S.u, v - S.v) < (first ? .12 : .2));
  return { u, v, wu: 0, wv: 0, wt: 0, f: Math.random() * 4, cd: 0, dead: 0, t: 0 };
}

// ---------- 第一夜：三路守備 ----------
// 合計 6 次實射蓄一發，共用冷卻。只在這次守夜，沒有存檔欄位。
const ultNeed=6, ultRest=12, ultSpan=4, ultHeal=2;
const ultNames=['封鎖','暖鍋','爆破'];
// 守夜：命中浮字以當下傷害為準；不另一次扣血。角色特寫只佔最空的半邊。
function nightBurst(c,targets,centers,info,heal){
  const p=cutPaper('night',1.52,116), tone=['#6cdaff','#73ffc7','#ff8c37'][c];
  // Pick a strip away from the victims. Keep the three skill keys live under the cut-in.
  const space=y=>targets.reduce((n,t)=>n+Math.max(0,.17-Math.abs(t[1]-.045-y)),0);
  const y=space(.233)<space(.536)?.233:.536;
  const ring=(x,v,w)=>p.add(x,v,w,w*R*.53,`border:4px solid ${tone};border-radius:50%;box-shadow:inset 0 0 10px white,0 0 15px ${tone};animation:shockRing .6s ease-out both;@keyframes shockRing{from{opacity:0;transform:scale(.1)}24%{opacity:1}to{opacity:0;transform:scale(1.62)}}`);
  const rise=(x,v,t,col)=>front.say(Math.max(.15,Math.min(.765,x)),Math.max(.19,v),.3,.09,c===2?2.18:c===1?1.94:1.53,t,col,`text-shadow:2px 2px #371129,-2px 2px #371129,0 -2px #371129,0 4px #280a17,0 0 10px #000;animation:ultN 1.16s .16s both;@keyframes ultN{0%{opacity:0;transform:scale(.1)}18%{opacity:1;transform:translateY(-8%) scale(1.31) rotate(-8deg)}35%,65%{opacity:1;transform:translateY(-24%) scale(1.12)}100%{opacity:0;transform:translateY(-60%) scale(.92)}}`);
  p.add(.5,.385,1,.62,`background:linear-gradient(transparent,${tone}38 42%,${tone}79 93%,transparent);animation:flare .97s ease-out both;@keyframes flare{0%,100%{opacity:0}18%{opacity:1}}`);
  // 一個切入、一記衝擊，再把戰場讓給敵人的退步。全部用畫面時鐘，不再扣血或位移。
  const rim=['#abf1ff','#caff9f','#fff097'][c];
  const punch=(x,v,size)=>{
    const h=size*R;
    p.add(x,v,size,h,`background:repeating-conic-gradient(from 12deg,#fffbea 0deg 3deg,${tone} 3deg 7deg,transparent 7deg 26deg);clip-path:polygon(50% 0,56% 31%,81% 7%,69% 38%,100% 34%,73% 52%,99% 69%,66% 65%,79% 97%,54% 72%,42% 100%,39% 69%,8% 88%,32% 59%,0 50%,28% 45%,4% 17%,37% 33%);animation:clash .42s .105s both;@keyframes clash{0%{opacity:0;transform:scale(.08)}22%{opacity:1;transform:scale(.96)}100%{opacity:0;transform:rotate(17deg) scale(1.49)}}`);
    p.add(x,v,size*.71,h*.71,`border:4px solid ${rim};box-shadow:0 0 16px ${tone},inset 0 0 16px ${tone};border-radius:50%;animation:reverb .47s .13s both;@keyframes reverb{from{opacity:0;transform:scale(.2)}19%{opacity:1}to{opacity:0;transform:scale(1.78)}}`);
  };
  if(c===1)for(const x of centers)punch(x,.674,.31);
  else for(const [x,v] of targets.slice(0,Math.max(3,Math.round(6*detail))))punch(x,v,c===2?.51:.33);
  if(c===0){
    for(const x of centers){
      p.add(x,.4,.24,.54,'border:2px solid #a1ecff;border-radius:42%;background:repeating-linear-gradient(145deg,#6dcfff15 0 8px,#b3fcff55 8px 11px);box-shadow:inset 0 0 25px #57ceff;animation:seal .94s ease-out both;@keyframes seal{0%{opacity:0;transform:scaleY(.1) translateY(250%)}30%{opacity:1;transform:scaleY(1)}100%{opacity:0}}');
      p.pic('guard',x,.432,.25,'filter:drop-shadow(0 0 9px #42dfff);animation:shield 1.22s ease-out both;@keyframes shield{0%{transform:translateY(170%) scale(.4)}32%{transform:translateY(0) scale(1.18)}51%{transform:scale(1)}100%{opacity:0;transform:translateY(-68%)}}');
    }
    p.cast(14,.5,.46,.6,['star','guard'],.065,false,.2);
    sfx('steel-shield-slam-icy-magic-wave-whoosh',.74);
  }else if(c===1){
    p.add(.5,.705,1,.158,'border:4px solid #abffd5;border-radius:50%;background:radial-gradient(closest-side,#ffdd8655,#48fbaa99);box-shadow:0 0 16px #8affe9;animation:ringSoup 1.2s ease-out both;@keyframes ringSoup{0%{transform:scale(.25)}65%{transform:scale(1.1)}100%{opacity:0;transform:scale(1.5)}}');
    for(const x of centers){p.flash(x,.68,.46,tone);for(let i=0;i<5;i++)p.pic('heal',x+Math.sin(3.7*i)*.084,.681,i===0?.183:.067,`filter:drop-shadow(0 0 6px #84ffc7);animation:riseHp 1s ${i*.098}s ease-out both;@keyframes riseHp{0%{transform:scale(.1)}32%{transform:translateY(-32%) scale(1.12)}100%{opacity:0;transform:translateY(-275%)}}`);}
    p.pic(5,.5,.403,.26,popPaper+'filter:drop-shadow(0 0 10px #e0ff9d);');
    p.cast(10,.5,.413,.42,['star','heal'],.074,false,.18);
    sfx('warm-magical-healing-harp-bells-rising',.69);
  }else{
    for(const [x,y] of targets){
      p.flash(x,y,.74,tone);
      for(let i=0;i<5;i++)p.pic('fire',x+.086*Math.sin(i*2),Math.max(.192,y+.042*Math.cos(i*2)),.213,`animation:blow .77s ${.04*i}s ease-out both;@keyframes blow{0%{transform:scale(.1)}27%{transform:scale(1.1)}67%{opacity:.86;filter:brightness(.88)}100%{opacity:0;transform:translateY(-52%) scale(.75);filter:grayscale(1) brightness(.3)}}`);
      ring(x,y,.42);
      p.pic('burst',x,y,.39,'animation:qb .68s ease-out both;@keyframes qb{0%{transform:scale(.08)}35%{transform:scale(1.18)}100%{opacity:0;transform:rotate(15deg) scale(.7)}}');
      p.cast(8,x,y,.4,['star','burst'],.084,false,.06);
    }
    sfx('punchy-cartoon-cannon-explosion-debris',.78);
  }
  if(c===1)ring(.5,.685,.92);
  // A short rim-lit silhouette carries the impact up the lane above the fire / shields.
  targets.forEach(([x,v,h,dead,f],i)=>{
    const ht=.13*(.55+.45*(v+.026-.14)/.56),w=ht*.744/R;
    if(!dead){
      const low=Math.max(.105,v+.026-.048);
      p.add(x,low,w*.98,.019,`border:2px solid ${tone};box-shadow:0 0 6px ${tone};border-radius:50%;animation:holdRing .41s .15s ease-out both;@keyframes holdRing{0%{opacity:0;transform:scale(.3)}18%,70%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(1.35)}}`);
    }
    for(const d of [-1,1])p.add(x+w*d*.39,v+.017,.008,.09,`background:linear-gradient(${tone},#fff,transparent);animation:rake .36s ease-out both;@keyframes rake{from{opacity:0;transform:scaleY(.1)}30%{opacity:.95}to{opacity:0;transform:translateY(-116%) scaleY(1.18)}}`);
  });
  if(c===0)ring(.5,.39,.92);

  // 大招才有放射速度線；特寫與文字不跟鏡頭一起震動。
  const focus=targets[0]||[.5,.66];
  const ox=focus[0],oy=focus[1];
  p.add(ox,oy,2.45,2.45*R,`background:repeating-conic-gradient(from 5deg,transparent 0deg 8deg,#fff7e0ad 8.15deg 8.65deg,transparent 8.8deg 12deg,${tone}cc 12deg 13deg,transparent 13.3deg 19deg);animation:watchRush .62s both;@keyframes watchRush{0%{opacity:0;transform:scale(1.65)}25%{opacity:.87;transform:scale(.89)}100%{opacity:0;transform:scale(1.25)}}`);
  p.show();
  const front=cutPaper('nightFace',1.52);
  // Large face crop with two wipes, leaving skill controls, incoming bolts and hits visible.
  const wipe='animation:ultStrip .81s cubic-bezier(.16,.8,.3,1) both;@keyframes ultStrip{0%{opacity:0;transform:translateX(-105%) skewY(-4deg)}17%,80%{opacity:1;transform:skewY(-4deg)}100%{opacity:0;transform:translateX(105%) skewY(-4deg)}}';
  front.add(.5,y,1.12,.173,`background:repeating-linear-gradient(169deg,transparent 0 16px,${tone}19 16px 18px,transparent 19px 24px),linear-gradient(110deg,#141128,${tone} 34%,#222039 48%,#171326 83%,${tone});border-top:2px solid ${tone};border-bottom:2px solid ${tone};box-shadow:0 0 20px ${tone}bd,inset 0 3px #fff9ca,inset 0 -3px #fff9ca;`+wipe);
  for(let i=0;i<Math.max(3,Math.round(9*detail*detail));i++)front.add(.5,y+(i%2?1:-1)*(.082+.004*i),.14+i*.042,.002+i%3*.0018,`background:linear-gradient(90deg,transparent,${tone},#fffdd6,transparent);animation:ultLine .31s ${.03*i}s linear 2 both;@keyframes ultLine{0%{transform:rotate(-4deg) translateX(-360%)}100%{transform:rotate(-4deg) translateX(370%)}}`);
  front.add(.204,y-.013,.443,.443*R,reactionArt(c,true)+`filter:drop-shadow(4px 1px #30142b) drop-shadow(-3px -2px ${tone});clip-path:polygon(0 0,100% 0,100% 86%,0 94%);animation:ultFace .79s ease-out both;@keyframes ultFace{0%{opacity:.85;transform:translateX(-55%) scale(1.23)}12%{opacity:1;transform:scale(1)}79%{opacity:1;transform:scale(1.08)}100%{opacity:0;transform:translateX(40%) scale(1.2)}}`);
  const shout=glintInk+'animation:ultShout .76s .04s ease-out both;@keyframes ultShout{0%{opacity:0;transform:translateX(80%) scale(1.6)}18%{opacity:1;transform:rotate(-4deg) scale(.89)}26%,83%{opacity:1;transform:rotate(-4deg)}100%{opacity:0;transform:rotate(-4deg) translateX(70%)}}';
  front.say(.625,y-.061,.45,.034,.77,CARDS[c].name+'  /  '+['別過來！','趁熱喝！','引爆！'][c],tone,shout);
  front.say(.639,y-.018,.466,.069,2.06,['全線封鎖','深夜暖鍋','連環爆破'][c],'#fff5cf',shout+`font-family:serif;font-style:italic;text-shadow:0 2px ${tone},0 5px #38172c,0 0 13px ${tone};`);
  front.say(.646,y+.031,.452,.038,.691,info,tone,shout);
  front.say(.144,y+.061,.231,.062,1.65,'大招', '#fff5b1',`font-family:serif;font-style:italic;background:linear-gradient(106deg,#bd1620,#e8431c 79%,transparent 80%);text-shadow:2px 3px #7e1410,-1px -1px #52111b;animation:slamTitle .79s both;@keyframes slamTitle{0%{opacity:0;transform:rotate(-14deg) scale(3.2)}16%{opacity:1;transform:rotate(-10deg) scale(.88)}25%{transform:rotate(-10deg) scale(1.12)}36%,78%{opacity:1;transform:rotate(-10deg)}100%{opacity:0;transform:translateX(-80%) rotate(-10deg)}}`);
  // Float actual effects, never show fake damage for a heal or slow.
  if(c===1)rise(.48,.714,heal?'＋'+heal:'已滿','#afffd4');
  else {
    const lanes=[0,0,0];
    for(const [x,v,h] of targets){
      const l=x<.35?0:x<.67?1:2, j=lanes[l]++;
      if(c===0&&j)continue;
      let ty=v+.025-j*.056;
      if(Math.abs(ty-y)<.152)ty=y<.4?y+.186+j*.05:y-.148-j*.055;
      rise(x,Math.min(.72,ty),c===2?'−'+Math.round(h):'−40%',c===2?'#fff495':'#cafaff');
    }
  }
  front.show();haptic('heavy');keepsake('ult'+c,CARDS[c].name+'的守夜大招');
}

// 三選一。先預覽再收下，畫面重繪與重進戰報都不入帳。
const giftName=['','強化弩塔','修防線','拿稀有零件'];
const giftNote=['','前 6 箭各 +1','缺 3 自修一次'];
const maxShot=(NIGHT.baseDps+CARDS[0].power*.6*(1+4*.18))*(1+10*BOND.perHeart);
function collectScore(s,n){s.starsToday+=n;s.souvenir+=n;}
function victoryPage(s){
  noStick=true;
  bg(ART.night,'filter:brightness(.52) saturate(.85)');
  el(0,0,1,1,'z-index:2;background:radial-gradient(ellipse at 46% 14%,#ffbc4e55,transparent 49%),linear-gradient(#29152c24,#1a1025cc);');
  const label=(x,y,w,h,t,k,color,more='')=>el(x,y,w,h,ink+`z-index:114;pointer-events:none;color:${color};font-size:${fs(k)};max-width:none;${more}`,t);
  const shine='text-shadow:0 3px #542021,0 0 15px #ffaf4777;';
  label(.09,.076,.76,.04,`✦　 第 ${s.day} 夜　・　三波全守住　 ✦`,.82,'#ffdc8a',shine);
  label(.09,.12,.76,.085,'守住了！',1.97,'#fff4ce',shine+'font-family:serif;letter-spacing:3px;'+popPaper);
  label(.09,.212,.76,.04,'營地戰利品　／　只能帶走一份',.78,'#ffe3bd');
  const packed=s.upg[2]>=250;
  const desc=['','三路共用前 6 箭，每箭最多 +1','缺 3 點時自動修 3 點，限一次',packed?'庫存已滿，改收 20 收藏分':`武器零件 +1　・　持有 ${s.upg[2]} / 250`];
  const tag=['','下次守夜','下次守夜','升級材料'];
  const detail=['選一份戰利品，再看今天變強清單','只強化主目標，不突破單箭傷害上限',`不超過 ${NIGHT.base+3*s.wall} 點耐久，致命傷時提前修`,packed?'只記入收藏分，不會增加戰力':'存入升級材料，目前不增加戰力'];
  let pick=0,locked=false;
  const edge=[],marks=[];
  const note=label(.066,.748,.794,.05,detail[0],.734,'#fff2cf');
  const take=button(.154,.82,.635,.078,'選擇戰利品',()=>{
    if(locked||s.step!==I('report'))return;
    if(!pick){toast('先點一份戰利品');return;}
    locked=true;s.guardGift=pick===3?0:pick;s.victoryPick=pick;
    if(pick===3){if(s.upg[2]>=250){collectScore(s,20);s.victoryPick=4;}else s.upg[2]++;}
    s.won+=1;
    const fx=cutPaper('prize',1.46);fx.flash(.47,.3,.85,'#ffa848');fx.cast(24,.47,.38,.53,['star',pick===2?'heal':pick===1?'guard':'star'],.082,true,0);
    fx.say(.47,.32,.81,.073,1.08,s.victoryPick===4?'收藏分 +20':pick===3?'武器零件 +1':giftName[pick]+'　✦　下次守夜','#fff4bb','background:#452135ed;border:2px solid #ffcc74;border-radius:18px;text-shadow:0 2px #411;'+popPaper);fx.show();
    haptic('heavy');sfx('coins-and-wood-reward-jingle',.8);go('outcome');
  },'ghost',420,1);
  for(let i=1;i<=3;i++){
    const y=.275+(i-1)*.155,style='z-index:110;border-radius:16px;max-width:none;';
    const card=el(.065,y,.8,.135,style+'border:3px solid #ac7948;background:linear-gradient(115deg,#fff4d2,#eac189);box-shadow:0 5px #4b2c24,inset 0 0 0 2px #ffe6b5;',undefined,true);
    edge[i]=el(.055,y-.006,.82,.147,'display:none');
    const tile=i===1?`background:url(${ART.crossbow}) center/contain no-repeat;`:i===2?`background:url(${stamp.guard}) center/93% auto no-repeat;`:'font-size:'+fs(2.2)+';';
    el(.093,y+.023,.151,.085,ink+`z-index:112;pointer-events:none;image-rendering:pixelated;filter:drop-shadow(0 3px 1px #702e2470);${tile}`,i===3?'🔧':'');
    label(.273,y+.014,.306,.054,giftName[i],1.02,'#502817','justify-content:flex-start;');
    label(.575,y+.018,.17,.04,tag[i],.604,'#fff5d2',`border-radius:7px;background:${['','#a94828','#276e62','#785084'][i]};`);
    label(.273,y+.07,.55,.044,desc[i],.716,'#714329','justify-content:flex-start;');
    marks[i]=label(.763,y+.018,.067,.039,'○',1.07,'#91542c');
    btns.push([card,()=>{
      pick=i;sfx('wooden-block-place-click',.6);haptic('soft');note.text=detail[i];take.text='收下 · '+giftName[i];
      take.style=pos(.154,.82,.635,.078)+BTN.hot+`font-size:${fs(1)};z-index:420;`;
      for(let j=1;j<=3;j++){
        marks[j].text=j===i?'✔':'○';
        edge[j].style=j===i?pos(.055,y-.006,.82,.147)+style+'z-index:111;pointer-events:none;border:3px solid #ffdd76;box-shadow:0 0 20px #ffbf4799,inset 0 0 9px #ffbe33;':'display:none';
      }
    }]);
  }
}
function nightScene() {
  noStick=true;
  const s = own.story;
  const field=bg(ART.night), scenery=[[field,field.style,0,0]];
  function prop(x,y,w,h,css,txt){const b=el(x,y,w,h,css,txt);scenery.push([b,b.style,x,y]);return b;}
  const laneX = (l, y) => [.2, .51, .82][l] + ([-.07, .01, .04][l]) * (y - .14) / .56;
  const BASEY = .68;
  const day = s.day, maxBase = NIGHT.base + 3 * s.wall, zhp = nightHp(day), count = nightCount(day), per = count / 3;
  const towers = [0, 1, 2].map((l) => { const c = s.lanes[l] - 1; const x = laneX(l, .76); prop(x - .075, .7, .15, .1, `background:url(${ART.crossbow}) center/contain no-repeat;z-index:80`); if (c >= 3) { if (ART[CARDS[c].id]) prop(x - .05, .76, .1, .08, `background:url(${ART[CARDS[c].id]}) center top/contain no-repeat;z-index:81`); prop(x - .08, .835, .16, .03, `font:800 ${fs(.7)} sans-serif;color:#ffe2a8;text-align:center;text-shadow:0 2px 3px #000;z-index:82`, `${CARDS[c].symbol}${CARDS[c].name}`); } return { l, c, cd: .5 + l * .2, card: c >= 0 ? CARDS[c] : null, lv: c >= 0 ? s.cards[c] : 1 }; });
  const laneTap = [0, 1, 2].map((l) => { const b = el(laneX(l, .4) - .14, .12, .28, .58, "z-index:60", undefined, true); return b; });
  el(.03, .015, .94, .06, "background:rgba(20,18,40,.8);border:2px solid #8a8ac0;border-radius:12px;z-index:200");
  const waveTxt = el(.06, .022, .4, .045, `font:900 ${fs(1)} sans-serif;color:#e8e4ff;z-index:201;display:flex;align-items:center`, "");
  el(.46, .03, .3, .03, "background:#2a1416;border-radius:6px;z-index:201");
  const trail=el(.46,.03,.3,.03,'z-index:201;background:#fff5de;border-radius:6px;');
  const chain=el(.265,.016,.188,.057,'display:none','');
  const hpBar = el(.46, .03, .3, .03, "z-index:202");
  const hpTxt = el(.46, .028, .3, .035, `font:800 ${fs(.7)} sans-serif;color:#fff;text-align:center;z-index:203`, "");
  const defaultSpeed=1; // 進場、重試一律原速，只有右上手動加速
  let speed=defaultSpeed, paused=false;
  const pauseB = button(.78, .02, .085, .05, "⏸", () => { paused = !paused; pauseB.text = paused ? "▶" : "⏸"; }, "ghost", 210, .9);
  const spdB = button(.875, .02, .116, .05, defaultSpeed+"×", () => { speed = speed === 1 ? 1.5 : speed===1.5?2:1; spdB.text = speed + "×"; }, "ghost", 210, .67);
  const sup = button(.25, .9, .5, .065, "", () => toast(paused?'守夜暫停中。':supCd>0?`支援補刀還要 ${supCd.toFixed(1)} 秒`:'點有感染者的那條路就能支援補刀。'), "hot", 220, .95);
  const hint = el(.05, .085, .9, .04, `font:700 ${fs(.8)} sans-serif;color:#e8e4ff;text-align:center;text-shadow:0 2px 3px #000;z-index:200`, "弩塔自動射擊・冷卻好了點一條路支援補刀");
  const banner = el(0, .3, 1, .1, `display:flex;align-items:center;justify-content:center;font:900 ${fs(2.2)} sans-serif;color:#ffcf7a;text-shadow:0 0 18px #c84a1c, 0 3px 6px #000;z-index:250;pointer-events:none`, "");
  let base = maxBase, clock = 0, supCd = 0, healT = 0, ended = 0, bannerUntil = 1.8, lost = false;
  const available=towers.filter(t=>t.c>=0&&t.c<3), centers=towers.map(t=>laneX(t.l,.4));
  let bright=s.guardGift===1?6:0,patch=s.guardGift===2;
  let arrows=0,rest=0,slowLeft=0,notice='',noticeTill=0;
  const slowStrips=centers.map(x=>el(x-.119,.14,.238,.548,`z-index:50;pointer-events:none;opacity:0`));
  function note(txt){notice=txt;noticeTill=clock+1.7;}
  if(s.guardGift)note(giftName[s.guardGift]+' · '+giftNote[s.guardGift]);
  function release(c){
    if(ended||paused)return toast(paused?'守夜暫停中。':'戰鬥已結束。');
    if(rest>0||arrows<ultNeed){note(`${CARDS[c].name} · ${['三路減速 4 秒','防線回復 2 點','引爆最多 3 隻'][c]}　｜　射箭蓄力 ${arrows}/${ultNeed}`);return;}
    const live=zs.filter(z=>z.hp>0).sort((a,b)=>b.y-a.y);
    if(c!==1&&!live.length){note('等待感染者進場');return;}
    let info='',targets=[],heal=0;
    // 位置與定身沿用原戰鬥規則；旋轉、落地、回彈只在畫面上演出。
    function repel(z,dmg){
      const x=laneX(z.lane,z.y);
      z.flare=tick+4; z.tapped=Infinity; z.bounce=-1; z.launched=true;
      targets.push([x,z.y-.026,dmg,z.hp<=0,Math.floor(z.f)%4]);
      if(z.hp<=0){
        const h=.13*(.55+.45*(z.y-.14)/.56),w=h*.744/R;
        const ghost=el(x-w/2,z.y-h,w,h,'pointer-events:none;z-index:99');
        fx.push({b:ghost,t:0,fall:true,x,y:z.y,h,face:Math.floor(z.f)%4,dir:x>.5?-1:1});
        return;
      }
      z.fromY=z.y;z.kick=.5;z.y=Math.max(.105,z.y-.048);z.still=Math.floor(z.f)%4;
    }
    if(c===0){slowLeft=ultSpan;info='三路減速 40% · 4 秒';}
    if(c!==2)for(const z of live)repel(z,0);
    if(c===1){const n=Math.min(ultHeal,maxBase-base);base+=n;heal=n;info=n?`全隊防線回復 ${n} 點`:'全隊防線已滿';}
    if(c===2){
      const z0=live[0], pack=live.filter(z=>Math.abs(z.y-z0.y)<=.2&&Math.abs(z.lane-z0.lane)<=1).slice(0,3);
      for(const z of pack){z.hp-=NIGHT.support/pack.length;repel(z,NIGHT.support/pack.length);}
      info=`命中 ${pack.length} 隻 · 共 ${NIGHT.support} 傷害`;
    }
    arrows=0;rest=ultRest;noticeTill=0;ultUntil=now+1.42;
    const focus=targets[0]||[.5,.67];
    lens={x:focus[0],y:focus[1],start:now};hitStop(9,true);
    sound('cdn/sfx-heavy-melee-whack-hit.mp3',undefined,{gain:.97,rate:.61});
    sound('cdn/sfx-wooden-barricade-hit-thud.mp3',undefined,{gain:.74,rate:.71});
    nightBurst(c,targets,centers,info,heal);
  }
  available.forEach(t=>{
    const x=.019+t.l*.322;
    const b=el(x,.78,.308,.101,'z-index:146;',undefined,true);
    btns.push([b,()=>release(t.c)]);t.ult=b;
    el(x+.003,.783,.111,.086,`pointer-events:none;z-index:148;background:url(${fireImage(t.c)}) center/contain no-repeat;image-rendering:pixelated;`);
    el(x+.101,.786,.198,.038,`pointer-events:none;z-index:149;${ink}color:#ffeac1;font-size:${fs(.8)};text-shadow:0 1px 2px #1b0d0a`,ultNames[t.c]);
    t.label=el(x+.101,.826,.198,.032,`pointer-events:none;z-index:149;${ink}color:#fff;font-size:${fs(.692)};text-shadow:0 1px 2px #1b0d0a`,'');
    t.bar=el(x+.015,.863,.273,.007,'pointer-events:none;z-index:148;');
  });
  function chargeHUD(){
    if(!available.length)return;
    const ready=rest<=0&&arrows===ultNeed;
    const msg=paused?'暫停中':clock<noticeTill?notice:slowLeft>0?`全線封鎖 · ${slowLeft.toFixed(1)} 秒`:ready?'大招就緒 · 點亮起的隊友施放':`射滿 ${ultNeed} 箭蓄力 · 大招共用 ${ultRest} 秒冷卻`;
    if(hint.text!==msg)hint.text=msg;
    for(const t of available){
      const x=.019+t.l*.322, text=rest>0?`${Math.ceil(rest)} 秒`:ready?'施放':`${arrows} / ${ultNeed}`;
      if(text!==t.label.text)t.label.text=text;
      if(t.state===arrows+(ready?10:0))continue;
      t.state=arrows+(ready?10:0);
      const hue=['#6cdaff','#73ffc7','#ffb149'][t.c];
      t.ult.style=pos(x,.78,.308,.101)+`z-index:146;background:linear-gradient(#543541,#221925);border-radius:14px;border:2px solid ${ready?hue:'#a07859'};box-shadow:0 3px #100f19;${ready?`box-shadow:inset 0 0 14px ${hue}97,0 0 10px ${hue};animation:rReady .74s ease-in-out infinite alternate;@keyframes rReady{to{filter:brightness(1.38)}}`:''}`;
      move(t.bar,x+.016,.862,.274*arrows/ultNeed,.008,`pointer-events:none;z-index:148;background:${hue};border-radius:4px;`);
    }
  }
  const plan = [];
  const order = [[0, 1, 2], [0, 0, 2], [2, 2, 1]]; // 第二、三波有一路連來兩隻：弩塔來不及，要補刀
  let k = 0, start = 2.5;
  // 第五夜只調排程。我的選擇：三波沿用 15 隻和原種類；每路各輪到一隻沼氣。
  const spacing=day===1||day===5?3.2:2.6;
  const fifth=[0,1,2,0,2, 1,0,2,1,0, 2,1,0,2,1];
  for(let w=0;w<NIGHT.waves;w++){
    for(let i=0;i<per;i++){
      const lane=day===1?order[w][i]:day===5?fifth[k]:(i*2+w)%3;
      plan.push({t:start+i*spacing,lane,wave:w+1,kind:kindOf(day,k++)});
    }
    start+=per*spacing+6;
  }
  let wave = 0, next = 0,ultUntil=0; const zs = [], fx = [];
  banner.text = day === 1 ? "第一夜 · 18:00" : `第 ${day} 夜 · 18:00`; sfx("distant-zombie-horde-moans", .7);
  const strike = (l) => {
    if (supCd > 0 || ended) return toast(ended?'戰鬥已結束。':`支援補刀還要 ${supCd.toFixed(1)} 秒`);
    if(paused)return toast('守夜暫停中。');
    let best = null; for (const z of zs) if (z.lane === l && z.hp > 0 && (!best || z.y > best.y)) best = z;
    if (!best) return toast('這條路上還沒有感染者。');
    hitValue(best,NIGHT.support,true);best.hp -= NIGHT.support; supCd = NIGHT.supportEvery; haptic("soft");
  };
  laneTap.forEach((b, l) => btns.push([b, () => strike(l)]));
  // Tick 0 是命中的第一幀。所有塔、敵人、蓄力、冷卻一起停；鏡頭和跳字走實時。
  let tick=0,thaw=0,lens=null,shakeAt=-10,strong=false,zoom=1,sx=0,sy=0,moving=false;
  let hits=0,lastHit=-10,hitAt=-10,wallWhite=maxBase,lastBase=base,wallDelay=0;
  const X=x=>x+(x-(lens?.x??.5))*(zoom-1)+sx;
  const Y=y=>y+(y-(lens?.y??.4))*(zoom-1)+sy;
  function hitStop(frames,ult=false){
    thaw=Math.max(thaw,tick+frames);
    if(ult||!strong||now-shakeAt>.26){shakeAt=now;strong=ult;}
  }
  function cameraBeat(){
    const a=now-shakeAt, decay=Math.max(0,1-a/(strong?.29:.122))**2, amp=(strong?.021:.006)*decay;
    sx=amp*Math.cos(a*148);sy=-R*amp*.76*Math.cos(a*111);
    if(lens&&now-lens.start>=.74)lens=null;
    const u=lens?now-lens.start:1;
    zoom=1+.20*(u<.12?1-(1-u/.12)**3:u<.24?1:Math.max(0,1-(u-.24)/.50)**2);
    const active=!!lens||decay>0;
    if(active||moving)for(const [b,style,x,y] of scenery){
      // 平移和推鏡各用獨立 CSS 屬性，角色由同一投影算，HUD 不晃。
      b.style=style+(active?`;translate:${px(sx*W)} ${px(sy*H)};transform-origin:${px(((lens?.x??.5)-x)*W)} ${px(((lens?.y??.4)-y)*H)};transform:scale(${zoom+(b===field?.015*decay:0)});`:'');
    }
    moving=active;
  }
  function hitValue(z,n,burst=false,splash=false){
    const x=laneX(z.lane,z.y), y=z.y-.043;
    z.flare=tick+4;z.tapped=tick+2;z.bounce=-1;
    if(!splash){
      hits=clock-lastHit<1.36?hits+1:1;lastHit=clock;hitAt=now;hitStop(2);
      const rate=.91*Math.pow(2,Math.min(11,hits-1)/12);
      sound('cdn/sfx-heavy-melee-whack-hit.mp3',undefined,{gain:burst?.66:.36,rate});
      sound('cdn/sfx-crossbow-bolt-twang.mp3',undefined,{gain:.31,rate});
    }
    const tag=el(0,0,.1,.1,'pointer-events:none', '−'+Math.max(1,Math.round(n)));
    fx.push({b:tag,t:0,x,y:y+.021,number:true,burst,dir:z.lane===2?-1:1});
    const count=detail<=.25?0:Math.ceil((splash?3:7)*detail**2);
    const slope=Math.atan2((x-laneX(z.lane,.72))*R,.72-y);
    for(let i=0;i<count;i++){
      const a=slope+[.13,-.43,.69,-.91,1.08,-.22,.44][i%7],r=.088+.058*((i*7+hits)%9)/8;
      const len=(.024+.025*(i%3)),width=.005+.003*(i%3);
      const spark=el(0,0,.01,.01,'pointer-events:none;');
      fx.push({b:spark,t:0,x,y,spark:true,a,len,width,r,life:.19+.021*(i%5)});
    }
  }
  function drawChain(){
    const a=now-hitAt;
    if(hits<2||clock-lastHit>=1.36||a>1.4){if(chain.text){chain.text='';chain.style='display:none';}return;}
    const col=heatInk(hits),scale=1+.29*Math.sin(Math.min(1,a/.21)*Math.PI);
    chain.text='連擊×'+hits;
    move(chain,.244,.015,.203,.058,ink+`z-index:212;pointer-events:none;color:${col};font-size:${fs(.75+.29*(1-Math.exp(-(hits-2)/5)))};font-style:italic;transform:rotate(-7deg) scale(${scale});opacity:${Math.min(1,Math.max(0,(1.4-a)*4))};text-shadow:0 2px #461328,1px -1px #370814,-1px 0 #2a0812,0 0 8px ${col}99;`);
  }
  function paintZombie(z,rdt){
    const h=.13*(.55+.45*(z.y-.14)/.56), k=z.kick||0;
    const flight=k?Math.min(1,(.5-k)/.18):1,d=z.lane===2?-1:1;
    const arc=Math.sin(Math.PI*flight), land=k?Math.sin(Math.min(1,Math.max(0,.32-k)/.105)*Math.PI):0;
    if(z.bounce<0&&tick>=z.tapped&&tick>=thaw)z.bounce=now;
    const a=z.bounce>=0?Math.min(1,(now-z.bounce)/.24):1;
    const recoil=Math.sin(2*Math.PI*a)*(1-a)**2;
    const zy=(k?z.y+(z.fromY-z.y)*(1-flight)**2-.064*arc:z.y)-.032*recoil;
    const x=X(laneX(z.lane,zy)+d*(.034*arc+.009*recoil)),y=Y(zy),height=h*zoom;
    const white=tick<z.flare;
    const filter=white?'brightness(0) invert(1) drop-shadow(0 0 4px #ffc460)':k?'brightness(1.3) drop-shadow(0 0 5px #ffe18e)':`brightness(.97) ${z.kd.tint} ${slowLeft>0?'drop-shadow(0 0 5px #6cf)':''}`;
    zombieAt(z.b,x,y,height,k?z.still:Math.floor(z.f)%4,`transform-origin:center 68%;transform:rotate(${d*(flight*360+recoil*14)}deg) scale(${1+.2*land+.14*recoil},${1-.22*land-.17*recoil});z-index:${k?124:70+Math.round(z.y*10)};filter:${filter};`);
    if(z.hp<z.prev){z.delay=now+.16;z.prev=z.hp;}
    if(now>z.delay)z.white=Math.max(z.hp,z.white-z.max*rdt*1.02);
    const value=Math.max(0,z.hp/z.max)*100,lag=Math.max(0,z.white/z.max)*100;
    move(z.bar,x-.05*zoom,y-height-.016<.124?y+.006:y-height-.016,.1*zoom,.009,`z-index:90;pointer-events:none;border:1px solid #211222;border-radius:2px;background:linear-gradient(to right,#fd624d ${value}%,#fff3cc ${value}% ${lag}%,#311a29 ${lag}%);opacity:${arc>.1?0:1}`);
  }
  function puff(x, y, ch) { fx.push({ b: el(x - .06, y - .03, .12, .06, `display:flex;align-items:center;justify-content:center;font:900 ${fs(1.6)} sans-serif;z-index:120;pointer-events:none`, ch), t: 0, x, y }); }
  upd = (rdt) => {
    const frozen=tick<thaw,dt=paused||frozen?0:rdt*speed;clock+=dt;
    if(!ended){rest=Math.max(0,rest-dt);slowLeft=Math.max(0,slowLeft-dt);}
    slowStrips.forEach((b,l)=>{if(b._active!==(slowLeft>0)){
      b._active=slowLeft>0;move(b,centers[l]-.119,.14,.238,.548,`z-index:50;pointer-events:none;${slowLeft>0?'border-radius:50px;background:linear-gradient(transparent,#4caeff55,#84eaff48);box-shadow:inset 0 -6px 16px #8cf;':''}`);
    }});
    if (bannerUntil > 0) { bannerUntil -= rdt; if (bannerUntil <= 0) banner.text = ""; }
    while (next < plan.length && clock >= plan[next].t) {
      const p = plan[next++];
      if (p.wave !== wave) { wave = p.wave; banner.text = `第 ${wave} 波`; bannerUntil = 1.6; sfx("zombie-low-raspy-groan", .7); }
      const kd = KINDS[p.kind];
      zs.push({ lane: p.lane, y: .14, hp: zhp * kd.hp,max:zhp*kd.hp,prev:zhp*kd.hp,white:zhp*kd.hp,delay:0,bar:el(0,0,.1,.01,"pointer-events:none"), kind: p.kind, kd, b: el(0, 0, .1, .1, ""), atk: 0, flare:0,bounce:-1, f: Math.random() * 4 });
    }
    // 弩塔：每秒一箭打本路最前面的；隊員加成
    for (const tw of towers) {
      if(paused||ended||frozen)break;
      tw.cd -= dt; if (tw.cd > 0) continue;
      let best = null; for (const z of zs) if (z.lane === tw.l && z.hp > 0 && z.y > .18 && (!best || z.y > best.y)) best = z;
      if (!best) {tw.cd=0;continue;}
      tw.cd = day===5?1+Math.max(-dt,tw.cd):1;
      if(available.length)arrows=Math.min(ultNeed,arrows+1);
      const dmg = (NIGHT.baseDps + (tw.card ? tw.card.power * .6 * (1 + (tw.lv - 1) * .18) : 0)) * (tw.c >= 0 && tw.c < 3 ? 1 + Math.floor(s.bond[tw.c] / 10) * BOND.perHeart : 1);
      const extra=bright>0?Math.max(0,Math.min(1,maxShot-dmg)):0;
      if(bright>0){bright--;puff(laneX(tw.l,best.y),best.y-.04,'✦');}
      hitValue(best,dmg+extra,extra>0);best.hp -= dmg+extra;
      if (tw.card && ["engineer", "mechanic", "artisan"].includes(tw.card.id)) for (const z of zs) if (z !== best && z.lane === tw.l && z.hp > 0){hitValue(z,dmg*NIGHT.splash,false,true);z.hp -= dmg * NIGHT.splash;}
      fx.push({ b: el(0, 0, .012, .04, "background:linear-gradient(#fff,#c9a46a);border-radius:3px;z-index:110;pointer-events:none"), t: 0, bolt: true, x0: laneX(tw.l, .72), y0: .72, x1: laneX(tw.l, best.y), y1: best.y - .05 });
    }
    cameraBeat();drawChain();
    if (towers.some((tw) => tw.card && ["chef", "medic"].includes(tw.card.id))) { healT += dt; if (healT >= NIGHT.healEvery) { healT = 0; if (base < maxBase) { base += 1; puff(.5, .72, "♨"); } } }
    supCd = Math.max(0, supCd - dt);
    for (let i = zs.length - 1; i >= 0; i--) {
      const z = zs[i];
      if(paused||ended)continue;
      if(z.hp<=0){
        if(!z.launched&&tick<z.flare){paintZombie(z,rdt);continue;}
        if(!z.launched){puff(laneX(z.lane,z.y),z.y-.06,'✦');sfx('cartoon-poof-small',.42);}
        destroy(z.bar);destroy(z.b);zs.splice(i,1);continue;
      }
      if(frozen){paintZombie(z,rdt);continue;}
      const slow = slowLeft>0?.6:towers[z.lane].card && ["police", "guard"].includes(towers[z.lane].card.id) ? NIGHT.slow : 1;
      z.kick=Math.max(0,(z.kick||0)-dt);
      if(z.kick>0){ /* 落地前後都不移動、不攻擊 */ }
      else if (z.y < BASEY) { z.y = Math.min(BASEY, z.y + dt * (BASEY - .14) / NIGHT.travel * slow * z.kd.speed); z.f += dt * 5 * slow * z.kd.speed; if (z.kind === "jump" && !z.jumped && z.y > .4) { z.jumped = true; z.y = Math.min(BASEY, z.y + .09); puff(laneX(z.lane, z.y), z.y - .1, "↷"); sfx("cartoon-jump-boing", .4); } }
      else { z.atk -= dt; if (z.atk <= 0) { z.atk = 1.5; base -= z.kd.damage;
        if(patch&&(maxBase-base>=3||base<=0)){
          patch=false;base=Math.min(maxBase,base+3);note('修防線　耐久 +3');puff(.46,.64,'🛡');sfx('hammering-wooden-planks',.72);
          const fx=cutPaper('patch',.96);fx.flash(.49,.68,.63,'#83eac2');fx.cast(12,.49,.68,.3,['guard','star'],.069,false,0);fx.show();
        }
        sfx("wooden-barricade-hit-thud", .8); haptic(30); puff(laneX(z.lane, BASEY) + .04, BASEY - .02, "💢"); } z.f += dt * 3; }
      paintZombie(z,rdt);
      if(!z.kick)z.launched=false;
    }
    for(let i=fx.length-1;i>=0;i--){
      const f=fx[i];if(!f.fall||tick>=thaw)f.t+=rdt;
      const expire=()=>{destroy(f.b);fx.splice(i,1);};
      if(f.spark){
        const t=Math.min(1,f.t/f.life),r=f.r*(1-(1-t)**2),w=f.width,h=f.len*R;
        move(f.b,X(f.x)+Math.sin(f.a)*r-w/2,Y(f.y)-Math.cos(f.a)*r*R+.019*t*t,w,h,`pointer-events:none;z-index:119;transform-origin:top;transform:rotate(${f.a}rad) scale(${1-.54*t},${1-.4*t});background:linear-gradient(#fff 0 10%,#ffdb65 22%,#ff752299 52%,transparent);opacity:${1-t*t};border-radius:30%;`);
        if(t===1)expire();
      }else if(f.fall){
        const u=Math.min(1,f.t/.44),bounce=Math.sin(Math.min(1,Math.max(0,f.t-.44)/.15)*Math.PI);
        zombieAt(f.b,X(f.x+f.dir*.11*u),Y(f.y-.128*4*u*(1-u)+.026*u-.018*bounce),f.h*zoom*(1-.17*u),f.face,`pointer-events:none;z-index:125;transform:rotate(${f.dir*441*u}deg);opacity:${Math.min(1,(.67-f.t)/.16)};filter:${tick<thaw-5?'brightness(0) invert(1)':'brightness(1.25)'};`);
        if(f.t>=.67)expire();
      }else if(f.number){
        const t=Math.min(1,f.t/.66),jump=1-(1-t)**3, scale=t<.14?.54+.93*t/.14:t<.31?1.47-.57*(t-.14)/.17:1-.1*t+.13*Math.sin((t-.31)*9);
        const x=Math.min(.835,Math.max(.13,X(f.x)+f.dir*(.137+.033*jump)));
        move(f.b,x-.1,Math.max(.114,Y(f.y)-.031-.036*jump+.019*t*t),.2,.06,ink+`z-index:${lens?114:135};pointer-events:none;font-weight:1000;font-size:${fs(f.burst?2.04:1.68)};color:${f.burst?'#ffca42':'#fff3c4'};text-shadow:0 3px #43132d,2px 0 #421326,-2px 0 #421326,0 -2px #421326,0 0 7px #cd4816;opacity:${Math.min(1,3*(1-t))};transform:scale(${scale}) rotate(${f.dir*(9*jump-6)}deg);`);
        if(t===1)expire();
      }else if(f.bolt){
        const t=Math.min(1,f.t/.113),dx=X(f.x1)-X(f.x0),dy=Y(f.y0)-Y(f.y1);
        move(f.b,X(f.x1)-.005,Y(f.y1),.01,Math.hypot(dx*R,dy)*(1-t*t),`background:linear-gradient(#fff,#ffcb60 13%,#fc813244 74%,transparent);transform-origin:top;transform:rotate(${Math.atan2(dx,dy/R)}rad);opacity:${1-t};border-radius:4px;z-index:110;pointer-events:none;`);if(t===1)expire();
      }
      else { const k = f.t / .6; move(f.b, f.x - .06, f.y - .03 - k * .04, .12, .06, `display:flex;align-items:center;justify-content:center;font:900 ${fs(1.6)} sans-serif;z-index:120;pointer-events:none;opacity:${1 - k};transform:scale(${1 + k})`); if (k >= 1) { destroy(f.b); fx.splice(i, 1); } }
    }
    tick++;
    base = Math.max(0, base);
    if(base<lastBase)wallDelay=now+.23;
    wallWhite=Math.max(base,wallWhite-(now>wallDelay?rdt*maxBase*.39:0));lastBase=base;
    move(trail,.46,.03,.3*wallWhite/maxBase,.03,'z-index:201;background:#fff8df;border-radius:6px;');
    waveTxt.text = `第 ${Math.max(1, wave)}/${NIGHT.waves} 波`;
    hpBar.style = pos(.46, .03, .3 * base / maxBase, .03) + `background:${base < 5 ? "#ff4a3a" : "#e0703c"};border-radius:6px;z-index:202`;
    hpTxt.text = `防線 ${base}/${maxBase}`;
    chargeHUD();
    sup.text = supCd > 0 ? `支援補刀 ${supCd.toFixed(1)}s` : "支援補刀：點一條路！";
    if (!ended && base <= 0) { ended = clock; lost = true; paused = false; banner.text = "防線被突破"; bannerUntil = 99; sfx("sad-low-horn-defeat", .7); s.lost += 1;
      button(.2, .45, .6, .075, "調整隊伍，重試", () => { sub = "supplies"; go("prep"); }, "hot", 420, 1);
      button(.2, .54, .6, .075, "直接重試", () => { dirty = true; }, "main", 420, 1); }
    if (!ended && next >= plan.length && zs.length === 0) { ended = clock; banner.text = "守住了！"; bannerUntil = 99; sfx("victory-fanfare-short-brass", .8); haptic("heavy"); }
    if (ended && !lost && clock - ended > 1.8 && now>=ultUntil) { s.minute = Math.max(s.minute,1140); s.guardGift=0; go("report"); }
  };
}

// ---------- 偵錯面板（只有做遊戲的人看得到）----------
let dbg = false;
function debugUI() {
  const s = own.story;
  button(.03, .185, .1, .045, "🛠", () => { dbg = !dbg; dirty = true; }, dbg ? "hot" : "ghost", 880, .9);
  if (!dbg) return;
  el(.03, .235, .82, .68, "background:rgba(20,14,10,.94);border:2px solid #e0b46a;border-radius:12px;z-index:870");
  el(.05, .24, .78, .03, `font:800 ${fs(.7)} sans-serif;color:#ffd99a;z-index:871`, `偵錯　第 ${s.day} 日 ${hhmm(s.minute)}　⛽${s.fuel} 🧺${s.items[12]}　車尾 ${["空", "跑", "好了"][s.machine] || s.machine}`);
  const fx = (f) => () => { f(); ripen(s); sfx("soft-paper-page-turn", .4); dirty = true; };
  const nextDay = () => { s.day = Math.min(10, s.day + 1); s.minute = 480; s.read = false; s.scav = false; s.visited = 0; s.rammed = 0; s.talked = 0; for (let q = 0; q < 3; q++) s.social[q] = 0; s.gifted = 0; s.here = 0; s.played = 0; s.fuel = Math.max(s.fuel, 3); s.tickets += 1; s.step = I("morning"); };
  const L = [
    ["⛽ 燃油 +5", () => { s.fuel = Math.min(OIL_CAP, s.fuel + 5); }],
    ["🧺 燃油罐 +3", () => { s.items[12] += 3; }],
    ["⏩ 時間 +60 分", () => { s.minute = Math.min(1070, s.minute + 60); }],
    ["🌙 跳到 16:40（夜路）", () => { s.minute = Math.max(s.minute, 1000); }],
    ["🌆 跳到 17:00", () => { s.minute = Math.max(s.minute, 1020); }],
    ["☀ 下一天早上", nextDay],
    ["🏕 回房車（白天）", () => { s.minute = Math.min(s.minute, 960); s.step = I("dayhub"); s.here = 0; }],
    ["⚡ 體力滿", () => { s.energy = 100; }],
    ["🪙 金幣 +100", () => { s.gold += 100; }],
    ["❤ 隊友好感 +10", () => { for (let c = 0; c < 3; c++) s.bond[c] = Math.min(100, s.bond[c] + 10); }],
    ["👥 三位隊友都救回", () => { for (let c = 0; c < 3; c++) s.cards[c] = Math.max(1, s.cards[c]); }],
    ["🏠 隊友都搬進房車", () => { for (let c = 0; c < 3; c++) s.cards[c] = Math.max(1, s.cards[c]); s.invited = 7; }],
    ["🧟 開放喪屍勞動（後續劇情）", () => { s.zUnlock = !s.zUnlock; }],
    ["🧟 給一隻活捉（綁上車尾）", () => { s.caught = 0; s.machine = 1; s.mstart = s.minute; s.mday = s.day; sfx("chain-rattle-metal-clank", .8); toast("牠被綁上車尾，盯著那塊肉開始跑！"); }],
    ["✅ 車尾汽油好了", () => { if (s.machine === 1 || s.caught) { s.caught = 0; s.machine = 2; } }],
    ["🧟 屍群重新出現", () => { s.rammed = 0; }],
    ["🚚 直接看遷徙動畫（開往下一張地圖）", () => { sub = ""; migStart(nextRegion(s)); }],
    ["🗺 選站遷徙（偵錯）", () => { sub = ""; s.step = I("evening"); migChooser(s); }],
    ["📜 本站主線＋搜刮完成（晚上隊友提議上路）", () => { s.chap |= s.region === 1 ? 4 : 1; s.swept |= 224; }],
    ["🗺 地點今天重置", () => { s.visited = 0; }],
    ["🪵 木材 +10", () => { s.items[0] += 10; }],
    ["🎟 招募券 +3", () => { s.tickets += 3; }],
    ["🎮 重置今天的小遊戲", () => { s.played = 0; }],
    ["💉 試玩：打針", () => startMini("jab", true)],
    ["🔧 試玩：2048", () => startMini("m2048", true)],
    ["🃏 試玩：對對碰", () => startMini("flip", true)],
    ["🧟 試玩：祖瑪", () => startMini("zuma", true)],
    ["🗄 試玩：整理櫃子", () => startMini("cab", true)],
  ];
  L.forEach(([t, f], i) => button(.05 + (i % 2) * .395, .28 + Math.floor(i / 2) * .055, .375, .047, t, fx(f), "main", 880, .68));
}

// ---------- 每一步 ----------
const LAYOUT = "pocket-snap-4"; let seenLayout = 0;
// ---------- 遷徙（創作者：從這張地圖遷徙到另一張，要看遷徙動畫，三個隊友的車跟在我們後面）----------
// 整段一次排好的 CSS 動畫，不跟著畫面重畫；秒數、名字是我的
// 通用：每張地圖一列，之後加新地圖只要在這裡加一列（縮圖 mini、到達說明 sub、揚塵色 dust）
const REGIONS = [
  { name: "松林營地", mini: ART.migMap1, sub: "紅土松林，最早的家", dust: "215,160,110" },
  { name: "金黃草原", mini: ART.migMap2, sub: "土地是金黃色的，新的營地", dust: "235,215,160" },
];
let mig = null;
function migStart(dest) {
  if (mig) return;
  const s = own.story, to = dest ?? (s.region ? 0 : 1);
  if (to === s.region || !REGIONS[to]) return;
  const cw = canvas.width, ch = canvas.height;
  const Wd = Math.max(cw * 2.6, ch * 1.4), k = Wd / 1440, road = (x) => 951 - .404 * x; // 整張營地縮圖 1440 寬：公路從左下 (0,937) 斜到右上 (1440,355)
  const team = [ART.vanDriveUp, ...[0, 1, 2].filter((c) => s.cards[c]).map((c) => ART[MATE_RV.find((r) => r.c === c).img + "Up"])], n = team.length, GAP = 150, vw = 118 * k;
  const A = { at: .4, d: 4.6 }, B = { at: 5.7, d: 4.4 }, END = 11.5;
  const clampX = (v) => Math.max(cw - Wd, Math.min(0, v)), clampY = (v) => Math.max(ch - Wd, Math.min(0, v));
  const camAtX = (fx) => [clampX(cw / 2 - fx * k), clampY(ch * .52 - road(fx) * k)];
  const kf = (name, a, b, steps, f) => { let t = `@keyframes ${name}{`; for (let i = 0; i <= steps; i++) { const [x, y] = f(a + (b - a) * i / steps); t += `${(i / steps * 100).toFixed(2)}%{transform:translate(${x.toFixed(1)}px,${y.toFixed(1)}px)}`; } return t + "}"; };
  const sceneBox = (img, sc, xs, xe, ease, delay, fadeIn) => {
    const fs0 = xs - GAP * (n - 1) / 2, fe0 = xe - GAP * (n - 1) / 2;
    const kids = team.map((src, i) => {
      const a = xs - i * GAP, b = xe - i * GAP, nm = `mv${sc}${i}`, dur = sc === "a" ? A.d : B.d;
      const puffs = [0, 1, 2].map((j) => ({ style: `position:absolute;left:${px(vw * .16)};top:${px(vw * .66)};width:${px(vw * .22)};height:${px(vw * .16)};border-radius:50%;background:radial-gradient(rgba(${REGIONS[sc === "b" ? to : s.region].dust},.85),rgba(190,140,90,.35) 60%,transparent 72%);opacity:0;animation:pf${sc}${i} .9s ${delay + j * .3}s ease-out ${Math.ceil(dur / .9)};@keyframes pf${sc}${i}{0%{opacity:.9;transform:translate(0,0) scale(.5)}100%{opacity:0;transform:translate(${px(-vw * .55)},${px(vw * .18)}) scale(2.6)}}` }));
      return { style: `position:absolute;left:0;top:0;width:${px(vw)};height:${px(vw)};z-index:${10 + i};animation:${nm} ${dur}s ${delay}s ${ease} both;${kf(nm, a, b, 12, (x) => [x * k - vw / 2, road(x) * k - vw * .86])}`,
        children: [{ style: `position:absolute;left:0;top:0;width:100%;height:100%;background:url(${src}) center bottom/contain no-repeat;filter:drop-shadow(0 ${px(vw * .05)} ${px(vw * .03)} rgba(0,0,0,.45));transform:none;animation:bb${sc}${i} .22s ${delay}s ease-in-out ${Math.ceil(dur / .22)} alternate;@keyframes bb${sc}${i}{from{transform:translateY(0)}to{transform:translateY(${px(-vw * .025)})}}` }, ...puffs] };
    });
    const cn = `cam${sc}`;
    return { style: `position:absolute;left:0;top:0;width:${px(Wd)};height:${px(Wd)};background:url(${img}) 0 0/100% 100% no-repeat;${fadeIn ? "opacity:0;" : ""}animation:${cn} ${sc === "a" ? A.d : B.d}s ${delay}s ${ease} both${fadeIn ? `,fi${sc} .6s ${delay - .5}s ease-out forwards` : ""};${kf(cn, fs0, fe0, 12, camAtX)}@keyframes fi${sc}{to{opacity:1}}`, children: kids };
  };
  const from = s.region;
  const imgA = REGIONS[from].mini, imgB = REGIONS[to].mini;
  const lead = 760; // 營地前那段公路
  const sa = sceneBox(imgA, "a", lead, 1720 + GAP * (n - 1), "cubic-bezier(.45,0,.9,.6)", A.at, false);
  const sb = sceneBox(imgB, "b", -280, lead, "cubic-bezier(.15,.7,.3,1)", B.at, true);
  const card = (t, sub, at, len) => ({ style: `position:absolute;left:6%;top:9%;width:88%;padding:10px 8px;box-sizing:border-box;text-align:center;background:rgba(40,27,18,.88);border:2px solid #c9a46a;border-radius:14px;color:#fff3d6;font:900 ${px(Math.min(24, cw * .058))} sans-serif;z-index:50;opacity:0;animation:cd${at * 10 | 0} ${len}s ${at}s ease-in-out both;@keyframes cd${at * 10 | 0}{0%{opacity:0;transform:translateY(-12px)}12%{opacity:1;transform:translateY(0)}85%{opacity:1}100%{opacity:0}}`, text: t, children: sub ? [{ style: `display:block;margin-top:4px;white-space:pre-line;font:700 ${px(Math.min(15, cw * .036))} sans-serif;color:#f0d8a8`, text: sub }] : [] });
  const black = { style: `position:absolute;left:0;top:0;width:100%;height:100%;background:#1b1410;z-index:40;opacity:0;pointer-events:none;animation:bk 1.4s ${A.at + A.d - .5}s ease-in-out both;@keyframes bk{0%{opacity:0}40%{opacity:1}60%{opacity:1}100%{opacity:0}}` };
  const mid = { style: `position:absolute;left:0;top:44%;width:100%;text-align:center;color:#f0d8a8;font:800 ${px(Math.min(18, cw * .045))} sans-serif;z-index:45;opacity:0;animation:md 1.4s ${A.at + A.d - .5}s ease-in-out both;@keyframes md{0%,25%{opacity:0}45%,60%{opacity:1}100%{opacity:0}}`, text: `沿著公路開了一整天……` };
  const skip = { style: `position:absolute;right:calc(env(safe-area-inset-right) + 64px);bottom:5%;padding:8px 16px;border-radius:12px;background:rgba(40,28,20,.75);border:2px solid #c9a46a;color:#f6ead2;font:800 ${px(15)} sans-serif;z-index:60`, text: "跳過 ▸", press: {} };
  // 路上的代價（我的數字）：油 2 格、每人 1 份食物（湯 > 罐頭 > 蘿蔔）；不夠也照走，扣體力
  let toll = []; const crew = n;
  if (s.fuel >= 2) { s.fuel -= 2; toll.push("燒掉燃油 2 格"); } else { s.fuel = 0; s.energy = Math.max(5, s.energy - 25); toll.push("油不夠，下車推了一段 ⚡-25"); }
  let ate = 0; for (const it of [5, 6, 3]) while (ate < crew && s.items[it] > 0) { s.items[it] -= 1; ate++; }
  if (ate < crew) { s.energy = Math.max(5, s.energy - 10 * (crew - ate)); toll.push(`少了 ${crew - ate} 份食物，大家餓著肚子 ⚡-${10 * (crew - ate)}`); } else toll.push(`吃掉 ${ate} 份食物`);
  s.swept = 0;
  const kids = [sa, sb, black, mid, card(`🚐 拔營出發`, `車隊離開${REGIONS[from].name}${n > 1 ? `，${n - 1} 台隊友房車跟在後面` : ""}`, A.at, 3.4), card(`抵達${REGIONS[to].name}`, `${REGIONS[to].sub}\n${toll.join('・')}`, B.at + 2.8, 3.4)];
  const root = spawn({ style: `position:absolute;left:0;top:0;width:${px(cw)};height:${px(ch)};overflow:hidden;z-index:2000;background:#1b1410`, children: kids });
  skip.style = skip.style.replace("position:absolute;", "position:absolute;z-index:2001;");
  mig = { root, t: now, end: END, skip: spawn(skip) };
  s.region = to; sub = ""; dockOpen = "";
  sfx("camper-van-engine-start-and-driving-away-on-road", .8);
  setTimeout(() => sfx("rv-convoy-tires-on-gravel-slowing-to-stop-brakes", .7), (B.at + 2.6) * 1000);
  setTimeout(() => sfx("friendly-van-horn-double-beep", .5), (B.at + 4.3) * 1000);
  haptic("heavy");
}
function migTick() {
  if (!mig) return;
  const skipped = mig.skip && mig.skip.press && mig.skip.press.pressed;
  if (now - mig.t > mig.end || skipped) { if (mig.root.style !== undefined) destroy(mig.root); if (mig.skip.style !== undefined) destroy(mig.skip); mig = null; dirty = true; toast(`車隊停好了・${REGIONS[own.story.region].name}`); }
}

// 同一座營地：火邊、人與狗 → 營地全圖 → 車內。鏡頭不寫章節，陪伴不寫首救與編隊。
let hearth = true, lens = 'fire', sweep = '', sweepAt = -2, pageCards = 0;
const atHome = n => ['dayhub','morning','prep','evening','outcome','day2','chapter2end'].includes(n);
const daylight = s => ['dayhub','morning','prep','day2'].includes(STEPS[s.step]);
const nightAir = s => ['evening','outcome','chapter2end'].includes(STEPS[s.step]);
const isRipe = s => [0,1,2,3].some(i => plotState(s,i) === 3);
const crewAt = s => [0,1,2].filter(i => s.cards[i]);
function companion(s) {
  const group = crewAt(s), i = s.company - 1;
  return group.includes(i) ? i : group.includes(s.pick-1) ? s.pick-1 : group.length ? group[0] : i>=0 && i<3 ? i : 0;
}
const chatReady = (s,c) => !!s.cards[c] && !(s.talked & (1<<c));
// 在家活動的劇情步驟和時間分開判斷。首夜不設防；已開打／戰報不再觸發第二次。
const DUSK = 17*60;
const NIGHTFALL=18*60;
const lightPhase=s=>s.minute>=NIGHTFALL?2:s.minute>=DUSK?1:0;
const campArt=s=>[ART.campNoon,ART.camp,ART.campNight][lightPhase(s)];
const sundown = s => s.minute>=DUSK || nightAir(s);
const onRoad=s=>['map','place','drive','expedition','loot'].includes(STEPS[s.step]);
const canPrepare = s => s.day>=DAYS.guard && daylight(s) && !s.here;
let wallAfterReturn=false;
// 一次清掉暫存行車及持久化地點。已拿的物資、訪問及劇情旗標不回滾。
function safeHome(s,wall=false,closing=false){
  const driving=STEPS[s.step]==='drive', far=driving||!!s.here;
  let from=s.here<PLACES.length?s.here:0;
  if(driving&&drv){let best=Infinity;PLACES.forEach((p,i)=>{if(p.kind==='outpost')return;const d=Math.hypot(drv.u-p.u,drv.v-p.v);if(d<best){best=d;from=i;}});}
  const pushed=far&&!s.fuel, mins=!closing&&from?tripMinutes(from,0):0;
  if(mins){
    if(s.machine===1&&!oilBlocked(s)){s.mstart=Math.max(0,s.mstart-mins);ripen(s);}
    s.minute=Math.max(s.minute,Math.min(1070,s.minute+mins));
  }
  pickPlace=-1;mapTrip=null;drv=null;fightKey='';farmerSeen=-1;s.here=0;
  wallAfterReturn=wall&&s.step!==I('dayhub');
  go('dayhub');returnFire();upd=null;
  if(wall&&!wallAfterReturn)sheet('supplies');
  sfx('car-door-close-thunk',.6);
  const who=CARDS[companion(s)].name;
  toast(pushed?`${who}：「一起推回來了！」\n已返營 · 不扣油和體力`:closing?`${who}：「天快黑了，回營地吧。」`:'已返營 · 旅程結束，沒有扣油');
}
const canGuard = s => canPrepare(s) && sundown(s);
const shutRoad = () => toast('天黑了，今晚不再出車。\n明早 08:00 再出門搜刮。');
function openWall(){
  const s=own.story;
  if(s.day<DAYS.guard)return dayHint('營地防線',DAYS.guard);
  if(['night','report'].includes(STEPS[s.step]))return resumeScene();
  if(nightAir(s))return toast('今晚已守住，明早再整備。');
  pageCards=0;selCard=-1;
  if(onRoad(s)||(daylight(s)&&s.here))return safeHome(s,true);
  sheet('supplies');
}
function beginWatch(){
  const s=own.story;
  if(!canGuard(s))return toast('第 2 日起，17:00 回營後才能開始守夜。');
  s.minute=Math.max(1080,s.minute);startScene('night');
}
function waitForDusk(s){
  modal('留營等到黃昏？','時間會走到 17:00，今天不能再出門。\n不會自動開戰，還能調整編隊。','再等等','等到黃昏',()=>sheet('supplies'),()=>{
    if(canPrepare(s)&&!sundown(s)){s.minute=DUSK;sfx('clock-ticking-fast',.45);}
    returnFire();
  });
}
function wallBrief(s){
  const count=nightCount(s.day), types=new Set();
  for(let i=0;i<count;i++)types.add(KINDS[kindOf(s.day,i)].name);
  const empty=['左','中','右'].filter((_,i)=>!s.lanes[i]);
  const wood=s.wall>=3?'防線已滿級':s.items[0]<6?`加固缺 ${6-s.items[0]} 木材`:'木材足夠加固';
  const staff=empty.length?empty.join('、')+'路僅弩塔':'三路都有隊員';
  const label=(y,msg,color)=>el(.088,y,.784,.034,ink+`color:${color};z-index:325;font-size:${fs(Math.min(.735,17.8/msg.length))};pointer-events:none`,msg);
  el(.084,.795,.79,.081,'background:#ead3a7;border:1px solid #bc965e;border-radius:10px;z-index:323;pointer-events:none');
  label(.8,`今晚預估 ${NIGHT.waves} 波・${count} 隻　${[...types].join('、')}`,'#60331e');
  label(.835,staff+'　·　'+wood,'#934024');
  if(canGuard(s)){
    button(.158,.887,.66,.064,'開始守夜　›',beginWatch,'hot',330,1);red(.776,.883,331);
  }else if(canPrepare(s))button(.158,.887,.66,.064,'留營等到 17:00　›',()=>sheet('waitDusk'),'main',330,.84);
}
function duskBell(s){
  const active=STEPS[s.step]==='night', prize=STEPS[s.step]==='report';
  if(!active&&!prize&&!canGuard(s))return;
  const act=active||prize?resumeScene:beginWatch;
  hitBox(.528,.092,.35,.058,active?'繼續守夜':prize?'領取戰報':'開始守夜',act,brass+`font-size:${fs(.91)};border-color:#ffcf84;background:linear-gradient(#cc623c,#8d3123);box-shadow:0 2px 0 #55201a,0 0 14px #ffab5785;`,237);
  red(.842,.088,238);
}
function backAtDusk(s){
  safeHome(s,false,true);
}

const fireAt = [1050,1950];
const fireImage = c => c ? ART[PICK[c+1]] : 'cdn/value.d5d25ab5b1279efbac00919d52e19344db7247fb58b6b4bd98c981000d5930db.png';
const ink = 'display:flex;align-items:center;justify-content:center;white-space:nowrap;font-weight:800;';
const brass = ink+'color:#fff1cd;background:linear-gradient(#56392cee,#352220ee);border:2px solid #d5a465;border-radius:24px;box-shadow:inset 0 1px #ffefb733,0 3px 0 #26181299;';
function hitBox(x,y,w,h,text,fn,style,z=231){
  const b=el(x,y,w,h,`z-index:${z};${style};max-width:none;&:active{filter:brightness(1.22);transform:translateY(2px)}`,text,true);
  b._r=[x,y,w,h]; btns.push([b,()=>{if(gath||actAnim)return toast('手上還在忙，等一下就好。'); sfx('soft-pop-bubble-ui',.35);fn();dirty=true;}]);return b;
}
function red(x,y,z=239){ el(x,y,.031,.031*R,`z-index:${z};pointer-events:none;border-radius:50%;background:#ee4b3a;border:2px solid #ffedc3;box-shadow:0 1px 4px #4d1009aa;max-width:none`); }
function resetTouch(){ pie=-1; pending=null; socialQ=null; tapS=null;dragS=null;dockOpen='';goU=heroU;goV=heroV; }
let panelTip='';
function sheet(key){panelTip='';resetTouch();sub=key;dirty=true;}
function recruitTip(s,i){
  const name=CARDS[i].name, cur=STEPS[s.step], missing=[0,1,2].filter(k=>!s.cards[k]);
  const due=rescueDue(s)===i+1, inProgress=s.target===i+1&&['rescue2','jab','girl','girlres'].includes(cur);
  const tip='等指針進入綠色區，點「注射」就能入隊。';
  let line='',action=null,cta='';
  if(inProgress){line=`${name}的救援還沒結束。`;cta='繼續救援';action=resumeScene;}
  else if(!s.pick){line=`從「出門」接續首次救援，在死者檔案點選${name}。`;cta='首次救援';action=resumeScene;}
  else if(due&&daylight(s)){
    line=`今天的手帳有「救援 · ${name}」。前往巷口拿出血清，時間會推進到至少 16:00。`;
    cta='前往救援';action=()=>{s.target=i+1;startScene('rescue2');};
  }else if(due)line=`今天先回到白天營地，點「劇情 → 救援 · ${name}」。`;
  else if(s.day<3&&missing[0]===i)line=`第 3 日白天，點「劇情 → 救援 · ${name}」，到巷口拿出血清。`;
  else if(s.day<5&&(missing[0]===i||(s.day<=3&&missing[1]===i)))line=(missing[0]!==i?`第 3 日先救${CARDS[missing[0]].name}。`:'')+`第 5 日白天，點「劇情 → 救援 · ${name}」。`;
  else line=`這輪已錯過${name}。下次首次救援時，在死者檔案中選${name}。`;
  const back=()=>sheet('choose');
  modal(name+' · 救援提示',line+'\n'+tip,'返回',cta||'知道了',back,action||back);
  el(.386,.202,.151,.108,`z-index:704;pointer-events:none;background:url(${fireImage(i)}) center top/100% auto no-repeat;image-rendering:pixelated;filter:drop-shadow(0 3px 1px #573123);`);
}
function centerMap(x,y,z){
  PZ.z=z; const t=Math.max(0,(z-.6)/3.35), [gx,hy]=F(heroU,heroV);
  PAN.x=VAN.x+(x-OUTX)*VAN.s/OUTV-(.5+(gx-.5)*t);
  PAN.y=VAN.y+(y-OUTY)*VAN.s*R/OUTV-(.25+(hy-.31)*t);
}
function focusHome(mode,animate=true){
  const prev=lens; sheet('');outside=false;hearth=true;lens=mode;view=0;
  if(mode==='map')centerMap(1100,840,.268);
  if(mode==='van'){PZ.z=4.4; PAN.x=PAN.y=0;}
  if(animate && prev!==mode && (prev==='fire'||mode==='fire')){sweep=mode;sweepAt=now;}
}
function swapCompanion(d){
  const s=own.story, roster=crewAt(s); if(!roster.length)roster.push(0,1,2);
  if(roster.length===1){sheet('choose');return;}
  s.company=roster[(roster.indexOf(companion(s))+d+roster.length)%roster.length]+1;
}
function visitFriend(c){ if(own.story.cards[c]) own.story.company=c+1; sheet('friends'); }
function pickChat(s){ const c=companion(s);return chatReady(s,c)?c:crewAt(s).find(i=>chatReady(s,i)); }
function fireView(s,night){
  noStick=true; view=0; const c=companion(s), real=!!s.cards[c], ghost=s.dog===2;
  const zoom=sweep==='fire'&& now-sweepAt<.15;
  const base=bg(campArt(s),`image-rendering:auto;${!night&&s.region?'filter:saturate(1.1);':''}${zoom?'animation:inFire .5s ease-out;@keyframes inFire{from{transform:scale(.72);opacity:.1}}':''}`);
  el(0,0,1,1,'z-index:1;pointer-events:none;background:linear-gradient(#27171088,transparent 19%,transparent 60%,#20100f96 96%),radial-gradient(ellipse at 49% 52%,transparent 48%,#35191342)');
  if(lightPhase(s))el(.18,.19,.64,.47,'pointer-events:none;z-index:2;background:radial-gradient(ellipse,#ffbd596b,transparent 68%);animation:emberGlow 2s ease-in-out infinite alternate;@keyframes emberGlow{to{opacity:.6}}');
  for(let i=0;i<11;i++){
    const x=.12+(i*.237)% .77, y=.36+(i%4)*.09;
    el(x,y,.008,.008*R,`pointer-events:none;z-index:3;border-radius:50%;background:#ffeb96;box-shadow:0 0 6px 2px #ffb742;animation:campMote ${3+i*.27}s ${-i*.78}s linear infinite;@keyframes campMote{0%{transform:translate(0,25px);opacity:0}40%{opacity:.92}100%{transform:translate(21px,-107px);opacity:0}}`);
  }
  for(const [x,y,w] of [[.475,.713,.55],[.766,.744,.32]])el(x-w/2,y-.023,w,.047,'z-index:5;background:radial-gradient(ellipse,#2a110de0 5%,#42201093 46%,transparent 71%);pointer-events:none');
  const scale=c===0?.438:.455, w=scale*H/W*220/300;
  el(.469-w/2,.716-scale,w,scale,`z-index:6;pointer-events:none;background:url(${fireImage(c)}) center bottom/contain no-repeat;filter:drop-shadow(0 4px 3px #35140866);transform-origin:50% 100%;animation:breatheCamp 3.4s ease-in-out infinite;@keyframes breatheCamp{50%{transform:scale(.997,1.015) rotate(.65deg)}}`);
  el(.607,.577,.32,.18,`z-index:8;pointer-events:none;background:url(${ART.dog}) center bottom/contain no-repeat;filter:drop-shadow(0 3px 2px #35140855) ${ghost?'brightness(1.4) hue-rotate(160deg) saturate(.4)':''};opacity:${ghost?.72:1};transform-origin:50% 98%;animation:petFire 2.1s ease-in-out infinite alternate;@keyframes petFire{to{transform:translateY(${ghost?-12:0}px) rotate(-3deg) scaleY(1.03)}}`);
  if(!sub){
    taps=[];tapFloor=null;
    // 手勢放開才算點人，兩指縮放不能同時送出互動。
    const react=mateSt[c], line=real && react && now-react.burst<4.2 ? react.line : '';
    if(line&&!sundown(s)){el(.045,.146,canRest(s)?.53:.81,.117,`z-index:35;pointer-events:none;${ink}font-size:${fs(canRest(s)?.676:.77)};line-height:1.3;white-space:pre-line;white-space:pre-wrap;text-align:center;padding:3px 8px;border:2px solid #90653e;border-radius:18px;background:#fff2d8f5;color:#512f20`,line);}
    else chatPrompt(s,c);
    hitBox(.191,.762,.093,.057,'‹',()=>swapCompanion(-1),brass+`font-size:${fs(1.5)};`);
    hitBox(.298,.762,.355,.057,real?`${CARDS[c].name}　♡ ${Math.floor(s.bond[c]/10)}`:`${CARDS[c].name} · 初見`,()=>sheet('choose'),brass+`font-size:${fs(.87)};`);
    hitBox(.667,.762,.093,.057,'›',()=>swapCompanion(1),brass+`font-size:${fs(1.5)};`);
  }
  upd=()=>{
    if(sub||dirty||!hearth||dbg||migPick){tapS=null;return;}
    if(real&&mateSt[c]&&mateSt[c].burst>=0&&now-mateSt[c].burst>=4.2){mateSt[c].burst=-9;dirty=true;}
    const two=(typeof pointers!=='undefined'?pointers:[]).filter(p=>p&&(p.buttons||p.down));
    if(two.length>=2){const d=Math.hypot(two[0].x-two[1].x,two[0].y-two[1].y);if(!pinch)pinch={d};tapS=null;if(d<pinch.d*.87){pinch=null;focusHome('map');}return;}
    if(pinch){if(!pointer.down)pinch=null;tapS=null;return;}
    if(pointer.down){if(!tapS)tapS={x:pointer.x,y:pointer.y,t:now}; if(Math.hypot(pointer.x-tapS.x,pointer.y-tapS.y)>14)tapS.bad=true;return;}
    if(!tapS)return;const p=tapS;tapS=null;if(p.bad||now-p.t>.65||btnT>=p.t)return;
    const x=(p.x-L)/W,y=(p.y-T)/H;
    if(x>.618&&x<.93&&y>.589&&y<.754){touchEcho();sfx(ghost?'soft-ghostly-whoosh':'small-dog-happy-bark',.6);toast(ghost?'鬼狗的尾巴輕輕晃了一下。':'小狗店長搖了搖尾巴。');}
    else if(x>.18&&x<.765&&y>.265&&y<.735){touchEcho();sfx('soft-pop-bubble-ui',.45);visitFriend(c);}
    else if(y>.115&&y<.39&&(x<.34||x>.65)){
      touchEcho();if(x<.34)focusHome('van');else {const friend=x>.76?1:0;if(s.cards[friend])visitFriend(friend);else sheet('choose');}
    }
  };
}
function mapHome(s){
  const k=IMGK(), c=companion(s), [x,y]=OUT(...fireAt), h=HUMAN(), w=h/R*.735;
  const tag=(a,b,label,fn,wide=.19,mark=false)=>{
    const tw=wide,th=.033;elP(a-tw/2,b,tw,th,brass+`font-size:${fs(.62)};pointer-events:none;z-index:188;border-width:1px;`,label);
    if(mark)elP(a+tw*.39,b-.005,.027,.027*R,'z-index:189;pointer-events:none;background:#ec4335;border:1.5px solid #ffecd5;border-radius:50%');
    taps.push([{x:a-tw*.6,y:b-.009,w:tw*1.2,h:.052},200,fn]);
  };
  elP(x-w/2,y-h,w,h,`z-index:152;background:url(${fireImage(c)}) center bottom/contain no-repeat;pointer-events:none;filter:drop-shadow(0 2px 2px #2d160d88)`);
  elP(x+w*.32,y-h*.42,w*.7,h*.49,`z-index:153;background:url(${ART.dog}) center bottom/contain no-repeat;pointer-events:none;${s.dog===2?'opacity:.65;':''}`);
  taps.push([{x:x-w,y:y-h,w:w*2.2,h:h*1.2},170,()=>focusHome('fire')]);
  // 入口貼著營地北邊的小路，木柵、三座弩塔和名牌一起隨地圖移動。
  const [wx,wy]=OUT(1050,-135), twall=820*k, wh=twall*R;
  const pal=(dx,dy,w,h,css)=>elP(wx+twall*dx,wy+wh*dy,twall*w,wh*h,'max-width:none;pointer-events:none;z-index:154;'+css);
  pal(-.54,-.088,1.08,.2,'background:radial-gradient(ellipse,#28170ccc,transparent 70%);');
  pal(-.5,-.126,1,.15,'background:repeating-linear-gradient(90deg,#442416 0% 1%,#bc8046 1% 3%,#89512d 3% 5%);border-radius:4px;border:1px solid #46231a;');
  for(const y of [-.101,-.033])pal(-.51,y,1.02,.037,'background:linear-gradient(#ffc681,#784328 50%,#3e221a);border-radius:2px;');
  for(const x of [-.35,0,.35])pal(x-.14,-.295,.28,.299,`background:url(${ART.crossbow}) center bottom/contain no-repeat;image-rendering:pixelated;filter:drop-shadow(0 2px 2px #301c17);`);
  for(const x of [-.505,.475]){
    pal(x,-.34,.028,.385,'background:linear-gradient(90deg,#452814,#c07e46 45%,#503120);border-radius:2px;');
    pal(x-.034,-.31,.108,.158,'background:linear-gradient(90deg,#a12e22,#e65832 62%,#a12e22);clip-path:polygon(0 0,100% 0,100% 100%,50% 75%,0 100%);border-top:2px solid #ffcf73;');
    pal(x-.009,-.275,.045,.045,'background:#ffdc85;transform:rotate(45deg);');
  }
  tag(wx,wy+.002,s.day<DAYS.guard?'🔒 防線 · 第2日':canGuard(s)?'營地防線':nightAir(s)?'防線 · 已守住':'營地防線 · 備戰',openWall,.26,canGuard(s));
  taps.push([{x:wx-.54*twall,y:wy-wh*.31,w:1.08*twall,h:wh*.33},198,openWall]);
  const [ax,ay]=OUT(1020,1360); tag(ax,ay-.02,'房車',()=>focusHome('van'),.152);
  taps.push([{x:ax-510*k,y:ay-480*k*R,w:1020*k,h:820*k*R},122,()=>focusHome('van')]);
  const [gx,gy]=OUT(1640,2500),gw=490*k,gh=gw*R*.68;
  // 底圖曬衣繩旁已有兩排菜畦。這是四盆的入口，不增加可種植的土地。
  {const locked=s.day<DAYS.daily,plant=()=>locked?dayHint('菜園 · 種植',DAYS.daily):act('plants',true);tag(gx,gy,locked?'🔒 菜園':'菜園',plant,.154,!locked&&isRipe(s));taps.push([{x:gx-gw/2,y:gy-gh,w:gw,h:gh},125,plant]);}
  MATE_RV.forEach(r=>{if(!s.cards[r.c])return; const [mx,my]=OUT(...r.at);taps.push([{x:mx-.125,y:my-.015,w:.25,h:.055},187,()=>visitFriend(r.c)]);});
  STATIONS.forEach((st,i)=>{const [sx,sy]=OUT(...st.at);taps.push([{x:sx-.135,y:sy-.035,w:.27,h:.06},180,()=>machineDay(s)?sheet('stn'+i):dayHint(st.n,MILL.unlockDay)]);});
  {const [hx,hy]=OUT(...HOMESTEAD[0].at);taps.push([{x:hx-.125,y:hy-.018,w:.25,h:.069},188,()=>s.day>=DAYS.daily?sheet('home'):dayHint('居民木屋',DAYS.daily)]);}
  const [fx,fy]=OUT(1260,1830);taps.push([{x:fx-.047,y:fy-.03,w:.094,h:.06},171,()=>{if(!crewAt(s).length)return focusHome('fire');talesSel=null;sheet('tales');}]);
}
// 紅點只跟仍可閱讀的章節走；開目錄、切鏡頭或關閉不算讀過。
function chapters(s){
  const cur=STEPS[s.step], due=rescueDue(s), list=[];
  if(s.day<DAYS.pages)return list;
  const add=(bit,title,open)=>list.push({title,fresh:!!bit&&!(s.bookSeen&bit),open:()=>{if(bit)s.bookSeen|=bit;open();}});
  if(!atHome(cur))add(0,cur==='rescue2'?'繼續救援':s.step<=I('reunion')?(s.step<=I('waking')?'序章 · 重生':'第一章 · 救援'):'繼續進度',resumeScene);
  if((cur==='outcome'||cur==='evening')&&s.pick)add(1<<Math.min(5,s.day),'今晚的故事',()=>{if(cur==='outcome')resumeScene();else {chapterOpen=true;startScene('outcome');}});
  if(s.day===5&&nightAir(s)&&cur!=='chapter2end')add(64,'共同生活 · 尾聲',()=>{chapterOpen=true;startScene('chapter2end');});
  if(cur==='day2'||cur==='chapter2end')add(cur==='day2'?0:64,cur==='day2'?'第一章 · 尾聲':'共同生活 · 尾聲',resumeScene);
  if(daylight(s)&&due)add(s.day===3?128:256,`救援 · ${CARDS[due-1].name}`,()=>{s.target=due;startScene('rescue2');});
  if(daylight(s)&&!sundown(s)&&!(s.lesson&1))add(512,'近戰教學',()=>startScene('fight1'));
  if(daylight(s)&&!sundown(s)&&s.day>=6&&s.region===1&&!(s.chap&4)){
    const turnIn=(s.chap&2)&&(s.caught||s.machine);
    // 地圖預覽不是閱讀；老農對話真的出現才消點。
    add(0,'農莊 · 老農',()=>{farmerSeen=-2;goTravel(1);});
    list[list.length-1].fresh=!!(turnIn?!(s.bookSeen&2048):!(s.chap&2)&&!(s.bookSeen&1024));
  }
  add(s.region===1?8192:4096,'本站日記',showBook);
  add(0,'今日情報',()=>{showBook();dDay=s.day;dPage=1;});
  add(s.day>=4?16384:0,'前世散頁',()=>{showBook();dDay=s.day;dPage=2;});
  return list;
}
// 只給能按的建議。不改進度、扣物資或自動開始故事／戰鬥。
function nextChat(s,c){
  const cur=STEPS[s.step], daily=s.day>=DAYS.daily;
  const rest=['今天辛苦了，想早點睡嗎？',()=>logBook()];
  const talk=['想聊聊…',()=>sheet('bond'+c)];
  const guard=[lens==='map'?'看看今晚的防線嗎？':'去全圖看看防線嗎？',()=>lens==='map'?openWall():focusHome('map')];
  const plants=()=>act('plants',true), pot=()=>act('kitchen',true);
  const today=s.qDay===s.day, cooked=today&&s.qn[2], picked=today&&s.qn[1];
  const canCook=daily&&COOK.recipes.some(r=>r.need.every(([it,n])=>s.items[it]>=n));
  if(onRoad(s))return [!s.fuel&&s.here?'一起推車回營地吧！':'免費返營，結束旅程？',()=>safeHome(s)];
  if(!atHome(cur))return [cur==='report'?'戰報還在等你挑獎勵。':cur==='night'?'一起回防線嗎？':s.step<=I('reunion')?'還記得巷口的事嗎？':'要繼續剛才的旅程嗎？',()=>cur==='night'||cur==='report'?resumeScene():sheet('trip')];
  if(nightAir(s))return rest;
  if(canGuard(s))return ['天快黑了，看看防線嗎？',openWall];
  if(sundown(s)&&firstRest(s))return ['天快黑了，今晚安心睡吧。',()=>logBook()];
  if(!s.cards[c])return ['想看看誰在附近嗎？',()=>sheet('choose')];
  if(daily&&isRipe(s))return ['種植架上有東西熟了！',plants];
  if(daily&&[0,1,2,3].some(i=>plotState(s,i)===1))return ['土有點乾，要一起澆水嗎？',plants];
  if((s.scav||picked||s.visited&4)&&!cooked&&canCook)return ['材料夠了，一起煮鍋湯嗎？',pot];
  if(cooked&&s.items[5]&&s.energy<100)return ['熱湯還暖著，要喝一碗嗎？',pot];
  if(firstRest(s)&&(s.scav||s.visited))return rest;
  if(canPrepare(s)&&(s.scav||cooked))return guard;
  if(chatReady(s,c)&&!s.social[c]&&!(s.gifted&(1<<c)))return talk;
  const spot=SWEEP.find(i=>!(s.visited&(1<<i))&&s.minute+tripMinutes(0,i)<DUSK&&s.energy>=SITES[PLACES[i].site].energy&&s.fuel>=tripFuel(0,i)+tripFuel(i,0));
  if(spot!==undefined&&daylight(s)&&!s.here)return [`一起去${PLACES[spot].name}搜刮嗎？`,()=>goTravel(spot)];
  if(daily&&canCook&&!cooked)return ['要一起煮鍋湯嗎？',pot];
  if(s.items[12]&&s.fuel<=OIL_CAP-3&&daylight(s)&&!s.here&&SWEEP.some(i=>!(s.visited&(1<<i))&&s.minute+tripMinutes(0,i)<DUSK&&s.energy>=SITES[PLACES[i].site].energy&&s.fuel<tripFuel(0,i)+tripFuel(i,0)))return ['還有備用油，要去加油嗎？',()=>goTravel()];
  if(canRest(s))return rest;
  if(canPrepare(s))return guard;
  return chatReady(s,c)?talk:['想一起坐一會兒嗎？',()=>sheet('friends')];
}
function chatPrompt(s,c,map=false){
  const [words,fn]=nextChat(s,c), small=words.length<7;
  const wide=small?.293:map?.56:.609, x=.475-wide/2;
  const top=map?.796:canRest(s)?.22:.19;
  hitBox(x,top,wide,map?.049:.055,words+'  ›',fn,ink+`font-size:${fs(map?.687:.779)};color:#573623;background:linear-gradient(#fff9e8,#ffebca);border:1px solid #a97042;border-radius:18px 18px 18px 4px;box-shadow:0 3px 6px #411e1280;animation:tipOpen .22s ease-out;@keyframes tipOpen{from{opacity:0;transform:translateY(4px)}}`,230);
}
function modeBar(s){
  const light=pickChat(s), live=[light!==undefined,isRipe(s),false,chapters(s).some(q=>q.fresh)];
  const modes=['相處','日常','出門','劇情'], keys=['friends','daily','trip','pages'];
  el(.035,.872,.93,.108,'z-index:217;pointer-events:none;border-radius:23px;background:linear-gradient(#835234,#4b2a20 60%,#381e19);border:3px solid #331f16;box-shadow:inset 0 2px #e3b379,0 5px 10px #190a0766;outline:1px dashed #dfa765;outline-offset:-7px;max-width:none');
  const visible=[0,1,2,3], access=[1,DAYS.daily,1,DAYS.pages];
  visible.forEach((i,j)=>{
    const label=modes[i],x=.055+(j+.5)*.89/visible.length-.089, on=sub===keys[i], icon=[1,3,0,2][i];
    const unlock=access[i],locked=s.day<unlock;
    const use=()=>{if(locked)return dayHint(label,unlock);if(on)return sheet('');
      sheet(keys[i]);};
    hitBox(x,.854,.178,.121,'',use,`border-radius:19px;${on?'background:radial-gradient(#ffcc7a99,transparent 73%);':''}`,220);
    el(x+.017,.851,.144,.144*R,`z-index:221;pointer-events:none;max-width:none;${icon<0?`background:url(${ART.crossbow}) center/83% auto no-repeat;`:`background:url(${ART.menuIcons}) ${icon*25}% 0/500% 100% no-repeat;`}filter:${locked?'grayscale(.88) brightness(.69) ':''}drop-shadow(0 3px 2px #180900b3);${on?'transform:translateY(-4px);':''}`);
    el(x,.926,.178,.035,ink+`font-size:${fs(.8)};color:#fff0ca;text-shadow:0 2px #2d160f;z-index:222;pointer-events:none;max-width:none;`,label);
    if(locked){
      el(x+.006,.887,.166,.034,ink+`font-size:${fs(.625)};letter-spacing:.2px;color:#ffebba;background:#36251af5;border:1px solid #d2a469;border-radius:12px;z-index:223;pointer-events:none;max-width:none;`,'🔒 第'+unlock+'日');
    }else if(live[i]){
      red(x+.131,.865,223);
      hitBox(x+.105,.85,.076,.049,'',()=>{
        if(i===0){s.company=light+1;sheet('bond'+light);}
        if(i===1){sheet('');act('plants',true);}if(i===3)sheet('pages');
      },'',224);
    }
  });
}
function headHome(s){
  hitBox(.042,.09,.428,.052,'',()=>openMirror(false),brass,235);
  const badge=el(.058,.092,.086,.048,`background:url(${ART.faces}) 0% 0%/600% 300% no-repeat;pointer-events:none;z-index:236`);dress(badge,'faces');
  el(.154,.09,.30,.052,ink+`pointer-events:none;z-index:237;color:#ffedc5;font-size:${fs(role().length>8?.59:role().length>6?.74:.86)}`,role());
  hitBox(.042,.029,.428,.054,`第 ${s.day} 日　${hhmm(s.minute)}　⚡${s.energy}`,()=>sheet('status'),brass+`font-size:${fs(.74)};`);
  hitBox(.58,.029,.298,.054,lens==='fire'?'－  營地全圖':'＋  回到身邊',()=>focusHome(lens==='fire'?'map':'fire'),brass+`font-size:${fs(.79)};`);
  if(lens==='map'){
    chatPrompt(s,companion(s),true);
    for(const [i,lab] of ['＋','－','⌂'].entries())hitBox(.023,.306+i*.066,.098,.055,lab,()=>{
      if(i===2){focusHome('map',false);return toast('已回到營地中央。');}
      zoomCamp(PZ.z*(i===0?1.45:1/1.45));
    },brass+`font-size:${fs(1.16)};`);
  }
}
function zoomCamp(next){
  if(next>=3.95){focusHome('fire');return;}
  if(next<.268&&PZ.z<=.268)return toast('已經拉到最遠了，可以拖曳探索營地。');
  const z=Math.max(.268,next);
  const x=OUTX+(CAM.cx-VAN.x)*OUTV/VAN.s,y=OUTY+(CAM.cy-VAN.y)*OUTV/VAN.s/R;
  centerMap(x,y,z);dirty=true;
}
function showBook(){sheet('diary');dDir=0;dPage=0;}
function resumeScene(){resetTouch();sub='';hearth=false;outside=false;t0=now;dirty=true;}
function startScene(n){resumeScene();go(n);}
function returnFire(){focusHome('fire',false);t0=now;}
function goTravel(dest=-1,drive=false){
  const s=own.story, step=STEPS[s.step];
  if(['place','map','drive','loot','expedition'].includes(step))return resumeScene();
  if(sundown(s))return shutRoad();
  if(!daylight(s))return toast(nightAir(s)?'夜裡，車隊已經歇下了。':'首次救援後開放出門。');
  if(drive&&!s.fuel&&!s.items[12])return fuelHint(s,1,'home');
  if(step==='morning')s.read=true;pickPlace=dest;if(dest!==1)farmerSeen=-1;
  if(drive){drv=null;sfx('old-van-engine-start-drive',.7);}startScene(drive?'drive':'map');
}
// 同一個換日結算，不必為了闔上手帳先看完章節。
function closeEvening(s){returnFire();logBook();}
function options(s){
  const c=companion(s), cur=STEPS[s.step], has=!!s.cards[c], due=rescueDue(s), rows=[];
  let title='',hint=''; const item=(label,fn,dot=false)=>rows.push([label,fn,dot]);
  const next=()=>{if(cur==='camper'){dDay=s.day;dPage=0;}resumeScene();};
  const book=()=>s.day<DAYS.pages?next():sheet('pages');
  const first=s.step<=I('reunion');
  const firstLabel=cur==='alley'?'出門 · 首次救援':'繼續首次救援';
  if(sub==='friends'||sub==='choose'){
    title=sub==='choose'?'陪伴我的人':CARDS[c].name+' · 相處';
    if(sub==='choose'){
      [0,1,2].forEach(i=>item(CARDS[i].name+(s.cards[i]?(i===c?' · 陪伴中':''):' · 未入隊'),()=>{if(!s.cards[i]){if(!crewAt(s).length)s.company=i+1;return sheet('rescueTip'+i);}s.company=i+1;focusHome('fire',false);},chatReady(s,i)));
      if(s.day>=DAYS.pages)item('旅行手帳',book);else if(first)item(firstLabel,next);
    }else if(!has){hint='還沒相遇 · 救回隊友後就能聊天、送禮與互動';item('看看隊友',()=>sheet('choose'));if(s.day>=DAYS.pages)item('旅行手帳',book);else if(first)item(firstLabel,next);}
    else{
      hint=`好感 ${s.bond[c]}／100　・　${(s.invited>>c)&1?'已同住':'自己的房車'}`;
      item('聊天 · 送禮',()=>sheet('bond'+c),chatReady(s,c));
      item('互動輪盤',()=>{focusHome('fire',false);sub='circle';});
      item('營火夜話',()=>{talesSel=null;sheet('tales');});item('拜訪 · 邀請同住',()=>sheet('rvs'));
      item('切換陪伴',()=>sheet('choose'),!chatReady(s,c)&&pickChat(s)!==undefined);item('角色狀態',()=>sheet('status'));
    }
  } else if(sub==='daily'){
    title='房車日常';hint=playMeter(s);
    item(isRipe(s)?'種植 · 可收成':'種植',()=>act('plants',true),isRipe(s));item('料理 · 菜譜',()=>act('kitchen',true));
    item('家具佈置',()=>{focusHome('van',false);sub='decor';decorSel=-1;});item('整理物資櫃',()=>startMini('cab'));
    item('翻櫃子',()=>{if(s.played&4)return toast('今天已經翻過了。');if(s.visited&224)return startMini('flip');goTravel(6);});
    item('背包 · 急救針',()=>sheet('bag'));item('落地鏡 · 改名換裝',()=>openMirror(false));item('回房車',()=>focusHome('van',false));
    item('居民木屋',()=>sheet('home'));item('營地散步',()=>{sheet('');goOut();});
    if(s.day>=DAYS.store)item('營火商城',()=>{shopTab=0;sheet('shop');});else item('🔒 營火商城',()=>{panelTip='營火商城 · 睡到第 5 日開放';dayHint('營火商城',DAYS.store);});
    if(cur==='evening'||cur==='outcome')item('睡覺',()=>{focusHome('van',false);act('bed');});
    if(cur==='chapter2end')item('闔上手帳',()=>closeEvening(s));
    if(!(s.visited&224)&&!(s.played&4))hint='翻櫃子 · 任一搜刮點都能玩';
  } else if(sub==='trip'){
    title='出門';hint=daylight(s)?(oilBlocked(s)?`油箱 ${s.fuel}/12 · 行車或遷徙消耗 ${oilTotal(s)-9} 格可產油`:`油箱 ${s.fuel}/12　・　${REGIONS[s.region].name}`):nightAir(s)?'今晚已收車':'首次救援後開放行車';
    if(['night','report'].includes(cur)){hint='今天已收車　·　明早 08:00 再出門';item('☾　外出已結束',shutRoad);}
    else if(first){hint='首位隊友由你決定，救回後可行車';item(firstLabel,next);}
    else if(onRoad(s)){hint=`${(PLACES[s.here]||PLACES[0]).name} · 返營不耗油和體力`;item('繼續旅程',next);item('免費返營',()=>safeHome(s));}
    else if(['basement','fight1','rescue2'].includes(cur)){hint='進度已保留';item(cur==='basement'?'回到車尾':cur==='fight1'?'繼續教學':'繼續救援',next);}
    else{
      const closed=sundown(s);
      if(closed){
        hint='今天已收車　·　明早 08:00 再出門';
        item('☾　外出已結束',shutRoad);
      }else{
      item('地圖搜刮',()=>goTravel());item('自由駕駛',()=>goTravel(-1,true));item(s.day>=MILL.unlockDay?'公路近戰 · 活捉':'公路近戰',()=>goTravel(4));
      if(s.day<DAYS.pages&&daylight(s)&&!(s.lesson&1))item('近戰教學',()=>startScene('fight1'));
      item(PLACES[2].name,()=>goTravel(2));item('市集',()=>{farmerSeen=-1;goTravel(1);});
      }
      if(cur==='day2')item('第一章 · 尾聲',next);
      if(s.day>=MILL.unlockDay||s.machine)item('車尾 · 發電機',()=>{if(!atHome(cur))return toast('回到營地後開放。');sheet('');act('hatch');});else item('🔒 車尾發電機',()=>dayHint('車尾發電機',MILL.unlockDay));
      if(migReady(s))item('車隊上路',()=>{if(!canRest(s))return toast('今晚守住防線後，就能安排明早上路。');sheet('');moveAskedDay=-1;sub='leave';});
    }
  } else if(sub==='guard'){
    title='守夜';
    if(['night','report'].includes(cur))item(cur==='night'?'繼續守夜':'守夜戰報',next);
    else if(nightAir(s)) {hint='今晚已守住';if(cur==='chapter2end')item('闔上手帳',()=>closeEvening(s));else item('睡覺',()=>{focusHome('van',false);act('bed');});}
    else {hint=s.here?'回到營地後可以守夜':'首次救援後開放編隊與守夜';item(s.here?'繼續旅程':'旅行手帳',s.here?next:book);}
  } else if(sub==='pages'){
    title='旅行手帳 · 章節';hint=`${REGIONS[s.region].name}　／　第 ${s.day} 日`;
    for(const q of chapters(s))item(q.title,q.open,q.fresh);
  } else return false;
  if(panelTip)hint=panelTip;
  const r=Math.ceil(rows.length/2), y=.837-.155-r*.069;
  const close=el(0,0,1,1,'z-index:202;background:linear-gradient(#23140d30,#1c0d0a99)',undefined,true);btns.push([close,()=>sheet('')]);
  el(.044,y,.818,.837-y,'z-index:204;background:linear-gradient(125deg,#fff2d4,#efdaa8);border:3px solid #643b27;border-radius:19px;box-shadow:inset 0 0 0 3px #ffebbb,0 6px 18px #18090566;pointer-events:none;max-width:none');
  el(.089,y+.021,.58,.048,`z-index:207;pointer-events:none;color:#573320;font:900 ${fs(1.03)} serif`,title);
  if(hint)el(.089,y+.073,.735,.042,`z-index:207;pointer-events:none;color:#845535;font:700 ${fs(.68)} sans-serif;max-width:none`,hint);
  hitBox(.721,y+.014,.108,.056,'×',()=>sheet(''),ink+`font-size:${fs(1.46)};color:#78402b;`,210);
  rows.forEach(([label,fn,dot],i)=>{
    const x=.085+(i%2)*.379, py=y+.123+Math.floor(i/2)*.069;
    hitBox(x,py,.349,.056,label,fn,ink+`font-size:${fs(.78)};background:${dot?'#ffe2ac':'#fff7df'};color:#52351f;border:1.5px solid #b7824c;border-radius:11px;box-shadow:0 2px #b38451;`,209);
    if(dot)red(x+.303,py+.006,211);
  });return true;
}
function homeScreen(s){
  const phase=lightPhase(s),night=phase===2;campLight=phase;noStick=true;
  if(sub.startsWith('rescueTip')){fireView(s,night);recruitTip(s,+sub.slice(9));return;}
  if(sub==='waitDusk'){bg(campArt(s),'filter:brightness(.65)');waitForDusk(s);return;}
  if(sub==='sleep'||sub==='roadLog'){
    bg(campArt(s),'filter:brightness(.62);');sleepAsk();return;
  }
  if(s.day<DAYS.daily&&['daily','pages','farm','cook','mirror','decor','home','diary','bag'].includes(sub)){dayHint(sub==='pages'||sub==='diary'?'劇情':'日常',DAYS.daily);sub='';}
  if(s.day<DAYS.guard&&['guard','supplies'].includes(sub)){dayHint('守夜',DAYS.guard);sub='';}
  if(sub==='shop'&&s.day<DAYS.store){dayHint('營火商城',DAYS.store);sub='';}
  if(sub.startsWith('stn')&&!machineDay(s)){dayHint('採集',MILL.unlockDay);sub='';}
  if(sub==='cook')return kitchenScene('',night);
  if(sub==='farm')return farmScene('',night);
  if(sub==='mirror')return mirrorPanel();
  if(outside||lens==='van'||lens==='map'){
    camper('',null,night);if(outside&&sub==='home')homePanel();
  }else{
    fireView(s,night);if(sub==='shop')shopPanel();
    if(sub==='home')homePanel();if(sub==='status')statusPanel();if(sub==='tales')talesPanel();if(sub==='rvs')rvsPanel();
    if(sub.startsWith('bond'))bondPanel(+sub.slice(4));
  }
  if(phase&&!sub)el(0,0,1,1,`pointer-events:none;z-index:${lens==='fire'&&!outside?4:151};background:${night?'linear-gradient(180deg,#10174550,#19205320 50%,#0c153779)':'linear-gradient(180deg,#ed632f42,#ffb33926 41%,#6323294a)'};animation:campShade .7s ease-out;@keyframes campShade{from{opacity:0}}`);
  if(sub==='diary')diary();if(sub==='bag')bag();if(sub==='supplies')supplies();
  if(migPick){migPickUI(s);upd=null;}
  else if(sub==='leave'){sub='';moveAsk(s);sub='leave';upd=null;}
  else if(sub==='circle')piePanel({c:companion(s),st:{u:.5,v:.5},hearth:true});
  else if(!sub||options(s)){
    if(!sub&&pie<0&&!actAnim){
      if(outside)hitBox(.59,.095,.28,.052,'回到身邊',()=>focusHome('fire'),brass+`font-size:${fs(.8)};`);
      else if(lens==='van')hitBox(.6,.096,.28,.052,'回到身邊',()=>focusHome('fire'),brass+`font-size:${fs(.8)};`);
      else {headHome(s);duskBell(s);}
      if((outside||lens==='van')&&canGuard(s)){
        hitBox(.478,.162,.4,.059,'天快黑了 · 開始守夜',beginWatch,brass+`font-size:${fs(.74)};background:#a84128;`);red(.842,.156);
      }
    }
    if(pie<0&&!actAnim){
      modeBar(s);
      if(!sub&&canRest(s))hitBox(.59,.162,.286,.052,'☾　睡覺',()=>logBook(),brass+`font-size:${fs(.82)};`);
    }
  }
}

let homeOwner=null,chapterOpen=false,campLight=false;
export function step(dt) {
  if (!me) return;
  if (!own || own.story === undefined || own.player !== me) { own = null; for (const t of having("story")) if (t.player === me) { own = t; break; } if (!own) return; }
  if(coverOwner!==own){coverOwner=own;cover='title';draft=null;pen=null;reminder=false;dirty=true;}
  rememberPen();
  if (cover === 'mirror') { if (pointer.down && pointer.y < T+H*.58) { avDrag += pointer.dx || 0; if (avDrag !== 1e9 && Math.abs(avDrag) > 40) { avDir = (avDir + (avDrag > 0 ? 1 : 3)) % 4; avDrag = 1e9; sfx("soft-pop-bubble-ui", .3); dirty = true; } } else avDrag = 0; } // 鏡前左右滑：轉一圈
  applyRegion(own.story);
  now += dt; fit(); sweepPaper();
  while(ripples.length&&now-ripples[0][1]>.35)destroy(ripples.shift()[0]);
  ringTick();
  const s = own.story;
  if (s.step >= STEPS.length) s.step = 0;
  if(!cover){startLog(s);shopDeliver(s);
    if(s.fuel>OIL_CAP)s.fuel=OIL_CAP;
    if(s.machine===1||s.oilPaused){const state=s.machine,paused=s.oilPaused;ripen(s);if((state!==s.machine||paused!==s.oilPaused)&&s.step===I('basement'))dirty=true;}
    if(s.step<=I('reunion'))noStick=true;}
  if(lastHero!==role()){lastHero=role();if(!draft)dirty=true;}
  // 不打斷在途駕駛、戰鬥或翻牌；已結算的戰利品等玩家自己收下。
  if(!cover&&!mini&&!mapTrip&&sundown(s)&&['map','expedition','drive'].includes(STEPS[s.step]))backAtDusk(s);
  if(!cover&&hearth&&!mini&&!sub&&built===s.step&&campLight!==lightPhase(s))dirty=true;
  const scene=STEPS[s.step], changedStep=s.step!==built;
  if(!cover&&!changedStep && own!==homeOwner){homeOwner=own;returnFire();}
  if(!cover&&changedStep){
    const old=STEPS[built];
    if(own!==homeOwner){homeOwner=own;returnFire();}
    else if((scene==='chapter2end'||scene==='outcome')&&chapterOpen){chapterOpen=false;hearth=false;}
    else if(atHome(scene)){
      if(scene==='dayhub')s.here=0;
      if(scene==='chapter2end' && !(s.chap&1))s.chap|=1;
      returnFire();
      if(wallAfterReturn&&scene==='dayhub'){wallAfterReturn=false;sheet('supplies');}
      if(old==='night'&&scene==='prep')sub='supplies';
      if(old==='report'&&scene==='outcome')logBook();
    }else if(scene==='alley')returnFire();
    else {hearth=false;outside=false;sub='';resetTouch();}
  }
  if (seenLayout !== LAYOUT) { seenLayout = LAYOUT; dirty = true; } // 存檔後畫面立刻重畫
  if (s.step !== built || canvas.width !== bw || canvas.height !== bh || dirty) {
    const stepChanged = s.step !== built;
    clear(); if (stepChanged) { t0 = now; if(!hearth)sub=""; }
    built = s.step; bw = canvas.width; bh = canvas.height; dirty = false;
    musicFor(s.step);
    if(cover==='title')coverPage(s);
    else if(cover==='mirror')mirrorPanel();
    else if(cover==='overwrite'){
      noStick=true;bg(ART.duskTitle);
      modal('確定覆蓋存檔？',`${role()} · 第 ${s.day} 日的旅程、物資和好感將被取代，無法復原。\n以「${draft.name}」重新開始？`,'返回修改','確認覆蓋',()=>{cover='mirror';dirty=true;},commitMirror);
    }
    else if (mini) miniScene();
    else if(hearth)homeScreen(s);
    else {
      if(s.step<=I('reunion'))noStick=true;
      SCENE[scene]();
      if((s.step<=I('reunion')||['outcome','rescue2','day2','chapter2end'].includes(scene))&&scene!=='camper'){
        button(.035,.013,.255,.045,'‹ 回到營地',returnFire,'ghost',530,.72);
      }

    }
    if(!cover&&reminder&&scene==='rescued'){
      const close=()=>{reminder=false;dirty=true;};
      modal('留住這段旅程',`${role()}，第一位隊友得救了！\n遊客進度跟著這個瀏覽器。登入 Spawn 可跨裝置續玩；若帳號已有存檔，會沿用帳號進度。`,'先不用','登入 Spawn',close,()=>{close();open('spawn:signin');});
    }
    else if (!cover && me.builds && (!sub || dbg) && !mini && !migPick) debugUI();
    frame();
  }
  for (let i = btns.length - 1; i >= 0; i--) { const [b, fn] = btns[i]; if (b.press && b.press.pressed) { btnT = now; touchEcho();fn(); break; } } // 最上面（最後畫的）先接
  for (const ty of types) if (ty.t < ty.full.length) { ty.t = Math.min(ty.full.length, ty.t + dt * 38); ty.b.text = ty.full.slice(0, Math.floor(ty.t)); }
  if(pen&&pen.textInput&&pen.textInput.focused){
    const safe=canvas.safeArea, bottom=safe[1]+safe[3];
    const rise=Math.max(0,T+.729*H-bottom);
    pen.style=pos(.07,.655-rise/H,.491,.058)+`z-index:357;display:flex;align-items:center;padding:0 10px;background:#fff3d7;color:#4e2819;font:700 ${fs(.97)} sans-serif;border:2px solid #dbb36e;border-radius:10px;white-space:nowrap;overflow:hidden`;
    pen._rose=rise>0;
  }else if(pen&&pen._rose){dirty=true;}
  if (upd) upd(Math.min(dt, .1));
  if (toastBox && now > toastUntil) { destroy(toastBox); toastBox = null; }
  if(!cover)migTick();
}

// ---------- 營火商店：免費禮包每天領（遊戲日），付費禮包用 spoins（Spawn 收款、付給創作者）----------
const freeReady = (s) => s.freeE !== s.day || s.freeS !== s.day;
function shopBtn() { const r = freeReady(own.story); button(.72, .195, .25, .045, `🛒 商城${r ? " 🎁" : ""}`, () => { sub = "shop"; sfx("soft-paper-page-turn", .4); dirty = true; }, r ? "hot" : "ghost", 210, .75); }
const fmtLeft = (ms) => { const m = Math.max(0, Math.floor(ms / 60000)), d = Math.floor(m / 1440), h = Math.floor(m / 60) % 24; return d ? `${d} 天 ${h} 時` : `${h} 時 ${m % 60} 分`; };
function packText(p) { const a = []; if (p.gold) a.push(`🪙${p.gold}`); if (p.tickets) a.push(`🎟${p.tickets}`); if (p.energy) a.push(`⚡+${p.energy}`); for (const i in p.items || {}) a.push(`${ITEMS[i]}×${p.items[i]}`); if (p.seeds) a.push(`種子 ${p.seeds.join("/")}`); return a.join("　"); }
function shopGrant(s, p) {
  if (p.gold) s.gold = Math.min(65000, s.gold + p.gold); if (p.tickets) s.tickets = Math.min(250, s.tickets + p.tickets);
  if (p.energy) s.energy = Math.min(100, s.energy + p.energy);
  for (const i in p.items || {}) receive(s,+i,p.items[i]);
  if (p.seeds) for (let k = 0; k < 3; k++) s.seeds[k] = Math.min(250, s.seeds[k] + p.seeds[k]);
}
let shopFx = 0, shopMsg = "";
let shopTab = 0;
function shopPanel() {
  overlay("🛒 營火商店");
  SHOP_TABS.forEach((t, i) => button(.07 + i * .133, .2, .126, .042, t, () => { shopTab = i; sfx("soft-paper-page-turn", .35); dirty = true; }, shopTab === i ? "hot" : "ghost", 330, .56));
  if (shopTab === 0) return shopFeatured();
  const s = own.story, buy = (cost, fn, msg) => { if (s.gold < cost) { sfx("soft-pop-bubble-ui", .3); return toast(`金幣不夠（要 🪙${cost}）`); } s.gold -= cost; fn(); shopFx = now; sfx("coins-clinking-purchase", .7); haptic("heavy"); toast(msg); dirty = true; };
  el(.09, .255, .82, .03, `font:800 ${fs(.7)} sans-serif;color:#6b4423;z-index:320`, shopTab === 5 ? `💎 Spawn spoins 買一次永久擁有・🪙${s.gold}` : `🪙 用金幣買・你有 🪙${s.gold}`);
  const row = (k, y, title, sub2, label, fn, hot = true) => {
    el(.09, y, .82, .088, `background:#fff8e6;border:2px solid #c9a46a;border-radius:12px;z-index:320`);
    el(.12, y + .01, .52, .032, `font:900 ${fs(.8)} sans-serif;color:#3b2516;z-index:321;white-space:nowrap`, title);
    el(.12, y + .045, .52, .03, `font:700 ${fs(.6)} sans-serif;color:#6b4423;z-index:321;white-space:nowrap`, sub2);
    button(.66, y + .02, .23, .05, label, fn, hot ? "hot" : "main", 330, .8);
  };
  const y0 = .295, dy = .098;
  if (shopTab === 1) DECO.forEach((d, i) => { const has = (s.decoOwn >> i) & 1;
    row(i, y0 + i * dy, `🛋 ${d.name}`, has ? "已擺進房車・「佈置」可以搬" : "買了直接擺進房車", has ? "已擁有" : `🪙 ${d.gold}`, () => { if (has) return toast("已擺進房車，日常 → 家具佈置可搬動。"); buy(d.gold, () => { s.decoOwn |= 1 << i; }, `🛋 ${d.name}擺進房車了，去「佈置」挪位置`); }, !has); });
  if (shopTab === 1) el(.09, y0 + 4 * dy + .01, .82, .05, `font:700 ${fs(.6)} sans-serif;color:#7a6a55;z-index:320;line-height:1.4;white-space:pre-wrap`, "床、小廚房、藤椅這些基本家具本來就有\n買來的擺飾一樣在「佈置」點起來搬");
  if (shopTab === 2) SEED_SHOP.forEach((p, i) => row(i, y0 + i * dy, `🌱 ${p.name} ×${p.n}`, `現在有 ${s.seeds[p.seed]} 顆`, `🪙 ${p.gold}`, () => buy(p.gold, () => { s.seeds[p.seed] = Math.min(250, s.seeds[p.seed] + p.n); }, `🌱 ${p.name} +${p.n}`)));
  if (shopTab === 3) UPG.forEach((p, i) => row(i, y0 + i * dy, `${p.ic} ${p.name}`, `${p.desc}・有 ${s.upg[i]} 個`, `🪙 ${p.gold}`, () => s.upg[i]>=250?toast("材料庫存已滿"):buy(p.gold, () => { s.upg[i] = Math.min(250, s.upg[i] + 1); }, `${p.ic} ${p.name}收進背包了`)));
  if (shopTab === 3) el(.09, y0 + 4 * dy + .01, .82, .03, `font:700 ${fs(.6)} sans-serif;color:#7a6a55;z-index:320`, "升級房車和武器的功能之後開放，先存著");
  if (shopTab === 4) GIFTS.forEach((p, i) => row(i, y0 + i * dy, `${p.ic} ${p.name}（好感 +${p.bond}）`, `有 ${s.gifts[i]} 個・隊友好感頁送出`, `🪙 ${p.gold}`, () => buy(p.gold, () => { s.gifts[i] = Math.min(250, s.gifts[i] + 1); }, `${p.ic} ${p.name}收好了，去隊友的好感頁送他`)));
  if (shopTab === 4) el(.09, y0 + 3 * dy + .01, .82, .03, `font:700 ${fs(.6)} sans-serif;color:#7a6a55;z-index:320`, "好感道具不占每天一次的送禮");
  if (shopTab === 5) { const owns = (me && Array.isArray(me.owns)) ? me.owns : [];
    LOOKS.forEach((p, i) => { const has = i === 0 || owns.includes(p.k), on = s.look === i;
      row(i, y0 + i * dy, `🎨 ${p.name}`, on ? "使用中" : has ? "已擁有・點一下換上" : "房車內裝換色", on ? "使用中" : has ? "換上" : `💎 ${p.price}`, () => { if (on) return toast("現在就在使用這款車廂。"); if (has) { s.look = i; sfx("magical-card-reveal-sparkle-chime", .6); toast(`🎨 換成${p.name}`); dirty = true; } else { sfx("soft-pop-bubble-ui", .5); open(`spawn:buy/${p.k}`); } }, !on);
      el(.66 - .1, y0 + i * dy + .02, .08, .05, `background:url(${ART.vanTop}) center 40%/220% no-repeat;border-radius:8px;border:2px solid #c9a46a;z-index:321;filter:${p.filter || "none"}`); });
  }
}
function shopFeatured() {
  const s = own.story, wk = weekNo();
  el(.09, .25, .82, .03, `font:900 ${fs(.8)} sans-serif;color:#2f7a3a;z-index:320`, "🎁 免費禮包・每天都能領");
  const free = [
    { n: `⚡ 免費體力 +${FREE.energy}`, got: s.freeE === s.day, fn: () => { s.freeE = s.day; s.energy = Math.min(100, s.energy + FREE.energy); return `體力 +${FREE.energy}`; } },
    { n: `🌱 免費種子 ${FREE.seeds.join("/")}`, got: s.freeS === s.day, fn: () => { s.freeS = s.day; for (let k = 0; k < 3; k++) s.seeds[k] = Math.min(250, s.seeds[k] + FREE.seeds[k]); return "蘿蔔、藥草、棉花種子收下了"; } },
  ];
  free.forEach((f, i) => {
    const x = .09 + i * .415;
    el(x, .28, .4, .1, `background:${f.got ? "#ece3cf" : "#e6f5d8"};border:2px solid ${f.got ? "#c9b48a" : "#5b9a5a"};border-radius:12px;z-index:320`);
    el(x, .288, .4, .03, `text-align:center;font:800 ${fs(.7)} sans-serif;color:#3b2516;z-index:321`, f.n);
    button(x + .05, .325, .3, .045, f.got ? "明天再來" : "免費領取", () => { if (f.got) return toast("今天領過了，睡一覺明天再來"); shopMsg = f.fn(); shopFx = now; sfx("magical-card-reveal-sparkle-chime", .7); haptic("heavy"); toast(`🎁 ${shopMsg}`); dirty = true; }, f.got ? "main" : "hot", 330, .78);
  });
  el(.09, .39, .55, .03, `font:900 ${fs(.8)} sans-serif;color:#c0405a;z-index:320`, "⏳ 本週限時");
  const left = el(.5, .392, .41, .03, `text-align:right;font:800 ${fs(.68)} sans-serif;color:#c0405a;z-index:320`, "");
  const owns = (me && Array.isArray(me.owns)) ? me.owns : [];
  const card = (p, y, tag) => {
    const i = SHOP.indexOf(p), sold = p.once && (owns.includes(p.k) || s.paid[i] > 0);
    el(.09, y, .82, .1, `background:${p.limited !== undefined ? "linear-gradient(90deg,#fff0d8,#ffe0e6)" : "#fff8e6"};border:2px solid ${p.limited !== undefined ? "#d0607a" : "#c9a46a"};border-radius:12px;z-index:320`);
    el(.11, y + .008, .5, .032, `font:900 ${fs(.82)} sans-serif;color:#3b2516;z-index:321;white-space:nowrap`, `${tag}${p.name}`);
    el(.11, y + .042, .54, .05, `font:700 ${fs(.6)} sans-serif;color:#6b4423;line-height:1.35;z-index:321;white-space:pre-wrap`, `${packText(p)}\n${p.desc}`);
    button(.66, y + .025, .23, .052, sold ? "已買過" : `💎 ${p.price}`, () => { if (sold) return toast("這份補給只能購買一次，已領取。"); sfx("soft-pop-bubble-ui", .5); open(`spawn:buy/${p.k}`); }, sold ? "main" : "hot", 330, .85);
  };
  const lim = SHOP.filter((p) => p.limited === wk % 2);
  lim.forEach((p, k) => card(p, .425 + k * .1, "🔥 "));
  const y1 = .425 + lim.length * .1 + .005;
  el(.09, y1, .82, .03, `font:900 ${fs(.8)} sans-serif;color:#4a2f1c;z-index:320`, "📦 補給包");
  SHOP.filter((p) => p.limited === undefined).forEach((p, k) => card(p, y1 + .033 + k * .1, ""));
  el(.09, .875, .82, .03, `text-align:center;font:600 ${fs(.55)} sans-serif;color:#7a6a55;z-index:320`, "💎 是 Spawn 的 spoins，買了東西會直接放進你的背包");
  if (now - shopFx < 1.4) for (let i = 0; i < 8; i++) el(.2 + i * .08, .26, .05, .03, `z-index:340;pointer-events:none;font-size:${fs(1.3)};text-align:center;opacity:0;animation:sg 1.3s ${i * .06}s ease-out both;@keyframes sg{0%{transform:translateY(0) scale(.4);opacity:0}25%{opacity:1;transform:translateY(-20px) scale(1.2)}100%{transform:translateY(-90px) scale(.8);opacity:0}}`, ["✨", "🎁", "⭐", "🌱"][i % 4]);
  const prev = upd;
  upd = (dt) => { prev && prev(dt); if (left.style !== undefined) left.text = `剩 ${fmtLeft(weekEnds() - Date.now())}・下週換新`; };
}
// 付費到貨：me.owns 每買一次多一筆，比 paid 多出來的就發
function shopDeliver(s) {
  const owns = Array.isArray(me.owns) ? me.owns : null; if (!owns) return;
  SHOP.forEach((p, i) => {
    const n = Math.min(250, owns.filter((x) => x === p.k).length);
    if (n > s.paid[i]) { for (let k = s.paid[i]; k < n; k++) shopGrant(s, p); s.paid[i] = n; sfx("magical-card-reveal-sparkle-chime", .9); haptic("heavy"); toast(`🎉 ${p.name} 到貨！${packText(p)}`); shopFx = now; dirty = true; }
  });
}

// ---------- 小遊戲：每個掛在一個系統上 ----------
// 打針＝背包裡的急救包　2048＝車尾修發電機　翻牌＝廢棄雜貨店翻櫃子　祖瑪＝居民據點守院子　整理櫃子＝物資籃
// 一天各一次（played 位元，睡覺重置）；急救針每次用掉一個急救包。獎勵數字是我的。
let mini = null;
const CAB_STEPS = 12; // 整理櫃子的步數上限（我的數字：最多要 9 步，留 3 步犯錯）
// 對對碰的難度與天氣（我的數字）。天氣每天一種，由天數決定，大家同一天看到的一樣
const FLIP_DIFF = [
  { name: "簡單", kinds: 6, mult: .5, clear: 10, total: 48, pile: 2, desc: "48 張・四個牌堆各 2\n同類每兩組 1 份，單組也算・清空 +10 金幣" },
  { name: "普通", kinds: 9, mult: 1, clear: 30, total: 63, pile: 4, desc: "63 張・四個牌堆各 4\n每組 1 個物資・清空 +30 金幣" },
  { name: "困難", kinds: 12, mult: 1, clear: 80, total: 90, pile: 6, desc: "90 張亂疊・四個牌堆各 6\n每組 1 個物資・清空 +80 金幣" },
];
const WEATHER = [
  { id: "sun", name: "晴天", icon: "☀️", tip: "看得清楚：送你 1 次「↩ 撤回」，放錯可以拿回來。" },
  { id: "rain", name: "雨天", icon: "🌧", tip: "雨水接得到：下面多 1 格（8 格），湊到就多一瓶飲用水。" },
  { id: "fog", name: "起霧", icon: "🌫", tip: "霧一陣一陣：被壓住的隔一個看不見。湊齊 4 組以上 +10 金幣。" },
  { id: "wind", name: "大風", icon: "🌬", tip: "風把櫃子吹得亂七八糟：送你 1 次「🌪 洗牌」。" },
];
// 對對碰的「被壓住」：牌堆裡上面還有牌；中間版面上面有一張疊到它
function flipCov(T, i, alive) {
  const t = T[i];
  if (t.pile !== undefined) return T.some((o, j) => o.pile === t.pile && o.z > t.z && alive(j));
  return T.some((o, j) => o.pile === undefined && o.z > t.z && Math.abs(o.gx - t.gx) < 2 && Math.abs(o.gy - t.gy) < 2 && alive(j));
}
const wShort=id=>({sun:'撤回一次',wind:'洗牌一次',rain:'成組加水',fog:'四組加 10 金幣'})[id];
const weatherOf = (s) => WEATHER[(s.day * 7 + 2) % 4];
const MINI_BIT = { jab: 1, m2048: 2, flip: 4, zuma: 8, cab: 16 };
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function startMini(kind, free) {
  const s = own.story;
  if (!free && kind !== "jab" && (s.played & MINI_BIT[kind])) { sfx("soft-error-buzz", .5); toast("今天玩過了，睡一覺再來"); return; }
  if (kind === "jab" && !free) { if (s.items[9] <= 0) { sfx("soft-error-buzz", .5); toast("沒有急救包了：林間補給點可能找得到"); return; } s.items[9] -= 1; }
  if (kind === "zuma" && !free) { if (s.energy < 10) { toast("體力不夠（要 10）"); return; } s.energy -= 10; }
  if (!free) s.played |= MINI_BIT[kind];
  mini = { kind, t0: now, res: null, isFree: !!free, stars:0 };
  MINI[kind].init(mini, s);
  sub = ""; dockOpen = ""; dbg = false; sfx("soft-paper-page-turn", .5); dirty = true;
}
// ---------- 懸賞板（創作者雛形 QUESTS.md：左上「任務」小標＋旅途懸賞板；每日任務跟遊戲天數刷新）----------
// 數字是我的選擇：每日六張、長期五張，獎勵小而實用
const QCOL = { 主線: "#b8432c", 入門: "#4f7fae", 支線: "#5b7a4a", 每日: "#c08a1e", 羈絆: "#c0405a" };
const bits = (n) => { let c = 0; while (n) { c += n & 1; n >>= 1; } return c; };
const QDAY = [
  { cat: "每日", t: "出門搜刮兩次", what: "搜刮", need: 2, get: (s) => s.qn[0], give: (s) => grant(s, [], 15) },
  { cat: "每日", t: "打倒五隻感染者", what: "打倒", need: 5, get: (s) => Math.max(0, s.kills - s.qk), give: (s) => grant(s, [[1, 2]]) },
  { cat: "每日", t: "種植架收成一次", what: "收成", need: 1, get: (s) => s.qn[1], give: (s) => grant(s, [[4, 1]]) },
  { cat: "每日", t: "在小廚房煮一鍋", what: "料理", need: 1, get: (s) => s.qn[2], give: (s) => grant(s, [], 0, 10) },
  { cat: "每日", t: "和隊友互動兩次", what: "互動", need: 2, get: (s) => s.social[0] + s.social[1] + s.social[2], give: (s) => grant(s, [[2, 1]]) },
  { cat: "每日", t: "玩一個小遊戲", what: "小遊戲", need: 1, get: (s) => bits(s.played), give: (s) => grant(s, [], 10) },
];
const QGOAL = [
  { cat: "入門", t: "第一次撞飛感染者", what: "打倒", need: 1, get: (s) => s.kills, give: (s) => grant(s, [], 20) },
  { cat: "支線", t: "清理十隻感染者", what: "打倒", need: 10, get: (s) => s.kills, give: (s) => grant(s, [[12, 1]]) },
  { cat: "支線", t: "存下五根蘿蔔", what: "蘿蔔", need: 5, get: (s) => s.items[3], give: (s) => grant(s, [], 30) },
  { cat: "羈絆", t: "邀一位隊友搬進房車", what: "同住", need: 1, get: (s) => bits(s.invited), give: (s) => { s.tickets += 1; return "🎟 +1"; } },
  { cat: "主線", t: "撐過第三夜", what: "天數", need: 4, get: (s) => s.day, give: (s) => { s.tickets += 1; return grant(s, [], 20) + "　🎟 +1"; } },
];
let qTab = 0, rip = "", ripUntil = 0;
function qSync(s) { if (s.qDay !== s.day) { s.qDay = s.day; s.qk = s.kills; for (let i = 0; i < 3; i++) s.qn[i] = 0; s.qd = 0; } }
function qInc(s, k) { qSync(s); s.qn[k] = Math.min(250, s.qn[k] + 1); }
// 全部任務的目前狀態：{ id, q, n, ok 可領, got 領過 }
function qList(s) {
  qSync(s);
  const a = QDAY.map((q, i) => ({ id: "d" + i, q, n: Math.min(q.need, q.get(s)), got: !!((s.qd >> i) & 1) }));
  const b = QGOAL.map((q, i) => ({ id: "g" + i, q, n: Math.min(q.need, q.get(s)), got: !!((s.qo >> i) & 1) }));
  for (const x of [...a, ...b]) x.ok = !x.got && x.n >= x.q.need;
  return [a, b];
}
function qClaim(s, x) {
  const [d, g] = qList(s), y = [...d, ...g].find((z) => z.id === x.id);
  if (!y || !y.ok) return toast("這張懸賞還不能領取。"); // 再檢查一次：不能重領
  const i = +x.id.slice(1);
  if (x.id[0] === "d") s.qd |= 1 << i; else s.qo |= 1 << i;
  const t = x.q.give(s);
  rip = x.id; ripUntil = now + .6;
  sfx("paper-tearing-quick-rip", .7); sfx("coins-jingle-reward", .5); haptic("heavy");
  toast(`✓ ${x.q.t}　${t}`); dirty = true;
}
// 左上角半透明「任務」小標
function questTag() {
  const s = own.story, [d, g] = qList(s), all = [...d, ...g], ready = all.filter((x) => x.ok).length, dd = d.filter((x) => x.got).length;
  button(.03, .245, .34, .045, `📋 任務 ${dd}/${d.length}${ready ? " ❗" : ""} ${s.qOpen ? "▴" : "▾"}`, () => { s.qOpen = !s.qOpen; sfx("soft-paper-page-turn", .35); dirty = true; }, ready ? "hot" : "ghost", 210, .75);
  if (!s.qOpen) return;
  const show = all.filter((x) => !x.got).sort((a, b) => b.ok - a.ok).slice(0, 3);
  el(.03, .295, .5, .035 + show.length * .058 + .055, "z-index:205;background:rgba(40,27,18,.78);border:2px solid #c9a46a;border-radius:10px");
  show.forEach((x, k) => {
    const y = .305 + k * .058;
    el(.05, y, .11, .022, `z-index:206;pointer-events:none;background:${QCOL[x.q.cat]};color:#fff;border-radius:4px;font:800 ${fs(.55)} sans-serif;display:flex;align-items:center;justify-content:center`, x.q.cat);
    el(.17, y - .002, .35, .026, `z-index:206;pointer-events:none;font:800 ${fs(.66)} sans-serif;color:${x.ok ? "#9ff08a" : "#f6ead2"};white-space:nowrap;overflow:hidden;text-overflow:ellipsis`, x.q.t);
    el(.05, y + .029, .32, .012, "z-index:206;pointer-events:none;background:rgba(255,255,255,.15);border-radius:6px");
    el(.05, y + .029, .32 * x.n / x.q.need, .012, `z-index:207;pointer-events:none;background:${x.ok ? "#7bd06a" : "#e0b46a"};border-radius:6px`);
    el(.38, y + .021, .14, .026, `z-index:206;pointer-events:none;font:700 ${fs(.6)} sans-serif;color:#e9d6ae;text-align:right`, x.ok ? "可領 ✓" : `${x.n}/${x.q.need}`);
  });
  button(.05, .305 + show.length * .058 + .005, .46, .042, "旅途懸賞板 ▸", () => { sub = "quests"; sfx("soft-paper-page-turn", .5); dirty = true; }, "main", 210, .72);
}
// 旅途懸賞板：軟木板上釘著懸賞單
function questBoard() {
  const s = own.story, [d, g] = qList(s);
  el(0, 0, 1, 1, "background:rgba(10,8,6,.6);z-index:300");
  el(.03, .11, .82, .8, "z-index:305;border-radius:14px;background:radial-gradient(circle at 20% 30%,#c4935e 0 2px,transparent 3px) 0 0/14px 14px,radial-gradient(circle at 70% 60%,#8e6236 0 1.5px,transparent 2.5px) 0 0/11px 11px,linear-gradient(#b58350,#9a6a3c);border:7px solid #5b3a22;box-shadow:0 14px 30px rgba(0,0,0,.65),inset 0 0 18px rgba(0,0,0,.35)");
  el(.13, .095, .62, .055, `z-index:312;display:flex;align-items:center;justify-content:center;font:900 ${fs(1.15)} "Noto Serif TC",serif;color:#fff3d6;background:linear-gradient(#7a4e2a,#5b3a22);border:2px solid #3b2516;border-radius:8px;box-shadow:0 4px 0 #2e190c;text-shadow:0 2px 0 #2e190c`, "旅途懸賞板");
  button(.72, .125, .11, .05, "✕", () => { sub = ""; dirty = true; }, "main", 340, 1);
  const tabs = ["每日", "目標", "已完成"];
  tabs.forEach((t, i) => button(.07 + i * .25, .165, .23, .045, t + (i === 0 ? ` ${d.filter((x) => x.got).length}/${d.length}` : ""), () => { qTab = i; sfx("wooden-block-place-click", .35); dirty = true; }, qTab === i ? "hot" : "main", 330, .72));
  const list = qTab === 0 ? d.filter((x) => !x.got || x.id === rip) : qTab === 1 ? g.filter((x) => !x.got || x.id === rip) : [...d, ...g].filter((x) => x.got && x.id !== rip);
  if (qTab === 0) el(.07, .218, .74, .025, `z-index:312;font:700 ${fs(.6)} sans-serif;color:#fff3d6;text-shadow:0 1px 2px #000`, `第 ${s.day} 日的懸賞・睡一覺換新的`);
  if (!list.length) el(.07, .45, .74, .06, `z-index:312;text-align:center;font:800 ${fs(.85)} "Noto Serif TC",serif;color:#fff3d6;text-shadow:0 2px 3px #000`, qTab === 2 ? "還沒撕下任何懸賞單" : "全部撕下了！明天再來看看");
  list.slice(0, 6).forEach((x, k) => {
    const y = .25 + k * .108, rot = ((k * 37) % 5 - 2) * .5, c = QCOL[x.q.cat], done = qTab === 2;
    const anim = x.id === rip ? "animation:qrip .6s ease-in both;@keyframes qrip{0%{transform:rotate(0)}25%{transform:rotate(-4deg) translateY(-6px)}100%{transform:rotate(-24deg) translate(-40px,-120px);opacity:0}}" : `transform:rotate(${rot}deg);`;
    el(.07, y, .74, .096, `z-index:310;pointer-events:none;background:${done ? "#e8dcc0" : "#fbf1da"};border-radius:3px 3px 6px 6px;box-shadow:0 4px 6px rgba(0,0,0,.35);${anim}`);
    if (x.id !== rip) {
      el(.43, y - .008, .025, .025 * W / H, "z-index:316;pointer-events:none;border-radius:50%;background:radial-gradient(circle at 35% 35%,#ff8a7a,#b8302a 60%,#6a1a14);box-shadow:0 2px 2px rgba(0,0,0,.45)");
      el(.09, y + .012, .12, .026, `z-index:312;pointer-events:none;background:${c};color:#fff;border-radius:4px;font:800 ${fs(.58)} sans-serif;display:flex;align-items:center;justify-content:center`, x.q.cat);
      el(.225, y + .009, .43, .032, `z-index:312;pointer-events:none;font:900 ${fs(.82)} "Noto Serif TC",serif;color:${done ? "#8a7a64" : "#3b2516"};white-space:nowrap;overflow:hidden;text-overflow:ellipsis${done ? ";text-decoration:line-through" : ""}`, x.q.t);
      el(.09, y + .05, .4, .014, "z-index:312;pointer-events:none;background:rgba(120,80,40,.18);border-radius:6px");
      el(.09, y + .05, .4 * x.n / x.q.need, .014, `z-index:313;pointer-events:none;background:${x.ok || done ? "#6fbf5e" : c};border-radius:6px`);
      el(.09, y + .068, .45, .024, `z-index:312;pointer-events:none;font:700 ${fs(.6)} sans-serif;color:#7a6a55`, `${x.q.what} ${x.n}/${x.q.need}`);
      if (done) el(.62, y + .02, .17, .055, `z-index:314;pointer-events:none;display:flex;align-items:center;justify-content:center;font:900 ${fs(.8)} serif;color:#5b9a5a;border:3px double #5b9a5a;border-radius:6px;transform:rotate(-10deg);opacity:.85`, "已完成");
      else if (x.ok) button(.62, y + .02, .17, .058, "✓ 撕下", () => qClaim(s, x), "hot", 330, .75);
      else el(.6, y + .028, .2, .04, `z-index:312;pointer-events:none;text-align:center;font:800 ${fs(.62)} sans-serif;color:#a88a66`, "進行中");
    }
  });
  el(.07, .87, .74, .03, `z-index:312;text-align:center;font:600 ${fs(.58)} sans-serif;color:#fff3d6;text-shadow:0 1px 2px #000`, "完成要求後按 ✓ 撕下領獎・每張只能領一次");
}

const PLAY_GOLD=60,PLAY_FOOD=8;
function playMeter(s){return `今日小遊戲　金幣 ${s.playGold}/${PLAY_GOLD}　食材 ${s.playFood}/${PLAY_FOOD}`;}
function miniGrant(s,items,gold,energy,mins){
  if(mini.paid!==undefined)return mini.paid;
  const given=[],cash=Math.min(gold,Math.max(0,PLAY_GOLD-s.playGold),65535-s.gold);
  let points=gold-cash;
  for(const [i,n] of items){
    if(i<3||i>7){given.push([i,n]);continue;}
    const count=Math.min(n,Math.max(0,PLAY_FOOD-s.playFood),65535-s.items[i]);
    s.playFood+=count;points+=(n-count)*5;given.push([i,count]);
  }
  s.playGold+=cash;
  const reward=grant(s,given,cash,energy,mins);
  if(points){
    collectScore(s,points);mini.stars=points;
    const fx=cutPaper('starfall',1.42);fx.flash(.46,.64,.62,'#ffbc39');fx.cast(31,.46,.64,.51,['star','star','coin'],.072,true,.08);fx.show();
    sfx('magical-card-reveal-sparkle-chime',.72);haptic('heavy');
  }
  mini.paid=points&&reward==='這次沒拿到東西'?'這次獎勵全轉成了收藏分':reward;
  return mini.paid;
}
function grant(s, items, gold = 0, energy = 0, mins = 0) {
  const out = [];
  for (const [it, n] of items) if (n > 0) { receive(s,it,n); out.push(`${ITEMS[it]} +${n}`); }
  if (gold) { s.gold += gold; out.push(`🪙 +${gold}`); }
  if (energy) { s.energy = Math.min(100, s.energy + energy); out.push(`⚡ +${energy}`); }
  if (mins) s.minute = Math.max(s.minute, Math.min(1070, s.minute + mins));
  return out.length ? out.join("　") : "這次沒拿到東西";
}
function miniFrame(title, img, filt = "brightness(.42) saturate(.8)") {
  el(0, 0, 1, 1, "background:#2a1d14;z-index:0");
  if (img) el(0, 0, 1, 1, `background:url(${img}) center/cover no-repeat;z-index:0;filter:${filt}`);
  el(0, 0, 1, 1, "background:radial-gradient(ellipse at 50% 45%,rgba(255,200,120,.1),rgba(10,6,4,.5));z-index:1;pointer-events:none");
  hud(title);
  if(mini.kind==='flip'&&mini.phase==='play'){
    const s=own.story,repeat=mini.search&&mini.search.repeat;
    const meter=flipMeter(mini,s),left=.03;
    // 第三張按下即更新，牌飛抵時再彈一下。重繪不重播：從經過時間接續。
    const age=mini.found.length?now-mini.pop:10;
    const cheer=mini.combo>=2&&age<.76,c=companion(s);
    const leap=`animation:lootLeap .73s -${age}s ease-out both;transform-origin:center bottom;@keyframes lootLeap{0%{transform:scale(1.1,.78)}24%{transform:translateY(-32%) rotate(-11deg) scale(1.22)}50%{transform:scale(1.12,.87)}70%{transform:translateY(-15%) rotate(8deg) scale(1.07)}100%{transform:none}}`;
    const badge='z-index:209;pointer-events:none;';
    el(.858,.13,.12,.12*R,badge+'border:2px solid #f1bb67;box-shadow:0 3px #351926,inset 0 0 0 2px #643723;background:radial-gradient(#ffe5a7,#bc622c 75%);border-radius:50%;');
    el(.855,.127,.126,.126*R,badge+(cheer?reactionArt(c)+leap:`background:url(${fireImage(c)}) center top/95% auto no-repeat;image-rendering:pixelated;clip-path:circle(47%);`));
    for(let j=0;j<2;j++){
      const x=left+j*.357;
      el(x,.077,.35,.046,'z-index:205;pointer-events:none;background:linear-gradient(#473224,#24131b);border:1px solid #d6a76a;box-shadow:inset 0 2px #ffffff19;border-radius:13px;');
      el(x+.016,.082,.064,.036,ink+`z-index:206;pointer-events:none;font-size:${fs(.88)};${j?`background:url(${repeat?stamp.star:stamp.coin}) center/contain no-repeat;image-rendering:pixelated;`:'background:linear-gradient(#ffc871,#ffc871) 50% 61%/20% 24% no-repeat,linear-gradient(#582218,#582218) 50% 62%/86% 9% no-repeat,linear-gradient(#b45224,#883717) 50% 84%/72% 32% no-repeat,linear-gradient(#ffa45c 12%,#df682e 13% 49%,#984023 50%);border:2px solid #3a170e;border-radius:7px 7px 4px 4px;box-shadow:inset 0 1px #ffdf82,0 -4px 0 -2px #eea24b;transform:scale(.84);'}`);
      const bounce=age<.98?`animation:tallyPop .94s -${age}s ease-out both;transform-origin:center;@keyframes tallyPop{0%{transform:scale(.78)}12%{transform:translateY(-8%) scale(1.17);color:#fff;text-shadow:0 0 7px #ffb448}32%,58%{transform:none}70%{transform:translateY(-7%) scale(1.15);color:#fffca9;text-shadow:0 0 6px #ff9311}100%{transform:none}}`:'';
      el(x+.077,.076,.265,.042,ink+`z-index:206;pointer-events:none;font-size:${fs(j?.737:.662)};color:${j?'#ffdf7c':'#fff1d7'};`+bounce,j?meter.coins:meter.bag);
      if(j){
        el(x+.08,.115,.241,.005,'z-index:207;pointer-events:none;border-radius:5px;background:#190f16');
        el(x+.08,.115,.241*meter.n/meter.total,.005,'z-index:208;pointer-events:none;border-radius:5px;background:#ffcf52;box-shadow:0 0 4px #ffa329');
      }
    }
  }else
  el(.03,.077,.705,.046,ink+`z-index:205;pointer-events:none;color:#ffe7b2;background:#29182ce6;border-radius:10px;font-size:${fs(.703)};`,playMeter(own.story));
  if(mini.search){
    button(.756,.077,.211,.046,'速通 ▸',()=>{const m=mini;if(m.phase==='pick'||!m.found.length)return settleSearch(m,own.story,true);m.confirmSkip=true;dirty=true;},'ghost',210,.79);
    return;
  }
  button(.76, .078, .21, .045, "◂ 離開", () => { if (mini && !mini.res) mini.res = MINI[mini.kind].finish(mini, own.story, true); else mini = null; dirty = true; }, "ghost", 210, .8);
}
function miniResult() {
  const r=mini.res,s=own.story,b=mini.stars||0;
  el(0,0,1,1,'background:rgba(18,8,22,.71);z-index:600;max-width:none',undefined,true);
  el(.042,.151,.82,.678,'background:linear-gradient(145deg,#fff3d0,#efd19f);border:4px solid #784427;border-radius:21px;z-index:610;max-width:none;box-shadow:inset 0 0 0 3px #ffe9af,0 8px #462120;animation:mpop .34s both;@keyframes mpop{from{opacity:0;transform:translateY(26px)}}');
  const text=(y,h,k,col,t,css='')=>el(.08,y,.746,h,`z-index:612;pointer-events:none;display:flex;align-items:center;justify-content:center;text-align:center;line-height:1.48;font:800 ${fs(k)}/1.48 sans-serif;color:${col};white-space:pre-wrap;${css}`,t);
  el(.383,.104,.14,.079,`z-index:614;pointer-events:none;background:url(${stamp.star}) center/contain no-repeat;image-rendering:pixelated;filter:drop-shadow(0 3px 1px #a35925);`+popPaper);
  text(.191,.071,Math.min(1.28,16/r.title.length),'#9a3a23',r.title);
  text(.269,.264,r.text.length>80?.733:.835,'#4b311d',r.text,'border-top:1px dashed #b78956;');
  text(.54,.068,b?1.02:.82,'#fff1b8',b?`✦　超額轉收藏分 +${b}`:`✦　累計收藏分 ${s.souvenir}`,'border-radius:11px;background:linear-gradient(90deg,#65324c,#87445a,#65324c);'+(b?popPaper:''));
  text(.612,.041,.754,'#6b4026',playMeter(s));
  text(.655,.045,.67,'#84522e',b?`累計 ${s.souvenir} 分　・　睡醒重計額度`:'超額每枚金幣 1 分，每份食材 5 分');
  button(.205,.723,.49,.071,'收下 ▸',()=>{mini=null;sfx('coins-and-wood-reward-jingle',.6);dirty=true;},'hot',620,1);
}
function miniScene() { upd = null; MINI[mini.kind].draw(mini, own.story); if(mini&&mini.confirmSkip){const m=mini;modal('速通搜刮？','只領基本物資，這局已消的 '+m.found.length+' 組不計獎勵。','繼續翻','速通',()=>{m.confirmSkip=false;dirty=true;},()=>settleSearch(m,own.story,true));}
 else if (mini && mini.res) { upd = null; miniResult(); } }
const icoStyle = (i) => `background:url(${ART.items}) ${(i % 4) * 33.333}% ${Math.floor(i / 4) * 33.333}%/400% 400% no-repeat;`;

// 2048 的零件
const PART = ["", "🔩", "⚙️", "🔧", "🔋", "⛓️", "🛞", "🔌", "🧲", "⚡", "🚐", "🏆"];
const PARTN = ["", "螺絲", "齒輪", "扳手", "電池", "鏈條", "輪胎", "插頭", "磁鐵", "線圈", "引擎", "發電機"];
const PCOL = ["#cdbb98", "#f6ead2", "#f2d9a4", "#f0b878", "#e8935a", "#e0703f", "#d4523a", "#ecd060", "#e0c040", "#d0a828", "#8acbe8", "#62b6f0"];
function slide2048(g, dir) {
  let moved = false, gain = 0; const merged = [];
  for (let r = 0; r < 4; r++) {
    const idx = [0, 1, 2, 3].map((k) => dir === 0 ? r * 4 + k : dir === 1 ? r * 4 + 3 - k : dir === 2 ? k * 4 + r : (3 - k) * 4 + r);
    const vals = idx.map((i) => g[i]).filter((v) => v), out = [];
    for (let i = 0; i < vals.length; i++) { if (i + 1 < vals.length && vals[i] === vals[i + 1]) { out.push(vals[i] + 1); gain += 1 << (vals[i] + 1); merged.push(idx[out.length - 1]); i++; } else out.push(vals[i]); }
    idx.forEach((ix, k) => { const v = out[k] || 0; if (g[ix] !== v) moved = true; g[ix] = v; });
  }
  return { moved, gain, merged };
}
function addTile(g) { const e = []; g.forEach((v, i) => { if (!v) e.push(i); }); if (!e.length) return -1; const i = e[Math.floor(Math.random() * e.length)]; g[i] = Math.random() < .9 ? 1 : 2; return i; }
function can2048(g) { for (let i = 0; i < 16; i++) { if (!g[i]) return true; if (i % 4 < 3 && g[i] === g[i + 1]) return true; if (i < 12 && g[i] === g[i + 4]) return true; } return false; }

// 祖瑪：螺旋小路，感染者排成一串往圍籬門口擠
const ZC = ["#8fd05a", "#f0c840", "#a77af0", "#45d6c0"], ZR = .032, ZG = .064;
const ZP = (() => { const pts = [], N = 260; for (let i = 0; i <= N; i++) { const t = i / N, a = -Math.PI * .95 + t * 1.62 * Math.PI * 2, r = .46 - .29 * t; pts.push([.5 + Math.cos(a) * r, .5 + Math.sin(a) * r]); } const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return { pts, cum, L: cum[cum.length - 1] }; })();
function zpos(s) { const { pts, cum } = ZP; s = Math.max(0, Math.min(ZP.L, s)); let lo = 0, hi = cum.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] < s) lo = m; else hi = m; } const k = (s - cum[lo]) / ((cum[hi] - cum[lo]) || 1); return [pts[lo][0] + (pts[hi][0] - pts[lo][0]) * k, pts[lo][1] + (pts[hi][1] - pts[lo][1]) * k]; }
const zBall = (c) => `border-radius:50%;background:radial-gradient(circle at 34% 42%,#2a1010 0 9%,transparent 11%),radial-gradient(circle at 66% 42%,#2a1010 0 9%,transparent 11%),radial-gradient(ellipse at 50% 72%,#3a1414 0 10%,transparent 12%),radial-gradient(circle at 38% 30%,#fff8 0 12%,${c} 30%,${c} 62%,#0006 100%);border:2px solid #2a1a10;box-shadow:0 2px 3px rgba(0,0,0,.5);`;
function zPick(m) { const have = [...new Set(m.chain)]; return have.length ? have[Math.floor(Math.random() * have.length)] : Math.floor(Math.random() * 4); }

const MINI = {
  // ---- 打針：急救包的針，指針停在亮色區 ----
  jab: {
    init(m) { m.p = 0; m.dir = 1; m.sp = .85; },
    draw(m, s) {
      miniFrame("急救針：指針進亮色區時按下", ART.roomFurn);
      el(.3, .2, .4, .25, `${PORTRAIT.heroSad()};z-index:5;border-radius:14px;background-color:#e9d6ae;border:3px solid #c9a46a`);
      el(.08, .47, .84, .08, `font:700 ${fs(.88)} sans-serif;color:#f6ead2;text-align:center;line-height:1.5;z-index:5;text-shadow:0 2px 3px #000;white-space:pre-wrap`, "急救包裡只有一支針。\n扎得越準，體力回得越多。");
      el(.08, .6, .84, .06, "background:#2b1d14;border:3px solid #c9a46a;border-radius:10px;z-index:10");
      el(.08 + .84 * .4, .605, .84 * .2, .05, "background:linear-gradient(#9ff0c8,#3fbf86);border-radius:6px;z-index:11;box-shadow:0 0 14px #5fe0a0");
      el(.08 + .84 * .47, .605, .84 * .06, .05, "background:linear-gradient(#fffbe0,#ffd84a);border-radius:4px;z-index:12;box-shadow:0 0 12px #ffe070");
      const needle = el(.1, .59, .02, .08, "z-index:13");
      button(.22, .72, .56, .09, "💉 打下去", () => {
        if (m.res) return; const d = Math.abs(m.p - .5), g = d <= .03 ? 2 : d <= .1 ? 1 : 0;
        sfx("syringe-injection-hiss-click", .9); haptic(g ? "heavy" : "soft"); m.res = MINI.jab.finish(m, s, false, g); dirty = true;
      }, "hot", 420, 1.3);
      el(.08, .83, .84, .04, `font:600 ${fs(.72)} sans-serif;color:#e9d6ae;text-align:center;z-index:5`, "黃色正中間 ⚡+40・綠色 ⚡+30・沒扎準 ⚡+10");
      if (!m.res) upd = (dt) => { m.p += m.dir * dt * m.sp; if (m.p > 1) { m.p = 2 - m.p; m.dir = -1; } if (m.p < 0) { m.p = -m.p; m.dir = 1; } m.sp = Math.min(1.5, m.sp + dt * .05); move(needle, .08 + .84 * m.p - .01, .585, .02, .09, "background:#fff;border:2px solid #4a2f1c;border-radius:4px;z-index:13;box-shadow:0 0 8px #fff"); };
    },
    finish(m, s, quit, g = 0) { const t = miniGrant(s, [], 0, [10, 30, 40][g], 5); return { title: ["扎歪了……", "打進去了！", "完美的一針！"][g], text: `${["藥只進去一半。", "手很穩，力氣回來了。", "一點都不痛，整個人都醒了。"][g]}\n${t}` }; },
  },
  // ---- 2048：車尾修發電機，同樣的零件合成更大的 ----
  m2048: {
    init(m) { m.g = Array(16).fill(0); m.score = 0; m.fresh = [addTile(m.g), addTile(m.g)]; m.merged = []; },
    draw(m, s) {
      miniFrame("修發電機：滑動，同樣的零件會合起來", ART.vanRear, "brightness(.38) saturate(.7)");
      const bx = .05, bw = .78, by = .2, bh = bw * W / H, cw = bw / 4, chh = bh / 4, mx = Math.max(...m.g);
      el(.06, .14, .88, .045, `display:flex;align-items:center;justify-content:space-between;padding:0 10px;font:800 ${fs(.741)} sans-serif;white-space:nowrap;color:#fff3d6;z-index:205;background:rgba(40,27,18,.75);border-radius:10px`, `得分 ${m.score}　目前最大：${PART[mx]} ${PARTN[mx]}`);
      el(bx - .012, by - .006, bw + .024, bh + .012, "background:#5b3a22;border:3px solid #c9a46a;border-radius:14px;z-index:10;box-shadow:0 8px 18px rgba(0,0,0,.5)");
      for (let i = 0; i < 16; i++) {
        const x = bx + (i % 4) * cw + .008, y = by + Math.floor(i / 4) * chh + .008 * W / H, w = cw - .016, h = chh - .016 * W / H, v = m.g[i];
        el(x, y, w, h, "background:rgba(255,240,210,.12);border-radius:10px;z-index:11;pointer-events:none");
        if (!v) continue;
        const anim = m.fresh.includes(i) ? "animation:tin .18s ease-out both;@keyframes tin{from{transform:scale(.2)}to{transform:none}}" : m.merged.includes(i) ? "animation:tmg .22s ease-out both;@keyframes tmg{50%{transform:scale(1.18)}100%{transform:none}}" : "";
        el(x, y, w, h, `display:flex;flex-direction:column;align-items:center;justify-content:center;background:${PCOL[Math.min(11, v)]};border:2px solid #6b4423;border-radius:10px;z-index:12;pointer-events:none;box-shadow:inset 0 -4px 0 rgba(0,0,0,.15);${v >= 7 ? "box-shadow:0 0 14px #ffd27a,inset 0 -4px 0 rgba(0,0,0,.15);" : ""}${anim}`);
        el(x, y + h * .12, w, h * .5, `display:flex;align-items:center;justify-content:center;font-size:${fs(2)};z-index:13;pointer-events:none;${anim}`, PART[Math.min(11, v)]);
        el(x, y + h * .64, w, h * .3, `text-align:center;font:900 ${fs(.62)} sans-serif;color:#4a2f1c;z-index:13;pointer-events:none`, `${PARTN[Math.min(11, v)]} ${1 << v}`);
      }
      const doMove = (d) => {
        if (m.res) return; const r = slide2048(m.g, d); if (!r.moved) { haptic("soft"); return toast("這邊推不動，試試別的方向。"); }
        m.score += r.gain; m.merged = r.merged; m.fresh = [addTile(m.g)];
        if (r.gain) { sfx("metal-parts-clank-merge", .55); haptic("soft"); } else sfx("quick-whoosh-swing", .3);
        if (!can2048(m.g)) m.res = MINI.m2048.finish(m, s);
        dirty = true;
      };
      const ay = by + bh + .02;
      [["◀", 0], ["▲", 2], ["▼", 3], ["▶", 1]].forEach(([t, d], k) => button(.04 + k * .2, ay, .18, .065, t, () => doMove(d), "main", 220, 1.4));
      button(.19, ay + .08, .5, .06, "🔧 收工結算", () => { if (!m.res) { m.res = MINI.m2048.finish(m, s); dirty = true; } }, "hot", 220, .9);
      el(.05, ay + .15, .9, .04, `font:600 ${fs(.66)} sans-serif;color:#e9d6ae;text-align:center;z-index:205`, "做出電池起就有金屬廢料・輪胎多一罐燃油・插頭再 +30 金幣");
      if (!m.res) upd = () => {
        if (pointer.down) { if (m.sx === undefined) { const fx = (pointer.x - L) / W, fy = (pointer.y - T) / H; m.sx = fx > bx && fx < bx + bw && fy > by && fy < by + bh ? pointer.x : null; m.sy = pointer.y; } }
        else if (m.sx !== undefined) { const sx = m.sx, sy = m.sy; m.sx = undefined; if (sx !== null) { const dx = pointer.x - sx, dy = pointer.y - sy; if (Math.max(Math.abs(dx), Math.abs(dy)) > W * .06) doMove(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 0 : 1) : (dy < 0 ? 2 : 3)); } }
      };
    },
    finish(m, s) { const mx = Math.max(...m.g), t = miniGrant(s, [[1, Math.max(0, mx - 3)], [12, mx >= 6 ? 1 : 0]], mx >= 7 ? 30 : 0, 0, 30); sfx("victory-fanfare-short-brass", .5); return { title: `做出了 ${PART[mx]} ${PARTN[mx]}！`, text: `得分 ${m.score}\n${mx < 4 ? "再合大一點，做出電池才有零件拿。" : "發電機轉得更順了。"}\n${t}` }; },
  },
  // ---- 對對碰：雜貨店後面的櫃子，物資疊好幾層。點最上層的放進下面的格子，三個一樣就消掉；格子塞滿就收工 ----
  // 開局先選難度；今天的天氣給加成或道具（FLIP_DIFF／WEATHER，我的數字）。擺法倒著拆盤面決定花色，一定有解
  flip: {
    init(m, s) { m.phase = "pick"; m.free = !!m.isFree; },
    setup(m, s, d) {
      const D = FLIP_DIFF[d], w = weatherOf(s);
      m.phase = "play"; m.diff = d; m.w = w; m.cap = w.id === "rain" ? 8 : 7; m.undo = w.id === "sun" ? 1 : 0; m.mix = w.id === "wind" ? 1 : 0; m.fog = w.id === "fog";
      const k = [7, 3, 6, 2, 8, 4, 0, 12]; if (s.day === 3) k[2] = 1; if (s.day === 5) k[4] = 10;
      // 中間亂疊：每層隨機擺，上層一定壓在下面的東西上，有的單張底下還藏好幾張
      const T = [], nBoard = D.total - 4 * D.pile, CAPS = [20, 15, 12, 10, 8, 7, 6, 5, 4, 3, 3, 2, 2, 1, 1, 1];
      const ov = (a, b) => Math.abs(a.gx - b.gx) < 2 && Math.abs(a.gy - b.gy) < 2;
      for (let z = 0; T.length < nBoard && z < 30; z++) {
        const cands = []; for (let gy = 0; gy <= 6; gy++) for (let gx = 0; gx <= 10; gx++) cands.push({ gx, gy });
        const layer = [], cap = Math.min(CAPS[Math.min(z, CAPS.length - 1)], nBoard - T.length);
        for (const c of shuffle(cands)) {
          if (layer.length >= cap) break;
          if (layer.some((o) => ov(o, c))) continue;
          if (z > 0 && !T.some((o) => o.z === z - 1 && ov(o, c))) continue;
          layer.push({ gx: c.gx, gy: c.gy, z });
        }
        T.push(...layer);
      }
      // 四個牌堆：上排左右、下排左右，蓋著，只翻得到最上面那張
      for (let p = 0; p < 4; p++) for (let z = 0; z < D.pile; z++) T.push({ pile: p, z });
      T.forEach((t) => { t.alive = true; });
      m.tiles = T;
      const pool = [...k, 1, 9, 10, 11].filter((v, i, a) => a.indexOf(v) === i), nk = Math.min(pool.length, D.kinds);
      const kinds = pool.slice(0, nk), types = shuffle(Array.from({ length: T.length / 3 }, (_, i) => kinds[i % nk])), live = T.map(() => true);
      for (const ty of types) for (let n = 0; n < 3; n++) { // 倒著拆：每次挑一個沒被壓住的放花色，所以一定解得開
        const free = T.map((t, i) => i).filter((i) => live[i] && !flipCov(T, i, (j) => live[j]));
        const pick = free[Math.floor(Math.random() * free.length)]; T[pick].it = ty; live[pick] = false;
      }
      m.dealtAt=now; m.tray = []; m.found = []; m.pop = 0; m.combo = 0; m.lastTile = -1;
      sfx("wooden-drawer-slide-open", .6);
    },
    covered(m, i) { return flipCov(m.tiles, i, (j) => m.tiles[j].alive); },
    draw(m, s) {
      if (m.phase === "pick") return MINI.flip.drawPick(m, s);
      noStick=true;
      miniFrame('翻櫃子', m.search?ART[SITES[m.search.i].art]:ART.store);
      const left = m.tiles.filter((t) => t.alive).length;
      el(.03, .135, .804, .047, `display:flex;align-items:center;justify-content:flex-start;padding-left:3%;font:800 ${fs(.678)} sans-serif;white-space:nowrap;color:#fff3d6;z-index:205;background:rgba(40,27,18,.75);border-radius:10px`, `${m.search?SITES[m.search.i].name:'翻櫃子'} · ${m.w.icon}${FLIP_DIFF[m.diff].name}　剩 ${left} 張`);
      const X0 = .03, Y0 = .315, tw = .14, th = tw * W / H * 1.18, cw = tw - .006, ch = th - .006;
      el(X0 - .015, Y0 - .03, tw * 6 + .03, th * 4 + .045, "background:linear-gradient(#6b4423,#4a2f1c);border:3px solid #2a1a10;border-radius:14px;z-index:9;box-shadow:inset 0 0 0 3px #8a5a32,0 8px 18px rgba(0,0,0,.5)");
      const face = (i, x, y, z, cov, hid, t) => {
        t.cx=x+cw/2;t.cy=y+ch/2-.003;
        const deal=now-m.dealtAt<.06?`animation:dealTile .26s ${.009*(i%17)}s ease-out both;@keyframes dealTile{from{transform:translateY(-18%) scale(.77);opacity:.3}65%{transform:translateY(4%) scale(1.02)}to{transform:none}}`:'';
        const b = el(x, y, cw, ch, `${deal}z-index:${z};border-radius:10px;background:${cov ? (hid ? "#6e7378" : "#8a8478") : "linear-gradient(#fffaf0,#efe2c4)"};border:2px solid ${cov ? "#4a4438" : "#8a6a3e"};box-shadow:0 ${cov ? 3 : 5}px 0 ${cov ? "#3a342a" : "#5a8a4a"},0 6px 8px rgba(0,0,0,.35);${cov ? "" : "&:active{transform:translateY(3px)}"}`, undefined, true);
        btns.push([b, () => cov?toast('這張還壓在下面，先拿上層的牌。'):MINI.flip.tap(m, s, i)]);
        const iw = cw * .78;
        if (hid) el(x, y, cw, ch, `display:flex;align-items:center;justify-content:center;font:900 ${fs(1.3)} sans-serif;color:#c8ced4;z-index:${z + 1};pointer-events:none`, "?");
        else el(x + (cw - iw) / 2, y + (ch - iw * W / H) / 2 - .003, iw, iw * W / H, icoStyle(t.it) + `${deal}z-index:${z + 1};pointer-events:none;${cov ? "filter:grayscale(.85) brightness(.55);opacity:.8;" : ""}`);
      };
      const PILES = [[.03, .195, 1], [.87 - cw, .195, -1], [.03, Y0 + th * 4 + .03, 1], [.87 - cw, Y0 + th * 4 + .03, -1]];
      m.tiles.forEach((t, i) => {
        if (!t.alive) return;
        const cov = MINI.flip.covered(m, i);
        if (t.pile !== undefined) {
          const [px0, py0, dir] = PILES[t.pile], x = px0 + dir * t.z * .02, z = 120 + t.z * 2;
          if (cov) { el(x, py0, cw, ch, `z-index:${z};pointer-events:none;border-radius:10px;background:repeating-linear-gradient(45deg,#7a5232 0 6px,#6b4423 6px 12px);border:2px solid #2a1a10;box-shadow:0 3px 0 #2a1a10,0 4px 6px rgba(0,0,0,.4)`); return; }
          face(i, x, py0, z, false, false, t);
          const n = m.tiles.filter((o) => o.alive && o.pile === t.pile).length;
          if (n > 1) el(x + cw - .06, py0 - .012, .065, .026, `display:flex;align-items:center;justify-content:center;background:#b8432c;border:2px solid #fff3d6;border-radius:10px;font:900 ${fs(.6)} sans-serif;color:#fff;z-index:${z + 2};pointer-events:none`, `×${n}`);
          return;
        }
        const hid = cov && m.fog && (Math.floor((t.gx + t.gy) / 2) + t.z) % 2 === 0, x = X0 + t.gx * tw / 2 - t.z * .004, y = Y0 + t.gy * th / 2 - t.z * .004;
        face(i, x, y, 20 + t.z * 10, cov, hid, t);
      });
      if (m.fog) el(X0 - .015, Y0 - .03, tw * 6 + .03, th * 4 + .045, "background:radial-gradient(ellipse at 50% 40%,transparent 35%,rgba(200,210,220,.35));z-index:58;pointer-events:none;border-radius:14px");
      const ty = Y0 + th * 4 + ch + .055, sw = .84 / m.cap;
      m.trayY=ty+.03;
      if(!m.res)chainPocket(m);
      if(m.tallyAt)el(0,0,1,1,'z-index:531;max-width:none;',undefined,true);
      el(.03, ty - .008, .84, sw * W / H + .016, "background:rgba(40,27,18,.88);border:3px solid #c9a46a;border-radius:12px;z-index:60");
      for (let k = 0; k < m.cap; k++) {
        const x = .035 + k * sw, it = m.tray[k], warn = m.tray.length >= m.cap - 2;
        el(x, ty, sw - .01, (sw - .01) * W / H, `z-index:61;border-radius:8px;background:${it === undefined ? (warn ? "rgba(200,70,50,.25)" : "rgba(255,240,210,.1)") : "#fff8e6"};border:2px solid ${it === undefined ? "rgba(201,164,106,.4)" : "#8a6a3e"};pointer-events:none`);
        if (it !== undefined) el(x + .008, ty + .008 * W / H, sw - .026, (sw - .026) * W / H, icoStyle(it) + `z-index:62;pointer-events:none;${k === m.lastSlot ? "animation:tin .2s ease-out both;@keyframes tin{from{transform:scale(.3) translateY(-30px)}to{transform:none}}" : ""}`);
      }
      const by = ty + sw * W / H + .03;
      if (m.w.id === "sun") button(.06, by, .38, .058, `↩ 撤回（${m.undo}）`, () => MINI.flip.doUndo(m), m.undo && m.lastTile >= 0 ? "hot" : "main", 220, .8);
      if (m.w.id === "wind") button(.06, by, .38, .058, `🌪 洗牌（${m.mix}）`, () => MINI.flip.doMix(m), m.mix ? "hot" : "main", 220, .8);
      el(m.w.id === "sun" || m.w.id === "wind" ? .47 : .06, by, m.w.id === "sun" || m.w.id === "wind" ? .4 : .8, .07, `font:600 ${fs(.64)} sans-serif;color:#e9d6ae;line-height:1.45;z-index:205;white-space:pre-wrap`, `三張相同消除・格滿收工\n${m.w.icon} ${m.search&&m.search.repeat?'每組 1 收藏分':wShort(m.w.id)}・灰牌被壓住`);

    },
    drawPick(m, s) {
      const w = weatherOf(s);
      noStick=true;
      const site=m.search&&SITES[m.search.i], repeat=m.search&&m.search.repeat;
      miniFrame('翻櫃子',site?ART[site.art]:ART.store, 'brightness(.74)');
      el(.06, .15, .8, .14, "background:rgba(40,27,18,.88);border:2px solid #c9a46a;border-radius:14px;z-index:205");
      el(.09, .16, .74, .045, `font:900 ${fs(1.1)} sans-serif;color:#ffd99a;z-index:206`, `${site?site.name+" · ":""}翻櫃子　${w.icon} ${w.name}`);
      el(.09, .21, .74, .07, `font:600 ${fs(.78)} sans-serif;color:#f6ead2;line-height:1.5;z-index:206;white-space:pre-wrap`, repeat?'只計收藏分，天氣不加發物資或金幣。':w.tip);
      FLIP_DIFF.forEach((d, i) => {
        const y = .32 + i * .15;
        const b = el(.06, y, .8, .13, `z-index:210;border-radius:14px;background:${["#e3f2cf", "#fff0cc", "#ffd9cc"][i]};border:3px solid ${["#5b9a5a", "#c9a46a", "#b8432c"][i]};box-shadow:0 5px 0 ${["#3f6e3e", "#8a6a3e", "#7a3218"][i]};&:active{transform:translateY(4px);box-shadow:0 1px 0 #6b4423}`, undefined, true);
        btns.push([b, () => { MINI.flip.setup(m, s, i); dirty = true; }]);
        el(.1, y + .015, .7, .045, `font:900 ${fs(1.2)} sans-serif;color:#3b2516;z-index:211;pointer-events:none`, `${["🟢", "🟡", "🔴"][i]} ${d.name}`);
        el(.1, y + .065, .72, .05, `font:700 ${fs(.72)} sans-serif;color:#5b4330;z-index:211;pointer-events:none;line-height:1.4;white-space:pre-wrap`, repeat?`${d.total} 張・${d.kinds} 種物資\n每組 1 收藏分・最多 ${d.total/3} 分`:`${d.kinds} 種物資・${d.desc}`);
      });
      if(site){
        el(.06,.785,.8,.072,ink+`text-align:center;white-space:pre-line;line-height:1.4;font-size:${fs(.746)};background:#25160eeb;color:#ffe5b5;z-index:209;border-radius:10px`,repeat?'今天已翻過 · 再玩一局 +20 分鐘\n本站基本物資照拿，額外只記收藏分':'疊牌三消 · 多花 20 分鐘，按消除組數加獎\n速通不占今天的翻櫃子獎勵');
        button(.127,.877,.67,.068,'速通  ·  只拿基本物資',()=>settleSearch(m,s,true),'hot',221,.91);
      }
    },
    tap(m, s, i) {
      if (m.tallyAt || m.res || m.confirmSkip || m.tray.length >= m.cap) return;
      const t = m.tiles[i]; if (!t.alive || MINI.flip.covered(m, i)) return;
      t.alive = false; sfx("wooden-drawer-slide-open", .45); haptic("soft");
      let at = m.tray.lastIndexOf(t.it); at = at < 0 ? m.tray.length : at + 1;
      m.tray.splice(at, 0, t.it); m.lastSlot = at; m.lastTile = i;
      if (m.tray.filter((x) => x === t.it).length === 3) {
        m.tray = m.tray.filter((x) => x !== t.it); m.found.push(t.it); m.lastSlot = -1; m.lastTile = -1;
        m.combo = m.combo && now - m.pop < 2.5 ? m.combo + 1 : 1; m.pop = now;
        shower(m,s,t,at);
        sfx("magical-card-reveal-sparkle-chime", .6); haptic("heavy");
      }
      const empty=!m.tiles.some(q=>q.alive);
      if(empty||m.tray.length>=m.cap){
        if(m.found.length&&now<m.pop+1.04){m.tallyAt=m.pop+1.04;dirty=true;return;}
        if(m.search)return settleSearch(m,s,false);
      }
      if (!m.tiles.some((q) => q.alive)) m.res = MINI.flip.finish(m, s);
      else if (m.tray.length >= m.cap) { sfx("sad-low-horn-defeat", .5); m.res = MINI.flip.finish(m, s); }
      dirty = true;
    },
    doUndo(m) { // 晴天道具：剛放進去的那個回到櫃子
      if (m.res || !m.undo || m.lastTile < 0) return toast(!m.undo?"沒有撤回次數了。":"目前沒有可以撤回的牌。");
      const t = m.tiles[m.lastTile], k = m.tray.lastIndexOf(t.it); if (k < 0) return;
      m.tray.splice(k, 1); t.alive = true; m.undo--; m.lastTile = -1; m.lastSlot = -1; sfx("quick-whoosh-swing", .5); dirty = true;
    },
    doMix(m) { // 大風道具：櫃子裡剩下的全部重新洗過
      if (m.res || !m.mix) return toast("沒有洗牌次數了。");
      const alive = m.tiles.filter((t) => t.alive), its = shuffle(alive.map((t) => t.it)); alive.forEach((t, k) => { t.it = its[k]; });
      m.mix--; m.lastTile = -1; sfx("rummaging-through-wooden-crate", .6); haptic("soft"); dirty = true;
    },
    finish(m, s, quit) {
      if (m.phase === "pick") { if (!m.free) s.played &= ~4; return { title: "先不翻了", text: "櫃子還在，今天想翻再回來。" }; }
      const D=FLIP_DIFF[m.diff],{items,gold,all}=flipLoot(m);
      const t = miniGrant(s, items, gold, 0, 20);
      if (all) sfx("victory-fanfare-short-brass", .6);
      return { title: all ? `${D.name}・整個櫃子清空了！` : m.found.length ? `湊齊 ${m.found.length} 組` : "格子塞滿了……", text: `${all ? "最底下還壓著一個零錢罐。" : "櫃子裡還有東西，下次再來。"}\n${t}` };
    },
  },
  // ---- 祖瑪：居民據點的院子，感染者排成一串沿小路擠向門口，射同色的三個連起來就消掉 ----
  zuma: {
    init(m) { m.chain = []; for (let i = 0; i < 26; i++) { let c = Math.floor(Math.random() * 4); const n = m.chain.length; if (n >= 2 && m.chain[n - 1] === c && m.chain[n - 2] === c) c = (c + 1 + Math.floor(Math.random() * 3)) % 4; m.chain.push(c); } m.f = 0; m.shots = []; m.cur = zPick(m); m.nxt = zPick(m); m.cd = 0; m.ang = -Math.PI / 2; m.msg = ""; m.msgT = 0; m.pops = 0; },
    draw(m, s) {
      miniFrame("守院子：點畫面射出，同色三個就消掉", null);
      crop(PLACES[3], "filter:brightness(.5) saturate(.8)");
      const X0 = .03, SW = .82, Y0 = .18, SH = SW * W / H, map = (u, v) => [X0 + u * SW, Y0 + v * SH], bw = 2 * ZR * SW, bh = bw * W / H;
      el(X0, Y0, SW, SH, "background:radial-gradient(circle,rgba(120,150,80,.35),rgba(40,30,20,.55));border-radius:20px;z-index:2;pointer-events:none");
      for (let d = 0; d < ZP.L; d += .045) { const [x, y] = map(...zpos(d)); el(x - bw * .45, y - bh * .45, bw * .9, bh * .9, "background:rgba(120,90,50,.55);border-radius:50%;z-index:3;pointer-events:none"); }
      const [hx, hy] = map(...zpos(ZP.L));
      const hole = el(hx - bw * 1.1, hy - bh * 1.1, bw * 2.2, bh * 2.2, "");
      el(hx - bw, hy - bh, bw * 2, bh * 2, `display:flex;align-items:center;justify-content:center;font-size:${fs(1.5)};z-index:6;pointer-events:none`, "🏚");
      const board = el(X0, Y0, SW, SH, "z-index:8", undefined, true);
      const [cx, cy] = map(.5, .5);
      el(cx - bw * 1.6, cy - bh * 1.6, bw * 3.2, bh * 3.2, "background:radial-gradient(circle,#6b4423 0 55%,#3b2516 56% 62%,transparent 64%);z-index:28;pointer-events:none");
      const arrow = el(0, 0, .1, .1, ""), curB = el(0, 0, .1, .1, ""), nxtB = el(0, 0, .1, .1, "");
      const balls = Array.from({ length: 48 }, () => el(0, 0, .1, .1, "display:none"));
      const shotB = Array.from({ length: 8 }, () => el(0, 0, .1, .1, "display:none"));
      const msgB = el(.1, Y0 + SH * .2, .8, .06, "display:none");
      const info = el(.05, .138, .9, .03, `font:800 ${fs(.72)} sans-serif;color:#fff3d6;text-shadow:0 1px 3px #000;z-index:205;pointer-events:none;text-align:center`, "");
      const fx = [];
      const fire = () => {
        if (m.res || m.cd > 0) return;
        const u = ((pointer.x - L) / W - X0) / SW, v = ((pointer.y - T) / H - Y0) / SH, dx = u - .5, dy = v - .5, n = Math.hypot(dx, dy) || 1;
        m.ang = Math.atan2(dy, dx); m.shots.push({ u: .5, v: .5, du: dx / n, dv: dy / n, c: m.cur }); m.cur = m.nxt; m.nxt = zPick(m); m.cd = .25; sfx("crossbow-bolt-twang", .5); haptic("soft");
      };
      btns.push([board, fire]);
      button(.06, Y0 + SH + .02, .42, .065, "🔄 換一顆", () => { [m.cur, m.nxt] = [m.nxt, m.cur]; sfx("quick-whoosh-swing", .4); }, "main", 220, .9);
      el(.52, Y0 + SH + .02, .42, .065, `font:600 ${fs(.66)} sans-serif;color:#e9d6ae;line-height:1.4;z-index:205;white-space:pre-wrap`, "整串消光就守住了。\n擠到門口🏚就失守。");
      const resolve = (at) => {
        let combo = 0, idx = at;
        for (;;) {
          const c = m.chain[idx]; if (c === undefined) break;
          let a = idx, b = idx; while (a > 0 && m.chain[a - 1] === c) a--; while (b < m.chain.length - 1 && m.chain[b + 1] === c) b++;
          const n = b - a + 1; if (n < 3) break;
          for (let j = a; j <= b; j++) { const [x, y] = map(...zpos(m.f - j * ZG)); const p = el(x - bw, y - bh, bw * 2, bh * 2, `display:flex;align-items:center;justify-content:center;font-size:${fs(1.3)};z-index:40;pointer-events:none;animation:zp .5s ease-out forwards;@keyframes zp{0%{transform:scale(.5);opacity:1}100%{transform:scale(1.6);opacity:0}}`, "💥"); fx.push([p, now + .55]); }
          m.chain.splice(a, n); m.f -= n * ZG; combo++; m.pops += n;
          sfx(combo > 1 ? "zombie-snarl-lunge" : "cartoon-poof-small", .7); haptic("heavy");
          if (a === 0 || a >= m.chain.length || m.chain[a - 1] !== m.chain[a]) break;
          idx = a;
        }
        if (combo) { m.msg = combo > 1 ? `連鎖 ×${combo}！` : `消掉 ${m.pops} 隻`; m.msgT = 1.1; }
        if (!m.chain.length) { m.res = MINI.zuma.finish(m, s, false, true); dirty = true; }
      };
      if (m.res) return;
      let groan = 2;
      upd = (dt) => {
        if (m.res) return;
        m.cd = Math.max(0, m.cd - dt); m.msgT = Math.max(0, m.msgT - dt);
        m.f += (m.f < 1.45 ? .9 : .04 + Math.min(.03, (now - m.t0) * .0006)) * dt;
        for (let k = m.shots.length - 1; k >= 0; k--) {
          const sh = m.shots[k]; sh.u += sh.du * 1.6 * dt; sh.v += sh.dv * 1.6 * dt;
          if (sh.u < -.05 || sh.u > 1.05 || sh.v < -.05 || sh.v > 1.05) { m.shots.splice(k, 1); continue; }
          for (let i = 0; i < m.chain.length; i++) {
            const s0 = m.f - i * ZG; if (s0 < 0) break;
            const [bu, bv] = zpos(s0);
            if ((bu - sh.u) ** 2 + (bv - sh.v) ** 2 < (ZR * 2) ** 2) {
              const fr = zpos(s0 + ZG * .5), bk = zpos(s0 - ZG * .5), at = (fr[0] - sh.u) ** 2 + (fr[1] - sh.v) ** 2 < (bk[0] - sh.u) ** 2 + (bk[1] - sh.v) ** 2 ? i : i + 1;
              m.chain.splice(at, 0, sh.c); m.f += ZG; m.shots.splice(k, 1); sfx("wooden-block-place-click", .4); resolve(at); break;
            }
          }
          if (m.res) return;
        }
        if (m.f >= ZP.L) { m.res = MINI.zuma.finish(m, s, false, false); sfx("sad-low-horn-defeat", .6); dirty = true; return; }
        groan -= dt; if (groan <= 0) { groan = 3 + Math.random() * 3; sfx("zombie-low-raspy-groan", .3); }
        balls.forEach((b, i) => { const s0 = m.f - i * ZG; if (i >= m.chain.length || s0 < 0) { b.style = "display:none"; return; } const [x, y] = map(...zpos(s0)), wob = Math.sin(now * 8 + i) * .002; move(b, x - bw / 2, y - bh / 2 + wob, bw, bh, zBall(ZC[m.chain[i]]) + "z-index:20;pointer-events:none"); });
        shotB.forEach((b, i) => { const sh = m.shots[i]; if (!sh) { b.style = "display:none"; return; } const [x, y] = map(sh.u, sh.v); move(b, x - bw / 2, y - bh / 2, bw, bh, zBall(ZC[sh.c]) + "z-index:30;pointer-events:none;box-shadow:0 0 10px #fff8"); });
        const danger = Math.max(0, (m.f - (ZP.L - .5)) / .5);
        move(hole, hx - bw * 1.2, hy - bh * 1.2, bw * 2.4, bh * 2.4, `border-radius:50%;background:radial-gradient(circle,rgba(220,40,30,${.25 + .5 * danger * (.6 + .4 * Math.sin(now * 10))}),transparent 70%);z-index:5;pointer-events:none`);
        move(arrow, cx - bw * 1.5, cy - bh * 1.5, bw * 3, bh * 3, `display:flex;align-items:center;justify-content:flex-end;font:900 ${fs(1.6)} sans-serif;color:#ffd27a;z-index:31;pointer-events:none;transform:rotate(${m.ang}rad);text-shadow:0 2px 2px #000`);
        arrow.text = "➤";
        move(curB, cx - bw * .6, cy - bh * .6, bw * 1.2, bh * 1.2, zBall(ZC[m.cur]) + "z-index:32;pointer-events:none");
        move(nxtB, cx + bw * .7, cy + bh * .6, bw * .6, bh * .6, zBall(ZC[m.nxt]) + "z-index:32;pointer-events:none;opacity:.85");
        move(msgB, .1, Y0 + SH * .08, .8, .06, m.msgT > 0 ? `display:flex;align-items:center;justify-content:center;font:900 ${fs(1.6)} sans-serif;color:#ffd27a;text-shadow:0 3px 0 #7a3218,0 0 14px #ff8a30;z-index:45;pointer-events:none;opacity:${Math.min(1, m.msgT * 2)}` : "display:none");
        msgB.text = m.msg;
        info.text = `🧟 還剩 ${m.chain.length} 隻　${danger > 0 ? "⚠ 快到門口了！" : "點畫面往那邊射"}`;
        for (let i = fx.length - 1; i >= 0; i--) if (now > fx[i][1]) { destroy(fx[i][0]); fx.splice(i, 1); }
      };
    },
    finish(m, s, quit, win) {
      if (win) { sfx("victory-fanfare-short-brass", .8); haptic("heavy"); const t = miniGrant(s, [[2, 2], [8, 1]], 25, 0, 40); return { title: "院子守住了！", text: `鄰居們從窗口探出頭鼓掌。\n${t}` }; }
      const t = miniGrant(s, [[7, 1]], 0, 0, 40); return { title: "屍群擠到圍籬了", text: `大家合力把牠們推了回去。\n鄰居還是塞了一瓶水給你。\n${t}` };
    },
  },
  // ---- 整理櫃子：物資籃旁的櫃子，同一種放同一格。哪一個都能拿，但只有 CAB_STEPS 步（我的數字）----
  cab: {
    init(m) { const all = []; [6, 7, 8, 0].forEach((k) => { for (let j = 0; j < 3; j++) all.push(k); }); let ok = false; while (!ok) { shuffle(all); ok = ![0, 3, 6, 9].some((i) => all[i] === all[i + 1] && all[i] === all[i + 2]); } m.sh = [all.slice(0, 3), all.slice(3, 6), all.slice(6, 9), all.slice(9, 12), [], []]; m.sel = null; m.moves = 0; },
    draw(m, s) {
      miniFrame("整理物資櫃：同一種放同一格", ART.roomFurn);
      const left = CAB_STEPS - m.moves;
      el(.06, .14, .88, .045, `display:flex;align-items:center;justify-content:center;font:800 ${fs(.78)} sans-serif;color:${left <= 3 ? "#ffb08a" : "#fff3d6"};z-index:205;background:rgba(40,27,18,.75);border-radius:10px`, `點任何一個拿起來，再點一格放下・剩 ${left} 步`);
      el(.02, .2, .84, .52, "background:linear-gradient(#a0703e,#7a4e2a);border:4px solid #4a2f1c;border-radius:14px;z-index:10;box-shadow:0 10px 20px rgba(0,0,0,.5),inset 0 0 0 4px #b8854a");
      m.sh.forEach((q, i) => {
        const x = .04 + (i % 2) * .41, y = .215 + Math.floor(i / 2) * .168, w = .39, h = .155, full = q.length === 3 && q.every((v) => v === q[0]), here = m.sel && m.sel[0] === i, room = m.sel && !here && q.length < 3;
        const b = el(x, y, w, h, `z-index:12;border-radius:10px;background:linear-gradient(#3b2516,#5b3a22 70%,#8a5a32 70% 76%,#5b3a22 76%);border:3px solid ${full ? "#7bd06a" : here ? "#ffd27a" : room ? "#c9a46a" : "#2a1a10"};${here ? "box-shadow:0 0 16px #ffb340;" : full ? "box-shadow:0 0 12px #7bd06a;" : room ? "box-shadow:0 0 8px rgba(255,210,122,.5);" : ""}&:active{filter:brightness(1.15)}`, undefined, true);
        btns.push([b, () => MINI.cab.tap(m, s, i, -1)]);
        q.forEach((it, j) => {
          const iw = .115, lift = here && m.sel[1] === j, ix = x + .015 + j * .123, iy = y + h * .74 - iw * W / H;
          const c = el(ix, iy - .02, iw, iw * W / H + .03, "z-index:15;border-radius:8px;&:active{background:rgba(255,225,160,.2)}", undefined, true);
          btns.push([c, () => MINI.cab.tap(m, s, i, j)]);
          el(ix, iy, iw, iw * W / H, icoStyle(it) + `z-index:13;pointer-events:none;${lift ? "transform:translateY(-16px) scale(1.12);filter:drop-shadow(0 0 6px #ffd27a);" : "filter:drop-shadow(0 2px 2px rgba(0,0,0,.5));"}`);
        });
        if (full) el(x, y + .005, w, .035, `text-align:center;font:900 ${fs(.8)} sans-serif;color:#9ff08a;z-index:14;pointer-events:none;animation:tmg .3s both`, `✓ ${ITEMS[q[0]]}`);
        else if (!q.length) el(x, y + h * .35, w, .03, `text-align:center;font:700 ${fs(.62)} sans-serif;color:#c9a46a;z-index:14;pointer-events:none`, "空格");
      });
      el(.06, .74, .88, .04, `font:600 ${fs(.7)} sans-serif;color:#e9d6ae;text-align:center;z-index:205`, `罐頭、飲用水、繃帶、木材各三個・一格放三個・${CAB_STEPS} 步內整理好`);
      button(.3, .79, .4, .055, "🔀 重新打亂", () => { MINI.cab.init(m); sfx("rummaging-through-wooden-crate", .5); dirty = true; }, "main", 220, .8);
    },
    tap(m, s, i, j) {
      if (m.res) return;
      const q = m.sh[i];
      if (m.sel && m.sel[0] !== i) { // 拿著東西點別格：放進去
        const a = m.sh[m.sel[0]];
        if (q.length >= 3) { sfx("soft-error-buzz", .4); toast("這格滿了（一格放三個）"); return; }
        const it = a.splice(m.sel[1], 1)[0]; q.push(it); m.moves++; m.sel = null; sfx("cardboard-box-slide-place", .5);
        if (q.length === 3 && q.every((x) => x === it)) { sfx("magical-card-reveal-sparkle-chime", .5); haptic("soft"); }
        if (m.sh.every((r) => !r.length || (r.length === 3 && r.every((x) => x === r[0])))) m.res = MINI.cab.finish(m, s, false);
        else if (m.moves >= CAB_STEPS) { m.res = MINI.cab.finish(m, s, false); sfx("sad-low-horn-defeat", .5); }
      } else if (j >= 0) { m.sel = m.sel && m.sel[1] === j ? null : [i, j]; sfx("wooden-block-place-click", .4); }
      else if (m.sel) m.sel = null;else return toast("先拿起一件物品，再點要放的格子。");
      dirty = true;
    },
    finish(m, s, quit) {
      if (quit) return { title: "先整理到這裡", text: "櫃子還有點亂，明天再來。" };
      const done = m.sh.filter((r) => r.length === 3 && r.every((x) => x === r[0])).length;
      if (done < 4) { const t = miniGrant(s, done ? [[8, 1]] : [], 0, 0, 20); return { title: "步數用完了", text: `整理好 ${done} / 4 種。\n${done ? "櫃角找到一捲繃帶。" : "明天再挑戰。"}\n${t}` }; }
      const f = [[9, 1], [12, 1], [10, 1], [8, 2]][Math.floor(Math.random() * 4)]; sfx("victory-fanfare-short-brass", .6);
      const bonus = CAB_STEPS - m.moves >= 4 ? 10 : 0;
      const t = miniGrant(s, [f], bonus, 5, 20); return { title: "櫃子整齊了！", text: `${m.moves} 步整理完${bonus ? "，又快又省！" : ""}，櫃子底下翻出了${ITEMS[f[0]]}。\n${t}` };
    },
  },
};
