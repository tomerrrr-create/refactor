import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {selectWindMode,nextWindEffect,DEFAULT_WIND_SETTINGS} from '../js/wind-settings.js';
const source=readFileSync(new URL('../js/app.js',import.meta.url),'utf8');
test('Wind disables Symmetry and keeps the brush control and running simulation available',()=>{
 const button={pressed:'false',inert:false,disabled:false,setAttribute(name,value){if(name==='aria-pressed')this.pressed=value;}},events=[];
 const c=vm.createContext({brushWindExperiment:false,DEFAULT_WIND_SETTINGS,windSettings:{...DEFAULT_WIND_SETTINGS,mode:'paint'},selectWindMode,saveWindSettings(){},updateColorPickerButtonUI(){},windMode:false,isLifePlaying:true,isSimModeActive:false,isMacroLoaded:false,isMacroPlaying:false,isExecutingMacroCommand:false,
 pointerState:{id:null},windSettingsUI:null,windPointerId:null,windPainter:{stop:()=>events.push('commit')},pauseLife(){throw Error('tool changes must not pause the simulation');},
 document:{body:{classList:{toggle(){}}}},dom:{btnWind:button,btnColorPicker:{disabled:false},btnSymmetry:{disabled:false}}});
 vm.runInContext(source.slice(source.indexOf('function setWindMode('),source.indexOf('let windPointerId =')),c);
 c.setWindMode(true);assert.equal(c.windMode,true);assert.equal(c.windSettings.mode,'paint');assert.equal(button.inert,false);assert.equal(button.disabled,false);assert(!c.dom.btnColorPicker.disabled);assert(c.dom.btnSymmetry.disabled);
 c.setWindMode(false);assert.equal(c.windMode,false);assert(!c.dom.btnColorPicker.disabled);assert(!c.dom.btnSymmetry.disabled);assert.deepEqual(events,['commit']);
 assert.equal(c.isLifePlaying,true);c.isSimModeActive=true;c.setWindMode(true);assert.equal(c.windMode,true);assert.equal(c.isLifePlaying,true);
});
test('Symmetry gestures are unavailable during Wind and retain their normal behavior afterwards',()=>{
 let gestures;const events=[],c=vm.createContext({dom:{btnSymmetry:{}},windMode:true,isBreathing:false,symmetryMode:'vertical',
 settingsProfiles:{scheduleCapture(){}},hideLongPressDisplay(){},swapSimulationUtilityControl(){},isSimModeActive:false,cycleSymmetryMode:()=>events.push('cycle'),updateSymmetryUI:()=>events.push('symmetry'),
 bindPickerGestures:(button,options)=>{gestures=options;}});
 vm.runInContext(source.slice(source.indexOf('      function selectKaleidoscope('),source.indexOf('      function cycleSymmetryMode(')),c);
 const start=source.indexOf('        bindPickerGestures(dom.btnSymmetry,');
 vm.runInContext(source.slice(start,source.indexOf('const canUseSortControl =',start)),c);
 assert(!gestures.canInteract());c.windMode=false;assert(gestures.canInteract());assert.equal(gestures.onSwipeDown,undefined);gestures.onTap();gestures.onHold();assert.equal(c.symmetryMode,'kaleidoscope');assert(!c.windMode);gestures.onOpen();assert.equal(c.symmetryMode,'off');assert(!c.windMode);
 assert.deepEqual(events,['cycle','symmetry','symmetry']);
});
test('color control exits Wind on tap or before opening the picker and otherwise retains brush actions',()=>{
 let gestures,teachingAnchor=false,anchorSelections=0;const events=[],c=vm.createContext({dom:{btnColorPicker:{}},windMode:false,isBreathing:false,isLifePlaying:false,armedSimulation:null,
 selectedColorIndex:3,selectedColor:'color3',isRainbowModeActive:false,
 C:{LONG_PRESS_SHOW_MS:600},hideLongPressDisplay(){},palette:()=>['color0'],luminanceAnchorPreference:{enabled:()=>false},
 startupIntro:{teachesAnchor:()=>teachingAnchor},selectIntroAnchor:()=>{anchorSelections++;},
 handleColorPickerClick:()=>events.push('color'),modals:{openColorPickerModal:()=>events.push('color-settings')},
 setWindMode(enabled){c.windMode=enabled;events.push('wind-off');},
 updateGlowEffect(){},updateColorPickerButtonUI(){},bindPickerGestures:(button,options)=>{gestures=options;}});
 const holdColor=source.indexOf('function brushHoldColorIndex(');
 vm.runInContext(source.slice(holdColor,source.indexOf('function prepareBoardForSimMode(',holdColor)),c);
 const start=source.indexOf('bindPickerGestures(dom.btnColorPicker,');
 vm.runInContext(source.slice(start,source.indexOf('bindPickerGestures(dom.btnWind,',start)),c);
 assert.equal(typeof gestures.onSwipeDown,'function');gestures.onTap();gestures.onOpen();
 teachingAnchor=true;gestures.onHold();gestures.onExtendedHold();
 assert.equal(anchorSelections,1);assert.equal(c.selectedColorIndex,3);assert(!c.isRainbowModeActive);
 teachingAnchor=false;gestures.onHold();assert.equal(c.selectedColorIndex,0);gestures.onExtendedHold();assert(c.isRainbowModeActive);
 c.windMode=true;c.isLifePlaying=true;c.armedSimulation='islands';assert(gestures.canInteract());assert(gestures.canOpen());
 gestures.onTap();assert(!c.windMode);assert(c.isRainbowModeActive);assert(c.isLifePlaying);
 c.windMode=true;gestures.onOpen();assert(!c.windMode);assert(c.isLifePlaying);
 assert.deepEqual(events,['color','color-settings','wind-off','wind-off','color-settings']);
 c.isLifePlaying=true;c.armedSimulation='breathe';assert(!gestures.canOpen());
});
test('dedicated Wind gestures use settings only while active and block macro interaction',()=>{
 let gestures;const events=[],c=vm.createContext({brushWindExperiment:false,dom:{btnWind:{addEventListener(){}}},windMode:false,isSimModeActive:true,isMacroLoaded:false,isMacroPlaying:false,isExecutingMacroCommand:false,
 setWindMode:enabled=>{c.windMode=enabled;events.push('off');},cycleWindEffect:()=>events.push('cycle'),windSettingsUI:{open:()=>events.push('settings')},hideLongPressDisplay(){},bindPickerGestures:(button,options)=>{gestures=options;}});
 const start=source.indexOf('bindPickerGestures(dom.btnWind,');
 vm.runInContext(source.slice(start,source.indexOf('bindPickerGestures(dom.btnDark,',start)),c);
 assert(gestures.canInteract());assert(!gestures.canOpen());gestures.onTap();c.windMode=true;assert(gestures.canOpen());gestures.onOpen();
 assert(gestures.canSwipeDown());gestures.onSwipeDown();assert(!c.windMode);assert(!gestures.canSwipeDown());assert.deepEqual(events,['cycle','settings','off']);for(const flag of ['isMacroLoaded','isMacroPlaying','isExecutingMacroCommand']){c[flag]=true;assert(!gestures.canInteract());c[flag]=false;}
 c.isSimModeActive=false;assert(!gestures.canInteract());
});
test('ordinary panel events commit pending ripples without consuming or blocking the event',()=>{
 const listeners=new Map(),events=[],c=vm.createContext({finishBrushGesture(){},windMode:true,windPainter:{stop:()=>events.push('commit')},dom:{controlsContainer:{addEventListener:(name,handler)=>listeners.set(name,handler)}}});
 const start=source.indexOf('    const finishPainting = () =>');
 vm.runInContext(source.slice(start,source.indexOf("    document.addEventListener('keydown', event => {",start)),c);
 const event={key:'Enter',preventDefault(){throw Error('must not block');},stopPropagation(){throw Error('must not consume');}};
 listeners.get('pointerdown')(event);listeners.get('click')(event);listeners.get('keydown')(event);assert.equal(events.length,3);
 c.windMode=false;listeners.get('click')(event);assert.equal(events.length,3);
});

