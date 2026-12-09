import test from 'node:test';
import assert from 'node:assert/strict';
import {createProfileState,factoryProfileSnapshot,serializeProfileFile,readProfileFile} from '../js/profile-state.js';
import {validateWorkspaceSettings} from '../js/workspace-settings.js';

test('evolution layout defaults off and persists independently per profile, including copy, export and reset',()=>{
 const values=new Map(),storage={getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value)};
 const state=createProfileState(factoryProfileSnapshot(0),storage);
 for(const i of [0,1,2])assert.equal(state.draft(i).settings.evolutionOrientedLayout,false);
 const one=state.draft();state.observe(one);one.settings.evolutionOrientedLayout=true;state.capture(one);
 state.select(1);assert.equal(state.draft().settings.evolutionOrientedLayout,false);
 const reopened=createProfileState(factoryProfileSnapshot(0),storage);
 assert.equal(reopened.draft(0).settings.evolutionOrientedLayout,true);
 assert.equal(reopened.draft(1).settings.evolutionOrientedLayout,false);
 assert.equal(readProfileFile(serializeProfileFile(reopened.draft(0))).settings.evolutionOrientedLayout,true);
 reopened.select(0);reopened.copyTo(2);assert.equal(reopened.draft(2).settings.evolutionOrientedLayout,true);
 reopened.replace(factoryProfileSnapshot(0));assert.equal(reopened.draft().settings.evolutionOrientedLayout,false);
});

test('layout preference is optional for legacy settings and accepts only booleans',()=>{
 const legacy=factoryProfileSnapshot(0).settings;delete legacy.evolutionOrientedLayout;
 assert.doesNotThrow(()=>validateWorkspaceSettings(legacy));
 for(const value of [false,true])assert.equal(validateWorkspaceSettings({...legacy,evolutionOrientedLayout:value}).evolutionOrientedLayout,value);
 for(const value of ['true',1,null])assert.throws(()=>validateWorkspaceSettings({...legacy,evolutionOrientedLayout:value}));
});
