import { LUMINANCE_SORT_ICON, SORT_MODES } from './colors.js';
import { focusSettingsHeading } from './dialog-focus.js';
import {
    DEFAULT_NETWORK_PREFERENCES, INITIAL_NETWORK_RULES, NETWORK_BACKGROUND_MODES, validateNetworkRules
} from './simulations/network.js';

export function createNetworkSettingsDialog({ getRules, saveRules, getSortMethod, getText, getLang, onLanguageChange }) {
    const dialog = document.createElement('dialog');
    dialog.id = 'networkSettingsDialog';
    dialog.className = 'erosion-settings-dialog ink-settings-dialog network-settings-dialog';
    dialog.setAttribute('aria-labelledby', 'networkSettingsTitle');
    dialog.innerHTML = `<form>
        <header><h2 id="networkSettingsTitle"></h2><button type="button" data-close>×</button></header>
        <p data-description></p>
        <fieldset class="network-mode-options">
            <legend></legend>
            <button type="button" data-network-mode="spatial"></button>
            <button type="button" data-network-mode="palette"></button>
        </fieldset>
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
    document.body.append(dialog);
    let draft;

    const modeButtons = [...dialog.querySelectorAll('[data-network-mode]')];
    const backgroundButtons = [...dialog.querySelectorAll('[data-network-background]')];
    const controls = Object.keys(INITIAL_NETWORK_RULES).map(key => ({
        key, label:dialog.querySelector('#network-'+key+'-label'), output:dialog.querySelector('#network-'+key),
        decrease:dialog.querySelector('#network-'+key+'-decrease'), increase:dialog.querySelector('#network-'+key+'-increase')
    }));

    function syncChoices() {
        const spatial = draft.mode === 'spatial';
        const background = spatial && draft.backgroundMode === 'first' ? 'auto' : (draft.backgroundMode ?? 'auto');
        dialog.querySelector('[data-description]').textContent = getText(spatial ? 'network_spatial_description' : 'network_description');
        for (const button of modeButtons) button.setAttribute('aria-pressed', String(button.dataset.networkMode === (draft.mode ?? 'palette')));
        for (const button of backgroundButtons) {
            const mode = button.dataset.networkBackground;
            button.disabled = spatial && mode === 'first';
            button.setAttribute('aria-pressed', String(mode === background));
        }
    }

    function syncValues() {
        for (const {key,output,decrease,increase} of controls) {
            output.value = draft[key]+'%';
            decrease.disabled = draft[key]===0;
            increase.disabled = draft[key]===100;
        }
    }

    for (const button of modeButtons) {
        button.onclick = () => {
            if (button.dataset.networkMode === 'palette') delete draft.mode;
            else draft.mode = 'spatial';
            syncChoices();
        };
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

    function render() {
        dialog.dir = getLang() === 'he' ? 'rtl' : 'ltr';
        dialog.querySelector('h2').textContent = getText('help_network');
        dialog.querySelector('[data-close]').setAttribute('aria-label', getText('saveModal_close'));
        dialog.querySelector('[data-reset]').textContent = getText('evolution_reset_default');
        dialog.querySelector('[data-cancel]').textContent = getText('gs_modal_cancel');
        dialog.querySelector('[type=submit]').textContent = getText('gs_modal_save_close');
        dialog.querySelector('.network-mode-options legend').textContent = getText('network_mode');
        dialog.querySelector('.network-background-options legend').textContent = getText('network_background');

        const currentIcon = SORT_MODES.find(mode=>mode.method === getSortMethod())?.icon ?? LUMINANCE_SORT_ICON;
        for (const button of modeButtons) button.textContent = getText('network_mode_'+button.dataset.networkMode);
        for (const button of backgroundButtons) {
            const mode = button.dataset.networkBackground;
            button.title = getText('network_background_'+mode);
            button.setAttribute('aria-label', button.title);
            button.innerHTML = mode === 'auto' ? '<span class="network-calculated-icon" aria-hidden="true">ƒ</span>'
                : `<svg viewBox="0 0 24 24" aria-hidden="true">${mode === 'first' ? currentIcon : LUMINANCE_SORT_ICON}</svg>
                    ${mode === 'first' ? '<span class="network-first-badge" aria-hidden="true">1</span>' : ''}`;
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
        draft = validateNetworkRules({...DEFAULT_NETWORK_PREFERENCES, mode:draft.mode ?? 'palette'});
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