test('leaving the simulation panel exits Wind instead of hiding its active control',()=>{
 const control=()=>{const classes=new Set();return {style:{},hasAttribute:()=>false,classList:{contains:c=>classes.has(c),toggle(c,on=!classes.has(c)){if(on)classes.add(c);else classes.delete(c);}}};};
 const dom=Object.fromEntries(['controlsContainer','btnSymmetry','btnContoursAction','btnBrushMode','btnGap','btnResetBoard','btnTutorial','btnSpecialReset','btnPlayPauseLife','btnToggleSimMode'].map(key=>[key,control()]));
 let pauses=0,resets=0;
 const c=vm.createContext({dom,windMode:true,isSimModeActive:false,isLifePlaying:false,setTimeout:callback=>callback(),
  setWindMode(value){c.windMode=value;},pauseLife(){pauses++;},resetArmedState(){resets++;},updateLayout(){},updateEvolutionOrientedLayout(){}});
 vm.runInContext(source.slice(source.indexOf('      function updateSimulationUtilityControl()'),source.indexOf('      function resetArmedState()')),c);
 c.toggleSimMode();assert.equal(c.isSimModeActive,true);assert.equal(c.windMode,true);assert.equal(dom.controlsContainer.style.opacity,'1');
 c.swapSimulationUtilityControl();assert(dom.btnContoursAction.classList.contains('control-hidden'));assert(!dom.btnSymmetry.classList.contains('control-hidden'));assert(!dom.btnGap.classList.contains('control-hidden'));assert(c.windMode);
 c.toggleSimMode();assert(!dom.btnSymmetry.classList.contains('control-hidden'));assert(!dom.btnGap.classList.contains('control-hidden'));assert.equal(c.isSimModeActive,false);assert.equal(c.windMode,false);assert.equal(pauses,2);assert.equal(resets,2);
});

