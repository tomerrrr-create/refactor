import { COLOR_VORTICES_CYCLE, FLUID_PRESETS, createFluidPresetPicker, fluidPresetCopy, matchingFluidPreset } from './fluid-presets.js';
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

    function syncSelection() {
        const preset = matchingFluidPreset('ink', draft);
        for (const button of cycle.children) {
            button.setAttribute('aria-pressed', String(button.dataset.preset === preset?.id));
        }
        const label = preset ? fluidPresetCopy(preset, getLang())[0] : getText('fluid_preset_custom');
        if (current.textContent !== label) current.textContent = label;
        setSimulationSettingsHelp(dialog, preset ? 'ink-' + preset.id : 'ink');
    }

    function selectRules(rules) {
        draft = rules;
        for (const [key, value] of Object.entries(draft)) {
            const input = dialog.querySelector('#ink-' + key);
            input.value = value;
            input.closest('label').querySelector('output').textContent = value + '%';
        }
        syncSelection();
    }

    const presets = createFluidPresetPicker({
        kind: 'ink', getDraft: () => draft, getLang, getText,
        excludedPresets: COLOR_VORTICES_CYCLE, showDescriptions: false, onSelect: selectRules
    });
    controls.before(presets.element);

    const cycleButtons = new Map();
    for (const id of COLOR_VORTICES_CYCLE) {
        const preset = FLUID_PRESETS.ink.find(item => item.id === id);
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'cycle-slot-button';
        button.dataset.preset = id;
        button.append(document.querySelector(`#btnColorVortices [data-color-vortices-icon="${id}"]`).cloneNode(true));
        button.onclick = () => {
            selectRules({ ...preset.rules });
            presets.sync();
        };
        cycleButtons.set(button, preset);
        cycle.append(button);
    }

    function render() {
        dialog.dir = getLang() === 'he' ? 'rtl' : 'ltr';
        dialog.querySelector('h2').textContent = getText('help_ink');
        dialog.querySelector('[data-description]').textContent = getText('ink_description');
        dialog.querySelector('[data-close]').setAttribute('aria-label', getText('saveModal_close'));
        dialog.querySelector('[data-reset]').textContent = getText('evolution_reset_default');
        dialog.querySelector('[data-cancel]').textContent = getText('gs_modal_cancel');
        dialog.querySelector('[type=submit]').textContent = getText('gs_modal_save_close');
        cycle.setAttribute('aria-label', getText('tuning_mode'));
        for (const [button, preset] of cycleButtons) {
            button.title = fluidPresetCopy(preset, getLang())[0];
            button.setAttribute('aria-label', button.title);
        }

        presets.render();
        syncSelection();
        controls.replaceChildren();
        for (const key of ['flow', 'swirl', 'viscosity']) {
            const row = document.createElement('label');
            row.className = 'ink-setting-row';
            row.htmlFor = 'ink-' + key;
            const title = document.createElement('span');
            title.textContent = getText('ink_' + key);
            const output = document.createElement('output');
            output.htmlFor = row.htmlFor;
            output.textContent = draft[key] + '%';
            const input = document.createElement('input');
            Object.assign(input, { id: row.htmlFor, type: 'range', min: 0, max: 100, step: 1, value: draft[key] });
            input.addEventListener('input', () => {
                draft[key] = Number(input.value);
                output.textContent = draft[key] + '%';
                presets.sync();
                syncSelection();
            });
            row.append(title, output, input);
            controls.append(row);
        }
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
