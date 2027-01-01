import { moveSettingsResetDot, renderSettingsResetDot, settingsMatch } from './settings-reset-dot.js';
import { COLOR_VORTICES_CYCLE, FLUID_PRESETS, createFluidPresetPicker, fluidPresetCopy, matchingFluidPreset } from './fluid-presets.js';
import { createSettingsRangeStepper } from './settings-range-stepper.js';
import { focusSettingsHeading } from './dialog-focus.js';
import { setSimulationSettingsHelp } from './simulation-settings-help.js';
import { DEFAULT_INK_PREFERENCES, validateInkRules } from './simulations/ink.js';

export function createInkSettingsDialog({ getRules, saveRules, getText, getLang, onLanguageChange }) {
    const dialog = document.createElement('dialog');
    dialog.id = 'inkSettingsDialog';
    dialog.className = 'erosion-settings-dialog ink-settings-dialog';
    dialog.setAttribute('aria-labelledby', 'inkSettingsTitle');
    dialog.innerHTML = `
        <form>
            <header><h2 id="inkSettingsTitle"></h2><button type="button" data-close>×</button></header>
            <section class="settings-cycle-selection" data-settings-cycle-intro>
                <div class="preset-cycle-toolbar" role="group"></div>
                <p class="settings-cycle-current" aria-live="polite"></p>
            </section>
            <p data-description></p>
            <div data-ink-controls></div>
            <footer>
                <button type="button" data-reset></button>
                <button type="button" data-cancel></button>
                <button type="submit" class="save-btn"></button>
            </footer>
        </form>`;
    document.body.append(dialog);
    const cycle = dialog.querySelector('.preset-cycle-toolbar');

    const current = dialog.querySelector('.settings-cycle-current');
    const controls = dialog.querySelector('[data-ink-controls]');
    let draft;
    const fields = [];

    function syncSelection() {
        renderSettingsResetDot(reset, getText, settingsMatch(draft, DEFAULT_INK_PREFERENCES));
        const preset = matchingFluidPreset('ink', draft);
        for (const button of cycle.querySelectorAll('[data-cycle-preset]')) {
            button.setAttribute('aria-pressed', String(button.dataset.cyclePreset === preset?.id));
        }
        const label = preset ? fluidPresetCopy(preset, getLang())[0] : getText('fluid_preset_custom');
        if (current.textContent !== label) current.textContent = label;
        setSimulationSettingsHelp(dialog, preset ? 'ink-' + preset.id : 'ink');
    }

    function selectRules(rules) {
        draft = rules;
        updateFields();
    }

    const presets = createFluidPresetPicker({
        kind: 'ink', getDraft: () => draft, getLang, getText,
        showDescriptions: false, onSelect: selectRules
    });
    controls.before(presets.element);

    const cycleButtons = new Map();
    for (const id of COLOR_VORTICES_CYCLE) {
        const preset = FLUID_PRESETS.ink.find(item => item.id === id);
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'cycle-slot-button';
        button.dataset.cyclePreset = id;
        button.append(document.querySelector(`#btnColorVortices [data-color-vortices-icon="${id}"]`).cloneNode(true));
        button.onclick = () => {
            selectRules({ ...preset.rules });
            presets.sync();
        };
        cycleButtons.set(button, preset);
        cycle.append(button);
    }

    const reset = moveSettingsResetDot(dialog.querySelector('[data-reset]'), cycle);
    function render() {
        dialog.dir = getLang() === 'he' ? 'rtl' : 'ltr';
        dialog.querySelector('h2').textContent = getText('help_ink');
        dialog.querySelector('[data-description]').textContent = getText('ink_description');
        dialog.querySelector('[data-close]').setAttribute('aria-label', getText('saveModal_close'));
        dialog.querySelector('[data-cancel]').textContent = getText('gs_modal_cancel');
        dialog.querySelector('[type=submit]').textContent = getText('gs_modal_save_close');
        cycle.setAttribute('aria-label', getText('tuning_mode'));
        for (const [button, preset] of cycleButtons) {
            button.title = fluidPresetCopy(preset, getLang())[0];
            button.setAttribute('aria-label', button.title);
        }

        presets.render();
        updateFields();
    }

    for (const key of ['flow', 'swirl', 'viscosity']) {
        const row = document.createElement('div');
        row.className = 'ink-setting-row';
        const input = document.createElement('input');
        Object.assign(input, { id: 'ink-' + key, type: 'range', min: 0, max: 100, step: 1 });
        const label = document.createElement('label');
        label.id = input.id + '-label';
        label.htmlFor = input.id;
        const stepper = createSettingsRangeStepper(input, label, getText);
        input.addEventListener('input', () => {
            draft[key] = input.valueAsNumber;
            updateFields();
            presets.sync();
        });
        row.append(label, stepper.group, input);
        controls.append(row);
        fields.push({key, input, label, stepper});
    }

    function updateFields() {
        for (const {key, input, label, stepper} of fields) {
            label.textContent = getText('ink_' + key);
            input.value = draft[key];
            stepper.render(true, draft[key] + '%');
        }
        syncSelection();
    }

    const close = () => dialog.close();
    dialog.querySelector('[data-close]').onclick = close;
    dialog.querySelector('[data-cancel]').onclick = close;
    dialog.querySelector('[data-reset]').onclick = () => {
        draft = { ...DEFAULT_INK_PREFERENCES };
        render();
    };
    dialog.addEventListener('click', event => { if (event.target === dialog) close(); });
    dialog.querySelector('form').addEventListener('submit', event => {
        event.preventDefault();
        if (saveRules(validateInkRules(draft)) !== false) close();
    });
    onLanguageChange(() => { if (dialog.open) render(); });

    return {
        open() {
            draft = validateInkRules(getRules() ?? DEFAULT_INK_PREFERENCES);
            render();
            dialog.showModal();
            focusSettingsHeading(dialog);
        }
    };
}
