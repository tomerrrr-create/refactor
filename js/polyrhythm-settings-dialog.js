import { focusSettingsHeading } from './dialog-focus.js';
import { DEFAULT_POLYRHYTHM_RATIO, DEFAULT_POLYRHYTHM_ROTATION, POLYRHYTHM_MAX_BEATS,
    POLYRHYTHM_MAX_BLOCK_SIZE, POLYRHYTHM_MAX_ROTATION_STEPS } from './simulations/polyrhythm.js';

export const DEFAULT_POLYRHYTHM_BLEND = true;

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
        <div class="polyrhythm-settings-fields">
            ${numberField('horizontal',1,POLYRHYTHM_MAX_BEATS)}
            ${numberField('vertical',1,POLYRHYTHM_MAX_BEATS)}
            <label><span></span><input name="coordinated" type="checkbox" role="switch"></label>
            <label><span></span><input name="blendSharedBeat" type="checkbox" role="switch"></label>
            <label><span></span><input name="animateTiles" type="checkbox" role="switch"></label>
        </div>
        <fieldset class="polyrhythm-settings-fields">
            <legend></legend>
            <p data-rotation-note hidden></p>
            ${numberField('size',2,POLYRHYTHM_MAX_BLOCK_SIZE)}
            ${numberField('skipPercent',0,100)}
            <label><span></span><select name="direction"><option value="clockwise"></option><option value="counterclockwise"></option></select></label>
            ${numberField('steps',1,POLYRHYTHM_MAX_ROTATION_STEPS)}
        </fieldset>
        <footer><button type="button" data-reset></button><button type="button" data-cancel></button><button type="submit" class="save-btn"></button></footer>
    </form>`;
    document.body.append(dialog);
    const form = dialog.querySelector('form');
    const { horizontal, vertical, coordinated, blendSharedBeat, animateTiles, size, skipPercent, direction, steps } = form.elements;
    const rotationFields = dialog.querySelector('fieldset');
    const rotationNote = rotationFields.querySelector('[data-rotation-note]');
    const rotationKeys = ['size','skipPercent','direction','steps'];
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
        }
        minus.onclick=()=>step(-1);
        plus.onclick=()=>step(1);
        input.addEventListener('input',update);
        return {input,minus,plus,update};
    });
    function setValues({ratio,rotation,coordinated: enabled,blendSharedBeat: blend,animateTiles: animate}) {
        horizontal.value = ratio.horizontal;
        vertical.value = ratio.vertical;
        coordinated.checked = enabled;
        blendSharedBeat.checked = blend;
        animateTiles.checked = animate;
        for (const key of rotationKeys) form.elements[key].value = rotation[key];
        steppers.forEach(({update})=>update());
        rotationNote.hidden = !enabled;
    }
    function renderLabels() {
        dialog.dir = getLang() === 'he' ? 'rtl' : 'ltr';
        dialog.querySelector('h2').textContent = getText('help_polyrhythm');
        dialog.querySelector('[data-close]').setAttribute('aria-label',getText('saveModal_close'));
        coordinated.closest('label').querySelector('span').textContent = getText('polyrhythm_coordinated');
        blendSharedBeat.closest('label').querySelector('span').textContent = getText('polyrhythm_blend_shared_beat');
        blendSharedBeat.title = getText('polyrhythm_blend_frame_detail');
        animateTiles.closest('label').querySelector('span').textContent = getText('polyrhythm_animate_tiles');
        animateTiles.title = getText('polyrhythm_animate_tiles_detail');
        rotationFields.querySelector('legend').textContent = getText('polyrhythm_rotation');
        rotationNote.textContent = getText('polyrhythm_rotation_note');
        for (const {input,minus,plus} of steppers) {
            const key=input.name;
            const label=getText('polyrhythm_'+(rotationKeys.includes(key)?'rotation_':'')+key);
            input.labels[0].textContent=label;
            minus.setAttribute('aria-label',getText('pulse_step_decrease')+' · '+label);
            plus.setAttribute('aria-label',getText('pulse_step_increase')+' · '+label);
        }
        direction.closest('label').querySelector('span').textContent = getText('polyrhythm_rotation_direction');
        for (const option of direction.options) option.textContent = getText('polyrhythm_'+option.value);
        dialog.querySelector('[data-reset]').textContent = getText('evolution_reset_default');
        dialog.querySelector('[data-cancel]').textContent = getText('gs_modal_cancel');
        dialog.querySelector('[type=submit]').textContent = getText('gs_modal_save_close');
    }
    coordinated.onchange = () => { rotationNote.hidden = !coordinated.checked; };
    dialog.querySelector('[data-reset]').onclick = () => setValues({
        ratio:DEFAULT_POLYRHYTHM_RATIO,rotation:DEFAULT_POLYRHYTHM_ROTATION,coordinated:false,blendSharedBeat:DEFAULT_POLYRHYTHM_BLEND,animateTiles:false
    });
    dialog.querySelector('[data-close]').onclick = dialog.querySelector('[data-cancel]').onclick = () => dialog.close();
    dialog.addEventListener('click',event => { if (event.target === dialog) dialog.close(); });
    form.addEventListener('submit',event => {
        event.preventDefault();
        if (saveSettings({
            ratio:{horizontal:horizontal.valueAsNumber,vertical:vertical.valueAsNumber},
            rotation:{size:size.valueAsNumber,skipPercent:skipPercent.valueAsNumber,direction:direction.value,steps:steps.valueAsNumber},
            coordinated:coordinated.checked,blendSharedBeat:blendSharedBeat.checked,animateTiles:animateTiles.checked
        })) dialog.close();
    });
    onLanguageChange(() => { if (dialog.open) renderLabels(); });
    return {
        open() {
            setValues(getSettings());
            renderLabels();
            dialog.showModal();
            focusSettingsHeading(dialog);
        }
    };
}
