import {targetScreenRect} from './depth-world.js';
export const ART_SCENES={home:'停靠營地',farm:'農田',house:'房車內',street:'集會地'};
export const ART_PORTRAITS={linmu:'預設園丁',traveler:'旅人'};
export const ART_HOTSPOTS={
 home:[['page-house','小屋',168,198,250,158],['page-farm','菜園',447,292,170,124],['page-street','門口',278,497,100,84],['action-cook','營火',351,413,73,84]],
 farm:[...[0,1,2,3].map(i=>[`plot-${i}`,`菜圃 ${i+1}`,142+i%2*246,206+Math.floor(i/2)*155,190,118]),['page-home','農田入口',300,565,100,50]],
 house:[['page-wardrobe','衣櫥',480,163,144,195],['action-rest','床鋪',87,156,164,195],['action-cook','爐火',443,408,166,105],['page-home','房門',300,545,105,50]],
 street:[['page-shop','服裝店',396,172,254,172],['page-explore','出發探索',490,485,144,90],['page-home','回家',56,494,118,85]]
};
for(const [scene,entries] of Object.entries(ART_HOTSPOTS))for(const entry of entries){const rect=targetScreenRect(scene,entry[0]);if(rect)entry.splice(2,4,rect.x*7.2,rect.y*6.4,rect.w*7.2,rect.h*6.4);}
export const DEFAULT_ART={version:1,entry:{title:'暮光小鎮',subtitle:'AFTERLIGHT HAVEN',tagline:'世界還在逃亡，我們先把日子過成家。',interval:6500,slides:[]},dockIcons:{people:'',decor:'',story:'',life:'',tasks:''},ui:{textSize:14,hudOpacity:.28,menuOpacity:.1,panelOpacity:.5,hintOpacity:.8,menuStyle:'text',hintStyle:'marker',cornerRadius:16,sceneFit:'stretch',actorScale:1},colors:{accent:'#d8c295',background:'#2d4031',text:'#eee8d4'},font:'serif',rendering:'pixelated',scenes:{home:'',farm:'',house:'',street:''},portraits:{linmu:'',traveler:''},hotspots:{home:{},farm:{},house:{},street:{}}};
function artImage(value){
 if(typeof value!=='string')throw new Error('圖片資料格式不正確。');if(!value)return value;
 const match=value.match(/^data:image\/(png|jpeg|webp);base64,([A-Za-z\d+/]+={0,2})$/);
 if(!match||match[2].length%4!==0)throw new Error('只支援 PNG、JPEG、WebP 圖片。');
 if(match[2].length*3/4>2*1024*1024)throw new Error('每張圖片不可超過 2 MB。');const bytes=atob(match[2].slice(0,80));
 if(!(match[1]==='png'&&bytes.startsWith('\x89PNG\r\n\x1a\n')||match[1]==='jpeg'&&bytes.startsWith('\xff\xd8\xff')||match[1]==='webp'&&bytes.startsWith('RIFF')&&bytes.slice(8,12)==='WEBP'))throw new Error('圖片內容與格式不符。');return value;
}
export function validateArt(input){
 if(!input||input.version!==1)throw new Error('美術設定版本不正確。');
 const result=structuredClone(DEFAULT_ART);if(input.ui!==undefined&&(!input.ui||typeof input.ui!=='object'||Array.isArray(input.ui)))throw new Error('介面設定格式不正確。');
 if(input.entry!==undefined){
  const entry=input.entry;if(!entry||typeof entry!=='object'||Array.isArray(entry))throw new Error('登入畫面格式不正確。');
  for(const [key,max,required]of [['title',32,true],['subtitle',60,false],['tagline',100,false]]){const value=entry[key]??result.entry[key];if(typeof value!=='string'||value.length>max||required&&!value.trim())throw new Error('登入畫面文字長度不正確。');result.entry[key]=value.trim();}
  const interval=entry.interval??result.entry.interval;if(!Number.isInteger(interval)||interval<4000||interval>15000)throw new Error('輪播間隔請設為 4～15 秒。');result.entry.interval=interval;
  const slides=entry.slides??[];if(!Array.isArray(slides)||slides.length>6)throw new Error('登入 CG 最多六張。');
  result.entry.slides=slides.map(slide=>{if(!slide||typeof slide!=='object'||Array.isArray(slide))throw new Error('CG 圖片格式不正確。');const next={};for(const [key,max]of [['title',24],['caption',80]]){if(typeof slide[key]!=='string'||slide[key].length>max)throw new Error('CG 圖說長度不正確。');next[key]=slide[key].trim();}next.image=artImage(slide.image);if(!next.image)throw new Error('請選擇 CG 圖片。');for(const key of ['focusX','focusY']){const n=slide[key]??50;if(typeof n!=='number'||!Number.isFinite(n)||n<0||n>100)throw new Error('CG 焦點必須為 0～100%。');next[key]=n;}return next;});
 }
 for(const key of Object.keys(result.colors)){const value=input.colors?.[key]??result.colors[key];if(typeof value!=='string'||!/^#[a-f\d]{6}$/i.test(value))throw new Error('配色必須為六位色碼。');result.colors[key]=value;}
 for(const [key,allowed] of [['font',['serif','sans']],['rendering',['pixelated','smooth']]]){const value=input[key]??result[key];if(!allowed.includes(value))throw new Error('不支援的美術顯示選項。');result[key]=value;}
 for(const [key,min,max] of [['textSize',12,20],['hudOpacity',0,.9],['menuOpacity',0,.8],['panelOpacity',0,.95],['hintOpacity',.25,1],['cornerRadius',0,32],['actorScale',.75,1.4]]){const value=input.ui?.[key]??result.ui[key];if(typeof value!=='number'||!Number.isFinite(value)||value<min||value>max)throw new Error('介面設定 '+key+' 超出可用範圍。');result.ui[key]=value;}
 for(const [key,allowed] of [['menuStyle',['text','soft','round']],['hintStyle',['marker','label','icon']],['sceneFit',['stretch','cover']]]){const value=input.ui?.[key]??result.ui[key];if(!allowed.includes(value))throw new Error('不支援的介面樣式。');result.ui[key]=value;}
 for(const group of ['scenes','portraits'])for(const key of Object.keys(result[group])){
  result[group][key]=artImage(input[group]?.[key]??'');
 }
 if(input.dockIcons!==undefined&&(!input.dockIcons||typeof input.dockIcons!=='object'||Array.isArray(input.dockIcons)))throw new Error('下排 LOGO 設定格式不正確。');for(const key of Object.keys(result.dockIcons))result.dockIcons[key]=artImage(input.dockIcons?.[key]??'');
 for(const [scene,entries] of Object.entries(ART_HOTSPOTS))for(const [key] of entries){const point=input.hotspots?.[scene]?.[key];if(!point)continue;const next={};for(const field of ['x','y','w','h']){const n=point[field];if(typeof n!=='number'||!Number.isFinite(n)||n<0||n>100||(['w','h'].includes(field)&&n<1))throw new Error('互動範圍必須為 0～100%，寬高至少 1%。');next[field]=n;}if(next.x+next.w>100.01||next.y+next.h>100.01)throw new Error('互動範圍超出圖片邊界。');result.hotspots[scene][key]=next;}
 return result;
}
export function artHotspot(config,scene,key){const custom=config.hotspots?.[scene]?.[key];if(custom)return custom;const live=targetScreenRect(scene,key);if(live)return live;const entry=ART_HOTSPOTS[scene]?.find(item=>item[0]===key);return entry?{x:entry[2]/720*100,y:entry[3]/640*100,w:entry[4]/720*100,h:entry[5]/640*100}:null;}

export function applyArtInterface(element,ui){const settings={...DEFAULT_ART.ui,...ui};for(const [key,value] of Object.entries(settings)){const css={textSize:'--ui-text-size',hudOpacity:'--ui-hud-alpha',menuOpacity:'--ui-menu-alpha',panelOpacity:'--ui-panel-alpha',hintOpacity:'--ui-hint-opacity',cornerRadius:'--ui-radius'}[key];if(css)element.style.setProperty(css,String(value)+(['textSize','cornerRadius'].includes(key)?'px':''));}element.dataset.menuStyle=settings.menuStyle;element.dataset.hintStyle=settings.hintStyle;element.dataset.sceneFit=settings.sceneFit;}
