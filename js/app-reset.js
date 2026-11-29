const RESET_KEY = 'colorGridEclipseResume';
const OPENING_EVOLUTION_RESET = 'opening-evolve';

export function queueAppReset(mode, { fromOpeningChoice = false } = {}) {
    sessionStorage.setItem(RESET_KEY, fromOpeningChoice && mode === 'evolve' ? OPENING_EVOLUTION_RESET : mode);
}

function resetOnLaunch() {
    try {
        const resume = sessionStorage.getItem(RESET_KEY);
        const resetFromOpeningEvolution = resume === OPENING_EVOLUTION_RESET;
        const resetOpeningMode = resetFromOpeningEvolution ? 'evolve' : resume;
        if (resetOpeningMode !== 'create' && resetOpeningMode !== 'evolve') return {};
        sessionStorage.removeItem(RESET_KEY);
        // Clear on the new page before any app modules load saved settings.
        for (let i = localStorage.length - 1; i >= 0; i--) {
            const key = localStorage.key(i);
            if (key?.startsWith('colorGrid') || key === 'userLanguage') localStorage.removeItem(key);
        }
        return { resetOpeningMode, resetFromOpeningEvolution };
    } catch {
        return {};
    }
}

export const { resetOpeningMode, resetFromOpeningEvolution } = resetOnLaunch();
