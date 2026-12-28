import test from 'node:test';
import assert from 'node:assert/strict';
import {EVOLUTION_CATALOG,DEFAULT_EVOLUTION_SLOTS,DEFAULT_EVOLUTION_LAYOUT,INTERNAL_NAV_SLOTS,loadDrawerNames,persistDrawerNames,validateEvolutionSlots,placePolyrhythmCircles,assignEvolutionSlot,moveEvolutionSlot,evolutionSlotOrder,parkTessellationModes,restoreTessellationModes} from '../js/evolution-drawer-settings.js';
import {defaultWorkspaceSettings,serializeWorkspaceSettings,deserializeWorkspaceSettings,validateWorkspaceSettings} from '../js/workspace-settings.js';
import {translations} from '../js/i18n.js';
const ids=slots=>slots.filter(id=>id!==null).sort();
const complete=slots=>{assert.deepEqual(ids(slots),EVOLUTION_CATALOG.filter(e=>!e.optional || slots.includes(e.id)).map(e=>e.id).sort());assert(INTERNAL_NAV_SLOTS.every(i=>slots[i]===null));};
test('permanent drawers reserve bottom center and retain the approved default order',()=>{
 assert.equal(DEFAULT_EVOLUTION_LAYOUT.length,30);
 assert.deepEqual(DEFAULT_EVOLUTION_LAYOUT.slice(0,10),['sandpile','magnet','gameOfLife','brightnessEvo','islands','nudgeBrighter','gravitationalSort',null,'erosion','contour']);
 assert.deepEqual(DEFAULT_EVOLUTION_LAYOUT.slice(10,20),['ink','dla','pulseSparks','network','turing','cymatics','tree',null,'fibonacci','spiral']);
 assert.deepEqual(DEFAULT_EVOLUTION_LAYOUT.slice(20),['crystal','octagonal','apollonian','voronoi','pinwheel-map','breathe','polyrhythm',null,null,'colorVortices']);
 complete(DEFAULT_EVOLUTION_LAYOUT);
 for(const e of EVOLUTION_CATALOG)for(const lang of ['en','he','ru','nl'])assert(translations[e.key]?.[lang]);
 for(const lang of ['en','he','ru','nl'])assert(translations.drawer_navigation_slot[lang]);
});
test('drawer name preferences persist independently and fall back per drawer', () => {
    let saved = null;
    const storage = {
        getItem: () => saved,
        setItem: (_key, value) => { saved = value; }
    };
    assert.deepEqual(loadDrawerNames(storage), ['', '', '']);
    persistDrawerNames(['I', 'II', 'III'], storage);
    assert.deepEqual(loadDrawerNames(storage), ['I', 'II', 'III']);
    persistDrawerNames(['Nature', '2', 'III'], storage);
    assert.deepEqual(loadDrawerNames(storage), ['Nature', '2', 'III']);
    persistDrawerNames(['Nature', '', 'III'], storage);
    assert.deepEqual(loadDrawerNames(storage), ['Nature', '', 'III']);
    persistDrawerNames(['Life', 'Pulse', 'Geometry'], storage);
    assert.deepEqual(loadDrawerNames(storage), ['Life', 'Pulse', 'Geometry']);
    for (const retiredName of ['Quantum', 'Moon', 'Core', 'Space']) {
        persistDrawerNames(['Life', retiredName, 'Geometry'], storage);
        assert.deepEqual(loadDrawerNames(storage), ['Life', '', 'Geometry']);
    }
    persistDrawerNames(['Genesis', 'Orb', 'Pattern'], storage);
    assert.deepEqual(loadDrawerNames(storage), ['', 'Orb', '']);
    saved = '["Nature","Flow","Shape"]';
    assert.deepEqual(loadDrawerNames(storage), ['Nature', '', '']);
    persistDrawerNames([{ custom: ' טבעת ' }, 'Orb', { custom: 'Geometry' }], storage);
    assert.deepEqual(loadDrawerNames(storage), [{ custom: 'טבעת' }, 'Orb', { custom: 'Geometry' }]);
    persistDrawerNames([{ custom: '   ' }, { custom: 'A'.repeat(33) }, { custom: 42 }], storage);
    assert.deepEqual(loadDrawerNames(storage), ['', '', '']);
    saved = '{';
    assert.deepEqual(loadDrawerNames(storage), ['', '', '']);
});

