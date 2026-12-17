import test from 'node:test';
import assert from 'node:assert/strict';
import { createProfileState, factoryProfileSnapshot, PROFILE_STORAGE_KEY } from '../js/profile-state.js';
import { createPulseCycle, INITIAL_PULSE_RULES, PULSE_PRESETS } from '../js/simulations/pulse-sparks.js';
import { DEFAULT_EVOLUTION_TUNING, INITIAL_EVOLUTION_TUNING } from '../js/evolution-tuning.js';
const storage = () => { const values=new Map(); return { getItem:key=>values.get(key)??null, setItem:(key,value)=>values.set(key,value) }; };
const initial = () => factoryProfileSnapshot(0);
const edit = (value, change) => { const next=structuredClone(value); change(next); return next; };

test('default star compares each profile with its factory, survives Save and reopening, and clears on manual reversion',()=>{
 const disk=storage(), state=createProfileState(initial(),disk);
 assert.deepEqual([0,1,2].map(i=>state.modified(i)),[false,false,false]);
 const before=state.draft();state.observe(before);
 state.capture(edit(before,s=>{s.settings.evolutionTuning=structuredClone(DEFAULT_EVOLUTION_TUNING);s.settings.evolutionTuning.breathe.speed=2;}));
 assert(state.modified(0));state.save();assert(state.modified(0),'legacy Save cannot clear default star');
 const reopened=createProfileState(initial(),disk);assert(reopened.modified(0));
 state.capture(before);assert.equal(state.modified(0),false);
});
test('equivalent optional defaults and preset label identities do not create a false star',()=>{
 const state=createProfileState(initial(),storage());
 const snapshot=initial();snapshot.settings.evolutionTuning=structuredClone(INITIAL_EVOLUTION_TUNING);
 snapshot.settings.separatorCycle=[5,3,1,0];snapshot.identity.chiFlow.sources=['custom-0','custom-1','custom-2'];
 state.replace(snapshot);assert.equal(state.modified(0),false);
});
test('copy preserves cycle identities and independent rules without changing source, selection or observation',()=>{
 const disk=storage(), state=createProfileState(initial(),disk);
 const snapshot=edit(initial(),s=>{
  s.settings.rules.erosion.erosionStages.channels=1;
  s.identity.chiFlow.index=2;s.identity.chiFlow.sources=['custom-0','custom-1','Alexis'];
  s.identity.chiFlow.yoursRules={awakening:[1,2],flow:[3],reach:0};
 });
 state.replace(snapshot);const before=state.draft(),third=state.draft(2);
 assert.equal(state.copyTo(1),true);assert.equal(state.selected,0);assert.deepEqual(state.draft(),before);
 assert.deepEqual(state.draft(1),before);assert.deepEqual(state.draft(2),third);assert(state.modified(1));
 assert.equal(state.capture(before),false,'copy must not change active observation');
 const read=state.draft(1);read.identity.chiFlow.sources[0]='changed';assert.deepEqual(state.draft(1),before);
 state.capture(edit(before,s=>{s.settings.rules.gravity.strength=.25;}));assert.deepEqual(state.draft(1),before);
 assert.deepEqual(createProfileState(initial(),disk).draft(1),before);
 state.select(1);state.replace(factoryProfileSnapshot(1));assert.equal(state.modified(1),false);
});
test('copy validates before overwriting and is blocked for same profile or replay',()=>{
 const disk=storage(), state=createProfileState(initial(),disk);state.persist();const before=disk.getItem(PROFILE_STORAGE_KEY);
 for(const index of [-1,0,3])assert.throws(()=>state.copyTo(index));
 assert.throws(()=>state.copyTo(1,{settings:{unknown:true}}));assert.equal(disk.getItem(PROFILE_STORAGE_KEY),before);
 state.beginReplay(initial());assert.throws(()=>state.copyTo(1));assert.deepEqual(state.draft(1),factoryProfileSnapshot(1));
});
test('copy reports blocked persistence instead of reporting durable success',()=>{
 const disk={getItem:()=>null,setItem(){throw Error('blocked');}},state=createProfileState(initial(),disk);
 assert.equal(state.copyTo(1),false);assert(state.storageError);assert.equal(state.selected,0);
});

