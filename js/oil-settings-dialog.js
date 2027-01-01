import {createFluidPresetPicker} from './fluid-presets.js';
import {INITIAL_OIL_RULES,validateOilRules} from './simulations/oil.js';

export function createOilSettingsFields({getText,getLang,onChange=()=>{}}) {
 const element=document.createElement('section');
 element.className='oil-settings-fields';
 const controlHost=document.createElement('div');
 controlHost.dataset.oilControls='';
 element.append(controlHost);
 let draft;
 const presets=createFluidPresetPicker({kind:'oil',showDescriptions:false,getDraft:()=>draft,getLang,getText,onSelect:rules=>{
  draft=rules;
  refreshValues();
  onChange();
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
   onChange();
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
  for(const {key,label,decrease,increase} of controls){
   label.textContent=getText('oil_'+key);
   decrease.setAttribute('aria-label',getText('pulse_step_decrease')+' · '+label.textContent);
   increase.setAttribute('aria-label',getText('pulse_step_increase')+' · '+label.textContent);
  }
  presets.render();
  refreshValues();
 }

 return {
  element,
  render,
  load(value){ draft=validateOilRules(value); render(); },
  reset(){ draft={...INITIAL_OIL_RULES}; refreshValues(); presets.sync(); },
  read(){ return validateOilRules(draft); }
 };
}
