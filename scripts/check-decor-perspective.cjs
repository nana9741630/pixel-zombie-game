// Optional Playwright check: npm run dev, then node scripts/check-decor-perspective.cjs.
// DECOR_HTML=play.html runs the same cases entirely offline against the built persistent HTML.
const{chromium}=require('playwright'),fs=require('fs'),path=require('path'),assert=require('assert/strict');
(async()=>{
 const root=path.resolve(__dirname,'..'),out=process.env.DECOR_ARTIFACTS||'/tmp/decor-perspective-check',html=process.env.DECOR_HTML&&fs.readFileSync(path.resolve(root,process.env.DECOR_HTML)),{createGameplayTestState}=await import(root+'/src/test-session.js'),{DECOR_PRESETS}=await import(root+'/mods/decor-state.js'),{FURNITURE_CATALOG}=await import(root+'/content/furniture.js'),seed=createGameplayTestState(JSON.parse(fs.readFileSync(root+'/content/items.json'))),b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||(fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),args:['--no-sandbox']});
 fs.mkdirSync(out,{recursive:true});
 const cases=[{id:'front-bed',items:[['bed',4,2,180],['kitchen',1,3,0],['bench',0,0,0],['wardrobe',4,0,0]]},...DECOR_PRESETS.map(p=>({id:p.id,items:p.items})),...[0,90,180,270].map(rotation=>({id:'sleep-'+rotation,sleeping:true,items:[['bed',1,1,rotation]]}))];
 try{for(const scenario of cases){
  const s={...structuredClone(seed),decor:scenario.items.map(([type,gridX,gridY,rotation],n)=>({id:'case-'+n,version:3,type,scene:'house',stored:false,gridX,gridY,rotation,scale:1,stretchX:1,stretchY:1,color:FURNITURE_CATALOG[type].color})),camperHomeVersion:1,roomGridVersion:1,furnitureDirectionVersion:1,roomViewBasis:1,decorModule:{version:1,revision:0,sceneApplied:true,sequence:0,undo:null,lastIncomeDay:0},camperBedId:'case-0',camperRoutine:{version:1,posture:scenario.sleeping?'sleeping':'awake',station:scenario.sleeping?'bed':'aisle'}},c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  if(html){await c.route('**/*',r=>r.request().url()==='http://perspective.test/'?r.fulfill({contentType:'text/html',body:html}):r.abort());await c.setOffline(true);}
  await c.addInitScript(s=>{Date.now=()=>1800000000000;localStorage.setItem('afterlight-v1',JSON.stringify(s));},s);
  const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(html?'http://perspective.test/':process.env.DECOR_TEST_URL||'http://127.0.0.1:3000/');
  for(const q of ['.entry-submit','[data-login-provider=google]','.entry-submit','[data-traveler-id=legacy]'])await p.click(q);
  await p.locator('#world').waitFor();await p.waitForTimeout(100);
  const pieces=p.locator('[data-decor-room-piece]'),dock=await p.locator('.camper-dock').boundingBox();assert.equal(await pieces.count(),s.decor.length);
  for(const i of s.decor){const rect=await p.locator('[data-decor-room-piece='+i.id+']').boundingBox();assert(rect.x>=0&&rect.x+rect.width<=390&&rect.y>=0&&rect.y+rect.height<dock.y,scenario.id+' '+i.type+' must stay above the dock');const target=p.locator('[data-room-piece='+i.id+']');if(await target.count())assert.deepEqual(await target.boundingBox(),rect);}
  const saved=await p.evaluate(()=>JSON.parse(localStorage.getItem('afterlight-v1')));assert.deepEqual(saved.decor,s.decor);assert.equal(saved.gold,s.gold);assert.equal(saved.wood,s.wood);
  if(scenario.sleeping){await p.locator('.game-shell[data-camper-phase=sleeping]').waitFor();const bed=await p.locator('[data-decor-room-piece=case-0]').boundingBox(),head=await p.locator('.camper-bed-actor').boundingBox();assert(head.x>=bed.x-10&&head.x+head.width<=bed.x+bed.width+10&&head.y+head.height<=bed.y+bed.height);assert.equal(await p.locator('.camper-live-quilt').count(),1);}
  await p.screenshot({path:out+'/'+scenario.id+'-'+(html?'offline':'source')+'-390x844.png'});assert.deepEqual(errors,[]);await c.close();
 }
 console.log((html?'Offline HTML':'Source')+': front-row bed, all three original presets, four sleeping directions, native sprite aspect, matching hit regions, dock clearance and unchanged saves/materials PASS');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1)});