test('all simulation groups are session-only until Save; display and Startup still autosave',()=>{
 const disk=storage(), state=createProfileState(initial(),disk), baseline=state.draft();state.observe(baseline);
 const edited=edit(baseline,s=>{
  s.settings.rules.gravity.strength=.25;
  s.settings.rules.erosion.erosionStages.channels=5;
  s.settings.cycles.gameOfLife[0].birth=[2];
  s.settings.cycles.chiFlow[1].reach=8;
  s.identity.gameOfLife.index=2;s.identity.gameOfLife.yoursRules.birth=[2];
  s.settings.evolutionTuning=structuredClone(DEFAULT_EVOLUTION_TUNING);s.settings.evolutionTuning.breathe.speed=2;
  s.settings.nudgeIntervalMs=30;s.settings.startup.boardSize=27;
  s.settings.simulationTheme='teal';s.settings.brush.size=23;
 });
 state.capture(edited);
 state.select(1);state.observe(state.draft());state.select(0);
 assert.deepEqual(state.draft(),edited,'switching retains the session draft');
 const raw=JSON.parse(disk.getItem(PROFILE_STORAGE_KEY)).profiles[0].draft;
 assert.deepEqual(raw.settings.rules,baseline.settings.rules,'temporary rules never enter profile storage');
 const reopened=createProfileState(initial(),disk).draft();
 for(const key of ['rules','cycles','evolutionTuning','nudgeIntervalMs'])assert.deepEqual(reopened.settings[key],baseline.settings[key],key);
 assert.deepEqual(reopened.identity,baseline.identity);
 assert.equal(reopened.settings.startup.boardSize,27);assert.equal(reopened.settings.simulationTheme,'teal');assert.equal(reopened.settings.brush.size,23);
 state.save();const saved=createProfileState(initial(),disk);assert.deepEqual(saved.draft(),edited);
 saved.observe(saved.draft());saved.capture(edit(edited,s=>{s.settings.rules.erosion.erosionStages.channels=1;}));
 assert.deepEqual(createProfileState(initial(),disk).draft(),edited,'later experiments do not overwrite the saved version');
 saved.replace(factoryProfileSnapshot(0));assert.equal(saved.modified(0),false);
 assert.deepEqual(createProfileState(initial(),disk).draft(),factoryProfileSnapshot(0));
});
test('old automatic simulation drafts are discarded while old explicit saves and other preferences survive',()=>{
 const disk=storage(), saved=edit(initial(),s=>{s.settings.rules.erosion.erosionStages.channels=2;});
 const draft=edit(saved,s=>{s.settings.rules.erosion.erosionStages.channels=5;s.settings.cycles.gameOfLife[0].birth=[2];s.settings.startup.boardSize=27;});
 disk.setItem(PROFILE_STORAGE_KEY,JSON.stringify({profileOneStartupVersion: 1, version: 1,defaultsVersion:11,selected:0,profiles:[{saved,draft},...[1,2].map(i=>({saved:factoryProfileSnapshot(i),draft:factoryProfileSnapshot(i)}))]}));
 const state=createProfileState(initial(),disk);
 assert.deepEqual(state.draft().settings.rules,saved.settings.rules);assert.deepEqual(state.draft().settings.cycles,saved.settings.cycles);
 assert.equal(state.draft().settings.startup.boardSize,27);
});
test('orphan legacy preferences cannot become the initial saved simulation defaults',()=>{
 const dirty=edit(initial(),s=>{s.settings.rules.gravity.strength=.25;s.settings.cycles.gameOfLife[0].birth=[2];});
 const state=createProfileState(dirty,storage());
 for(const i of [0,1,2]){
  assert.deepEqual(state.draft(i).settings.rules,factoryProfileSnapshot(i).settings.rules);
  assert.deepEqual(state.draft(i).settings.cycles,factoryProfileSnapshot(i).settings.cycles);
 }
 state.beginReplay(state.draft());assert.throws(()=>state.save());
});

