import {focusSettingsHeading} from './dialog-focus.js';
import {CIRCULAR_TOOLBAR_MODES, DEFAULT_VORTICES_CYCLE, VORTICES_MODES, VORTICES_SETTINGS_ENTRY_MODES} from './vortices-modes.js';

export function createVorticesCycleDialog({getModes, getAvailableModes = () => CIRCULAR_TOOLBAR_MODES, canEditMembership = () => true, getDefaultModes = () => DEFAULT_VORTICES_CYCLE, getActiveMode, saveModes, getText, getLang, onLanguageChange}) {
    const dialog = document.createElement('dialog');
    dialog.id = 'vorticesCycleDialog';
    dialog.className = 'erosion-settings-dialog ink-settings-dialog vortices-cycle-dialog';
    dialog.setAttribute('aria-labelledby', 'vorticesCycleTitle');
    dialog.setAttribute('aria-describedby', 'vorticesCycleHint');
    dialog.innerHTML = `
        <form>
            <header><h2 id="vorticesCycleTitle"></h2></header>
            <p id="vorticesCycleHint"></p>
            <div class="vortices-cycle-options"></div>
            <footer>
                <button type="button" data-reset></button>
                <button type="button" data-cancel></button>
                <button type="submit"></button>
            </footer>
        </form>`;
    const options = dialog.querySelector('.vortices-cycle-options');
    let selectedMode, selectionChanged;
    const choices = CIRCULAR_TOOLBAR_MODES.map(mode => {
        const row = document.createElement('div');
        row.className = 'vortices-cycle-row';
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.mode = mode;
        button.addEventListener('click', () => {
            selectedMode = mode;
            selectionChanged = true;
            showSelection();
        });
        const input = document.createElement('input');
        input.type = 'checkbox';
        input.value = mode;
        row.append(button, input);
        options.append(row);
        return { row, mode, label: VORTICES_MODES[mode].label, input, button };
    });
    function showSelection() {
        for (const {mode, button} of choices) button.setAttribute('aria-pressed', String(mode === selectedMode));
    }
    const entryChoices = choices.filter(({mode}) => VORTICES_SETTINGS_ENTRY_MODES.includes(mode));

    function updateAvailability() {
        const checked = entryChoices.filter(({input}) => input.checked);
        for (const choice of entryChoices) {
            choice.input.disabled = checked.length === 1 && checked[0] === choice;
        }
    }

    function showModes(enabledModes) {
        for (const {mode, input} of choices) input.checked = enabledModes.includes(mode);
        updateAvailability();
    }

    function translate() {
        dialog.dir = getLang() === 'he' ? 'rtl' : 'ltr';
        dialog.querySelector('h2').textContent = getText('vortices_cycle_title');
        dialog.querySelector('#vorticesCycleHint').textContent = getText(canEditMembership() ? 'vortices_cycle_hint' : 'expanded_circular_order');
        dialog.querySelector('[data-reset]').textContent = getText('evolution_reset_default');
        dialog.querySelector('[data-cancel]').textContent = getText('gs_modal_cancel');
        dialog.querySelector('[type=submit]').textContent = getText('gs_modal_save_close');
        for (const {label, button, input} of choices) {
            button.textContent = getText(label);
            input.setAttribute('aria-label', getText('geometric_flow_cycle_title') + ' — ' + button.textContent);
        }
    }

    options.addEventListener('change', updateAvailability);
    dialog.querySelector('[data-reset]').onclick = () => showModes(getDefaultModes());
    dialog.querySelector('[data-cancel]').onclick = () => dialog.close();
    dialog.querySelector('form').addEventListener('submit', event => {
        event.preventDefault();
        if (!entryChoices.some(({input}) => input.checked)) return;
        const enabledModes = choices.filter(({input}) => input.checked).map(({mode}) => mode);
        if (saveModes(enabledModes, selectionChanged ? selectedMode : undefined) !== false) dialog.close();
    });
    onLanguageChange(() => { if (dialog.open) translate(); });
    document.body.append(dialog);

    return {
        open() {
            selectedMode = getActiveMode();
            selectionChanged = false;
            const visible = getAvailableModes();
            const editable = canEditMembership();
            for (const {mode, row, input} of choices) {
                row.hidden = !visible.includes(mode);
                input.hidden = !editable;
            }
            dialog.querySelector('[data-reset]').hidden = !editable;
            showModes(getModes());
            showSelection();
            translate();
            dialog.showModal();
            focusSettingsHeading(dialog);
        }
    };
}