test('legacy ten-place layouts migrate without losing controls or mutating the input',()=>{
 const legacy=['cymatics',...DEFAULT_EVOLUTION_SLOTS.slice(1)],before=[...legacy],migrated=validateEvolutionSlots(legacy);
 assert.deepEqual(migrated.slice(0,5),legacy.slice(0,5));assert.deepEqual(migrated.slice(5,10),['magnet','gravitationalSort',null,'sandpile','erosion']);
 assert.equal(migrated[10],'dla');assert.equal(migrated[13],'spiral');complete(migrated);
 assert.deepEqual(validateEvolutionSlots(migrated),migrated);assert.deepEqual(legacy,before);
});
test('arranging occupied and empty places preserves every simulation and protects navigation',()=>{
 const original=[...DEFAULT_EVOLUTION_LAYOUT],swap=moveEvolutionSlot(original,5,13);
 assert.equal(swap[5],'network');assert.equal(swap[13],'nudgeBrighter');
 const moved=moveEvolutionSlot(swap,13,28);assert.equal(moved[13],null);assert.equal(moved[28],'nudgeBrighter');complete(moved);
 assert.deepEqual(original,DEFAULT_EVOLUTION_LAYOUT);assert.deepEqual(moveEvolutionSlot(moved,28,28),moved);
 assert.deepEqual(assignEvolutionSlot(original,18,'nudgeBrighter'),moveEvolutionSlot(original,5,18));
 for(const [from,to] of [[-1,0],[0,31],[.5,0],[28,0],[0,7],[0,17],[0,27],[7,0]])assert.throws(()=>moveEvolutionSlot(original,from,to));
 for(const reserved of INTERNAL_NAV_SLOTS)assert.throws(()=>assignEvolutionSlot(original,reserved,'dla'));
});
test('stockpile moves and swaps share the drawer move and settings format',()=>{
 const count=DEFAULT_EVOLUTION_LAYOUT.length;
 const stored=moveEvolutionSlot(DEFAULT_EVOLUTION_LAYOUT,12,count);
 assert.equal(stored[12],null);
 assert.deepEqual(stored.slice(count),['pulseSparks']);
 const swapped=moveEvolutionSlot(stored,count,1);
 assert.equal(swapped[1],'pulseSparks');
 assert.deepEqual(swapped.slice(count),['magnet']);
 const two=moveEvolutionSlot(swapped,4,swapped.length);
 assert.deepEqual(two.slice(count),['magnet','islands']);
 const reordered=moveEvolutionSlot(two,count,two.length);
 assert.deepEqual(reordered.slice(count),['islands','magnet']);
 const restored=moveEvolutionSlot(reordered,count,12);
 assert.equal(restored[12],'islands');
 assert.deepEqual(restored.slice(count),['magnet']);
 assert.deepEqual(assignEvolutionSlot(restored,4,'magnet'),moveEvolutionSlot(restored,count,4));
 assert.equal(moveEvolutionSlot(restored,count,4).length,count);
 for(const layout of [stored,swapped,two,reordered,restored]){
  complete(layout);
  assert.deepEqual(deserializeWorkspaceSettings(serializeWorkspaceSettings({...defaultWorkspaceSettings(),evolutionSlots:layout})).evolutionSlots,layout);
  for(const showPatterns of [false,true])assert.deepEqual(evolutionSlotOrder(layout,showPatterns),Array.from({length:count},(_,i)=>i));
 }
 for(const invalid of [[...stored,null],[...stored,'magnet'],[...stored.slice(0,count),'unknown']])assert.throws(()=>validateEvolutionSlots(invalid));
});
test('drawer-three moves survive settings round-trips and hidden-page projection',()=>{
 const layout=moveEvolutionSlot(moveEvolutionSlot(DEFAULT_EVOLUTION_LAYOUT,0,20),1,21);
 const settings={...defaultWorkspaceSettings(),evolutionSlots:layout};
 assert.deepEqual(deserializeWorkspaceSettings(serializeWorkspaceSettings(settings)).evolutionSlots,layout);
 assert.deepEqual(evolutionSlotOrder(layout,true).map(i=>layout[i]),layout);
 const projected=evolutionSlotOrder(layout,false).map(i=>layout[i]);
 assert.deepEqual(projected,layout);
 assert.equal(layout[20],'sandpile');assert.equal(layout[21],'magnet');complete(projected);
});
test('new arrangements round-trip exactly through settings; legacy rules stay unchanged',()=>{
 const settings=defaultWorkspaceSettings(),baseline=serializeWorkspaceSettings(settings);assert(!baseline.includes('evolutionSlots'));
 settings.evolutionSlots=moveEvolutionSlot(DEFAULT_EVOLUTION_LAYOUT,2,19);
 assert.deepEqual(deserializeWorkspaceSettings(serializeWorkspaceSettings(settings)),settings);
 const old={version:1,settings:{evolutionSlots:['cymatics',...DEFAULT_EVOLUTION_SLOTS.slice(1)]}};
 const migrated=deserializeWorkspaceSettings('FYI_SETTINGS_V1\n'+JSON.stringify(old));
 assert.equal(migrated.evolutionSlots[0],'cymatics');complete(migrated.evolutionSlots);assert.deepEqual(migrated.rules,defaultWorkspaceSettings().rules);
 assert.deepEqual(validateEvolutionSlots(deserializeWorkspaceSettings(baseline).evolutionSlots),DEFAULT_EVOLUTION_LAYOUT);
 for(const bad of [[],Array(20).fill(null),[...DEFAULT_EVOLUTION_LAYOUT.slice(0,19),'dla'],[...DEFAULT_EVOLUTION_LAYOUT.slice(0,19),'unknown']])assert.throws(()=>validateWorkspaceSettings({...settings,evolutionSlots:bad}));
});
test('stored arrangements from before the new default retain their physical slots',()=>{
 const previous=[
  'cymatics','sandpile','gameOfLife','brightnessEvo','islands',
  'nudgeBrighter','magnet',null,'gravitationalSort','erosion',
  'network','spiral','breathe','dla',null,'ink','turing',null,'contour',null
 ];
 const settings={...defaultWorkspaceSettings(),evolutionSlots:previous};
 const migrated=deserializeWorkspaceSettings(serializeWorkspaceSettings(settings)).evolutionSlots;
 assert.equal(migrated[14],'fibonacci');
 for(const [slot,id] of previous.entries())if(id!==null)assert.equal(migrated[slot],id);
});
test('historical Nudge directions normalize once and keep the first unified assignment',()=>{
 const old=[...DEFAULT_EVOLUTION_SLOTS];old[3]='nudgeDarker';old[5]='nudgeBrighter';
 const migrated=validateEvolutionSlots(old);assert.equal(migrated[3],'nudgeBrighter');assert.equal(migrated[14],'brightnessEvo');complete(migrated);
 assert.deepEqual(validateEvolutionSlots(migrated),migrated);assert.equal(old[3],'nudgeDarker');
 const moved=moveEvolutionSlot(DEFAULT_EVOLUTION_LAYOUT,5,4);
 assert.deepEqual(validateEvolutionSlots(moved.map(id=>id==='nudgeBrighter'?'nudgeDarker':id)),moved);
});
test('previous twenty-place layouts free navigation places without dropping their occupants',()=>{
 const old=[...DEFAULT_EVOLUTION_SLOTS,'breathe','turing','cymatics',...Array(7).fill(null)],before=[...old];
 const migrated=validateEvolutionSlots(old);complete(migrated);assert.equal(migrated[13],'spiral');assert.equal(migrated[18],'nudgeBrighter');assert.deepEqual(old,before);
 const occupied=[...old];[occupied[0],occupied[17]]=[occupied[17],occupied[0]];
 const result=validateEvolutionSlots(occupied);complete(result);assert(result.includes('dla'));assert.equal(result[17],null);assert.deepEqual(validateEvolutionSlots(result),result);
 const settings={...defaultWorkspaceSettings(),evolutionSlots:occupied};assert.deepEqual(deserializeWorkspaceSettings(serializeWorkspaceSettings(settings)).evolutionSlots,result);
});


