import { focusSettingsHeading } from './dialog-focus.js';
import { DEFAULT_POLYRHYTHM_RATIO, DEFAULT_POLYRHYTHM_ROTATION, POLYRHYTHM_MAX_BEATS,
    POLYRHYTHM_MAX_BLOCK_SIZE, POLYRHYTHM_MAX_ROTATION_STEPS } from './simulations/polyrhythm.js';

export const DEFAULT_POLYRHYTHM_BLEND = true;

const PRESETS = {
    standard:{ratio:DEFAULT_POLYRHYTHM_RATIO,rotation:DEFAULT_POLYRHYTHM_ROTATION,display:'blend'},
    echoes:{ratio:DEFAULT_POLYRHYTHM_RATIO,rotation:{...DEFAULT_POLYRHYTHM_ROTATION,size:4},display:'blend'},
    weave:{ratio:{horizontal:5,vertical:8},rotation:{...DEFAULT_POLYRHYTHM_ROTATION,size:4,skipPercent:15},display:'blend'}
};

function numberField(name,min,max) {
    const id = 'polyrhythm-'+name;
    return `<div class="polyrhythm-number-row">
        <label for="${id}"></label>
        <div class="polyrhythm-stepper" dir="ltr">
            <button type="button" data-step="-1">−</button>
            <input id="${id}" name="${name}" type="number" min="${min}" max="${max}" step="1" required>
            <button type="button" data-step="1">+</button>
        </div>
    </div>`;
}

export function createPolyrhythmSettingsDialog({getSettings,saveSettings,getText,getLang,onLanguageChange}) {
    const dialog = document.createElement('dialog');
    dialog.id = 'polyrhythmSettingsDialog';
    dialog.className = 'erosion-settings-dialog ink-settings-dialog';
    dialog.setAttribute('aria-labelledby','polyrhythmSettingsTitle');
    dialog.innerHTML = `<form>
        <header><h2 id="polyrhythmSettingsTitle"></h2><button type="button" data-close>×</button></header>
        <div class="polyrhythm-presets" role="group">
            ${Object.keys(PRESETS).map(id=>`<button type="button" data-preset="${id}" aria-pressed="false"></button>`).join('')}
        </div>
        <div class="polyrhythm-settings-fields">
            ${numberField('horizontal',1,POLYRHYTHM_MAX_BEATS)}
            ${numberField('vertical',1,POLYRHYTHM_MAX_BEATS)}
            <label><span></span><select name="display">
                <option value="regular"></option><option value="blend"></option><option value="motion"></option>
            </select></label>
        </div>
        <fieldset class="polyrhythm-settings-fields">
            <legend></legend>
            ${numberField('size',2,POLYRHYTHM_MAX_BLOCK_SIZE)}
            ${numberField('skipPercent',0,100)}
            ${numberField('steps',1,POLYRHYTHM_MAX_ROTATION_STEPS)}
        </fieldset>
        <footer><button type="button" data-reset></button><button type="button" data-cancel></button><button type="submit" class="save-btn"></button></footer>
    </form>`;
    document.body.append(dialog);
    const form = dialog.querySelector('form');
    const { horizontal, vertical, display, size, skipPercent, steps } = form.elements;
    const presetGroup = dialog.querySelector('.polyrhythm-presets');
    const presetButtons = [...presetGroup.querySelectorAll('button')];
    const rotationFields = dialog.querySelector('fieldset');
    const rotationKeys = ['size','skipPercent','steps'];
    const steppers = Array.from(form.querySelectorAll('input[type=number]'),input=>{
        const [minus,plus] = input.parentElement.querySelectorAll('button');
        const min=Number(input.min),max=Number(input.max);
        function update(){
            minus.disabled=input.valueAsNumber<=min;
            plus.disabled=input.valueAsNumber>=max;
        }
        function step(delta){
            const value=Number.isFinite(input.valueAsNumber)?Math.round(input.valueAsNumber):min;
            input.valueAsNumber=Math.max(min,Math.min(max,value+delta));
            update();
            updatePresetSelection();
        }
        minus.onclick=()=>step(-1);
        plus.onclick=()=>step(1);
        input.addEventListener('input',update);
        return {input,minus,plus,update};
    });
    function updatePresetSelection() {
        for (const button of presetButtons) {
            const {ratio,rotation,display:mode}=PRESETS[button.dataset.preset];
            button.setAttribute('aria-pressed',String(horizontal.valueAsNumber===ratio.horizontal &&
                vertical.valueAsNumber===ratio.vertical && display.value===mode &&
                rotationKeys.every(key=>form.elements[key].valueAsNumber===rotation[key])));
        }
    }
    function setValues({ratio,rotation,display:mode}) {
        horizontal.value = ratio.horizontal;
        vertical.value = ratio.vertical;
        display.value = mode;
        for (const key of rotationKeys) form.elements[key].value = rotation[key];
        steppers.forEach(({update})=>update());
        updatePresetSelection();
    }
    function renderLabels() {
        dialog.dir = getLang() === 'he' ? 'rtl' : 'ltr';
        dialog.querySelector('h2').textContent = getText('help_polyrhythm');
        dialog.querySelector('[data-close]').setAttribute('aria-label',getText('saveModal_close'));
        presetGroup.setAttribute('aria-label',getText('polyrhythm_presets'));
        for (const button of presetButtons) button.textContent=getText('polyrhythm_preset_'+button.dataset.preset);
        display.closest('label').querySelector('span').textContent=getText('polyrhythm_display');
        for (const option of display.options) option.textContent=getText('polyrhythm_display_'+option.value);
        rotationFields.querySelector('legend').textContent = getText('polyrhythm_rotation');
        for (const {input,minus,plus} of steppers) {
            const key=input.name;
            const label=getText('polyrhythm_'+(rotationKeys.includes(key)?'rotation_':'')+key);
            input.labels[0].textContent=label;
            minus.setAttribute('aria-label',getText('pulse_step_decrease')+' · '+label);
            plus.setAttribute('aria-label',getText('pulse_step_increase')+' · '+label);
        }
        dialog.querySelector('[data-reset]').textContent = getText('evolution_reset_default');
        dialog.querySelector('[data-cancel]').textContent = getText('gs_modal_cancel');
        dialog.querySelector('[type=submit]').textContent = getText('gs_modal_save_close');
    }
    for (const button of presetButtons) button.onclick=()=>setValues(PRESETS[button.dataset.preset]);
    form.addEventListener('input',updatePresetSelection);
    form.addEventListener('change',updatePresetSelection);
    dialog.querySelector('[data-reset]').onclick = () => setValues(PRESETS.standard);
    dialog.querySelector('[data-close]').onclick = dialog.querySelector('[data-cancel]').onclick = () => dialog.close();
    dialog.addEventListener('click',event => { if (event.target === dialog) dialog.close(); });
    form.addEventListener('submit',event => {
        event.preventDefault();
        if (saveSettings({
            ratio:{horizontal:horizontal.valueAsNumber,vertical:vertical.valueAsNumber},
            rotation:{size:size.valueAsNumber,skipPercent:skipPercent.valueAsNumber,steps:steps.valueAsNumber},
            blendSharedBeat:display.value==='blend',animateTiles:display.value==='motion'
        })) dialog.close();
    });
    onLanguageChange(() => { if (dialog.open) renderLabels(); });
    return {
        open() {
            const settings=getSettings();
            setValues({...settings,display:settings.animateTiles?'motion':settings.blendSharedBeat?'blend':'regular'});
            renderLabels();
            dialog.showModal();
            focusSettingsHeading(dialog);
        }
    };
}
