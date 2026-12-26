import test from 'node:test';
import assert from 'node:assert/strict';
import {createProfileState, factoryProfileSnapshot, loadProfileStartup, PROFILE_STORAGE_KEY, PROFILE_ONE_STARTUP_VERSION} from '../js/profile-state.js';
import {STARTUP_PROFILE_KEY, saveStartupProfile} from '../js/startup-profile.js';
const clone=structuredClone;
function disk(){const data=new Map();return {getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)};}
function previous(storage,selected=2,{legacy=false}={}){
 const currentStorage=disk();
 createProfileState(initial(),currentStorage);
 const {defaultsVersion}=JSON.parse(currentStorage.getItem(PROFILE_STORAGE_KEY));
 const profiles=[0,1,2].map(index=>{const saved=factoryProfileSnapshot(index,{legacyOrder:legacy});
  saved.settings.startup.boardSize=[101,35,55][index];saved.settings.startup.paletteName='Hearts';
  saved.settings.brush.size=5;saved.settings.evolutionTuning.dla.batchSize=330;
  const draft=clone(saved);draft.settings.startup.sortMethod='reversed';
  return {saved,draft};});
 const old={version:1,defaultsVersion:legacy?18:defaultsVersion,selected,profiles};
 storage.setItem(PROFILE_STORAGE_KEY,JSON.stringify(old));storage.setItem(STARTUP_PROFILE_KEY,String(selected));return old;
}
const initial=()=>factoryProfileSnapshot(0);
test('factory profiles retain their board defaults and all use direct startup',()=>{
 const expectedBoards=[
  {boardSize:249,separatorPx:0,interfaceMode:'simulation',brushColor:'first'},
  {boardSize:21,separatorPx:2,interfaceMode:'creative',brushColor:'none'},
  {boardSize:15,separatorPx:0,interfaceMode:'simulation',brushColor:'lightest'}
 ];
 for(const [index,expected] of expectedBoards.entries()){
  const {startup}=factoryProfileSnapshot(index).settings;
  const {boardSize,separatorPx,interfaceMode,brushColor}=startup;
  assert.deepEqual({boardSize,separatorPx,interfaceMode,brushColor},expected);
  assert.equal(startup.skipOpeningChoice,true);
 }
});
for(const selected of [0,1,2])test(`reset replaces saved and draft profile 1, preserves profiles 2/3 and selects profile 1 (previously ${selected+1})`,()=>{
 const storage=disk(),old=previous(storage,selected),state=createProfileState(initial(),storage);
 assert.equal(state.selected,0);assert.equal(state.openingProfile,0);assert.equal(storage.getItem(STARTUP_PROFILE_KEY),'0');
 const stored=JSON.parse(storage.getItem(PROFILE_STORAGE_KEY));
 assert.equal(stored.profileOneStartupVersion,PROFILE_ONE_STARTUP_VERSION);
 assert.deepEqual(stored.profiles[0],{saved:factoryProfileSnapshot(0),draft:factoryProfileSnapshot(0)});
 assert.deepEqual(stored.profiles.slice(1),old.profiles.slice(1));
 assert.deepEqual([state.draft(1),state.draft(2)],old.profiles.slice(1).map(p=>p.draft));
 const changed=state.draft();changed.settings.startup.boardSize=101;changed.settings.startup.skipOpeningChoice=false;
 state.replace(changed);state.select(2);saveStartupProfile(2,storage);
 const reopened=createProfileState(initial(),storage);
 assert.deepEqual(reopened.draft(0),changed);assert.equal(reopened.selected,2);assert.equal(reopened.openingProfile,2);
});
test('legacy defaults are upgraded without overwriting custom settings in profiles 2 and 3',()=>{
 const storage=disk(),old=previous(storage,2,{legacy:true});
 createProfileState(initial(),storage);
 const {profiles}=JSON.parse(storage.getItem(PROFILE_STORAGE_KEY));
 assert.deepEqual(profiles[1],old.profiles[1]);
 for(const kind of ['saved','draft']){
  const expected=clone(old.profiles[2][kind]);
  expected.settings.evolutionSlots=factoryProfileSnapshot(2).settings.evolutionSlots;
  expected.settings.simulationPreferences.circularCycle=['turbine2','flow','black_hole'];
  assert.deepEqual(profiles[2][kind],expected);
 }
});
test('startup migration happens before the first board is resolved; fresh startup also uses profile 1',()=>{
 for(const existing of [false,true]){const storage=disk();if(existing)previous(storage);
 const startup=loadProfileStartup(factoryProfileSnapshot(1).settings.startup,storage);
 assert.deepEqual(startup,factoryProfileSnapshot(0).settings.startup);
 assert.equal(startup.boardSize,249);assert.equal(startup.separatorPx,0);assert.equal(startup.brushColor,'first');assert.equal(startup.skipOpeningChoice,true);
 }
});
for(const failedKey of [PROFILE_STORAGE_KEY,STARTUP_PROFILE_KEY])test(`a failed ${failedKey} write does not mark completion and retries safely`,()=>{
 const storage=disk(),old=previous(storage),set=storage.setItem;let fail=true;
 storage.setItem=(key,value)=>{if(fail&&key===failedKey)throw Error('quota');set(key,value);};
 const state=createProfileState(initial(),storage);assert(state.storageError);assert.equal(state.openingProfile,0);
 assert.equal(JSON.parse(storage.getItem(PROFILE_STORAGE_KEY)).profileOneStartupVersion,undefined);
 fail=false;const retried=createProfileState(initial(),storage);assert.equal(retried.storageError,false);
 const stored=JSON.parse(storage.getItem(PROFILE_STORAGE_KEY));assert.equal(stored.profileOneStartupVersion,PROFILE_ONE_STARTUP_VERSION);
 assert.deepEqual(stored.profiles.slice(1),old.profiles.slice(1));
});


test('all profiles default to direct startup while an explicit saved chooser choice persists',()=>{
 const storage=disk(),state=createProfileState(initial(),storage);
 for(const i of [0,1,2]){
  assert.equal(factoryProfileSnapshot(i).settings.startup.skipOpeningChoice,true);
  assert.equal(state.draft(i).settings.startup.skipOpeningChoice,true);
 }
 state.select(1);const edited=state.draft();state.observe(edited);edited.settings.startup.skipOpeningChoice=false;state.capture(edited);
 const reopened=createProfileState(initial(),storage);
 assert.equal(reopened.draft(1).settings.startup.skipOpeningChoice,false);
 assert.equal(reopened.draft(0).settings.startup.skipOpeningChoice,true);
 assert.equal(reopened.draft(2).settings.startup.skipOpeningChoice,true);
 reopened.select(1);reopened.replace(factoryProfileSnapshot(1));
 assert.equal(reopened.draft(1).settings.startup.skipOpeningChoice,true);
});
