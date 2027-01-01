import test from 'node:test';
import assert from 'node:assert/strict';
import {validateEvolutionSlots,INTERNAL_NAV_SLOTS,DEFAULT_EVOLUTION_LAYOUT,LEGACY_DRAWER_LAYOUT_WITH_BREATHE,EVOLUTION_CATALOG,moveEvolutionSlot,isPatternEvolution} from '../js/evolution-drawer-settings.js';
const catalogue=EVOLUTION_CATALOG.filter(e=>!e.optional).map(e=>e.id).sort();
test('canonical customized layouts keep their exact positions across repeated loads',()=>{
 for(let from=0;from<DEFAULT_EVOLUTION_LAYOUT.length;from++)for(let to=0;to<DEFAULT_EVOLUTION_LAYOUT.length;to++){
  if(DEFAULT_EVOLUTION_LAYOUT[from]===null||INTERNAL_NAV_SLOTS.includes(to))continue;
  const raw=moveEvolutionSlot(DEFAULT_EVOLUTION_LAYOUT,from,to),before=[...raw];
  assert.deepEqual(validateEvolutionSlots(raw),before);assert.deepEqual(raw,before);
 }
});
test('legacy migrations remain complete and idempotent across arbitrary saved arrangements',()=>{
 let seed=17;
 for(let trial=0;trial<150;trial++){
  const olderIds=EVOLUTION_CATALOG.filter(e=>!e.optional).map(e=>e.id).filter(id=>!isPatternEvolution(id)&&!['tree','pulseSparks','polyrhythm','colorVortices'].includes(id));
  const raw=[...Array(20-olderIds.length).fill(null),...olderIds];
  for(let i=19;i>0;i--){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const j=seed%(i+1);[raw[i],raw[j]]=[raw[j],raw[i]];}
  const before=[...raw],result=validateEvolutionSlots(raw);
  assert.deepEqual(result.filter(Boolean).sort(),catalogue);assert(INTERNAL_NAV_SLOTS.every(i=>result[i]===null));
  assert.deepEqual(validateEvolutionSlots(result),result);assert.deepEqual(raw,before);
 }
});

test('adding Polyrhythm preserves all placements and existing stockpile order',()=>{
 const previous=moveEvolutionSlot(DEFAULT_EVOLUTION_LAYOUT,12,DEFAULT_EVOLUTION_LAYOUT.length)
  .map(id=>id==='polyrhythm'?null:id);
 const upgraded=validateEvolutionSlots(previous);
 assert.equal(upgraded[26],'polyrhythm');
 previous.forEach((id,i)=>{if(id!==null)assert.equal(upgraded[i],id);});
 assert.deepEqual(validateEvolutionSlots(upgraded),upgraded);
});


test('adding Tree keeps all saved positions and uses the first free geometry slot',()=>{
 const older=LEGACY_DRAWER_LAYOUT_WITH_BREATHE.map(id=>id==='tree'?null:id),saved=moveEvolutionSlot(LEGACY_DRAWER_LAYOUT_WITH_BREATHE,22,28).map(id=>id==='tree'?null:id);
 for(const raw of [older,saved]){const before=[...raw],upgraded=validateEvolutionSlots(raw);assert.equal(upgraded[raw[22]===null?22:raw.findIndex((id,i)=>i>=20&&id===null&&!INTERNAL_NAV_SLOTS.includes(i))],'tree');for(let i=0;i<raw.length;i++)if(raw[i]!==null)assert.equal(upgraded[i],raw[i]);assert.deepEqual(raw,before);assert.deepEqual(validateEvolutionSlots(upgraded),upgraded);}
});


test('adding Pulse Sparks uses a free geometry place and keeps every existing assignment',()=>{
 for(const raw of [LEGACY_DRAWER_LAYOUT_WITH_BREATHE.map(id=>id==='pulseSparks'?null:id),moveEvolutionSlot(LEGACY_DRAWER_LAYOUT_WITH_BREATHE,25,29).map(id=>id==='pulseSparks'?null:id)]) {
  const copy=[...raw],next=validateEvolutionSlots(raw);assert(next.indexOf('pulseSparks')>=20);
  raw.forEach((id,i)=>{if(id!==null)assert.equal(next[i],id);});assert.deepEqual(raw,copy);assert.deepEqual(validateEvolutionSlots(next),next);
 }
});