test('brush shape resets on reopen unless explicitly saved, while working size and Startup retain their policies',()=>{
 const disk=storage(),state=createProfileState(initial(),disk),before=state.draft();state.observe(before);
 const edited=edit(before,s=>{s.settings.brush.shape='diamond';s.settings.brush.size=9;});
 state.capture(edited);assert.equal(state.draft().settings.brush.shape,'diamond');
 state.select(1);state.observe(state.draft());state.select(0);state.observe(state.draft());
 assert.equal(state.draft().settings.brush.shape,'diamond','profile switching within the session keeps the shape');
 let reopened=createProfileState(initial(),disk).draft();
 assert.equal(reopened.settings.brush.shape,undefined,'missing shape means the default circle');
 assert.equal(reopened.settings.brush.size,9,'working size still persists for profile switching');
 assert.equal(reopened.settings.startup.brushSize,1,'opening size is still owned by Startup');
 state.save();reopened=createProfileState(initial(),disk).draft();assert.equal(reopened.settings.brush.shape,'diamond');
 state.capture(edit(edited,s=>{s.settings.brush.shape='square';}));
 assert.equal(createProfileState(initial(),disk).draft().settings.brush.shape,'diamond');
 state.replace(factoryProfileSnapshot(0));assert.equal(createProfileState(initial(),disk).draft().settings.brush.shape,undefined);
});
test('legacy auto-saved shapes are discarded, explicit saved shapes are retained',()=>{
 for(const shape of [undefined,'square']){
  const saved=initial();if(shape)saved.settings.brush.shape=shape;
  const draft=edit(saved,s=>{s.settings.brush.shape='diamond';s.settings.brush.size=9;});
  const disk=storage();disk.setItem(PROFILE_STORAGE_KEY,JSON.stringify({profileOneStartupVersion: 1, version: 1,defaultsVersion:11,selected:0,profiles:[{saved,draft},...[1,2].map(i=>({saved:factoryProfileSnapshot(i),draft:factoryProfileSnapshot(i)}))]}));
  const reopened=createProfileState(initial(),disk).draft();
  assert.equal(reopened.settings.brush.shape,shape);assert.equal(reopened.settings.brush.size,9);
 }
});

test('runtime brush-only Cracks defaults do not leave a false star after profile Reset',()=>{
 const state=createProfileState(initial(),storage()),runtime=initial();runtime.settings.rules.contour.lineColor='brush';
 state.replace(runtime);assert.equal(state.modified(0),false);
 const changed=structuredClone(runtime);changed.settings.rules.contour.growth.branchChance=23;state.replace(changed);assert.equal(state.modified(0),true);
 const legacy=initial();legacy.settings.rules.contour.lineColor='lightest';state.replace(legacy);assert.equal(state.modified(0),true,'legacy non-default Contours color remains distinguishable');
});

test('drawer defaults compare by effective layout and custom drawers autosave independently from rule edits',async()=>{
 const {DEFAULT_EVOLUTION_LAYOUT,DEFAULT_EVOLUTION_SLOTS,moveEvolutionSlot}=await import('../js/evolution-drawer-settings.js');
 const disk=storage(),state=createProfileState(initial(),disk);
 const oldDefault=initial();oldDefault.settings.evolutionSlots=[...DEFAULT_EVOLUTION_SLOTS];
 state.replace(oldDefault);assert.equal(state.modified(0),true,'the preserved legacy layout differs from the new centered factory layout');
 const centered=initial();centered.settings.evolutionSlots=[...DEFAULT_EVOLUTION_LAYOUT];
 state.replace(centered);assert.equal(state.modified(0),true,'the shared layout differs from profile 1 factory defaults');
 state.replace(initial());assert.equal(state.modified(0),false,'profile 1 factory layout clears the default star');
 const edited=initial();edited.settings.evolutionSlots=moveEvolutionSlot(DEFAULT_EVOLUTION_LAYOUT,0,19);
 state.observe(initial());state.capture(edited);state.persist();
 const reopened=createProfileState(initial(),disk);
 assert.deepEqual(reopened.draft(0).settings.evolutionSlots,edited.settings.evolutionSlots);
 assert.equal(reopened.draft(1).settings.evolutionSlots,undefined,'other profile keeps its own default layout');
});


test('profile 1 upgrades only inherited drawer slots and keeps personal arrangements', async()=>{
 const {DEFAULT_EVOLUTION_LAYOUT,moveEvolutionSlot,parkTessellationModes}=await import('../js/evolution-drawer-settings.js');
 const disk=storage();
 const edited=moveEvolutionSlot(DEFAULT_EVOLUTION_LAYOUT,0,19);
 const profiles=[0,1,2].map(index=>{
  const saved=factoryProfileSnapshot(index), draft=factoryProfileSnapshot(index);
  if(index===0) {
   const formerCombined=parkTessellationModes(DEFAULT_EVOLUTION_LAYOUT);
   saved.settings.evolutionSlots=formerCombined.slots;
   saved.settings.evolutionTessellationHomes=formerCombined.homes;
   draft.settings.evolutionSlots=edited;
  }
  return {saved,draft};
 });
 disk.setItem(PROFILE_STORAGE_KEY,JSON.stringify({
  version:1,defaultsVersion:18,profileOneStartupVersion:1,profileOneEvolutionLayoutVersion:1,selected:1,profiles
 }));
 const state=createProfileState(initial(),disk);
 assert.equal(state.selected,1);
 assert.deepEqual(state.draft(0).settings.evolutionSlots,edited);
 assert.deepEqual(state.draft(1),profiles[1].draft);
 assert.deepEqual(state.draft(2),profiles[2].draft);
 assert(state.persist());
 const persisted=JSON.parse(disk.getItem(PROFILE_STORAGE_KEY));
 assert.deepEqual(persisted.profiles[0].saved.settings.evolutionSlots,initial().settings.evolutionSlots);
 assert.equal(persisted.profiles[0].saved.settings.evolutionTessellationHomes,undefined);
 assert.deepEqual(createProfileState(initial(),disk).draft(0).settings.evolutionSlots,edited);
});

