// Palette toolbar gesture regression check for touch and mouse. Touch events are delivered through Chromium's
// input pipeline, not dispatchEvent, so browser scrolling is exercised too.
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=fileURLToPath(new URL('../',import.meta.url));
const artifacts=process.env.HOLD_ARTIFACTS||'/tmp/palette-hold-colors';await mkdir(artifacts,{recursive:true});
const server=createServer(async(req,res)=>{try{const file=new URL(req.url,'http://local').pathname.slice(1)||'index.html';const data=await readFile(path.join(root,'dist',file));res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':file.endsWith('.html')?'text/html':'application/octet-stream');res.end(data);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${server.address().port}`;
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
const results=[];
try{for(const config of [{width:1280,height:900,touch:false},{width:390,height:844,touch:true}]){
 const context=await browser.newContext({viewport:{width:config.width,height:config.height},isMobile:config.touch,hasTouch:config.touch,serviceWorkers:'block'});
 await context.addInitScript(()=>localStorage.setItem('colorGridOpeningChoice','false'));
 const page=await context.newPage(),errors=[];page.on('pageerror',error=>errors.push(error.message));
 let source=await readFile(path.join(root,'dist/js/app.js'),'utf8');
 source=source.replace('      initializeApp();',`window.holdTest={
  duration:C.LONG_PRESS_SHOW_MS,
  state:()=>({index:activePaletteIndex,nextGroup:getNextPaletteGroupIndex(activePaletteIndex),
   group:C.PALETTE_GROUPS.find(group=>group.indexes.includes(activePaletteIndex)).indexes,
   palette:[...palette()],sort:currentSortMethod,color:selectedColorIndex,brushColor:selectedColor,
   size:n,simulation:isSimModeActive,playing:isLifePlaying,separator:separatorPx,
   anchor:luminanceAnchorPreference.enabled(),darkest:firstLuminanceIndex(palette(),C.PALETTES[activePaletteIndex].originalColors),
   board:boardState.map(t=>t.k),log:artRecipeLog.join('~'),history:history.length,animating:isAnimating}),
  selectFirst:()=>switchToPalette(C.PALETTE_GROUPS.find(group=>group.indexes.includes(activePaletteIndex)).indexes[0]),
  setUp:anchor=>{
   applySortMethod('reversed');_performResize(35);simulationInitSettings={...simulationInitSettings,boardSize:35};
   luminanceAnchorPreference.set(anchor!=='off');
   if(anchor==='mixed'){
    contourActionRules={...contourActionRules,lineColor:'darkest'};
    luminanceAnchorPreference.sync();
   }
  },
  play:()=>{if(n!==35)_performResize(35);if(armedSimulation!=='nudgeBrighter')armSimulation('nudgeBrighter');togglePlayPauseLife();},
  pause:pauseLife,
  initSnapshot:()=>JSON.parse(artRecipeLog.find(line=>line.includes(' INIT_STATE -> ')).split(' INIT_STATE -> ')[1])
 };initializeApp().then(()=>holdTest.ready=true);`);
 for(const ms of [5000,1500,2000])source=source.replace('await new Promise(r => setTimeout(r, '+ms+'));','');
 await page.route(base+'/js/app.js',r=>r.fulfill({contentType:'text/javascript',body:source}));await page.goto(base);await page.waitForFunction(()=>window.holdTest?.ready);await page.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));
 const button=page.locator('#btnPalette'),state=()=>page.evaluate(()=>holdTest.state());
 const center=async(target=button)=>{const r=await target.boundingBox();return{x:r.x+r.width/2,y:r.y+r.height/2};};
 const cdp=config.touch?await context.newCDPSession(page):null;
 const down=async point=>{if(cdp)await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});else{await page.mouse.move(point.x,point.y);await page.mouse.down();}};
 const up=async()=>{if(cdp)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});else await page.mouse.up();};
 const duration=await page.evaluate(()=>holdTest.duration),before=await state();
 await down(await center());await page.waitForTimeout(duration+150);
 assert.equal((await state()).index,before.nextGroup,'holding Palette advances to the next palette group');
 const held=await state();
 await up();await page.waitForTimeout(150);
 assert.deepEqual(await state(),held,'releasing the hold does not also tap');
 assert(!(await page.locator('#paletteModal').isVisible()));
 if(config.touch){const point=await center();await page.touchscreen.tap(point.x,point.y);}else await button.click();
 assert.notEqual((await state()).index,held.index,'ordinary tap still cycles palettes');
 if(!config.touch){
  await page.evaluate(()=>holdTest.selectFirst());
  const first=await state();
  await button.click({button:'right'});
  const previous=await state();
  assert.equal(previous.index,first.group.at(-1),'right-click wraps to the previous palette in the same group');
  assert.equal(previous.history,first.history+1,'right-click is one undoable action');
  assert.equal(previous.log.split('Palette Change').length,first.log.split('Palette Change').length+1,'right-click records one palette change');
  await page.locator('#btnUndo').click();
  assert.equal((await state()).index,first.index);
  await page.locator('#btnRedo').click();
  assert.equal((await state()).index,previous.index);
  await button.click();
  assert.equal((await state()).index,first.index,'left click wraps forward again');
 }


 async function swipe(dy){
  const point=await center();await down(point);
  if(cdp){for(let i=1;i<=8;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:point.x,y:point.y+dy*i/8}]});}
  else await page.mouse.move(point.x,point.y+dy,{steps:8});
  await up();
 }
 async function holdBrush(){
  await down(await center(page.locator('#btnColorPicker')));
  await page.waitForTimeout(duration+80);
  await up();
  return (await state()).color;
 }
 await page.evaluate(()=>holdTest.setUp('on'));
 const original=await state();
 assert(original.anchor);
 assert.notEqual(original.darkest,0,'the test palette distinguishes Luminance from Reverse');
 const heldColor=await holdBrush();
 assert.equal(heldColor,original.darkest);
 const beforeCatalogue=await state();
 const catalogue=page.locator('#paletteModal');
 await swipe(-50);
 assert(await catalogue.isVisible(),'an upward swipe opens the palette catalogue');
 assert(!(await page.locator('#colorPickerModal').isVisible()));
 assert.deepEqual(await state(),beforeCatalogue,'opening the catalogue leaves the board and recipe intact');
 await page.locator('#btnPaletteModalClose').click();
 await catalogue.waitFor({state:'hidden'});
 await swipe(50);
 await page.waitForFunction(()=>{const state=holdTest.state();return state.simulation && state.size===249 && !state.animating;});
 const evolved=await state();
 assert(!evolved.playing,'the gesture prepares the board without starting playback');
 assert.equal(evolved.index,original.index);
 assert.equal(evolved.sort,'reversed');
 assert.equal(evolved.color,heldColor);
 assert.equal(evolved.brushColor,original.palette[heldColor]);
 assert.equal(evolved.separator,0);
 assert.equal(evolved.board.length,249*249);
 assert(evolved.board.every(color=>color>=0 && color<original.palette.length));
 assert(new Set(evolved.board).size>1,'the new board is randomized');
 assert.equal(evolved.history,original.history+1);
 assert(!(await catalogue.isVisible()));
 const snapshot=await page.evaluate(()=>holdTest.initSnapshot());
 assert.equal(snapshot.n,249);
 assert.equal(snapshot.pal,original.index);
 assert.equal(snapshot.sort,original.sort);
 assert.deepEqual(snapshot.board.split(',').flatMap(run=>{
  const [count,color]=run.split('x').map(Number);
  return Array(count).fill(color);
 }),evolved.board,'the logger records the actual randomized board');
 await page.locator('#btnUndo').click();
 assert.deepEqual((await state()).board,original.board);
 await page.locator('#btnRedo').click();
 assert.deepEqual((await state()).board,evolved.board);
 for(const anchor of ['off','mixed']){
  await page.evaluate(anchor=>holdTest.setUp(anchor),anchor);
  assert.equal((await state()).anchor,false);
  assert.equal(await holdBrush(),0);
  await swipe(50);
  await page.waitForFunction(()=>{const state=holdTest.state();return state.size===249 && !state.animating;});
  const initialized=await state();
  assert.equal(initialized.color,0);
  assert.equal(initialized.brushColor,initialized.palette[0]);
 }
 await page.evaluate(()=>holdTest.play());
 await swipe(50);
 await page.waitForTimeout(400);
 const playing=await state();
 assert(playing.playing);
 assert.equal(playing.size,35,'a downward swipe does not reset a running simulation');
 await page.evaluate(()=>holdTest.pause());
 await swipe(50);
 assert((await state()).animating);
 await page.evaluate(()=>holdTest.play());
 await page.waitForFunction(()=>!holdTest.state().animating);
 assert((await state()).playing);
 assert.equal((await state()).size,35,'play starting during the fade prevents initialization');
 assert.deepEqual(errors,[]);results.push({...config,passed:true});console.log('PASS',JSON.stringify(config));await context.close();
}await writeFile(path.join(artifacts,'results.json'),JSON.stringify(results,null,2));}finally{await browser.close();await new Promise(r=>server.close(r));}
