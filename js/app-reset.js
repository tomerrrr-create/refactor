import { getText } from './i18n.js';

const RESET_KEY = 'colorGridEclipseResume';
const OPENING_EVOLUTION_RESET = 'opening-evolve';

export function queueAppReset(mode) {
    sessionStorage.setItem(RESET_KEY, mode);
}

function resetOnLaunch() {
    try {
        const resume = sessionStorage.getItem(RESET_KEY);
        const resetOpeningMode = resume === OPENING_EVOLUTION_RESET ? 'evolve' : resume;
        if (resetOpeningMode !== 'create' && resetOpeningMode !== 'evolve') return {};
        sessionStorage.removeItem(RESET_KEY);
        // Clear on the new page before any app modules load saved settings.
        for (let i = localStorage.length - 1; i >= 0; i--) {
            const key = localStorage.key(i);
            if (key?.startsWith('colorGrid') || key === 'userLanguage') localStorage.removeItem(key);
        }
        return { resetOpeningMode };
    } catch {
        return {};
    }
}

export const { resetOpeningMode } = resetOnLaunch();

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

export function initializeHardReset(getMode) {
    const veil = document.getElementById('openingResetVeil');
    const error = document.getElementById('technicianOriginError');
    document.getElementById('technicianDialog').addEventListener('toggle', () => { error.hidden = true; });
    veil.addEventListener('cancel', event => event.preventDefault());
    document.getElementById('btnTechnicianOrigin').addEventListener('click', async () => {
        if (veil.open) return;
        const mode = getMode();
        error.hidden = true;
        try {
            veil.setAttribute('aria-label', getText('opening_reset_label'));
            veil.showModal();
            await Promise.all(veil.getAnimations().map(animation => animation.finished));
            queueAppReset(mode);
            window.location.reload();
        } catch {
            veil.close();
            error.hidden = false;
        }
    });
}
