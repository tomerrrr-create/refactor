import { focusSettingsHeading } from './dialog-focus.js';
import { DEFAULT_POLYRHYTHM_RATIO, POLYRHYTHM_MAX_BEATS } from './simulations/polyrhythm.js';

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
        <footer><button type="button" data-reset></button><button type="button" data-cancel></button><button type="submit" class="save-btn"></button></footer>
    </form>`;
    document.body.append(dialog);
    const form = dialog.querySelector('form');
    const { horizontal, vertical, coordinated, blendSharedBeat } = form.elements;
    function setValues({ratio,coordinated: enabled,blendSharedBeat: blend}) {
        horizontal.value = ratio.horizontal;
        vertical.value = ratio.vertical;
        coordinated.checked = enabled;
        blendSharedBeat.checked = blend;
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
        dialog.querySelector('[data-reset]').textContent = getText('evolution_reset_default');
        dialog.querySelector('[data-cancel]').textContent = getText('gs_modal_cancel');
        dialog.querySelector('[type=submit]').textContent = getText('gs_modal_save_close');
    }
    dialog.querySelector('[data-reset]').onclick = () => setValues({ratio:DEFAULT_POLYRHYTHM_RATIO,coordinated:false,blendSharedBeat:false});
    dialog.querySelector('[data-close]').onclick = dialog.querySelector('[data-cancel]').onclick = () => dialog.close();
    dialog.addEventListener('click',event => { if (event.target === dialog) dialog.close(); });
    form.addEventListener('submit',event => {
        event.preventDefault();
        if (saveSettings({
            ratio:{horizontal:horizontal.valueAsNumber,vertical:vertical.valueAsNumber},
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
