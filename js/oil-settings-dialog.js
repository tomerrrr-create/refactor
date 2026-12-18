import {setFluidExperimentTitle} from './fluid-experiment-icons.js';
import {createFluidPresetPicker} from './fluid-presets.js';
import {INITIAL_OIL_RULES,validateOilRules} from './simulations/oil.js';

export function createOilSettingsDialog({getRules,saveRules,getText,getLang,onLanguageChange}){
 const dialog=document.createElement('dialog');
 dialog.id='oilSettingsDialog';
 dialog.className='erosion-settings-dialog ink-settings-dialog oil-settings-dialog';
 dialog.setAttribute('aria-labelledby','oilSettingsTitle');
 dialog.innerHTML='<form><header><h2 id="oilSettingsTitle"></h2><button type="button" data-close>×</button></header><p data-description></p><div data-oil-controls></div><footer><button type="button" data-reset></button><button type="button" data-cancel></button><button type="submit" class="save-btn"></button></footer></form>';
 document.body.append(dialog);
 let draft;
 const controlHost=dialog.querySelector('[data-oil-controls]');
 const presets=createFluidPresetPicker({kind:'oil',showDescriptions:false,getDraft:()=>draft,getLang,getText,onSelect:rules=>{
  draft=rules;
  refreshValues();
 }});
 controlHost.before(presets.element);

 const controls=Object.keys(INITIAL_OIL_RULES).map(key=>{
  const row=document.createElement('div');
  row.className='oil-setting-row';
  row.innerHTML=`<span id="oil-${key}-label"></span>
   <div class="oil-range-value" role="group" aria-labelledby="oil-${key}-label" dir="ltr">
    <button id="oil-${key}-decrease" type="button">−</button>
    <output id="oil-${key}" for="oil-${key}-decrease oil-${key}-increase"></output>
    <button id="oil-${key}-increase" type="button">+</button>
   </div>`;
  const label=row.querySelector('span');
  const output=row.querySelector('output');
  const [decrease,increase]=row.querySelectorAll('button');
  function adjust(step){
   draft[key]=Math.max(0,Math.min(100,draft[key]+step));
   refreshValues();
   presets.sync();
  }
  decrease.onclick=()=>adjust(-1);
  increase.onclick=()=>adjust(1);
  controlHost.append(row);
  return {key,label,output,decrease,increase};
 });

 function refreshValues(){
  for(const {key,output,decrease,increase} of controls){
   const value=draft[key];
   output.value=value+'%';
   decrease.disabled=value===0;
   increase.disabled=value===100;
  }
 }

 function render(){
  dialog.dir=getLang()==='he'?'rtl':'ltr';
  setFluidExperimentTitle(dialog.querySelector('h2'),'oil',getText('help_oil'));
  dialog.querySelector('[data-description]').textContent=getText('oil_description');
  dialog.querySelector('[data-close]').setAttribute('aria-label',getText('saveModal_close'));
  dialog.querySelector('[data-reset]').textContent=getText('evolution_reset_default');
  dialog.querySelector('[data-cancel]').textContent=getText('gs_modal_cancel');
  dialog.querySelector('[type=submit]').textContent=getText('gs_modal_save_close');
  for(const {key,label,decrease,increase} of controls){
   label.textContent=getText('oil_'+key);
   decrease.setAttribute('aria-label',getText('pulse_step_decrease')+' · '+label.textContent);
   increase.setAttribute('aria-label',getText('pulse_step_increase')+' · '+label.textContent);
  }
  presets.render();
  refreshValues();
 }

 const close=()=>dialog.close();
 dialog.querySelector('[data-close]').onclick=close;
 dialog.querySelector('[data-cancel]').onclick=close;
 dialog.querySelector('[data-reset]').onclick=()=>{
  draft={...INITIAL_OIL_RULES};
  refreshValues();
  presets.sync();
 };
 dialog.addEventListener('click',event=>{if(event.target===dialog)close();});
 dialog.querySelector('form').addEventListener('submit',event=>{
  event.preventDefault();
  if(saveRules(validateOilRules(draft))!==false)close();
 });
 onLanguageChange(()=>{if(dialog.open)render();});
 return {
  open(){
   draft=validateOilRules(getRules());
   render();
   dialog.showModal();
   dialog.querySelector('h2').tabIndex=-1;
   dialog.querySelector('h2').focus();
  }
 };
}
