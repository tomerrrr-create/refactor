import { getCurrentLang, getText } from './i18n.js';
import { queueAppReset } from './app-reset.js';

const STORAGE_KEY = 'colorGridOpeningChoice';
const UPDATE_RESUME_KEY = 'colorGridOpeningUpdateResume';

// Consume a board choice left by the previous version’s opening Update action.
export function takeOpeningUpdateMode() {
    try {
        const mode = sessionStorage.getItem(UPDATE_RESUME_KEY);
        sessionStorage.removeItem(UPDATE_RESUME_KEY);
        return mode === 'create' || mode === 'evolve' ? mode : null;
    } catch {
        return null;
    }
}

export function revealOpeningWorkspace(cover) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    return cover.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: 540,
        easing: 'ease-in-out',
        fill: 'forwards'
    }).finished;
}

export function initializeOpeningChoice({ onEvolve, onCreate, getMode, canReopen, getEnabled, setEnabled }) {
    const app = document.getElementById('appContainer');
    const toggle = document.getElementById('openingChoiceToggle');
    const gate = document.getElementById('openingChoiceGate');
    const dialog = document.getElementById('openingChoiceDialog');
    const eclipse = document.getElementById('openingEclipse');
    const continueButton = document.getElementById('openingContinue');
    const actions = dialog.querySelector('.opening-choice-actions');
    const choices = dialog.querySelectorAll('[data-opening-choice]');
    const resetError = document.getElementById('openingEclipseError');
    const veil = document.getElementById('openingResetVeil');
    const technicians = document.getElementById('technicianDialog');
    const reopenButton = document.getElementById('btnReopenOpeningChoice');
    const closeReopenedButton = document.getElementById('btnCloseReopenedOpeningChoice');
    const technicianOrigin = document.getElementById('btnTechnicianOrigin');
    const technicianResetError = document.getElementById('technicianOriginError');
    const switchIcon = document.querySelector('#btnToggleSimMode > svg').cloneNode(true);
    switchIcon.style.removeProperty('transform');
    dialog.querySelector('.opening-choice-mark').append(switchIcon);
    const gravityIcon = document.getElementById('iconGsUp').cloneNode(true);
    gravityIcon.removeAttribute('id');
    dialog.querySelector('[data-opening-choice="evolve"] .opening-choice-icon').append(gravityIcon);
    let selectedMode = null;

    toggle.checked = true;
    if(getEnabled)toggle.checked=getEnabled();
    else try { toggle.checked = localStorage.getItem(STORAGE_KEY) !== 'false'; } catch {}
    toggle.addEventListener('change', () => {
        if(setEnabled)setEnabled(toggle.checked);
        else try { localStorage.setItem(STORAGE_KEY, String(toggle.checked)); } catch {}
    });

    function openChoice() {
        if (dialog.open) return;
        gate.hidden = true;
        closeReopenedButton.hidden = !technicians.open;
        selectedMode = null;
        dialog.removeAttribute('data-board-selected');
        choices.forEach(choice => choice.setAttribute('aria-pressed', 'false'));
        continueButton.disabled = true;
        eclipse.disabled = true;
        actions.inert = true;
        resetError.hidden = true;
        dialog.dir = getCurrentLang() === 'he' ? 'rtl' : 'ltr';
        dialog.showModal();
        dialog.focus({ preventScroll: true });
    }

    gate.addEventListener('click', openChoice, { once: true });
    closeReopenedButton.addEventListener('click', () => dialog.close());
    technicians.addEventListener('toggle', () => {
        if (!technicians.open) return;
        reopenButton.disabled = !canReopen();
        technicianResetError.hidden = true;
    });
    reopenButton.addEventListener('click', () => {
        if (canReopen()) openChoice();
    });

    function coverWorkspace(label) {
        veil.setAttribute('aria-label', getText(label));
        veil.showModal();
        return Promise.all(veil.getAnimations().map(animation => animation.finished));
    }

    async function finish(mode) {
        if (!mode || veil.open) return;
        const reopened = technicians.open;
        try {
            await coverWorkspace('opening_choice_mine_details');
            app.inert = true;
            dialog.close();
            if (reopened) technicians.close();
            if (mode === 'evolve') onEvolve();
            else if (reopened) onCreate();
            await revealOpeningWorkspace(veil);
        } finally {
            veil.close();
            if (!dialog.open) app.inert = false;
        }
    }

    choices.forEach(button => {
        button.addEventListener('click', () => {
            const firstSelection = selectedMode === null;
            selectedMode = button.dataset.openingChoice;
            choices.forEach(choice => choice.setAttribute('aria-pressed', String(choice === button)));
            continueButton.disabled = false;
            eclipse.disabled = false;
            actions.inert = false;
            dialog.setAttribute('data-board-selected', '');
            if (firstSelection) continueButton.focus({ preventScroll: true });
        });
    });
    continueButton.addEventListener('click', () => finish(selectedMode));
    dialog.addEventListener('close', () => {
        if (!veil.open) app.inert = false;
    });
    veil.addEventListener('cancel', event => event.preventDefault());
    async function resetApp(mode, errorMessage, options) {
        if (!mode || veil.open) return;
        errorMessage.hidden = true;
        try {
            await coverWorkspace('opening_reset_label');
            queueAppReset(mode, options);
            window.location.reload();
        } catch {
            veil.close();
            errorMessage.hidden = false;
        }
    }
    eclipse.addEventListener('click', () => resetApp(selectedMode, resetError, { fromOpeningChoice: true }));
    technicianOrigin.addEventListener('click', () => resetApp(getMode(), technicianResetError));

    return () => {
        if (!toggle.checked) return;
        app.inert = true;
        gate.hidden = false;
    };
}
