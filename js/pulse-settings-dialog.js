import {INITIAL_PULSE_RULES,DEFAULT_PULSE_CYCLE_SLOTS,PULSE_PRESETS,PULSE_PRESET_CYCLE,PULSE_MAX_COLLISION_STEP,
 PULSE_MIN_EMISSION_COOLDOWN,PULSE_MAX_EMISSION_COOLDOWN} from './simulations/pulse-sparks.js';
import {bindPresetCycleEditor} from './preset-cycle-editor.js';

const SETTINGS_ONLY_PRESETS = Object.keys(PULSE_PRESETS).filter(id => !PULSE_PRESET_CYCLE.includes(id));

export function setPulseCycleGlyph(svg, mode) {
 for (const glyph of svg.querySelectorAll('[data-pulse-glyph]')) {
  glyph.style.display = glyph.dataset.pulseGlyph === mode ? '' : 'none';
 }
}

export function createPulseSettingsDialog({getCycle,getSharedRules,saveCycle,iconButton,getText,getLang,onLanguageChange}) {
 const dialog=document.createElement('dialog');dialog.id='pulseSettingsDialog';dialog.className='erosion-settings-dialog ink-settings-dialog pulse-settings-dialog';dialog.setAttribute('aria-labelledby','pulseSettingsTitle');
 dialog.innerHTML='<form><header><h2 id="pulseSettingsTitle"></h2><button type="button" data-close>×</button></header><div data-cycle-toolbar class="preset-cycle-toolbar"></div><fieldset data-sources><legend></legend><div data-source-options></div></fieldset><fieldset data-collisions><legend></legend><div data-steps></div></fieldset><fieldset data-preset-section><legend></legend><div data-presets class="pulse-presets"></div></fieldset><footer><button type="button" data-reset></button><button type="button" data-cancel></button><button type="submit" class="save-btn"></button></footer></form>';
 document.body.append(dialog);
 let draft,editor,sharedRules;
 const toolbar=dialog.querySelector('[data-cycle-toolbar]');
 const switches=[
  ['emissionJitter','pulseEmissionJitter','pulse_emission_jitter','<rect x="2" y="2" width="8" height="8" rx="1"/>'],
  ['collisionSpread','pulseCollisionSpread','pulse_collision_spread','<path d="M6 1.5 11 10H1Z"/>'],
  ['colorRecovery','pulseColorRecovery','pulse_color_recovery','<path d="M2 5.5a4.1 4.1 0 1 1 .65 3M2 2.7v2.8h2.8M6 3.7v2.5l1.6 1" />'],
  ['advanceOnEmission','pulseAdvanceOnEmission','pulse_advance_on_emission','<circle cx="2.5" cy="6" r="1" fill="currentColor" stroke="none"/><path d="M5 6h5m-2.5-2.5L10 6 7.5 8.5"/>'],
  ['limitEmissions','pulseLimitEmissions','pulse_limit_emissions','<path d="M1.5 2.5h9L7 6.5v2.2l-2 1V6.5z"/>']
 ].map(([key,dataKey,label,glyph])=>{
  const button=document.createElement('button');
  button.type='button';
  button.className='pulse-shared-switch';
  button.dataset[dataKey]='';
  button.setAttribute('role','switch');
  button.innerHTML=`<svg viewBox="0 0 12 12" aria-hidden="true">${glyph}</svg>`;
  function refresh(){
   button.title=getText(label);
   button.setAttribute('aria-label',button.title);
   button.setAttribute('aria-checked',String(sharedRules[key]));
  }
  button.onclick=()=>{
   sharedRules[key]=!sharedRules[key];
   refresh();
  };
  return {key,button,refresh};
 });
 const [jitter,spread,recovery,advance,limit]=switches;
 const cooldown=document.createElement('div');
 cooldown.className='pulse-cooldown';
 cooldown.innerHTML=`<label dir="auto" for="pulse-emission-cooldown"></label>
  <div class="pulse-range-track" dir="ltr"><input id="pulse-emission-cooldown" type="range"
   min="${PULSE_MIN_EMISSION_COOLDOWN}" max="${PULSE_MAX_EMISSION_COOLDOWN}" step="1"></div>
  <output for="pulse-emission-cooldown" aria-live="off"></output>`;
 const cooldownSwitches=document.createElement('div');
 cooldownSwitches.className='pulse-cooldown-switches';
 cooldownSwitches.append(limit.button,advance.button,recovery.button);
 cooldown.prepend(cooldownSwitches);
 toolbar.after(cooldown);
 const cooldownLabel=cooldown.querySelector('label');
 const cooldownRange=cooldown.querySelector('input');
 const cooldownValue=cooldown.querySelector('output');
 cooldownRange.oninput=()=>{
  sharedRules.emissionCooldown=cooldownRange.valueAsNumber;
  cooldownValue.value=cooldownRange.value;
 };
 const presets=dialog.querySelector('[data-presets]');
 const presetButtons=[];
 for(const id of [...PULSE_PRESET_CYCLE,...SETTINGS_ONLY_PRESETS]){
  const button=document.createElement('button');
  button.type='button';
  button.dataset.pulsePreset=id;
  const rules=PULSE_PRESETS[id];
  button.onclick=()=>editor.selectPreset(id,rules);
  presetButtons.push({button,source:id,rules});
  presets.append(button);
 }
 function updatePresetButtons(){
  for(const {button,source,rules} of presetButtons){
   button.textContent=getText('pulse_preset_'+source);
   button.setAttribute('aria-pressed',String(Object.keys(rules).every(key=>rules[key]===draft[key])));
  }
 }
 function manualChange(){
  editor.manualChange();
  updatePresetButtons();
 }
 function addCollisionRange(host,key){
  const min=-PULSE_MAX_COLLISION_STEP,max=PULSE_MAX_COLLISION_STEP;
  const id='pulse-'+key;
  const row=document.createElement('div');
  row.className='pulse-step-row';
  row.innerHTML=`<div class="pulse-range-heading">
    <label for="${id}"></label>
    <div class="pulse-range-value" dir="ltr">
     <button type="button" data-decrease>−</button>
     <output for="${id}" aria-live="off"></output>
     <button type="button" data-increase>+</button>
    </div>
   </div>
   <div class="pulse-range-track" dir="ltr">
    <input id="${id}" type="range" min="${min}" max="${max}" step="1">
    <span aria-hidden="true">0</span>
   </div>`;
  const label=row.querySelector('label');
  const input=row.querySelector('input');
  const output=row.querySelector('output');
  const decrease=row.querySelector('[data-decrease]');
  const increase=row.querySelector('[data-increase]');
  input.dataset.pulseStep=key;
  host.append(row);

  function refreshValue(){
   const value=draft[key];
   input.value=value;
   output.value=value>0?'+'+value:String(value).replace('-','−');
   decrease.disabled=input.disabled||value===min;
   increase.disabled=input.disabled||value===max;
  }
  function setValue(value){
   draft[key]=value;
   manualChange();
   refreshValue();
  }
  input.oninput=()=>setValue(input.valueAsNumber);
  decrease.onclick=()=>setValue(draft[key]-1);
  increase.onclick=()=>setValue(draft[key]+1);
  return ()=>{
   label.textContent=getText('pulse_step_'+key);
   input.disabled=draft.sourceMode!=='both'&&key!==(draft.sourceMode==='prime'?'primePrime':'fibonacciFibonacci');
   decrease.setAttribute('aria-label',getText('pulse_step_decrease')+' · '+label.textContent);
   increase.setAttribute('aria-label',getText('pulse_step_increase')+' · '+label.textContent);
   refreshValue();
  };
 }
 const steps=dialog.querySelector('[data-steps]');
 const refreshCollisions=['primeFibonacci','fibonacciFibonacci','primePrime'].map(key=>addCollisionRange(steps,key));
 function render(){
  dialog.dir=getLang()==='he'?'rtl':'ltr';dialog.querySelector('h2').textContent=getText('help_pulseSparks');dialog.querySelector('[data-close]').setAttribute('aria-label',getText('saveModal_close'));
  switches.forEach(({refresh})=>refresh());
  cooldownLabel.textContent=getText('pulse_emission_cooldown');
  cooldownRange.value=sharedRules.emissionCooldown;
  cooldownValue.value=cooldownRange.value;
  for(const [selector,key] of [['[data-reset]','evolution_reset_default'],['[data-cancel]','gs_modal_cancel'],['[type=submit]','gs_modal_save_close'],['[data-collisions] legend','pulse_collision_steps'],['[data-preset-section] legend','evolution_presets'],['[data-sources] legend','pulse_sources']])dialog.querySelector(selector).textContent=getText(key);
  updatePresetButtons();
  refreshCollisions.forEach(refresh=>refresh());
  const sources=dialog.querySelector('[data-source-options]');sources.replaceChildren();
  for(const [mode,symbol] of [
   ['prime','ℙ'],
   ['fibonacci','Fₙ']
  ]){
   const selected=draft.sourceMode==='both'||draft.sourceMode===mode;
   const button=document.createElement('button');
   button.type='button';
   button.dataset.pulseSource=mode;
   button.setAttribute('aria-pressed',String(selected));
   button.setAttribute('aria-disabled',String(selected&&draft.sourceMode!=='both'));
   const notation=document.createElement('span');
   notation.className='pulse-source-symbol';
   notation.textContent=symbol;
   notation.setAttribute('aria-hidden','true');
   const label=document.createElement('span');
   label.textContent=getText('pulse_sources_'+mode);
   button.append(notation,label);
   button.onclick=()=>{
    if(selected&&draft.sourceMode!=='both')return;
    draft.sourceMode=selected?(mode==='prime'?'fibonacci':'prime'):'both';
    manualChange();
    render();
   };
   sources.append(button);
  }
 }
 const close=()=>dialog.close();
 dialog.querySelector('[data-close]').onclick=close;
 dialog.querySelector('[data-cancel]').onclick=close;
 dialog.querySelector('[data-reset]').onclick=()=>{
  for (const {key} of switches) sharedRules[key]=INITIAL_PULSE_RULES[key];
  editor.reset();
 };
 dialog.addEventListener('click',event=>{if(event.target===dialog)close();});
 dialog.querySelector('form').onsubmit=event=>{
  event.preventDefault();
  if(editor.commit())close();
 };
 onLanguageChange(()=>{if(dialog.open){render();editor.refresh();}});
 return {
  open(){
   const cycle=getCycle();
   draft={...cycle.slots[cycle.index]};
   sharedRules=getSharedRules();
   render();
   editor=bindPresetCycleEditor({
    toolbar,presets:presetButtons,iconButton,getText,
    state:{...cycle,yoursRules:draft},
    defaults:DEFAULT_PULSE_CYCLE_SLOTS,
    defaultSources:PULSE_PRESET_CYCLE,
    disableResetAtDefaults:true,
    renderSlotIcon:(svg,index)=>setPulseCycleGlyph(svg,PULSE_PRESET_CYCLE[index]),
    readRules:()=>draft,
    writeRules(rules){
     draft=rules;
     render();
    },
    save:(slots,index,sources)=>saveCycle(slots,index,sources,sharedRules)
   });
   toolbar.append(jitter.button,spread.button);
   dialog.showModal();
   dialog.querySelector('h2').tabIndex=-1;
   dialog.querySelector('h2').focus();
  }
 };
}