test('legacy standalone Pulse Sparks switches still autosave per profile',()=>{
 const disk=storage();
 const state=createProfileState(initial(),disk);
 const switches={emissionJitter:false,collisionSpread:false,colorRecovery:false,advanceOnEmission:false};
 const changed=state.draft();
 changed.settings.rules.pulseSparks={...INITIAL_PULSE_RULES,...PULSE_PRESETS.jasmineEcho,...switches,emissionCooldown:24};
 changed.settings.cycles.pulseSparks=createPulseCycle(changed.settings.rules.pulseSparks);
 assert(state.capture(changed));
 let reopened=createProfileState(initial(),disk);
 assert.deepEqual(reopened.draft(0).settings.rules.pulseSparks,{...INITIAL_PULSE_RULES,...switches});
 assert.equal(reopened.draft(0).settings.cycles.pulseSparks,undefined);
 assert.equal(reopened.draft(1).settings.rules.pulseSparks,undefined);
 assert.equal(reopened.draft(2).settings.rules.pulseSparks,undefined);

 reopened.save();
 reopened.observe(reopened.draft());
 assert(reopened.capture(initial()),'the factory reset also saves the four default switches');
 reopened=createProfileState(initial(),disk);
 assert.deepEqual(reopened.draft(0).settings.rules.pulseSparks,INITIAL_PULSE_RULES);
 assert.equal(reopened.modified(0),false,'base switch values clear the modified indicator');
});

test('committing complete Pulse Sparks presets persists edits and resets without saving unrelated settings',()=>{
 const disk=storage(),state=createProfileState(initial(),disk);
 const saved=state.draft();
 const custom=createPulseCycle();
 custom.index=2;
 custom.sources[2]='custom-2';
 custom.slots[2]={...PULSE_PRESETS.interactions,primeFibonacci:19};
 saved.settings.cycles.pulseSparks=custom;
 saved.settings.rules.pulseSparks={...INITIAL_PULSE_RULES,...custom.slots[2],emissionInterval:16};
 state.replace(saved);
 const newDraft=state.draft();
 const reset=createPulseCycle();
 reset.index=2;
 newDraft.settings.cycles.pulseSparks=reset;
 newDraft.settings.rules.pulseSparks={...newDraft.settings.rules.pulseSparks,...reset.slots[2],emissionInterval:27};
 newDraft.settings.rules.gravity.strength=.25;
 const controls={emissionJitter:false,collisionSpread:true,colorRecovery:false,advanceOnEmission:false,
  limitEmissions:true,singlePointCollisions:true,fibonacciImpact:false,emissionCooldown:23,
  emissionLimit:115,collisionNeighborMode:'farthest'};
 Object.assign(newDraft.settings.rules.pulseSparks,controls);
 assert(state.capture(newDraft,{savePulseCycle:true}));
 let reopened=createProfileState(initial(),disk).draft();
 assert(!Object.hasOwn(reopened.settings.cycles.pulseSparks.slots[2],'controls'));
 for (const [key,value] of Object.entries(controls)) assert.equal(reopened.settings.rules.pulseSparks[key],value);
 assert.equal(reopened.settings.rules.pulseSparks.emissionCooldown,23);
 delete newDraft.settings.cycles.pulseSparks;
 newDraft.settings.rules.pulseSparks={...INITIAL_PULSE_RULES,emissionInterval:27};
 assert(state.capture(newDraft,{savePulseCycle:true}));
 reopened=createProfileState(initial(),disk).draft();
 assert.equal(reopened.settings.cycles.pulseSparks,undefined);
 assert.equal(reopened.settings.rules.pulseSparks.primeFibonacci,INITIAL_PULSE_RULES.primeFibonacci);
 assert.equal(reopened.settings.rules.pulseSparks.emissionInterval,16);
 assert.deepEqual(reopened.settings.rules.gravity,saved.settings.rules.gravity);
});
