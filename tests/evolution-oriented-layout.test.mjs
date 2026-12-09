import test from 'node:test';
import assert from 'node:assert/strict';
import {createProfileState,factoryProfileSnapshot,serializeProfileFile,readProfileFile,PROFILE_STORAGE_KEY,PROFILE_ONE_EVOLUTION_LAYOUT_VERSION} from '../js/profile-state.js';
import {validateWorkspaceSettings} from '../js/workspace-settings.js';

test('evolution layout defaults On only in profile 1 and persists independently, including copy, export and reset',()=>{
 const values=new Map(),storage={getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value)};
 const state=createProfileState(factoryProfileSnapshot(0),storage);
 assert.deepEqual([0,1,2].map(i=>state.draft(i).settings.evolutionOrientedLayout),[true,false,false]);
 const one=state.draft();state.observe(one);one.settings.evolutionOrientedLayout=true;state.capture(one);
 state.select(1);assert.equal(state.draft().settings.evolutionOrientedLayout,false);
 const reopened=createProfileState(factoryProfileSnapshot(0),storage);
 assert.equal(reopened.draft(0).settings.evolutionOrientedLayout,true);
 assert.equal(reopened.draft(1).settings.evolutionOrientedLayout,false);
 assert.equal(readProfileFile(serializeProfileFile(reopened.draft(0))).settings.evolutionOrientedLayout,true);
 reopened.select(0);reopened.copyTo(2);assert.equal(reopened.draft(2).settings.evolutionOrientedLayout,true);
 reopened.replace(factoryProfileSnapshot(0));assert.equal(reopened.draft().settings.evolutionOrientedLayout,true);
});

test('layout preference is optional for legacy settings and accepts only booleans',()=>{
 const legacy=factoryProfileSnapshot(0).settings;delete legacy.evolutionOrientedLayout;
 assert.doesNotThrow(()=>validateWorkspaceSettings(legacy));
 for(const value of [false,true])assert.equal(validateWorkspaceSettings({...legacy,evolutionOrientedLayout:value}).evolutionOrientedLayout,value);
 for(const value of ['true',1,null])assert.throws(()=>validateWorkspaceSettings({...legacy,evolutionOrientedLayout:value}));
});


test('release migration enables only profile 1 layout, preserves custom saved/draft settings and does not repeat',()=>{
 const values=new Map(),storage={getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value)};
 const profiles=[0,1,2].map(i=>{const saved=factoryProfileSnapshot(i);saved.settings.evolutionOrientedLayout=false;saved.settings.brush.size=[5,7,9][i];
 const draft=structuredClone(saved);draft.settings.brush.size=[9,11,13][i];return {saved,draft};});
 const previous={version:1,defaultsVersion:18,profileOneStartupVersion:1,selected:2,profiles};
 storage.setItem(PROFILE_STORAGE_KEY,JSON.stringify(previous));storage.setItem('colorGridStartupProfile','2');
 const state=createProfileState(factoryProfileSnapshot(0),storage);
 const migrated=JSON.parse(storage.getItem(PROFILE_STORAGE_KEY));
 for(const kind of ['saved','draft'])profiles[0][kind].settings.evolutionOrientedLayout=true;
 assert.deepEqual(migrated.profiles,profiles);
 assert.equal(migrated.selected,2);assert.equal(state.openingProfile,2);
 assert.equal(migrated.profileOneEvolutionLayoutVersion,PROFILE_ONE_EVOLUTION_LAYOUT_VERSION);
 state.select(0);const off=state.draft();state.observe(off);off.settings.evolutionOrientedLayout=false;state.capture(off);
 const reopened=createProfileState(factoryProfileSnapshot(0),storage);
 assert.equal(reopened.draft(0).settings.evolutionOrientedLayout,false);
 assert.equal(reopened.draft(1).settings.evolutionOrientedLayout,false);
 assert.equal(reopened.draft(2).settings.evolutionOrientedLayout,false);
});

test('failed layout migration storage write retries without resetting other preferences',()=>{
 const values=new Map(),storage={getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value)};
 const profiles=[0,1,2].map(i=>({saved:factoryProfileSnapshot(i),draft:factoryProfileSnapshot(i)}));
 for(const kind of ['saved','draft'])profiles[0][kind].settings.evolutionOrientedLayout=false;
 storage.setItem(PROFILE_STORAGE_KEY,JSON.stringify({version:1,defaultsVersion:18,profileOneStartupVersion:1,selected:1,profiles}));
 const set=storage.setItem;storage.setItem=()=>{throw Error('quota');};
 assert.equal(createProfileState(factoryProfileSnapshot(0),storage).storageError,true);
 assert.equal(JSON.parse(values.get(PROFILE_STORAGE_KEY)).profileOneEvolutionLayoutVersion,undefined);
 storage.setItem=set;const retried=createProfileState(factoryProfileSnapshot(0),storage);
 assert.equal(retried.draft(0).settings.evolutionOrientedLayout,true);
 assert.equal(retried.selected,1);
 assert.deepEqual(retried.draft(1),profiles[1].draft);
});
