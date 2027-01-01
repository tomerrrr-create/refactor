import { moveSettingsResetDot, renderSettingsResetDot, settingsMatch } from './settings-reset-dot.js';
import { RESONANCE_MAPS } from './vortices-modes.js';
import { DEFAULT_RESONANCE_CYCLE } from './resonance-cycle.js';
import { focusSettingsHeading } from './dialog-focus.js';
import {INITIAL_CYMATICS_RULES,CYMATICS_RESONANCE_MAPS,validateCymaticsRules,createCymaticsFrequencies,rememberCymaticsFrequency,createCymaticsStrengths,rememberCymaticsStrength,selectCymaticsMap} from './cymatics-settings.js';
export function createCymaticsSettingsDialog({getRules,getFrequencies=()=>({}),getStrengths=()=>({}),saveRules,canEdit,getCycle=()=>null,saveCycle,getMaps=()=>RESONANCE_MAPS,getTrigger=()=>document.getElementById('btnCymatics'),getText,getLang,onLanguageChange}){
    const dialog=document.createElement('dialog');dialog.id='cymaticsSettingsDialog';dialog.className='resonance-settings-dialog';dialog.setAttribute('aria-labelledby','cymaticsSettingsTitle');
    dialog.innerHTML=`<form>
      <header class="cracks-settings-header"><h2 id="cymaticsSettingsTitle"></h2><button type="button" data-close>×</button></header>
      <section data-settings-cycle-intro class="cymatics-maps">
        <p id="cymaticsMapLabel" class="sr-only"></p>
        <div class="preset-cycle-toolbar resonance-map-grid" role="group" aria-labelledby="cymaticsMapLabel"></div>
        <p class="resonance-current-map"></p>
      </section>
      <div class="cracks-settings-body">
        <section class="cracks-settings-panel cracks-growth-panel">
          <div class="cracks-control cymatics-frequency"><label for="cymaticsFrequency"></label><output for="cymaticsFrequency"></output><input id="cymaticsFrequency" type="range" min="0" max="1000" step="1"></div>
          <div class="cracks-control"><label for="cymaticsStrength"></label><output for="cymaticsStrength"></output><input id="cymaticsStrength" type="range" min="10" max="100" step="5"></div>
        </section>
        <div class="cymatics-phase"><label for="cymaticsPhaseMotion"><input id="cymaticsPhaseMotion" type="checkbox"><span></span></label></div>
      </div>
      <footer class="cracks-settings-actions"><button type="button" data-cancel></button><button type="submit" class="save-btn"></button><button type="button" data-reset></button></footer>
    </form>`;
    document.body.append(dialog);let draft=null,draftFrequencies=null,draftStrengths=null,allowedMaps=[],trigger=null;
    let cycleDraft=null,rulesChanged=false;
    const strength=dialog.querySelector('#cymaticsStrength');
    const frequency=dialog.querySelector('#cymaticsFrequency');
    const maps=dialog.querySelector('.resonance-map-grid');
    const defaultFrequencies=createCymaticsFrequencies(), defaultStrengths=createCymaticsStrengths();
    const mapOptions=[];
    for(const name of RESONANCE_MAPS){
        const version=CYMATICS_RESONANCE_MAPS[name];
        const card=document.createElement('div');card.className='resonance-map-option';
        const b=document.createElement('button');b.type='button';b.className='cycle-slot-button';b.dataset.cymaticsMap=name;
        const icon=document.querySelector(`#btnCymatics > [data-cymatics-map-icon="${name}"], #btnInk > [data-vortices-icon="${name}"]`);
        b.append(icon.cloneNode(true));
        b.addEventListener('click',()=>{if(!draft||!allowedMaps.includes(name))return;rulesChanged=true;const selected=selectCymaticsMap(draft,version,draftFrequencies,draftStrengths);draft=selected.rules;draftFrequencies=selected.frequencies;draftStrengths=selected.strengths;render();});
        const toggle=document.createElement('label');toggle.className='toolbar-cycle-toggle resonance-cycle-toggle';
        const input=document.createElement('input');input.type='checkbox';input.value=String(version);input.dataset.resonanceCycle=name;
        const check=document.createElement('span');check.textContent='✓';check.setAttribute('aria-hidden','true');
        toggle.append(input,check);card.append(b,toggle);maps.append(card);
        mapOptions.push({name,version,card,b,toggle,input});
        input.addEventListener('change',()=>{
            if(!cycleDraft)return;
            if(input.checked)cycleDraft.add(version);else cycleDraft.delete(version);
            render();
        });
    }
    const reset=moveSettingsResetDot(dialog.querySelector('[data-reset]'), maps);
    frequency.addEventListener('input',()=>{rulesChanged=true;draft.frequency=Math.round(20*Math.pow(1000,Number(frequency.value)/1000));draftFrequencies=rememberCymaticsFrequency(draftFrequencies,draft);render();});
    const motion=dialog.querySelector('#cymaticsPhaseMotion');
    motion.addEventListener('change',()=>{rulesChanged=true;draft.phaseMotion=motion.checked;render();});
    function render(){
        dialog.querySelector('.cymatics-phase span').textContent=getText('cymatics_phase_motion');
        motion.checked=Boolean(draft?.phaseMotion);
        dialog.querySelector('#cymaticsMapLabel').textContent=getText('cymatics_map');
        const selectedMap = mapOptions.find(({version}) => version === draft.resonanceVersion);
        dialog.querySelector('.resonance-current-map').textContent = selectedMap ? getText('cymatics_map_'+selectedMap.name) : '';
        for(const {name,version,card,b,toggle,input} of mapOptions){
            card.hidden=b.hidden=!allowedMaps.includes(name);
            toggle.hidden=cycleDraft===null;
            const text=getText('cymatics_map_'+name);
            b.title=text;
            b.setAttribute('aria-label',text);
            b.setAttribute('aria-pressed',String(draft.resonanceVersion===version));
            input.setAttribute('aria-label',getText('geometric_flow_cycle_title')+' · '+text);
            input.checked=cycleDraft?.has(version)??false;
            input.disabled=Boolean(input.checked && cycleDraft?.size === 1);
        }
        dialog.querySelector('label[for=cymaticsFrequency]').textContent=getText('cymatics_frequency');
        {frequency.value=Math.round(1000*Math.log(draft.frequency/20)/Math.log(1000));frequency.setAttribute('aria-valuetext',draft.frequency+' Hz');frequency.style.setProperty('--range-fill',Number(frequency.value)/10+'%');dialog.querySelector('output[for=cymaticsFrequency]').value=draft.frequency+' Hz';}

        dialog.dir=getLang()==='he'?'rtl':'ltr';dialog.querySelector('h2').textContent=getText('cymatics_title');
        dialog.querySelector('label[for=cymaticsStrength]').textContent=getText('cymatics_strength');
        renderSettingsResetDot(reset, getText,
            Boolean(draft.phaseMotion) === Boolean(INITIAL_CYMATICS_RULES.phaseMotion) &&
            (!cycleDraft || settingsMatch([...cycleDraft].sort(), [...DEFAULT_RESONANCE_CYCLE].sort())) &&
            allowedMaps.every(name => draftFrequencies[name] === defaultFrequencies[name] && draftStrengths[name] === defaultStrengths[name]));
        for(const [s,key] of [['[data-cancel]','gs_modal_cancel'],['[type=submit]','gs_modal_save_close']])dialog.querySelector(s).textContent=getText(key);
        dialog.querySelector('[data-close]').setAttribute('aria-label',getText('saveModal_close'));
        if(draft){strength.value=draft.strength;strength.setAttribute('aria-valuetext',draft.strength+'%');strength.style.setProperty('--range-fill',(draft.strength-10)/90*100+'%');dialog.querySelector('output[for=cymaticsStrength]').value=draft.strength+'%';}
    }
    strength.addEventListener('input',()=>{rulesChanged=true;draft.strength=Number(strength.value);draftStrengths=rememberCymaticsStrength(draftStrengths,draft);render();});
    for(const selector of ['[data-close]','[data-cancel]'])dialog.querySelector(selector).addEventListener('click',()=>dialog.close());
    reset.addEventListener('click',()=>{
        rulesChanged=true;
        const frequencies=createCymaticsFrequencies(), strengths=createCymaticsStrengths();
        for (const name of allowedMaps) {
            draftFrequencies[name]=frequencies[name];
            draftStrengths[name]=strengths[name];
        }
        if (cycleDraft) cycleDraft = new Set(DEFAULT_RESONANCE_CYCLE);
        const version = draft.resonanceVersion;
        const map = allowedMaps.find(name => CYMATICS_RESONANCE_MAPS[name] === version);
        const reset=selectCymaticsMap({...INITIAL_CYMATICS_RULES,resonanceVersion:version,
            frequency:frequencies[map], strength:strengths[map]},version,draftFrequencies,draftStrengths);
        draft=reset.rules;draftFrequencies=reset.frequencies;draftStrengths=reset.strengths;render();
    });
    dialog.querySelector('form').addEventListener('submit',e=>{
        e.preventDefault();
        if(!canEdit()||cycleDraft?.size===0)return;
        if(rulesChanged&&saveRules(validateCymaticsRules(draft),draftFrequencies,draftStrengths)===false)return;
        if(cycleDraft&&saveCycle([...cycleDraft])===false)return;
        dialog.close();
    });
    const outside=e=>{const r=dialog.getBoundingClientRect();return e.target===dialog&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom);};let beganOutside=false;
    dialog.addEventListener('pointerdown',e=>{beganOutside=outside(e);});dialog.addEventListener('click',e=>{if(beganOutside&&outside(e))dialog.close();beganOutside=false;});
    dialog.addEventListener('close',()=>{draft=null;draftFrequencies=null;draftStrengths=null;trigger?.focus({preventScroll:true});trigger=null;});onLanguageChange(()=>{if(dialog.open)render();});
    return {dialog,open(){if(!canEdit()||dialog.open)return;allowedMaps=getMaps();trigger=getTrigger();const rules=getRules(),enabled=getCycle();cycleDraft=enabled===null?null:new Set(enabled);rulesChanged=false;draft={...rules,resonanceVersion:rules.resonanceVersion??CYMATICS_RESONANCE_MAPS.diagonal};delete draft.pattern;draftFrequencies=rememberCymaticsFrequency(getFrequencies(),draft);draftStrengths=rememberCymaticsStrength(getStrengths(),draft);render();dialog.showModal();dialog.querySelector('form').scrollTop=0;focusSettingsHeading(dialog);}};
}
