import {setSimulationSettingsHelp} from './simulation-settings-help.js';
import {focusSettingsHeading} from './dialog-focus.js';
import {VORTICES_MODES} from './vortices-modes.js';

export function createVorticesCycleDialog({modes, defaultMode, getActiveMode, saveMode, getText, getLang, onLanguageChange}) {
    const dialog = document.createElement('dialog');
    dialog.id = 'vorticesCycleDialog';
    dialog.className = 'erosion-settings-dialog ink-settings-dialog vortices-cycle-dialog';
    dialog.setAttribute('aria-labelledby', 'vorticesCycleTitle');
    dialog.setAttribute('aria-describedby', 'vorticesCycleHint');
    dialog.innerHTML = `
        <form>
            <header><h2 id="vorticesCycleTitle"></h2></header>
            <section class="settings-cycle-selection" data-settings-cycle-intro>
                <div class="vortices-cycle-options preset-cycle-toolbar" role="group"></div>
                <p class="settings-cycle-current" aria-live="polite"></p>
            </section>
            <p id="vorticesCycleHint" class="cycle-membership-hint"></p>
            <footer>
                <button type="button" data-cancel></button>
                <button type="submit"></button>
            </footer>
        </form>`;
    const options = dialog.querySelector('.vortices-cycle-options');
    let selectedMode, selectionChanged;
    const choices = modes.map(mode => {
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.mode = mode;
        button.className = 'cycle-slot-button';
        const icon = document.querySelector(`#btnInk [data-vortices-icon="${mode}"]`).cloneNode(true);
        icon.removeAttribute('id');
        button.append(icon);
        button.addEventListener('click', () => {
            selectedMode = mode;
            selectionChanged = true;
            showSelection();
        });
        options.append(button);
        return { mode, label: VORTICES_MODES[mode].label, button };
    });
    function showSelection() {
        for (const {mode, button} of choices) button.setAttribute('aria-pressed', String(mode === selectedMode));
        const current = dialog.querySelector('.settings-cycle-current');
        const label = getText(VORTICES_MODES[selectedMode].label);
        if (current.textContent !== label) current.textContent = label;
        setSimulationSettingsHelp(dialog, 'circular-' + selectedMode);
    }
    function translate() {
        dialog.dir = getLang() === 'he' ? 'rtl' : 'ltr';
        dialog.querySelector('h2').textContent = getText('vortices_cycle_title');
        dialog.querySelector('#vorticesCycleHint').textContent = getText('expanded_circular_order');
        dialog.querySelector('[data-cancel]').textContent = getText('gs_modal_cancel');
        dialog.querySelector('[type=submit]').textContent = getText('gs_modal_save_close');
        options.setAttribute('aria-label', getText('tuning_mode'));
        for (const {label, button} of choices) {
            button.title = getText(label);
            button.setAttribute('aria-label', button.title);
        }
        showSelection();
    }

    dialog.querySelector('[data-cancel]').onclick = () => dialog.close();
    dialog.querySelector('form').addEventListener('submit', event => {
        event.preventDefault();
        if (saveMode( selectionChanged ? selectedMode : undefined) !== false) dialog.close();
    });
    onLanguageChange(() => { if (dialog.open) translate(); });
    document.body.append(dialog);

    return {
        open() {
            const active = getActiveMode();
            selectedMode = modes.includes(active) ? active : defaultMode;
            selectionChanged = false;
            translate();
            dialog.showModal();
            focusSettingsHeading(dialog);
        }
    };
}
