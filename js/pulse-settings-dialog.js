import {DEFAULT_PULSE_RULES,PULSE_PRESETS,PULSE_OFFSET_MODES,PULSE_SOURCE_MODES,validatePulseRules} from './simulations/pulse-sparks.js';
export function createPulseSettingsDialog({getRules,saveRules,getText,getLang,onLanguageChange}) {
 const dialog=document.createElement('dialog');dialog.id='pulseSettingsDialog';dialog.className='erosion-settings-dialog ink-settings-dialog pulse-settings-dialog';dialog.setAttribute('aria-labelledby','pulseSettingsTitle');
 dialog.innerHTML='<form><header><h2 id="pulseSettingsTitle"></h2><button type="button" data-close>×</button></header><p data-description></p><div data-presets class="pulse-presets"></div><fieldset data-sources><legend></legend><div data-source-options></div></fieldset><fieldset data-collisions><legend></legend><p data-steps-hint></p><div data-steps></div></fieldset><label class="pulse-visibility"><input type="checkbox" data-show-pulses><span data-show-label></span></label><fieldset data-offset><legend></legend><div data-offset-options></div></fieldset><footer><button type="button" data-reset></button><button type="button" data-cancel></button><button type="submit" class="save-btn"></button></footer></form>';
 document.body.append(dialog);let draft;
 function render(){
  dialog.dir=getLang()==='he'?'rtl':'ltr';dialog.querySelector('h2').textContent=getText('help_pulseSparks');dialog.querySelector('[data-description]').textContent=getText('pulse_description');dialog.querySelector('[data-show-label]').textContent=getText('pulse_show_signals');const visibility=dialog.querySelector('[data-show-pulses]');visibility.checked=draft.showPulses;visibility.onchange=()=>{draft.showPulses=visibility.checked;};dialog.querySelector('[data-close]').setAttribute('aria-label',getText('saveModal_close'));
  for(const [selector,key] of [['[data-reset]','evolution_reset_default'],['[data-cancel]','gs_modal_cancel'],['[type=submit]','gs_modal_save_close'],['[data-collisions] legend','pulse_collision_steps'],['[data-offset] legend','pulse_offset'],['[data-sources] legend','pulse_sources'],['[data-steps-hint]','pulse_steps_hint']])dialog.querySelector(selector).textContent=getText(key);
  const presets=dialog.querySelector('[data-presets]');presets.replaceChildren();
  for(const [id,rules] of Object.entries(PULSE_PRESETS)){
   const button=document.createElement('button');button.type='button';button.dataset.pulsePreset=id;button.textContent=getText('pulse_preset_'+id);button.setAttribute('aria-pressed',String(Object.keys(rules).filter(key=>key!=='showPulses').every(key=>rules[key]===draft[key])));button.onclick=()=>{draft={...rules,showPulses:draft.showPulses};render();};presets.append(button);
  }
  const sources=dialog.querySelector('[data-source-options]');sources.replaceChildren();
  for(const mode of PULSE_SOURCE_MODES){const button=document.createElement('button');button.type='button';button.dataset.pulseSource=mode;button.textContent=getText('pulse_sources_'+mode);button.setAttribute('aria-pressed',String(draft.sourceMode===mode));button.onclick=()=>{draft.sourceMode=mode;render();};sources.append(button);}
  const steps=dialog.querySelector('[data-steps]');steps.replaceChildren();
  for(const key of ['primePrime','fibonacciFibonacci','primeFibonacci','mixed']){
   const label=document.createElement('label');label.className='pulse-step-row';label.htmlFor='pulse-step-'+key;const title=document.createElement('span');title.textContent=getText('pulse_step_'+key);const input=document.createElement('input');input.type='number';input.required=true;input.min='-264';input.max='264';input.step='1';input.id=label.htmlFor;input.dataset.pulseStep=key;input.value=draft[key];input.oninput=()=>{if(input.value!==''&&input.validity.valid){draft[key]=Number(input.value);presets.querySelectorAll('button').forEach(button=>button.setAttribute('aria-pressed','false'));}};label.append(title,input);steps.append(label);
  }
  const offsets=dialog.querySelector('[data-offset-options]');offsets.replaceChildren();
  for(const mode of PULSE_OFFSET_MODES){
   const button=document.createElement('button');button.type='button';button.dataset.pulseOffset=mode;button.setAttribute('aria-pressed',String(draft.offsetMode===mode));const title=document.createElement('strong'),description=document.createElement('span');title.textContent=getText('pulse_offset_'+mode);description.textContent=getText('pulse_offset_'+mode+'_description');button.append(title,description);button.onclick=()=>{draft.offsetMode=mode;render();};offsets.append(button);
  }
 }
 const close=()=>dialog.close();dialog.querySelector('[data-close]').onclick=close;dialog.querySelector('[data-cancel]').onclick=close;dialog.querySelector('[data-reset]').onclick=()=>{draft={...DEFAULT_PULSE_RULES};render();};dialog.addEventListener('click',event=>{if(event.target===dialog)close();});dialog.querySelector('form').onsubmit=event=>{event.preventDefault();if(saveRules(validatePulseRules(draft))!==false)close();};onLanguageChange(()=>{if(dialog.open)render();});
 return {open(){draft=validatePulseRules(getRules());render();dialog.showModal();dialog.querySelector('h2').tabIndex=-1;dialog.querySelector('h2').focus();}};
}
