import {createPulseCycle,INITIAL_PULSE_RULES,pulseSlotControls,PULSE_PRESETS,PULSE_PRESET_CYCLE,PULSE_MAX_COLLISION_STEP,
 PULSE_SOURCE_MODES,PULSE_SOURCE_MASKS,DEFAULT_TRIANGULAR_IMPACT,rememberPulseNamedPreset,pulseEmissionLimitForPalette,
 PULSE_MIN_EMISSION_COOLDOWN,PULSE_MAX_EMISSION_COOLDOWN,PULSE_NEIGHBOR_OPTIONS} from './simulations/pulse-sparks.js';
import {bindPresetCycleEditor} from './preset-cycle-editor.js';
import {createPulseControlPresets,pulsePresetControls,validatePulseControlPresets} from './pulse-control-presets.js';
import {bindPickerGestures} from './picker-gestures.js';

const SETTINGS_ONLY_PRESETS = Object.keys(PULSE_PRESETS).filter(id => !PULSE_PRESET_CYCLE.includes(id));

function matchesControlPreset(rules, preset) {
 return Object.entries(preset).every(([key,value])=>rules[key]===value);
}

export function setPulseCycleGlyph(svg, mode) {
 for (const glyph of svg.querySelectorAll('[data-pulse-glyph]')) {
  glyph.style.display = glyph.dataset.pulseGlyph === mode ? '' : 'none';
 }
}

