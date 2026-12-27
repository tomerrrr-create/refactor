// Verify the color picker's shared navigation and live controls.
// Runtime hooks are injected into responses; production assets have no test hooks.
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=fileURLToPath(new URL('../',import.meta.url));
const artifacts=process.env.PICKER_NAV_ARTIFACTS||'/tmp/picker-navigation-check';await mkdir(artifacts,{recursive:true});
const server=createServer(async(req,res)=>{try{const file=new URL(req.url,'http://local').pathname.slice(1)||'index.html';const data=await readFile(path.join(root,'dist',file));res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':file.endsWith('.html')?'text/html':'application/octet-stream');res.end(data);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${server.address().port}`;
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});


try {
 const results=[];
 for(const config of [{width:1280,height:900,lang:'en'},{width:390,height:844,lang:'he'},{width:320,height:568,lang:'ru'},{width:844,height:390,lang:'nl'}]){
 const mobile=config.width<600;
 const context=await browser.newContext({viewport:{width:config.width,height:config.height},isMobile:mobile,hasTouch:mobile,serviceWorkers:'block'});
 await context.addInitScript(lang=>{localStorage.setItem('userLanguage',lang);localStorage.setItem('colorGridCompactColorPicker','false');},config.lang);
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 let source=await readFile(path.join(root,'dist/js/app.js'),'utf8');
 source=source.replace('      initializeApp();',`window.pickerNavTest={
 open:()=>modals.openColorPickerModal(),
 setup:()=>{pauseLife();resetArmedState();activePaletteIndex=C.PALETTES.findIndex(p=>p.originalName==='Journey');n=9;initializeBoardAndCanvas(true);boardState.forEach((t,i)=>{t.k=t.v=i%palette().length;t.isGold=false;});sortCycleMethods=['luminance','temperature','hue'];selectSortMethod('luminance');symmetryMode='off';updateSymmetryUI();updatePaletteHeader();},
 state:()=>({sort:currentSortMethod,symmetry:symmetryMode,palette:activePaletteIndex,colors:boardState.map(t=>palette()[t.k]),gen:currentGenerationCount,playing:isLifePlaying,logs:[...artRecipeLog],shape:brushShape,size:brushSize}),
 sim:()=>{isSimModeActive=true;dom.controlsContainer.classList.add('sim-mode-active');armSimulation('gameOfLife');updateSimulationUtilityControl();},
 play:()=>togglePlayPauseLife(),pause:pauseLife,
 count:size=>{activePaletteIndex=C.PALETTES.findIndex(p=>p.colors.length===size);updatePaletteHeader();modals.openColorPickerModal();},
 undo:()=>undo(),group:()=>C.PALETTE_GROUPS.find(group=>group.indexes.includes(activePaletteIndex)).indexes, paletteColors:()=>[...palette()],
 page:()=>colorPickerPage,pages:size=>{activePaletteIndex=C.PALETTES.findIndex(p=>size==='large'?p.colors.length>80:p.originalName==='Journey');updatePaletteHeader();modals.openColorPickerModal();},mainUtility:swapSimulationUtilityControl,mainSymmetry:cycleSymmetryMode
 };initializeApp().then(()=>pickerNavTest.ready=true);`);
 await page.route(base+'/js/app.js',r=>r.fulfill({contentType:'text/javascript',body:source}));await page.goto(base);await page.waitForFunction(()=>window.pickerNavTest?.ready);await page.waitForTimeout(500);
 await page.evaluate(()=>{pickerNavTest.setup();pickerNavTest.open();});await page.waitForTimeout(450);

 for(const count of [23,64,264]){
  await page.evaluate(n=>pickerNavTest.count(n),count);
  const number=page.locator('.rainbow-palette-count');
  assert.equal(await number.textContent(),String(count));
  const geometry=await number.evaluate(e=>{const tile=e.parentElement.getBoundingClientRect(),r=e.getBoundingClientRect(),modal=document.getElementById('colorPickerModal').getBoundingClientRect();return {left:r.left,right:r.right,tileLeft:tile.left,top:r.top,bottom:r.bottom,tileTop:tile.top,tileBottom:tile.bottom,modalLeft:modal.left,digits:[...e.children].map(d=>d.getBoundingClientRect().top),label:e.parentElement.getAttribute('aria-label')};});
  assert(geometry.right<=geometry.tileLeft&&geometry.left>=geometry.modalLeft,'count sits left of rainbow inside modal');
  assert(geometry.top>=geometry.tileTop&&geometry.bottom<=geometry.tileBottom,'count fits tile height');
  assert(geometry.digits.every((y,i,a)=>i===0||y>a[i-1]),'digits run top to bottom');assert(geometry.label.includes(String(count)));
 }
 await page.evaluate(()=>{pickerNavTest.setup();pickerNavTest.open();});
 const state=()=>page.evaluate(()=>pickerNavTest.state());
 const sort=page.locator('#btnColorPickerSort'),sym=page.locator('#btnColorPickerSymmetry'),pal=page.locator('#btnColorPickerPalette');
 const boxes=await Promise.all([sort,pal,sym].map(b=>b.boundingBox()));assert(boxes[0].x<boxes[1].x&&boxes[1].x<boxes[2].x,'physical left sort / center palette / right symmetry in every language');assert(boxes.every(b=>b.width>=44&&b.height>=44));
 assert.equal(await page.locator('.brush-picker-navigation').evaluate(e=>e.scrollWidth<=e.clientWidth),true);
 assert(!(await page.locator('#btnColorPageNext').isVisible()));assert(!(await page.locator('#btnColorPagePrevious').isVisible()));
 const paletteBack=page.locator('#btnBrushPalettePrevious'),paletteForward=page.locator('#btnBrushPaletteNext');
 const closeTop=page.locator('#btnColorPickerCloseTop');
 const headerBoxes=await Promise.all([paletteBack,sort,pal,sym,paletteForward].map(button=>button.boundingBox()));
 assert(headerBoxes.slice(0,-1).every((box,i)=>box.x+box.width<=headerBoxes[i+1].x+.5),'arrows sit outside the centered header controls');
 const panelBounds=await page.locator('.brush-picker-panel').boundingBox();
 const closeBounds=await closeTop.boundingBox();
 assert(Math.abs(boxes[1].x+boxes[1].width/2-panelBounds.x-panelBounds.width/2)<1,'palette heading stays centered');
 assert(closeBounds.y<panelBounds.y&&closeBounds.x+closeBounds.width>panelBounds.x+panelBounds.width,'Close straddles the upper-right corner');
 assert(closeBounds.y>=0&&closeBounds.x+closeBounds.width<=config.width,'Close stays on screen');
 assert(closeBounds.y+closeBounds.height<=headerBoxes.at(-1).y,'Close does not overlap the right arrow');
 await (mobile?closeTop.tap():closeTop.click());
 await page.locator('#colorPickerModal').waitFor({state:'hidden'});
 await page.evaluate(()=>pickerNavTest.open());
 await page.locator('#colorPickerModal').waitFor({state:'visible'});
 const initialPalette=await state();
 const group=await page.evaluate(()=>pickerNavTest.group());
 const groupIndex=group.indexOf(initialPalette.palette);
 const headerTap=button=>mobile?button.tap():button.click();
 await headerTap(paletteBack);
 assert.equal((await state()).palette,group[(groupIndex-1+group.length)%group.length]);
 assert(await page.locator('#colorPickerModal').isVisible());
 assert.equal(await page.evaluate(()=>pickerNavTest.page()),0);
 assert.deepEqual(await page.locator('#colorPickerSwatches button[data-color]').evaluateAll(es=>es.map(e=>e.dataset.color)),
  (await page.evaluate(()=>pickerNavTest.paletteColors())).slice(0,24));
 await paletteForward.focus();await page.keyboard.press('Enter');
 assert.equal((await state()).palette,initialPalette.palette);
 assert.equal((await state()).logs.slice(initialPalette.logs.length).filter(line=>line.includes(' Palette Change -> ')).length,2);
 await page.evaluate(()=>{pickerNavTest.undo();pickerNavTest.undo();pickerNavTest.open();});
 assert.deepEqual((await state()).colors,initialPalette.colors,'Undo restores the artwork after palette browsing');
 const shortHeight=await page.locator('.brush-picker-panel').evaluate(e=>e.getBoundingClientRect().height);
 await page.evaluate(()=>pickerNavTest.pages('large'));await page.waitForTimeout(200);
 const previous=page.locator('#btnColorPagePrevious'),next=page.locator('#btnColorPageNext');assert(await previous.isVisible());assert(await next.isVisible());
 assert(Math.abs(await page.locator('.brush-picker-panel').evaluate(e=>e.getBoundingClientRect().height)-shortHeight)<2,'arrows do not add a row or change dialog height');
 const pagingBefore=await state();await previous.click();assert(await page.evaluate(()=>pickerNavTest.page())>0,'previous wraps to last page');await next.click();assert.equal(await page.evaluate(()=>pickerNavTest.page()),0);await next.click();assert.equal(await page.evaluate(()=>pickerNavTest.page()),1);await previous.click();assert.equal(await page.evaluate(()=>pickerNavTest.page()),0);
 assert.deepEqual(await state(),pagingBefore,'paging does not paint, change the brush, or log an action');
 const arrowBox=await next.boundingBox(),gridBox=await page.locator('#colorPickerSwatches').boundingBox();assert(Math.abs(arrowBox.y+arrowBox.height/2-gridBox.y-gridBox.height/2)<1,'arrows centered beside colors');
 await page.screenshot({path:path.join(artifacts,config.lang+'-arrows.png')});
 await page.evaluate(()=>pickerNavTest.pages('small'));assert(!(await next.isVisible()));
 const before=await state(),swatches=()=>page.locator('#colorPickerSwatches .color-swatch').evaluateAll(items=>items.map(e=>e.querySelector('.color-swatch-inner')?.style.backgroundColor || ''));
 const originalSwatches=await swatches();
 for(const method of ['temperature','hue','luminance']){await sort.click();assert.equal((await state()).sort,method);assert.deepEqual((await state()).colors,before.colors,'sorting keeps existing painted colors');}
 await sort.click();assert.notDeepEqual(await swatches(),originalSwatches,'color picker rerenders in the chosen order');
 assert.equal(await sort.innerHTML(),(await page.locator('#btnCycleSort').innerHTML()).replace(/ id="[^"]*"/g,''));
 await sym.click();assert.equal((await state()).symmetry,'vertical');await sym.click();assert.equal((await state()).symmetry,'horizontal');
 assert.equal(await sym.innerHTML(),await page.locator('#btnSymmetry').innerHTML());
 await page.evaluate(()=>pickerNavTest.mainSymmetry());await page.waitForTimeout(20);assert.equal(await sym.innerHTML(),await page.locator('#btnSymmetry').innerHTML(),'main control updates the modal');
 async function drag(button,dy){const r=await button.boundingBox(),x=r.x+r.width/2,y=r.y+r.height/2;await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x,y+dy,{steps:5});await page.mouse.up();await page.waitForTimeout(100);}
 await drag(sym,-35);assert.equal((await state()).symmetry,'off');
 await drag(sort,-35);assert(await page.locator('#sortCycleDialog').isVisible());await page.locator('#btnCancelSortCycle').click();
 await page.evaluate(()=>pickerNavTest.sim());const beforeDown=await sym.innerHTML();await drag(sym,35);assert.equal(await sym.innerHTML(),beforeDown,'down on mirrored Symmetry no longer swaps controls');await page.evaluate(()=>pickerNavTest.mainUtility());await page.waitForTimeout(30);assert.equal(await sym.getAttribute('data-relative-gap'),await page.locator('#btnGap').getAttribute('data-relative-gap'));
 assert.equal(await page.locator('#btnGap svg path').getAttribute('d'),'M8 3v18M16 3v18M3 8h18M3 16h18');assert.equal(await sym.locator('svg path').getAttribute('d'),await page.locator('#btnGap svg path').getAttribute('d'),'picker mirrors the original separator hash');
 assert.equal(await sym.locator('.picker-gap-value').count(),1);await sym.click();await drag(sym,-35);assert(await page.locator('#separatorCycleDialog').isVisible());await page.locator('#btnCancelSeparatorCycle').click();await drag(sym,35);assert.equal(await sym.locator('[data-symmetry-icon]').count(),1);
 if(process.env.PICKER_SEPARATOR_ONLY){assert.deepEqual(errors,[]);console.log(JSON.stringify({config,separatorsPassed:true}));await context.close();continue;}
 await page.evaluate(()=>pickerNavTest.play());await page.waitForTimeout(200);assert((await state()).playing);const gen=(await state()).gen;await sort.click();assert((await state()).playing);await page.waitForTimeout(200);assert((await state()).gen>gen,'sorting during simulation does not stop it');await page.evaluate(()=>pickerNavTest.pause());
 const snapshot=await state();await page.screenshot({path:path.join(artifacts,config.lang+'.png')});
 await pal.click();await page.waitForTimeout(450);assert(await page.locator('#paletteModal').isVisible());assert(!(await page.locator('#colorPickerModal').isVisible()),'palette navigation closes the color picker');
 const inks=await page.locator('#paletteModal .palette-group-tab').evaluateAll(es=>es.map(e=>({active:e.getAttribute('aria-selected')==='true',color:getComputedStyle(e.querySelector('.palette-group-symbol')).color})));
 assert(inks.every(e=>e.color===(e.active?'rgb(241, 216, 134)':'rgb(104, 109, 101)')),'active gold stays unchanged and inactive categories are darker');
 const footer=page.locator('#palette-current-summary');assert.equal(await footer.evaluate(e=>e.tagName),'DIV');assert.equal(await footer.locator('.palette-current-label').count(),0);
 const footerBefore=await state();assert(await page.locator('#palette-apply').isDisabled());
 await page.locator('#palette-current-preview').focus();await page.keyboard.press('Space');await page.waitForTimeout(450);assert(await page.locator('#colorPickerModal').isVisible(),'header keyboard activation opens colors');assert.deepEqual(await state(),footerBefore,'navigation never applies a draft');await pal.click();await page.waitForTimeout(450);
 await page.screenshot({path:path.join(artifacts,config.lang+'-palette-footer.png')});
 const choices=page.locator('#paletteModalGrid [data-palette-index]');
 // Choose another visible palette using the actual picker cards.
 const cards=page.locator('#paletteModalGrid .palette-choice');
 if(await cards.count()>1){const next=page.locator('#paletteModalGrid .palette-choice:not(.is-current)').first();await next.click();await page.locator('#palette-apply').click();await page.waitForTimeout(450);assert(!(await page.locator('#paletteModal').isVisible()));}
 else{await page.locator('#btnPaletteModalClose').click();}
 await page.evaluate(()=>pickerNavTest.open());await page.waitForTimeout(300);assert(await pal.getAttribute('aria-label'));assert.equal((await state()).size,snapshot.size);assert.equal((await state()).shape,snapshot.shape);
 assert.equal(await page.locator('#colorPickerModal [id="sortIconGroup"]').count(),0,'mirrored SVG has no duplicate IDs');assert.deepEqual(errors,[]);
 results.push({config,passed:true});console.log(JSON.stringify(results.at(-1)));await context.close();
 }
 await writeFile(path.join(artifacts,'results.json'),JSON.stringify(results,null,2));
}finally{await browser.close();server.close();}
