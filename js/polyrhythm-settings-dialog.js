import { focusSettingsHeading } from './dialog-focus.js';
import { DEFAULT_POLYRHYTHM_RATIO, DEFAULT_POLYRHYTHM_ROTATION, POLYRHYTHM_MAX_BEATS,
    POLYRHYTHM_MAX_BLOCK_SIZE, POLYRHYTHM_MAX_ROTATION_STEPS } from './simulations/polyrhythm.js';

export const DEFAULT_POLYRHYTHM_BLEND = true;

export function createPolyrhythmSettingsDialog({getSettings,saveSettings,getText,getLang,onLanguageChange}) {
    const dialog = document.createElement('dialog');
    dialog.id = 'polyrhythmSettingsDialog';
    dialog.className = 'erosion-settings-dialog ink-settings-dialog';
    dialog.setAttribute('aria-labelledby','polyrhythmSettingsTitle');
    dialog.innerHTML = `<form>
        <header><h2 id="polyrhythmSettingsTitle"></h2><button type="button" data-close>×</button></header>
        <div class="polyrhythm-settings-fields">
            <label><span></span><input name="horizontal" type="number" min="1" max="${POLYRHYTHM_MAX_BEATS}" step="1" required dir="ltr"></label>
            <label><span></span><input name="vertical" type="number" min="1" max="${POLYRHYTHM_MAX_BEATS}" step="1" required dir="ltr"></label>
            <label><span></span><input name="coordinated" type="checkbox" role="switch"></label>
            <label><span></span><input name="blendSharedBeat" type="checkbox" role="switch"></label>
        </div>
        <fieldset class="polyrhythm-settings-fields">
            <legend></legend>
            <p data-rotation-note hidden></p>
            <label><span></span><input name="size" type="number" min="2" max="${POLYRHYTHM_MAX_BLOCK_SIZE}" step="1" required dir="ltr"></label>
            <label><span></span><input name="skipPercent" type="number" min="0" max="100" step="1" required dir="ltr"></label>
            <label><span></span><select name="direction"><option value="clockwise"></option><option value="counterclockwise"></option></select></label>
            <label><span></span><input name="steps" type="number" min="1" max="${POLYRHYTHM_MAX_ROTATION_STEPS}" step="1" required dir="ltr"></label>
        </fieldset>
        <footer><button type="button" data-reset></button><button type="button" data-cancel></button><button type="submit" class="save-btn"></button></footer>
    </form>`;
    document.body.append(dialog);
    const form = dialog.querySelector('form');
    const { horizontal, vertical, coordinated, blendSharedBeat, size, skipPercent, direction, steps } = form.elements;
    const rotationFields = dialog.querySelector('fieldset');
    const rotationNote = rotationFields.querySelector('[data-rotation-note]');
    const rotationKeys = ['size','skipPercent','direction','steps'];
    function setValues({ratio,rotation,coordinated: enabled,blendSharedBeat: blend}) {
        horizontal.value = ratio.horizontal;
        vertical.value = ratio.vertical;
        coordinated.checked = enabled;
        blendSharedBeat.checked = blend;
        for (const key of rotationKeys) form.elements[key].value = rotation[key];
        rotationNote.hidden = !enabled;
    }
    function renderLabels() {
        dialog.dir = getLang() === 'he' ? 'rtl' : 'ltr';
        dialog.querySelector('h2').textContent = getText('help_polyrhythm');
        dialog.querySelector('[data-close]').setAttribute('aria-label',getText('saveModal_close'));
        horizontal.closest('label').querySelector('span').textContent = getText('polyrhythm_horizontal');
        vertical.closest('label').querySelector('span').textContent = getText('polyrhythm_vertical');
        coordinated.closest('label').querySelector('span').textContent = getText('polyrhythm_coordinated');
        blendSharedBeat.closest('label').querySelector('span').textContent = getText('polyrhythm_blend_shared_beat');
        blendSharedBeat.title = getText('polyrhythm_blend_frame_detail');
        rotationFields.querySelector('legend').textContent = getText('polyrhythm_rotation');
        rotationNote.textContent = getText('polyrhythm_rotation_note');
        for (const key of rotationKeys) {
            form.elements[key].closest('label').querySelector('span').textContent = getText('polyrhythm_rotation_'+key);
        }
        for (const option of direction.options) option.textContent = getText('polyrhythm_'+option.value);
        dialog.querySelector('[data-reset]').textContent = getText('evolution_reset_default');
        dialog.querySelector('[data-cancel]').textContent = getText('gs_modal_cancel');
        dialog.querySelector('[type=submit]').textContent = getText('gs_modal_save_close');
    }
    coordinated.onchange = () => { rotationNote.hidden = !coordinated.checked; };
    dialog.querySelector('[data-reset]').onclick = () => setValues({
        ratio:DEFAULT_POLYRHYTHM_RATIO,rotation:DEFAULT_POLYRHYTHM_ROTATION,coordinated:false,blendSharedBeat:DEFAULT_POLYRHYTHM_BLEND
    });
    dialog.querySelector('[data-close]').onclick = dialog.querySelector('[data-cancel]').onclick = () => dialog.close();
    dialog.addEventListener('click',event => { if (event.target === dialog) dialog.close(); });
    form.addEventListener('submit',event => {
        event.preventDefault();
        if (saveSettings({
            ratio:{horizontal:horizontal.valueAsNumber,vertical:vertical.valueAsNumber},
            rotation:{size:size.valueAsNumber,skipPercent:skipPercent.valueAsNumber,direction:direction.value,steps:steps.valueAsNumber},
            coordinated:coordinated.checked,blendSharedBeat:blendSharedBeat.checked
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