test('Wind cycles through three effects then Off, retaining preferences and concurrent simulation',()=>{
 const events=[];
 let settings=selectWindMode(undefined,'paint');settings.modes.ripple.strength=5;
 settings.modes.paint.colorSpan=2.5;settings.modes.displace.strength=2;
 const c=vm.createContext({brushWindExperiment:false,DEFAULT_WIND_SETTINGS,windMode:true,windSettings:settings,symmetryMode:'horizontal',isLifePlaying:true,
 windPainter:{stop:()=>events.push('commit')},selectWindMode,nextWindEffect,
 setWindMode(value){c.windMode=value;events.push(value);},saveWindSettings:()=>events.push('save'),updateColorPickerButtonUI:()=>events.push('ui'),updateWindButtonUI:()=>events.push('wind-ui'),pauseLife(){throw Error('must keep playing');}});
 vm.runInContext(source.slice(source.indexOf('function cycleWindEffect('),source.indexOf('let windPointerId =')),c);
 c.cycleWindEffect();assert.equal(c.windSettings.mode,'ripple');assert.equal(c.windSettings.strength,5);
 c.cycleWindEffect();assert.equal(c.windSettings.mode,'displace');assert.equal(c.windSettings.strength,2);
 c.cycleWindEffect();assert.equal(c.windMode,false);assert.equal(c.windSettings.modes.ripple.strength,5);
 c.cycleWindEffect();assert.equal(c.windMode,true);
 assert.equal(c.windMode,true);assert.equal(c.isLifePlaying,true);assert.equal(c.symmetryMode,'horizontal');
 assert.deepEqual(events,['commit','save','ui','commit','save','ui',false,'wind-ui',true]);
 c.brushWindExperiment=true;
 c.windSettings=selectWindMode(c.windSettings,'paint');
 events.length=0;
 for(const mode of ['ripple','displace','paint']){
  c.cycleWindEffect();
  assert.equal(c.windSettings.mode,mode);
  assert.equal(c.windMode,true);
 }
 assert.deepEqual(events,['commit','save','ui','commit','save','ui','commit','save','ui']);
});
test('down swipe uses the existing empty-brush reset, preserving size, symmetry, board and running simulation',()=>{
 let gestures,flashes=0;
 const c=vm.createContext({dom:{btnColorPicker:{addEventListener(){},animate(){flashes++;}}},windMode:false,isBreathing:false,isLifePlaying:true,armedSimulation:'islands',
 selectedColorIndex:3,selectedColor:'color3',isRainbowModeActive:false,brushSize:7,symmetryMode:'vertical',boardState:[{k:3}],
 C:{LONG_PRESS_SHOW_MS:600},hideLongPressDisplay(){},updateGlowEffect(){},updateColorPickerButtonUI(){},
 bindPickerGestures:(button,options)=>{gestures=options;}});
 const start=source.indexOf('bindPickerGestures(dom.btnColorPicker,');
 vm.runInContext(source.slice(source.indexOf('      function resetSelectedColor()'),source.indexOf('      function resetToGoldAndDefaultPalette()'))+
 source.slice(start,source.indexOf('bindPickerGestures(dom.btnWind,',start)),c);
 assert(gestures.canSwipeSide());gestures.onSwipeDown();assert.equal(c.selectedColor,null);assert.equal(c.selectedColorIndex,-1);assert(!c.isRainbowModeActive);assert.equal(flashes,1);
 gestures.onSwipeDown();assert.equal(flashes,1);
 c.isRainbowModeActive=true;gestures.onSwipeDown();assert(!c.isRainbowModeActive);assert.equal(flashes,2);
 c.windMode=true;c.selectedColor='color3';c.selectedColorIndex=3;assert(!gestures.canSwipeSide());gestures.onSwipeDown();assert.equal(c.selectedColor,'color3');assert.equal(flashes,2);
 assert.equal(c.brushSize,7);assert.equal(c.symmetryMode,'vertical');assert(c.isLifePlaying);assert.equal(c.boardState[0].k,3);
});
