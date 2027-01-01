import { getCurrentLang, getText, onLanguageChange } from './i18n.js';
import { simulationSettingsHelpCopy } from './simulation-settings-help-copy.js';
import { renderSimulationSettingsPreview } from './simulation-settings-preview.js';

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
    polyrhythmSettingsTitle: 'polyrhythm',
    nudgeSettingsTitle: 'nudgeBrighter',
    inkSettingsTitle: 'ink',
    networkSettingsTitle: 'network',
    fibonacciTuningTitle: 'fibonacci',
    treeSettingsTitle: 'tree',
    pulseSettingsTitle: 'pulseSparks',
    oilSettingsTitle: 'oil',
    vorticesCycleTitle: 'vorticesCycle',
    contourSettingsTitle: 'contourAction',
    windSettingsTitle: 'wind',
    pulseEmissionLimitDialogTitle: null,
    pulseCollisionNeighborsDialogTitle: null
};

const CLOSE_IDS = {
    golSettingsTitle: 'btnGolCloseTop',
    spiralSettingsTitle: 'btnSpiralCloseTop',
    magnetSettingsTitle: 'btnMagnetModalClose',
    gsSettingsTitle: 'btnGravityCloseTop',
    chiFlowModalTitle: 'chiFlowModalClose',
    erosionSettingsTitle: 'btnErosionClose',
    turingModalTitle: 'turingModalClose',
    nudgeSettingsTitle: 'btnNudgeCloseTop',
    contourSettingsTitle: 'btnContourModalClose'
};

function standardizeHeader(heading) {
    const currentHeader = heading.closest('header');
    const container = currentHeader?.parentElement ?? heading.parentElement;
    const header = currentHeader ?? document.createElement('header');
    if (!currentHeader) heading.before(header);
    header.classList.add('simulation-settings-header');
    heading.dir = 'auto';
    const icon = container.querySelector('.tuning-heading-icon, .magnet-settings-mark');
    if (icon) header.append(icon);
    header.append(heading);

    const closeId = CLOSE_IDS[heading.id];
    let close = closeId ? document.getElementById(closeId) : container.querySelector('[data-close]');
    if (!close) {
        close = document.createElement('button');
        close.type = 'button';
        close.addEventListener('click', () => header.closest('dialog').close());
    }
    const oldBar = close.closest('.modal-dismiss-bar');
    close.classList.add('simulation-settings-close');
    close.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M6 18 18 6"/></svg>';
    header.append(close);
    oldBar?.remove();
    return {header, close};
}

const cycleHelp = new WeakMap();
const cycleRuleLabels = {
    gameOfLife: [['birth', 'gol_birth_label'], ['survival', 'gol_survival_label']],
    sandpile: [['awakening', 'chi_awakening_label'], ['flow', 'chi_flow_label']]
};

function renderCycleDetails(card) {
    const rules = cycleHelp.get(card);
    if (!rules) return;
    const detail = card.querySelector('.simulation-settings-help-detail');
    const key = card.dataset.simulationSettingsHelp;
    detail.replaceChildren(...cycleRuleLabels[key].map(([field, label]) => {
        const item = document.createElement('span');
        const values = document.createElement('bdi');
        values.textContent = rules[field].join(', ') || '—';
        item.append(getText(label) + ' ', values);
        return item;
    }));
}

function renderHelp(card) {
    const key = card.dataset.simulationSettingsHelp;
    card.dir = getCurrentLang() === 'he' ? 'rtl' : 'ltr';
    card.lang = getCurrentLang();
    renderCopy(card.querySelector('.simulation-settings-help-copy'), key);
    renderCycleDetails(card);
    renderSimulationSettingsPreview(card.querySelector('.simulation-settings-preview'), key);
}

export function updateCycleSettingsHelp(dialog, rules) {
    const card = dialog.querySelector('[data-simulation-settings-help]');
    if (!card) return;
    cycleHelp.set(card, rules);
    if (!card.hidden) renderCycleDetails(card);
}

function renderCopy(note, key) {
    const copy = simulationSettingsHelpCopy[key];
    const lang = getCurrentLang();
    const text = key === 'wind' ? getText('wind_mode_paint_note') : copy[lang] ?? copy.en;
    note.textContent = text;
    if (key !== 'brightnessEvo') return;

    const source = document.querySelector('#btnBrightnessEvo > svg');
    const [brightness, contrast] = text.split('\n');
    note.replaceChildren();
    for (const [mode, description] of [['brightness', brightness], ['contrast', contrast]]) {
        const row = document.createElement('span');
        row.className = 'simulation-settings-help-mode';
        const icon = source.cloneNode(false);
        icon.removeAttribute('style');
        icon.setAttribute('aria-hidden', 'true');
        icon.setAttribute('focusable', 'false');
        const glyph = source.querySelector(`[data-brightness-icon="${mode}"]`);
        const shape = glyph.cloneNode(false);
        shape.append(...Array.from(glyph.children, child => child.cloneNode(true)));
        icon.append(shape);
        const label = document.createElement('span');
        label.textContent = description;
        row.append(icon, label);
        if (note.hasChildNodes()) note.append('\n');
        note.append(row);
    }
}

export function setSimulationSettingsHelp(dialog, key) {
    const note = dialog.querySelector('[data-simulation-settings-help]');
    if (!note || note.dataset.simulationSettingsHelp === key) return;
    note.dataset.simulationSettingsHelp = key;
    renderHelp(note);
}

export function setTreeSettingsPreview(dialog, mode) {
    const preview = dialog.querySelector('.simulation-settings-preview');
    if (preview) renderSimulationSettingsPreview(preview, 'tree', mode === 'living-h' ? 'tree-lush' : 'tree-regular');
}

export function initializeSimulationSettingsHelp() {
    const toggle = document.getElementById('simulationSettingsHelpToggle');
    const notes = [], closeButtons = [];
    for (const [headingId, key] of Object.entries(TARGETS)) {
        const heading = document.getElementById(headingId);
        const {header, close} = standardizeHeader(heading);
        closeButtons.push(close);
        if (!key) continue;
        const card = document.createElement('div');
        card.className = 'simulation-settings-help';
        card.dataset.simulationSettingsHelp = key;
        const note = document.createElement('p');
        note.id = headingId + 'Help';
        note.className = 'simulation-settings-help-copy';
        const preview = document.createElement('div');
        preview.className = 'simulation-settings-preview';
        const toolbar = header.parentElement.querySelector(':scope > [data-settings-cycle-intro]');
        card.append(note, preview);
        if (cycleRuleLabels[key]) {
            const detail = document.createElement('p');
            detail.className = 'simulation-settings-help-detail';
            note.after(detail);
        }
        (toolbar ?? header).after(card);
        notes.push({card, note, dialog: heading.closest('dialog, [role="dialog"]')});
    }

    function apply(enabled) {
        toggle.checked = enabled;
        for (const {card, note, dialog} of notes) {
            card.hidden = !enabled;
            if (enabled) renderCycleDetails(card);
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
    function translate() {
        const closeLabel = getText('saveModal_close');
        closeButtons.forEach(button => button.setAttribute('aria-label', closeLabel));
        notes.forEach(({card}) => renderHelp(card));
    }
    translate();
    onLanguageChange(translate);
}