test('Tessellations releases slots and restores only the places still free after a saved edit',()=>{
 const {slots,homes}=parkTessellationModes(DEFAULT_EVOLUTION_LAYOUT);
 assert.deepEqual(homes,{octagonal:21,'pinwheel-map':24});
 assert.deepEqual([slots[21],slots[24]],[null,null]);
 assert.deepEqual(restoreTessellationModes(slots,homes),DEFAULT_EVOLUTION_LAYOUT);
 const moved=moveEvolutionSlot(slots,22,21);
 const settings=defaultWorkspaceSettings();
 settings.evolutionSlots=moved;
 settings.evolutionTessellationHomes=homes;
 const saved=deserializeWorkspaceSettings(serializeWorkspaceSettings(settings));
 const restored=restoreTessellationModes(saved.evolutionSlots,saved.evolutionTessellationHomes);
 assert.equal(restored[21],'apollonian');
 assert.equal(restored[24],'pinwheel-map');
 assert.equal(restored.at(-1),'octagonal');
 complete(restored);
 assert.throws(()=>validateWorkspaceSettings({...settings,evolutionTessellationHomes:{octagonal:27}}));
});

test('the optional circular Polyrhythm control takes a free tile and keeps a saved placement',()=>{
 const layout=placePolyrhythmCircles(DEFAULT_EVOLUTION_LAYOUT);
 assert.equal(layout[28],'polyrhythmCircles');
 assert(layout.every((id,index)=>index===28 || id===DEFAULT_EVOLUTION_LAYOUT[index]));
 assert.deepEqual(validateEvolutionSlots(layout),layout);
 const moved=moveEvolutionSlot(layout,28,0);
 assert.deepEqual(placePolyrhythmCircles(moved),moved);
 assert(!validateEvolutionSlots(DEFAULT_EVOLUTION_LAYOUT).includes('polyrhythmCircles'));
});
