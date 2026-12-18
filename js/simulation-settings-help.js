import { getCurrentLang, onLanguageChange } from './i18n.js';
import { simulationSettingsHelpCopy } from './simulation-settings-help-copy.js';

const STORAGE_KEY = 'colorGridSimulationSettingsHelp';
const TARGETS = {
    dlaTuningTitle: 'dla',
    cracksSettingsTitle: 'contour',
    golSettingsTitle: 'gameOfLife',
    brightnessEvoTuningTitle: 'brightnessEvo',
    islandsTuningTitle: 'islands',
    spiralSettingsTitle: 'spiral',
    magnetSettingsTitle: 'magnet',
    gsSettingsTitle: 'gravitationalSort',
    chiFlowModalTitle: 'sandpile',
    erosionSettingsTitle: 'erosion',
    breatheTuningTitle: 'breathe',
    turingModalTitle: 'turing',
    cymaticsSettingsTitle: 'cymatics',
    nudgeSettingsTitle: 'nudgeBrighter',
    inkSettingsTitle: 'ink',
    networkSettingsTitle: 'network',
    fibonacciTuningTitle: 'fibonacci',
    treeSettingsTitle: 'tree',
    pulseSettingsTitle: 'pulseSparks',
    oilSettingsTitle: 'oil',
    vorticesCycleTitle: 'vorticesCycle',
    contourSettingsTitle: 'contourAction'
};

function renderCopy(note) {
    const copy = simulationSettingsHelpCopy[note.dataset.simulationSettingsHelp];
    const lang = getCurrentLang();
    note.dir = lang === 'he' ? 'rtl' : 'ltr';
    note.lang = lang;
    note.textContent = copy[lang] ?? copy.en;
}

export function setSimulationSettingsHelp(dialog, key) {
    const note = dialog.querySelector('[data-simulation-settings-help]');
    if (!note || note.dataset.simulationSettingsHelp === key) return;
    note.dataset.simulationSettingsHelp = key;
    renderCopy(note);
}

export function initializeSimulationSettingsHelp() {
    const toggle = document.getElementById('simulationSettingsHelpToggle');
    const notes = [];
    for (const [headingId, key] of Object.entries(TARGETS)) {
        const heading = document.getElementById(headingId);
        const note = document.createElement('p');
        note.id = headingId + 'Help';
        note.className = 'simulation-settings-help';
        note.dataset.simulationSettingsHelp = key;
        (heading.closest('header') ?? heading).after(note);
        renderCopy(note);
        notes.push({note, dialog: heading.closest('dialog, [role="dialog"]')});
    }

    function apply(enabled) {
        toggle.checked = enabled;
        for (const {note, dialog} of notes) {
            note.hidden = !enabled;
            if (!dialog) continue;
            const description = (dialog.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(id => id && id !== note.id);
            if (enabled) description.push(note.id);
            if (description.length) dialog.setAttribute('aria-describedby', description.join(' '));
            else dialog.removeAttribute('aria-describedby');
        }
    }

    let enabled = true;
    try { enabled = localStorage.getItem(STORAGE_KEY) !== 'false'; } catch { /* Use the default. */ }
    apply(enabled);
    toggle.addEventListener('change', () => {
        apply(toggle.checked);
        try { localStorage.setItem(STORAGE_KEY, String(toggle.checked)); } catch { /* Keep the current choice for this session. */ }
    });
    onLanguageChange(() => notes.forEach(({note}) => renderCopy(note)));
}
