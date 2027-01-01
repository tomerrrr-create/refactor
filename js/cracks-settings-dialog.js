import { moveSettingsResetDot, renderSettingsResetDot, settingsMatch } from './settings-reset-dot.js';
import { focusSettingsHeading } from './dialog-focus.js';
import { onLanguageChange } from './i18n.js';
import { CRYSTAL_PATHS_ICON_PATH, INITIAL_CRACKS_GROWTH, CRACKS_GROWTH_PRESETS, getCracksPresetId, DEFAULT_CRACKS_MATERIAL, validateCracksMaterial, validateCracksGrowth, validateCracksArea } from './cracks-settings.js';
const growthControls = [
    {field:'branchChance',id:'cracksBranchChance',key:'cracks_branch_chance',min:0,max:100,step:5,percent:true},
    {field:'branchInterval',id:'cracksBranchInterval',key:'cracks_branch_interval',min:1,max:40,step:1},
    {field:'curvature',id:'cracksCurvature',key:'cracks_curvature',min:0,max:200,step:5,percent:true}
];
const materialControl = {field:'strength',id:'cracksMaterialStrength',key:'cracks_material_strength',min:0,max:100,step:5,percent:true};

function stepperMarkup({id}) {
    return `<div class="cracks-control">
        <span id="${id}Label"></span>
        <div class="cracks-stepper" dir="ltr" role="group" aria-labelledby="${id}Label">
            <button type="button" id="${id}-decrease" data-step="-1">−</button>
            <output id="${id}" for="${id}-decrease ${id}-increase"></output>
            <button type="button" id="${id}-increase" data-step="1">+</button>
        </div>
    </div>`;
}
// Symbol colors sampled from New-York Autumn and Autumn into Winter.
const presetArt = {
    'first-whisper': { ink:'#CD853F', path:'M20 36C18 27 20 17 25 9M20 27C12 26 10 21 9 17M21 21C29 21 33 17 35 12' },
    'quiet-flow': { ink:'#607D8B', path:'M7 18C15 7 25 29 37 16M7 29C15 18 25 40 37 27' },
    'crystal-paths': { ink:'#91A0A6', path:CRYSTAL_PATHS_ICON_PATH },
    'fibonacci-bloom': { ink:'#6B8E23', path:'M22 23C22 19 28 19 28 24C28 31 17 32 14 25C9 14 25 6 34 15C47 28 28 46 12 34C-2 23 9 6 20 5' },
    'parsley': { ink:'#8F9779', path:'M22 38V17M22 30C14 29 9 24 8 17M14 26 7 25M12 23 13 15M22 25C30 24 35 20 36 13M30 23 36 25M33 20 29 14M22 20C15 17 15 10 18 6M17 14 11 11M22 20C28 16 29 10 25 6M28 13 34 8M22 17 22 5' }
};
export function createCracksSettingsDialog(app) {
    const dialog=document.createElement('dialog');
    dialog.id='cracksSettingsDialog';dialog.className='cracks-settings-dialog';
    dialog.setAttribute('aria-labelledby','cracksSettingsTitle');
    dialog.innerHTML=`<form>
      <header class="cracks-settings-header">
        <h2 id="cracksSettingsTitle"></h2>
        <button type="button" data-close>×</button>
      </header>
      <section class="settings-cycle-selection" data-settings-cycle-intro>
        <div class="preset-cycle-toolbar cracks-area-options" role="group" aria-label="">
          <button type="button" class="cycle-slot-button" data-cracks-area="all"></button>
          <button type="button" class="cycle-slot-button" data-cracks-area="dead"></button>
        </div>
        <p class="settings-cycle-current" aria-live="polite"></p>
      </section>
      <div class="cracks-settings-body">
        <section class="cracks-settings-panel cracks-presets-panel" aria-labelledby="cracksPresetsTitle">
          <div class="cracks-presets-heading"><h3 id="cracksPresetsTitle"></h3><span id="cracksPresetCustom" role="status"></span></div>
          <div class="cracks-preset-grid" role="group" aria-labelledby="cracksPresetsTitle">${CRACKS_GROWTH_PRESETS.map(p=>`<button type="button" data-cracks-preset="${p.id}" aria-pressed="false" style="--preset-ink:${presetArt[p.id].ink}"><span class="cracks-preset-symbol"><svg viewBox="0 0 44 44" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${presetArt[p.id].path}"/></svg></span><span class="cracks-preset-name"></span></button>`).join('')}</div>
        </section>
        <section class="cracks-settings-panel cracks-growth-panel">
          ${growthControls.map(stepperMarkup).join('')}
        </section>
        <section class="cracks-settings-panel cracks-material-panel" aria-labelledby="cracksMaterialStrengthLabel">
          ${stepperMarkup(materialControl)}
        </section>
      </div>
      <footer class="cracks-settings-actions"><button type="button" data-cancel></button><button type="submit" class="save-btn"></button><button type="button" data-reset></button></footer>
    </form>`;
    const areaOptions = dialog.querySelector('.cracks-area-options');
    const areaButtons = [...areaOptions.querySelectorAll('[data-cracks-area]')];
    for (const button of areaButtons) {
        const icon = app.dom.btnContour.querySelector('svg').cloneNode(true);
        icon.setAttribute('aria-hidden','true');
        icon.querySelector('.cracks-area-mark').setAttribute('opacity',button.dataset.cracksArea==='dead'?'1':'0');
        button.prepend(icon);
    }
    document.body.append(dialog);
    const currentMode = dialog.querySelector('.settings-cycle-current');
    const materialPanel = dialog.querySelector('.cracks-material-panel');
    let draft = null;
    const steppers = [...growthControls, materialControl].map(control => {
        const {id, field, min, max, step} = control;
        const output = dialog.querySelector('#' + id);
        const label = dialog.querySelector('#' + id + 'Label');
        const [decrease, increase] = output.parentElement.querySelectorAll('button');
        for (const button of [decrease, increase]) {
            button.addEventListener('click', () => {
                const direction = Number(button.dataset.step);
                const offset = (draft[field] - min) / step;
                const lastStep = direction > 0 ? Math.floor(offset) : Math.ceil(offset);
                draft[field] = Math.min(max, Math.max(min, min + (lastStep + direction) * step));
                render();
            });
        }
        return {control, output, label, decrease, increase};
    });
    const reset = moveSettingsResetDot(dialog.querySelector('[data-reset]'), areaOptions);
    function render(){
        dialog.dir=app.getCurrentLang()==='he'?'rtl':'ltr';
        dialog.querySelector('h2').textContent=app.getText('cracks_settings_title');
        dialog.querySelector('[data-close]').setAttribute('aria-label',app.getText('saveModal_close'));
        const { area: selectedArea, ...settings } = draft ?? {};
        renderSettingsResetDot(reset, app.getText, !draft || settingsMatch(
            {...settings, enabled: settings.strength > 0}, {...DEFAULT_CRACKS_MATERIAL, ...INITIAL_CRACKS_GROWTH}));
        dialog.querySelector('[data-cancel]').textContent=app.getText('gs_modal_cancel');
        dialog.querySelector('[type=submit]').textContent=app.getText('gs_modal_save_close');
        dialog.querySelector('#cracksPresetsTitle').textContent=app.getText('cracks_presets_title');
        areaOptions.setAttribute('aria-label',app.getText('cracks_area'));
        if(!draft)return;
        const area=validateCracksArea(selectedArea);
        for(const button of areaButtons){
            button.title=app.getText('cracks_area_'+button.dataset.cracksArea);
            button.setAttribute('aria-label',button.title);
            button.setAttribute('aria-pressed',String(button.dataset.cracksArea===area));
        }
        const modeName = app.getText('cracks_area_' + area);
        if (currentMode.textContent !== modeName) currentMode.textContent = modeName;
        materialPanel.toggleAttribute('data-unavailable', area === 'dead');
        const selected=getCracksPresetId(Object.fromEntries(growthControls.map(c=>[c.field,draft[c.field]])));
        const custom=dialog.querySelector('#cracksPresetCustom');custom.textContent=app.getText('cracks_preset_custom');custom.hidden=selected!==null;
        for(const p of CRACKS_GROWTH_PRESETS){
            const button=dialog.querySelector('[data-cracks-preset="'+p.id+'"]');
            button.querySelector('.cracks-preset-name').textContent=app.getText(p.key);
            button.setAttribute('aria-pressed',String(selected===p.id));
            button.title=app.getText(p.key);
            button.setAttribute('aria-label',app.getText(p.key)+': '+app.getText('cracks_branch_chance')+' '+p.values.branchChance+'%, '+app.getText('cracks_branch_interval')+' '+p.values.branchInterval+', '+app.getText('cracks_curvature')+' '+p.values.curvature+'%');
        }
        for (const {control, output, label, decrease, increase} of steppers) {
            const {field, key, min, max, percent} = control;
            const name = app.getText(key);
            const value = draft[field];
            const display = value + (percent ? '%' : '');
            const unavailable = control === materialControl && area === 'dead';
            label.textContent = name;
            if (output.value !== display) output.value = display;
            decrease.setAttribute('aria-label', app.getText('cracks_step_decrease') + ' · ' + name);
            increase.setAttribute('aria-label', app.getText('cracks_step_increase') + ' · ' + name);
            decrease.disabled = unavailable || value <= min;
            increase.disabled = unavailable || value >= max;
        }
    }
    for(const p of CRACKS_GROWTH_PRESETS)dialog.querySelector('[data-cracks-preset="'+p.id+'"]').addEventListener('click',()=>{Object.assign(draft,p.values);render();});
    for(const button of areaButtons)button.addEventListener('click',()=>{draft.area=button.dataset.cracksArea;render();});
    for(const selector of ['[data-close]','[data-cancel]'])dialog.querySelector(selector).addEventListener('click',()=>dialog.close());
    dialog.querySelector('[data-reset]').addEventListener('click',()=>{draft={...DEFAULT_CRACKS_MATERIAL,...INITIAL_CRACKS_GROWTH,area:draft.area};render();});
    dialog.querySelector('form').addEventListener('submit',event=>{event.preventDefault();const material=validateCracksMaterial({enabled:draft.strength>0,strength:draft.strength});const growth=validateCracksGrowth({...Object.fromEntries(growthControls.map(c=>[c.field,draft[c.field]])),area:validateCracksArea(draft.area)});if(app.saveCracksSettings(material,growth)!==false)dialog.close();});
    dialog.addEventListener('close',()=>{draft=null;app.dom.btnContour.focus({preventScroll:true});});
    const outside=e=>{const r=dialog.getBoundingClientRect();return e.target===dialog&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom);};
    let startedOutside=false;dialog.addEventListener('pointerdown',e=>{startedOutside=outside(e);});dialog.addEventListener('click',e=>{if(startedOutside&&outside(e))dialog.close();startedOutside=false;});
    onLanguageChange(render);
    return {dialog,open(){if(dialog.open||!app.canEditCracksSettings())return;draft=app.getCracksSettings();if(!draft.enabled)draft.strength=0;render();dialog.showModal();dialog.querySelector('form').scrollTop=0;focusSettingsHeading(dialog);}};
}
