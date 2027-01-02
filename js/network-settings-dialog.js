import { moveSettingsResetDot, renderSettingsResetDot, settingsMatch } from './settings-reset-dot.js';
import { LUMINANCE_SORT_ICON } from './colors.js';
import { focusSettingsHeading } from './dialog-focus.js';
import {
    DEFAULT_NETWORK_PREFERENCES, INITIAL_NETWORK_RULES, NETWORK_BACKGROUND_MODES, validateNetworkRules
} from './simulations/network.js';

export function createNetworkSettingsDialog({ getRules, saveRules, iconButton, getText, getLang, onLanguageChange }) {
    const dialog = document.createElement('dialog');
    dialog.id = 'networkSettingsDialog';
    dialog.className = 'erosion-settings-dialog ink-settings-dialog network-settings-dialog';
    dialog.setAttribute('aria-labelledby', 'networkSettingsTitle');
    dialog.innerHTML = `<form>
        <header><h2 id="networkSettingsTitle"></h2><button type="button" data-close>×</button></header>
        <div data-settings-cycle-intro class="preset-cycle-toolbar network-settings-cycle" aria-hidden="true"></div>
        <p data-description></p>
        <fieldset class="network-background-options">
            <legend></legend>
            ${NETWORK_BACKGROUND_MODES.map(mode => `<button type="button" data-network-background="${mode}"></button>`).join('')}
        </fieldset>
        ${Object.keys(INITIAL_NETWORK_RULES).map(key => `<div class="network-setting-row">
            <span id="network-${key}-label"></span>
            <div class="network-range-value" role="group" aria-labelledby="network-${key}-label" dir="ltr">
                <button type="button" id="network-${key}-decrease">−</button>
                <output id="network-${key}" for="network-${key}-decrease network-${key}-increase"></output>
                <button type="button" id="network-${key}-increase">+</button>
            </div>
        </div>`).join('')}
        <footer>
            <button type="button" data-reset></button>
            <button type="button" data-cancel></button>
            <button type="submit" class="save-btn"></button>
        </footer>
    </form>`;
    const modeIcon = document.createElement('span');
    modeIcon.className = 'cycle-slot-button settings-cycle-mark';
    modeIcon.append(iconButton.querySelector('svg').cloneNode(true));
    dialog.querySelector('[data-settings-cycle-intro]').append(modeIcon);
    document.body.append(dialog);
    let draft;

    const backgroundButtons = [...dialog.querySelectorAll('[data-network-background]')];
    const controls = Object.keys(INITIAL_NETWORK_RULES).map(key => ({
        key, label:dialog.querySelector('#network-'+key+'-label'), output:dialog.querySelector('#network-'+key),
        decrease:dialog.querySelector('#network-'+key+'-decrease'), increase:dialog.querySelector('#network-'+key+'-increase')
    }));

    function syncChoices() {
        renderSettingsResetDot(reset, getText, settingsMatch(draft, DEFAULT_NETWORK_PREFERENCES));
        const background = draft.backgroundMode ?? 'auto';
        for (const button of backgroundButtons) {
            button.setAttribute('aria-pressed', String(button.dataset.networkBackground === background));
        }
    }

    function syncValues() {
        renderSettingsResetDot(reset, getText, settingsMatch(draft, DEFAULT_NETWORK_PREFERENCES));
        for (const {key,output,decrease,increase} of controls) {
            output.value = draft[key]+'%';
            decrease.disabled = draft[key]===0;
            increase.disabled = draft[key]===100;
        }
    }

    for (const button of backgroundButtons) {
        button.onclick = () => {
            const mode = button.dataset.networkBackground;
            if (mode === 'auto') delete draft.backgroundMode;
            else draft.backgroundMode = mode;
            syncChoices();
        };
    }
    for (const {key,decrease,increase} of controls) {
        const step = delta => {
            draft[key] = Math.max(0, Math.min(100, draft[key]+delta));
            syncValues();
        };
        decrease.onclick = () => step(-1);
        increase.onclick = () => step(1);
    }

    const reset = moveSettingsResetDot(dialog.querySelector('[data-reset]'), dialog.querySelector('.preset-cycle-toolbar'));
    function render() {
        dialog.dir = getLang() === 'he' ? 'rtl' : 'ltr';
        dialog.querySelector('h2').textContent = getText('help_network');
        dialog.querySelector('[data-close]').setAttribute('aria-label', getText('saveModal_close'));
        dialog.querySelector('[data-cancel]').textContent = getText('gs_modal_cancel');
        dialog.querySelector('[type=submit]').textContent = getText('gs_modal_save_close');
        dialog.querySelector('[data-description]').textContent = getText('network_spatial_description');
        dialog.querySelector('.network-background-options legend').textContent = getText('network_background');

        for (const button of backgroundButtons) {
            const mode = button.dataset.networkBackground;
            button.title = getText('network_background_'+mode);
            button.setAttribute('aria-label', button.title);
            button.innerHTML = mode === 'auto' ? '<span class="network-calculated-icon" aria-hidden="true">ƒ</span>'
                : `<svg viewBox="0 0 24 24" aria-hidden="true">${LUMINANCE_SORT_ICON}</svg>`;
        }
        for (const {key,label,decrease,increase} of controls) {
            label.textContent = getText('network_'+key);
            decrease.setAttribute('aria-label', getText('pulse_step_decrease')+' · '+label.textContent);
            increase.setAttribute('aria-label', getText('pulse_step_increase')+' · '+label.textContent);
        }
        syncChoices();
        syncValues();
    }

    const close = () => dialog.close();
    dialog.querySelector('[data-close]').onclick = close;
    dialog.querySelector('[data-cancel]').onclick = close;
    dialog.querySelector('[data-reset]').onclick = () => {
        draft = validateNetworkRules(DEFAULT_NETWORK_PREFERENCES);
        syncChoices();
        syncValues();
    };
    dialog.addEventListener('click', event => { if (event.target === dialog) close(); });
    dialog.querySelector('form').addEventListener('submit', event => {
        event.preventDefault();
        if (saveRules(validateNetworkRules(draft)) !== false) close();
    });
    onLanguageChange(() => { if (dialog.open) render(); });
    return {
        open() {
            draft = validateNetworkRules(getRules());
            render();
            dialog.showModal();
            focusSettingsHeading(dialog);
        }
    };
}
