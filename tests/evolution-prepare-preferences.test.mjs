import test from 'node:test';
import assert from 'node:assert/strict';
import { createSortStripPreference } from '../js/evolution-prepare-strip.js';
function toggle() {
    let change;
    return { checked: false, addEventListener: (_, fn) => { change = fn; }, set(value) { this.checked = value; change(); } };
}
test('sort strip reflects the selected profile and stores user edits through its setter', () => {
    const control=toggle(),profiles=[false,false,false];let selected=0,changes=0;
    const preference=createSortStripPreference({toggle:control,getEnabled:()=>profiles[selected],setEnabled:value=>{profiles[selected]=value;},onChange:()=>changes++});
    assert(!preference.enabled());assert(!control.checked);control.set(true);assert(preference.enabled());assert.equal(changes,1);
    selected=1;assert(!preference.enabled());control.set(true);assert.deepEqual(profiles,[true,true,false]);selected=2;assert(!preference.enabled());
});


import {createProfileState,factoryProfileSnapshot,serializeProfileFile,readProfileFile,PROFILE_STORAGE_KEY} from '../js/profile-state.js';
import {validateWorkspaceSettings} from '../js/workspace-settings.js';
test('retired hold fields are discarded without losing other profile preferences',()=>{
 const values=new Map(),storage={getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value)};
 const profiles=[0,1,2].map(i=>{const snapshot=factoryProfileSnapshot(i);snapshot.settings.prepareStripTouch=true;snapshot.settings.prepareStripMouse=true;snapshot.settings.brush.size=[5,7,9][i];return {saved:snapshot,draft:structuredClone(snapshot)};});
 storage.setItem(PROFILE_STORAGE_KEY,JSON.stringify({version:1,defaultsVersion:18,profileOneStartupVersion:1,profileOneEvolutionLayoutVersion:1,selected:1,profiles}));
 const state=createProfileState(factoryProfileSnapshot(0),storage);
 assert.equal(state.selected,1);
 for(const i of [0,1,2]){
  const expected=structuredClone(profiles[i].draft);delete expected.settings.prepareStripTouch;delete expected.settings.prepareStripMouse;
  assert.deepEqual(state.draft(i),expected);
  const exported=readProfileFile(serializeProfileFile(state.draft(i)));assert(!Object.hasOwn(exported.settings,'prepareStripTouch'));assert(!Object.hasOwn(exported.settings,'prepareStripMouse'));
 }
 assert(state.persist());const disk=JSON.parse(storage.getItem(PROFILE_STORAGE_KEY));
 for(const profile of disk.profiles)for(const kind of ['saved','draft'])for(const key of ['prepareStripTouch','prepareStripMouse'])assert(!Object.hasOwn(profile[kind].settings,key));
 for(const key of ['prepareStripTouch','prepareStripMouse']){
  for(const value of [false,true])assert(!Object.hasOwn(validateWorkspaceSettings({...factoryProfileSnapshot(0).settings,[key]:value}),key));
  assert.throws(()=>validateWorkspaceSettings({...factoryProfileSnapshot(0).settings,[key]:'false'}));
 }
});