export function createPulseSettingsDialog({getCycle,getBehavior,getControlPresets,getPaletteSize,saveCycle,iconButton,getText,getLang,onLanguageChange}) {
 const dialog=document.createElement('dialog');dialog.id='pulseSettingsDialog';dialog.className='erosion-settings-dialog ink-settings-dialog pulse-settings-dialog';dialog.setAttribute('aria-labelledby','pulseSettingsTitle');
 dialog.innerHTML=`
  <form>
   <header><h2 id="pulseSettingsTitle"></h2><button type="button" data-close>×</button></header>
   <div data-cycle-toolbar class="preset-cycle-toolbar"></div>
   <div class="pulse-settings-panel pulse-engine-panel">
    <fieldset data-sources><legend></legend><div data-source-options></div></fieldset>
    <fieldset data-collisions><legend></legend><div data-steps></div></fieldset>
    <section class="pulse-control-group" aria-labelledby="pulseBehaviorTitle"><h3 id="pulseBehaviorTitle"></h3></section>
   </div>
   <div class="pulse-settings-panel pulse-presets-panel">
    <fieldset data-preset-section><legend></legend><div data-presets class="pulse-presets"></div></fieldset>
   </div>
   <footer><button type="button" data-reset></button><button type="button" data-cancel></button><button type="submit" class="save-btn"></button></footer>
  </form>`;
 document.body.append(dialog);
 const defaultControlSlots = createPulseControlPresets().slots;
 const defaultCycle = createPulseCycle();
 const defaultBehavior = pulseSlotControls(INITIAL_PULSE_RULES);
 let draft,draftSource,editor,slotControls,controlPresets,presetCopies;
 const toolbar=dialog.querySelector('[data-cycle-toolbar]');
 const switches=[
  ['emissionJitter','pulseEmissionJitter','pulse_emission_jitter','<rect x="2" y="2" width="8" height="8" rx="1"/>'],
  ['collisionSpread','pulseCollisionSpread','pulse_collision_spread','<path d="M6 1.5 11 10H1Z"/>'],
  ['colorRecovery','pulseColorRecovery','pulse_color_recovery','<path d="M2 5.5a4.1 4.1 0 1 1 .65 3M2 2.7v2.8h2.8M6 3.7v2.5l1.6 1" />'],
  ['advanceOnEmission','pulseAdvanceOnEmission','pulse_advance_on_emission','<circle cx="2.5" cy="6" r="1" fill="currentColor" stroke="none"/><path d="M5 6h5m-2.5-2.5L10 6 7.5 8.5"/>'],
  ['limitEmissions','pulseLimitEmissions','pulse_limit_emissions','<path d="M1.5 2.5h9L7 6.5v2.2l-2 1V6.5z"/>'],
  ['singlePointCollisions','pulseSinglePointCollisions','pulse_single_point_collisions','<circle cx="6" cy="6" r="4.6"/><path d="m4.7 4.8 1.5-1.1v4.4"/>'],
  ['fibonacciImpact','pulseLotusTrails','pulse_lotus_trails','<path d="M6 11V7M6 7C3 7 1.4 5 1.2 2.8 3.6 3 5.1 4.6 6 7Zm0 0c3 0 4.6-2 4.8-4.2C8.4 3 6.9 4.6 6 7ZM4.3 4.3C4.7 2.9 5.3 1.8 6 1c.7.8 1.3 1.9 1.7 3.3"/>']
 ].map(([key,dataKey,label,glyph])=>{
  const button=document.createElement('button');
  button.type='button';
  button.className='pulse-shared-switch';
  button.dataset[dataKey]='';
  button.setAttribute('role','switch');
  button.innerHTML=`<svg viewBox="0 0 12 12" aria-hidden="true">${glyph}</svg>`;
  function refresh(){
   const detail=getText(label+'_detail');
   button.title=key==='limitEmissions'?detail.replace('{limit}',currentEmissionLimit()):detail;
   button.setAttribute('aria-label',getText(label));
   button.setAttribute('aria-checked',String(slotControls[key]));
  }
  const toggle=()=>{
   slotControls[key]=!slotControls[key];
   rememberPresetControls();
   refresh();
  };
  if (!['limitEmissions','collisionSpread'].includes(key)) button.onclick=toggle;
  return {key,button,refresh,toggle};
 });
 const [jitter,spread,recovery,advance,limit,singlePoint,fibonacciImpact]=switches;
 function currentEmissionLimit(){
  return pulseEmissionLimitForPalette(slotControls.emissionLimit,getPaletteSize());
 }
 function bindSwitchDialog({control,id,title,fieldId,label,field,initialValue,apply}){
  const settingsDialog=document.createElement('dialog');
  settingsDialog.id=id;
  settingsDialog.className='erosion-settings-dialog ink-settings-dialog pulse-switch-dialog';
  settingsDialog.setAttribute('aria-labelledby',id+'Title');
  settingsDialog.innerHTML=`<form><h2 id="${id}Title"></h2>
   ${label===title?'':`<label for="${fieldId}"></label>`}${field}
   <footer><button type="button" data-cancel></button><button type="submit"></button></footer></form>`;
  document.body.append(settingsDialog);
  const input=settingsDialog.querySelector('#'+fieldId);
  const cancel=settingsDialog.querySelector('[data-cancel]');
  function open(){
   if (!dialog.open || settingsDialog.open) return;
   settingsDialog.dir=getLang()==='he'?'rtl':'ltr';
   settingsDialog.querySelector('h2').textContent=getText(title);
   if(label!==title)settingsDialog.querySelector('label').textContent=getText(label);
   cancel.textContent=getText('gs_modal_cancel');
   settingsDialog.querySelector('[type=submit]').textContent=getText('pulse_emission_limit_apply');
   input.value=initialValue(input);
   settingsDialog.showModal();
   input.select?.();
  }
  control.button.setAttribute('aria-haspopup','dialog');
  control.button.setAttribute('aria-keyshortcuts','Alt+ArrowUp Alt+ArrowDown');
  bindPickerGestures(control.button,{
   onTap:control.toggle,onOpen:open,onSwipeDown:open,canInteract:()=>dialog.open&&!settingsDialog.open
  });
  control.button.addEventListener('keydown',event=>{
   if(event.altKey&&['ArrowUp','ArrowDown'].includes(event.key)){event.preventDefault();open();}
  });
  cancel.onclick=()=>settingsDialog.close();
  settingsDialog.addEventListener('click',event=>{if(event.target===settingsDialog)settingsDialog.close();});
  settingsDialog.querySelector('form').onsubmit=event=>{
   event.preventDefault();
   apply(input);
   editor.refresh();
   control.refresh();
   settingsDialog.close();
  };
 }
 bindSwitchDialog({
  control:limit,id:'pulseEmissionLimitDialog',title:'pulse_emission_limit_title',
  fieldId:'pulse-emission-limit',label:'pulse_emission_limit_label',
  field:`<input id="pulse-emission-limit" type="number" min="1" max="${Number.MAX_SAFE_INTEGER}" step="1" required dir="ltr" autofocus>`,
  initialValue:currentEmissionLimit,
  apply:input=>{
   slotControls.emissionLimit=input.valueAsNumber;
   if (controlPresets.index===3) controlPresets.slots[3].emissionLimit=input.valueAsNumber;
  }
 });
 bindSwitchDialog({
  control:spread,id:'pulseCollisionNeighborsDialog',title:'pulse_collision_neighbors',
  fieldId:'pulse-collision-neighbors-mode',label:'pulse_collision_neighbors',
  field:'<select id="pulse-collision-neighbors-mode" aria-labelledby="pulseCollisionNeighborsDialogTitle" autofocus></select>',
  initialValue:select=>{
   select.replaceChildren(...PULSE_NEIGHBOR_OPTIONS.map(mode=>new Option(getText('pulse_neighbors_'+mode),mode)));
   return slotControls.collisionNeighborMode;
  },
  apply:select=>{
   slotControls.collisionNeighborMode=select.value;
   if (controlPresets.index===0) controlPresets.slots[0].collisionNeighborMode=select.value;
  }
 });
 const switchRow=document.createElement('div');
 switchRow.className='pulse-switch-row';
 switchRow.append(singlePoint.button,advance.button,spread.button,recovery.button,limit.button,fibonacciImpact.button,jitter.button);
 const cooldown=document.createElement('div');
 cooldown.className='pulse-cooldown';
 cooldown.innerHTML=`<label dir="auto" for="pulse-emission-cooldown"></label>
  <div class="pulse-range-track" dir="ltr"><input id="pulse-emission-cooldown" type="range"
   min="${PULSE_MIN_EMISSION_COOLDOWN}" max="${PULSE_MAX_EMISSION_COOLDOWN}" step="1"></div>
  <output for="pulse-emission-cooldown" aria-live="off"></output>`;
 const controlPresetRow=document.createElement('div');
 controlPresetRow.className='pulse-presets pulse-control-presets';
 const controlPresetButtons=['I','II','III','IV'].map((label,index)=>{
  const button=document.createElement('button');
  button.type='button';
  button.textContent=label;
  button.dataset.pulseControlPreset=String(index);
  button.onclick=()=>{
   controlPresets.index=index;
   Object.assign(slotControls,controlPresets.slots[index]);
   refreshControls();
   editor.refresh();
  };
  controlPresetRow.append(button);
  return button;
 });
 const controlGroup=dialog.querySelector('.pulse-control-group');
 const controlGroupTitle=controlGroup.querySelector('h3');
 controlGroup.append(switchRow,cooldown,controlPresetRow);
 const cooldownLabel=cooldown.querySelector('label');
 const cooldownRange=cooldown.querySelector('input');
 const cooldownValue=cooldown.querySelector('output');
 cooldownRange.oninput=()=>{
  slotControls.emissionCooldown=cooldownRange.valueAsNumber;
  cooldownValue.value=cooldownRange.value;
  rememberPresetControls();
 };
 function rememberPresetControls(){
  const index=controlPresets.index;
  if(index!==null)Object.assign(controlPresets.slots[index],pulsePresetControls(slotControls));
  editor.refresh();
 }
 function rememberSlot(){
  rememberPulseNamedPreset(presetCopies,draftSource,draft);
  editor.updateRules();
 }
 function resetControlPresets(){
  controlPresets=createPulseControlPresets();
 }
 function loadSlot(rules, source){
  draft=rules;
  draftSource=source;
  render();
 }
 function refreshControls(){
  switches.forEach(({refresh})=>refresh());
  refreshCollisions.forEach(refresh=>refresh());
  cooldownLabel.textContent=getText('pulse_emission_cooldown');
  cooldownRange.value=slotControls.emissionCooldown;
  cooldownValue.value=cooldownRange.value;
  const groupLabel=getText('pulse_control_presets');
  controlPresetButtons.forEach((button,index)=>{
   button.setAttribute('aria-label',groupLabel+' '+button.textContent);
   button.setAttribute('aria-pressed',String(index===controlPresets.index));
  });
 }
 const presets=dialog.querySelector('[data-presets]');
 const presetButtons=[];
 for(const id of [...PULSE_PRESET_CYCLE,...SETTINGS_ONLY_PRESETS]){
  const button=document.createElement('button');
  button.type='button';
  button.dataset.pulsePreset=id;
  const rules=PULSE_PRESETS[id];
  button.onclick=()=>editor.selectPreset(id,presetCopies[id]??rules);
  presetButtons.push({button,source:id,rules});
  presets.append(button);
 }
 function updatePresetButtons(){
  for(const {button,source} of presetButtons){
   button.textContent=getText('pulse_preset_'+source);
   button.setAttribute('aria-pressed',String(source===draftSource));
  }
 }
 function addCollisionStepper(host,key,requiredSources,defaultValue){
  const min=-PULSE_MAX_COLLISION_STEP,max=PULSE_MAX_COLLISION_STEP;
  const id='pulse-'+key;
  const row=document.createElement('div');
  row.className='pulse-step-row';
  row.innerHTML=`<span id="${id}"></span>
    <div class="pulse-range-value" role="group" aria-labelledby="${id}" dir="ltr">
     <button type="button" data-decrease>−</button>
     <button type="button" data-flip><output data-pulse-step="${key}" aria-live="off"></output></button>
     <button type="button" data-increase>+</button>
    </div>`;
  const label=row.querySelector('span');
  const output=row.querySelector('output');
  const flip=row.querySelector('[data-flip]');
  const decrease=row.querySelector('[data-decrease]');
  const increase=row.querySelector('[data-increase]');
  host.append(row);

  const currentValue=()=>draft[key]??defaultValue;
  function refreshValue(){
   const value=currentValue();
   const eligible=(PULSE_SOURCE_MASKS[draft.sourceMode]&requiredSources)===requiredSources;
   const disabled=!eligible;
   row.classList.toggle('is-disabled',disabled);
   if (defaultValue!==undefined) row.hidden=disabled;
   output.value=value>0?'+'+value:String(value).replace('-','−');
   output.classList.toggle('is-negative',value<0);
   flip.disabled=disabled;
   flip.setAttribute('aria-label',`${getText('pulse_step_reverse')} · ${label.textContent} · ${output.value}`);
   decrease.disabled=disabled||value<=min;
   increase.disabled=disabled||value>=max;
  }
  function setValue(value){
   if (value===defaultValue) delete draft[key];
   else draft[key]=value;
   rememberSlot();
   refreshValue();
  }
  function reverseSign(){
   const value=currentValue();
   if(value!==0)setValue(-value);
  }
  bindPickerGestures(flip,{onHold:reverseSign,canInteract:()=>dialog.open});
  flip.addEventListener('click',event=>{
   if(event.detail===0&&!event.pointerType)reverseSign();
  });
  flip.addEventListener('contextmenu',event=>{
   if(event.pointerType==='touch'||event.pointerType==='pen')event.preventDefault();
  });
  decrease.onclick=()=>setValue(currentValue()-1);
  increase.onclick=()=>setValue(currentValue()+1);
  return ()=>{
   label.textContent=getText('pulse_step_'+key);
   flip.title=getText('pulse_step_hold_reverse');
   decrease.setAttribute('aria-label',getText('pulse_step_decrease')+' · '+label.textContent);
   increase.setAttribute('aria-label',getText('pulse_step_increase')+' · '+label.textContent);
   refreshValue();
  };
 }
 const steps=dialog.querySelector('[data-steps]');
 const refreshCollisions=[['primeFibonacci',3],['fibonacciFibonacci',2],['primePrime',1],
  ['triangularTriangular',PULSE_SOURCE_MASKS.triangular,DEFAULT_TRIANGULAR_IMPACT]]
  .map(([key,requiredSources,defaultValue])=>addCollisionStepper(steps,key,requiredSources,defaultValue));
 function render(){
  dialog.dir=getLang()==='he'?'rtl':'ltr';dialog.querySelector('h2').textContent=getText('help_pulseSparks');dialog.querySelector('[data-close]').setAttribute('aria-label',getText('saveModal_close'));
  controlGroupTitle.textContent=getText('pulse_behavior');
  refreshControls();
  for(const [selector,key] of [['[data-reset]','evolution_reset_default'],['[data-cancel]','gs_modal_cancel'],['[type=submit]','gs_modal_save_close'],['[data-collisions] legend','pulse_collision_steps'],['[data-preset-section] legend','evolution_presets'],['[data-sources] legend','pulse_sources']])dialog.querySelector(selector).textContent=getText(key);
  updatePresetButtons();
  const sources=dialog.querySelector('[data-source-options]');sources.replaceChildren();
  const sourceMask=PULSE_SOURCE_MASKS[draft.sourceMode];
  for(const [mode,glyph] of [['fibonacci','fibonacciEcho'],['prime','primeOrbit'],['triangular','triangular']]){
   const bit=PULSE_SOURCE_MASKS[mode];
   const selected=Boolean(sourceMask&bit);
   const lastEnabled=sourceMask===bit;
   const button=document.createElement('button');
   button.type='button';
   button.dataset.pulseSource=mode;
   button.setAttribute('aria-pressed',String(selected));
   button.setAttribute('aria-disabled',String(lastEnabled));
   const notation=iconButton.querySelector('svg').cloneNode(false);
   notation.removeAttribute('id');
   notation.classList.add('pulse-source-symbol');
   const design=iconButton.querySelector('[data-pulse-glyph="'+glyph+'"]').cloneNode(true);
   design.style.removeProperty('display');
   notation.append(design);
   const label=document.createElement('span');
   label.textContent=getText('pulse_sources_'+mode);
   button.append(notation,label);
   button.onclick=()=>{
    if(lastEnabled)return;
    draft.sourceMode=PULSE_SOURCE_MODES.find(mode=>PULSE_SOURCE_MASKS[mode]===(sourceMask^bit));
    rememberSlot();
    render();
   };
   sources.append(button);
  }
 }
 const close=()=>dialog.close();
 dialog.querySelector('[data-close]').onclick=close;
 dialog.querySelector('[data-cancel]').onclick=close;
 function resetPresets(){
  presetCopies={};
  slotControls={...defaultBehavior};
  controlPresets.index=matchesControlPreset(slotControls,controlPresets.slots[0]) ? 0 : null;
  editor.reset();
 }
 dialog.querySelector('[data-reset]').onclick=resetPresets;
 dialog.addEventListener('click',event=>{if(event.target===dialog)close();});
 dialog.querySelector('form').onsubmit=event=>{
  event.preventDefault();
  if(editor.commit())close();
 };
 onLanguageChange(()=>{if(dialog.open){render();editor.refresh();}});
 return {
  open(){
   const cycle=getCycle();
   controlPresets=validatePulseControlPresets(getControlPresets());
   slotControls=getBehavior();
   const selected=controlPresets.slots[controlPresets.index];
   if (selected && !matchesControlPreset(slotControls,selected)) controlPresets.index=null;
   presetCopies=structuredClone(cycle.presets??{});
   loadSlot(structuredClone(cycle.slots[cycle.index]),cycle.sources[cycle.index]);
   editor=bindPresetCycleEditor({
    toolbar,presets:presetButtons,iconButton,getText,
    state:{...cycle,yoursRules:draft},
    defaults:defaultCycle.slots,
    defaultSources:PULSE_PRESET_CYCLE,
    disableResetAtDefaults:true,
    resetLabel:'pulse_reset_all_presets',
    hasAdditionalResetChanges:()=>Object.keys(presetCopies).length>0 ||
     !matchesControlPreset(slotControls,defaultBehavior) ||
     controlPresets.slots.some((slot,index)=>!matchesControlPreset(slot,defaultControlSlots[index])),
    onResetClick(){
     presetCopies={};
     slotControls={...defaultBehavior};
     resetControlPresets();
    },
    renderSlotIcon:(svg,index)=>setPulseCycleGlyph(svg,PULSE_PRESET_CYCLE[index]),
    readRules:()=>draft,
    writeRules:loadSlot,
    save:(slots,index,sources)=>saveCycle(slots,index,sources,controlPresets,presetCopies,slotControls)
   });
   dialog.showModal();
   dialog.querySelector('h2').tabIndex=-1;
   dialog.querySelector('h2').focus();
  }
 };
}
