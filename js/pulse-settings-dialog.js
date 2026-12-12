import {DEFAULT_PULSE_CYCLE_SLOTS,PULSE_PRESETS,PULSE_PRESET_CYCLE,validatePulseRules} from './simulations/pulse-sparks.js';
import {bindPresetCycleEditor} from './preset-cycle-editor.js';

const SETTINGS_ONLY_PRESETS = Object.keys(PULSE_PRESETS).filter(id => !PULSE_PRESET_CYCLE.includes(id));

export function createPulseSettingsDialog({getRules,getCycle,saveCycle,iconButton,getText,getLang,onLanguageChange}) {
 const dialog=document.createElement('dialog');dialog.id='pulseSettingsDialog';dialog.className='erosion-settings-dialog ink-settings-dialog pulse-settings-dialog';dialog.setAttribute('aria-labelledby','pulseSettingsTitle');
 dialog.innerHTML='<form><header><h2 id="pulseSettingsTitle"></h2><button type="button" data-close>×</button></header><div data-cycle-toolbar class="preset-cycle-toolbar"></div><fieldset data-sources><legend></legend><div data-source-options></div></fieldset><fieldset data-collisions><legend></legend><p data-steps-hint></p><div data-steps></div></fieldset><fieldset data-preset-section><legend></legend><div data-presets class="pulse-presets"></div></fieldset><footer><button type="button" data-reset></button><button type="button" data-cancel></button><button type="submit" class="save-btn"></button></footer></form>';
 document.body.append(dialog);
 let draft,editor;
 const toolbar=dialog.querySelector('[data-cycle-toolbar]');
 const visibility=document.createElement('button');
 visibility.type='button';
 visibility.className='cycle-slot-button';
 visibility.dataset.showPulses='';
 visibility.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12h4l2.5-6 4 12 2.5-6H21"/></svg>';
 function updateVisibility(){
  visibility.title=getText('pulse_show_signals');
  visibility.setAttribute('aria-label',visibility.title);
  visibility.setAttribute('aria-pressed',String(draft.showPulses));
 }
 visibility.onclick=()=>{
  draft.showPulses=!draft.showPulses;
  updateVisibility();
 };
 const presets=dialog.querySelector('[data-presets]');
 const presetButtons=[];
 for(const id of [...PULSE_PRESET_CYCLE,...SETTINGS_ONLY_PRESETS]){
  const button=document.createElement('button');
  button.type='button';
  button.dataset.pulsePreset=id;
  const rules=PULSE_PRESETS[id];
  button.onclick=()=>{
   if(id==='undertow')draft.showPulses=false;
   editor.selectPreset(id,rules);
  };
  presetButtons.push({button,source:id,rules});
  presets.append(button);
 }
 function updatePresetButtons(){
  for(const {button,source,rules} of presetButtons){
   button.textContent=getText('pulse_preset_'+source);
   button.setAttribute('aria-pressed',String(Object.keys(rules).every(key=>key==='showPulses'||rules[key]===draft[key])));
  }
 }
 function manualChange(){
  draft=validatePulseRules({...draft,collisionPolicy:'priority'});
  editor.manualChange();
  updatePresetButtons();
 }
 function addRange(host,key,labelKey,min,max){
  const collision=min<0;
  const id='pulse-'+key;
  const row=document.createElement('div');
  row.className='pulse-step-row';
  row.innerHTML=`<div class="pulse-range-heading">
    <label for="${id}"></label>
    <div class="pulse-range-value" dir="ltr">
     ${collision?'<button type="button" data-decrease>−</button>':''}
     <output for="${id}" aria-live="off"></output>
     ${collision?'<button type="button" data-increase>+</button>':''}
    </div>
   </div>
   <div class="pulse-range-track" dir="ltr">
    <input id="${id}" type="range" min="${min}" max="${max}" step="1">
    ${collision?'<span aria-hidden="true">0</span>':''}
   </div>`;
  const label=row.querySelector('label');
  const input=row.querySelector('input');
  const output=row.querySelector('output');
  const decrease=row.querySelector('[data-decrease]');
  const increase=row.querySelector('[data-increase]');
  if(collision)input.dataset.pulseStep=key;
  else input.dataset.pulseInterval='';
  host.append(row);

  function refreshValue(){
   const value=draft[key];
   input.value=value;
   output.value=collision&&value>0?'+'+value:String(value).replace('-','−');
   if(collision){
    decrease.disabled=input.disabled||value===min;
    increase.disabled=input.disabled||value===max;
   }
  }
  function setValue(value){
   draft[key]=value;
   manualChange();
   refreshValue();
  }
  input.oninput=()=>setValue(input.valueAsNumber);
  if(collision){
   decrease.onclick=()=>setValue(draft[key]-1);
   increase.onclick=()=>setValue(draft[key]+1);
  }
  return ()=>{
   label.textContent=getText(labelKey);
   if(collision){
    input.disabled=draft.sourceMode!=='both'&&key!==(draft.sourceMode==='prime'?'primePrime':'fibonacciFibonacci');
    decrease.setAttribute('aria-label',getText('pulse_step_decrease')+' · '+label.textContent);
    increase.setAttribute('aria-label',getText('pulse_step_increase')+' · '+label.textContent);
   }
   refreshValue();
  };
 }
 const refreshInterval=addRange(dialog.querySelector('[data-sources]'),'emissionInterval','pulse_emission_interval',8,64);
 const steps=dialog.querySelector('[data-steps]');
 const refreshCollisions=['primeFibonacci','fibonacciFibonacci','primePrime'].map(key=>addRange(steps,key,'pulse_step_'+key,-264,264));
 function render(){
  dialog.dir=getLang()==='he'?'rtl':'ltr';dialog.querySelector('h2').textContent=getText('help_pulseSparks');updateVisibility();dialog.querySelector('[data-close]').setAttribute('aria-label',getText('saveModal_close'));
  for(const [selector,key] of [['[data-reset]','evolution_reset_default'],['[data-cancel]','gs_modal_cancel'],['[type=submit]','gs_modal_save_close'],['[data-collisions] legend','pulse_collision_steps'],['[data-preset-section] legend','evolution_presets'],['[data-sources] legend','pulse_sources'],['[data-steps-hint]','pulse_steps_hint']])dialog.querySelector(selector).textContent=getText(key);
  updatePresetButtons();
  refreshInterval();
  refreshCollisions.forEach(refresh=>refresh());
  const sources=dialog.querySelector('[data-source-options]');sources.replaceChildren();
  for(const [mode,symbol,sequence] of [
   ['prime','ℙ','2 · 3 · 5 · 7 · …'],
   ['fibonacci','Fₙ','1 · 1 · 2 · 3 · …']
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
   const ranks=document.createElement('bdi');
   ranks.className='pulse-source-sequence';
   ranks.dir='ltr';
   ranks.textContent=sequence;
   ranks.setAttribute('aria-hidden','true');
   button.append(notation,label,ranks);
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
  const index=Number(toolbar.querySelector('[aria-pressed="true"]').dataset.cycleSlot);
  editor.selectPreset(PULSE_PRESET_CYCLE[index],DEFAULT_PULSE_CYCLE_SLOTS[index]);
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
   draft={...cycle.slots[cycle.index],showPulses:getRules().showPulses};
   render();
   editor=bindPresetCycleEditor({
    toolbar,presets:presetButtons,iconButton,getText,
    state:{...cycle,yoursRules:draft},
    defaults:DEFAULT_PULSE_CYCLE_SLOTS,
    defaultSources:PULSE_PRESET_CYCLE,
    renderSlotIcon(svg,index){
     for(const glyph of svg.querySelectorAll('[data-pulse-glyph]')){
      glyph.style.display=glyph.dataset.pulseGlyph===PULSE_PRESET_CYCLE[index]?'':'none';
     }
    },
    readRules:()=>draft,
    writeRules(rules){
     draft={...rules,showPulses:draft.showPulses};
     render();
    },
    save:(slots,index,sources)=>saveCycle(slots,index,sources,draft.showPulses)
   });
   toolbar.append(visibility);
   dialog.showModal();
   dialog.querySelector('h2').tabIndex=-1;
   dialog.querySelector('h2').focus();
  }
 };
}
