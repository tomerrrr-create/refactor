import test from 'node:test';
import assert from 'node:assert/strict';
import { createPrepareStripPreferences, createSortStripPreference } from '../js/evolution-prepare-strip.js';
function toggle() {
    let change;
    return { checked: false, addEventListener: (_, fn) => { change = fn; }, set(value) { this.checked = value; change(); } };
}
test('hold switches reflect the active profile and store edits through their setters', () => {
    const profiles=[{touch:true,mouse:true},{touch:true,mouse:true},{touch:true,mouse:true}];let selected=0,changes=0;
    const touchToggle=toggle(),mouseToggle=toggle();
    const preferences=createPrepareStripPreferences({touchToggle,mouseToggle,getEnabled:type=>profiles[selected][type],setEnabled:(type,value)=>{profiles[selected][type]=value;},onChange:()=>changes++});
    assert(touchToggle.checked);assert(mouseToggle.checked);
    touchToggle.set(false);assert(!preferences.enabled(true));assert(preferences.enabled(false));
    selected=1;assert(preferences.enabled(true));mouseToggle.set(false);assert(!preferences.enabled(false));
    selected=2;assert(preferences.enabled(true));assert(preferences.enabled(false));
    selected=0;assert(!preferences.enabled(true));assert(preferences.enabled(false));assert.equal(changes,2);
});

test('sort strip reflects the selected profile and stores user edits through its setter', () => {
    const control=toggle(),profiles=[false,false,false];let selected=0,changes=0;
    const preference=createSortStripPreference({toggle:control,getEnabled:()=>profiles[selected],setEnabled:value=>{profiles[selected]=value;},onChange:()=>changes++});
    assert(!preference.enabled());assert(!control.checked);control.set(true);assert(preference.enabled());assert.equal(changes,1);
    selected=1;assert(!preference.enabled());control.set(true);assert.deepEqual(profiles,[true,true,false]);selected=2;assert(!preference.enabled());
});


import {createProfileState,factoryProfileSnapshot,serializeProfileFile,readProfileFile} from '../js/profile-state.js';
import {validateWorkspaceSettings} from '../js/workspace-settings.js';
test('both hold preferences autosave per profile, round-trip, copy and reset without reading former global switches',()=>{
 const values=new Map([['colorGridPrepareStripTouch','false'],['colorGridPrepareStripMouse','false']]);
 const storage={getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value)};
 const state=createProfileState(factoryProfileSnapshot(0),storage);
 for(const i of [0,1,2]){assert.equal(state.draft(i).settings.prepareStripTouch,true);assert.equal(state.draft(i).settings.prepareStripMouse,true);}
 const one=state.draft();one.settings.prepareStripTouch=false;state.observe(state.draft());state.capture(one);
 state.select(1);const two=state.draft();two.settings.prepareStripMouse=false;state.observe(state.draft());state.capture(two);
 const reopened=createProfileState(factoryProfileSnapshot(0),storage);
 assert.deepEqual([0,1,2].map(i=>[reopened.draft(i).settings.prepareStripTouch,reopened.draft(i).settings.prepareStripMouse]),[[false,true],[true,false],[true,true]]);
 const exported=readProfileFile(serializeProfileFile(reopened.draft(0)));assert.equal(exported.settings.prepareStripTouch,false);assert.equal(exported.settings.prepareStripMouse,true);
 reopened.select(0);reopened.copyTo(2);assert.deepEqual(reopened.draft(2),reopened.draft(0));
 reopened.replace(factoryProfileSnapshot(0));assert.equal(reopened.draft(0).settings.prepareStripTouch,true);assert.equal(reopened.draft(0).settings.prepareStripMouse,true);
 for(const key of ['prepareStripTouch','prepareStripMouse'])assert.throws(()=>validateWorkspaceSettings({...factoryProfileSnapshot(0).settings,[key]:'false'}));
});
