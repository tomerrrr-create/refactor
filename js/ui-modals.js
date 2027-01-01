import { LINE_GRAVITY_MODES } from './gravity-cycle.js';
import { createColorOrderGuide } from './color-order-guide.js';
import {MAGNET_METHODS,isCombinedMagnetMode} from './magnet-modes.js';
import { LUMINANCE_SORT_ICON } from './colors.js';
import { setSimulationSettingsHelp } from './simulation-settings-help.js';
import { onLanguageChange } from './i18n.js';
import { DEFAULT_CONTOUR_ACTION_RULES } from './contour-action-settings.js';
import { initializeMacroOverlaySettings } from './macro-overlay-settings.js';
import { createCompactColorPicker } from './compact-color-picker.js';
import { focusSettingsHeading } from './dialog-focus.js';
import { createCracksSettingsDialog } from './cracks-settings-dialog.js';
import { initializeBrushPicker } from './brush-picker.js';
import { transitionPickerDialog, finishPickerDialogTransition } from './picker-dialog-transition.js';
import { bindColorPageSwipe } from './color-page-swipe.js';
import { brushSizeLabel } from './brush-footprint.js';
import { initializeEvolutionTuningModals } from './evolution-tuning-modals.js';
import { initializeSeparatorCycleModal } from './separator-cycle-modal.js';
import { initializeErosionModal } from './erosion-modal.js';
import { renderPalettePicker } from './palette-picker.js';
import { getPaletteDisplayName } from './palette-display-names.js';
import { bindPresetCycleEditor, createCycleEditorDraft, commitCycleEditorDraft, orderedCyclePresets, adjacentCyclePreset } from './preset-cycle-editor.js';
import { getAutoChiReach, resolveChiReach, CHI_REACH_PERCENTAGES, CHI_REACH_SLIDER_PERCENTAGES } from './chi-reach.js';
import { GAME_OF_LIFE_PRESETS, CHI_FLOW_PRESETS } from './constants.js';
import { RANDOM_STARTUP_PALETTE } from './startup-settings.js';
import { RELATIVE_SEPARATOR_LEVELS, relativeSeparatorLevel } from './relative-separators.js';
import { DEFAULT_SIM_INIT } from './sim-init-settings.js';
import { PATTERN_EVOLUTIONS, EVOLUTION_CATALOG, DEFAULT_EVOLUTION_LAYOUT, EVOLUTION_PAGE_SIZE, DRAWER_NAME_OPTIONS, MAX_DRAWER_NAME_LENGTH, normalizeCustomDrawerName } from './evolution-drawer-settings.js';
import { DEFAULT_SORT_CYCLE, moveSortMethod, sortCycleWithInactive } from './sort-cycle-settings.js';
// js/ui-modals.js

let lastWheelTime = 0;
function handlePaletteWheel(e) {
    if(compactColorPicker?.enabled())return;
    const colors = app.getPaletteColors();
    if (e.ctrlKey || colors.length <= app.C.COLORS_PER_PAGE) return;
    const delta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    if (!delta) return;
    // Consume the whole wheel gesture over a paged palette, including events
    // during the debounce, so it cannot also scroll the surrounding dialog.
    e.preventDefault();
    if (Date.now() - lastWheelTime < 200) return;
    app.navigateColorPages(delta > 0);
    renderColorPickerContent(); 
    lastWheelTime = Date.now();
}

let app;
let contourOpenTimer = null, contourCloseTimer = null;
let brushPicker;
let compactColorPicker;
let colorOrderGuide;
let colorPickerReturnFocus;
let colorPickerHoldOpeningClick = false;
let presetFeedback, presetFeedbackTimer;
let presetTooltipButton = null;

function restorePresetTooltip(force = false) {
    const button = presetTooltipButton;
    if (!button || (!force && ((!presetFeedback?.hidden) || button.matches(':hover')))) return;
    button.removeEventListener('pointerleave', onPresetPointerLeave);
    button.removeAttribute('data-preset-tooltip-suppressed');
    button.title = button === app.dom.btnGameOfLife ? app.getText('tooltip_gameOfLife') : button.getAttribute('aria-label') || '';
    presetTooltipButton = null;
}

function onPresetPointerLeave() { restorePresetTooltip(); }

function presetCycleDefinition(simulation) {
    const gol = simulation === 'gameOfLife';
    if (!gol && simulation !== 'sandpile') return null;
    const container = gol ? app.dom.gameOfLifeSettingsModal : app.dom.chiFlowSettingsModal;
    const presets = gol ? Object.entries(GAME_OF_LIFE_PRESETS).map(([id,rules]) => ({button:document.getElementById(id),source:id,rules}))
        : Object.entries(CHI_FLOW_PRESETS).map(([source,rules]) => ({button:document.getElementById('btnChiPreset'+source),source,rules}));
    return {
        presets: orderedCyclePresets(container, presets.filter(preset=>preset.button)),
        state: gol ? app.getGameOfLifeCycle() : app.getChiFlowCycle(),
        save: gol ? app.setGameOfLifeCycle : app.setChiFlowCycle,
        iconButton: gol ? app.dom.btnGameOfLife : app.dom.btnSandpile
    };
}

function hidePresetFeedback() {
    clearTimeout(presetFeedbackTimer);
    if (presetFeedback) presetFeedback.hidden = true;
    restorePresetTooltip();
}

function showPresetFeedback(button, name) {
    if (!presetFeedback) {
        presetFeedback = document.createElement('div');
        presetFeedback.className = 'preset-swipe-feedback';
        presetFeedback.setAttribute('role','status');presetFeedback.setAttribute('aria-live','polite');
        presetFeedback.setAttribute('aria-atomic','true');document.body.append(presetFeedback);
        document.addEventListener('pointerdown',hidePresetFeedback,true);
        window.addEventListener('resize',hidePresetFeedback);window.addEventListener('blur',hidePresetFeedback);
    }
    clearTimeout(presetFeedbackTimer);presetFeedback.textContent = name;presetFeedback.hidden = false;
    const desktop = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    presetFeedback.classList.toggle('preset-swipe-feedback-desktop', desktop);
    if (presetTooltipButton && (!desktop || presetTooltipButton !== button)) restorePresetTooltip(true);
    if (desktop) {
        if (!presetTooltipButton) {
            presetTooltipButton = button;
            button.addEventListener('pointerleave', onPresetPointerLeave);
        }
        button.setAttribute('data-preset-tooltip-suppressed', '');
        button.removeAttribute('title');
        // Measure intrinsic text width, independent of the previous label's left edge.
        presetFeedback.style.left = '0px';
    }
    const anchor = button.getBoundingClientRect(),box = presetFeedback.getBoundingClientRect();
    presetFeedback.style.left = desktop
        ? Math.max(12+box.width/2,Math.min(anchor.left+anchor.width/2,window.innerWidth-box.width/2-12))+'px'
        : Math.max(12,Math.min(anchor.left+anchor.width/2-box.width/2,window.innerWidth-box.width-12))+'px';
    presetFeedback.style.top = Math.max(8,anchor.top-box.height-7)+'px';
    presetFeedbackTimer = setTimeout(hidePresetFeedback,1200);
}

function browseEvolutionPreset(simulation, direction) {
    if (!app.canBrowseEvolutionPreset(simulation)) return false;
    const definition = presetCycleDefinition(simulation);
    if (!definition) return false;
    const preset = adjacentCyclePreset(definition.state,definition.presets,direction);
    if (!preset) return false;
    const draft = createCycleEditorDraft(definition.state);
    draft.assign(preset.rules,preset.source);
    if (!commitCycleEditorDraft(draft,definition.save)) return false;
    showPresetFeedback(definition.iconButton,preset.button.textContent.trim());
    return true;
}

// --- Internal Helper Functions ---

let saveStatusTimer;
let saveModalCloseTimer;
function closeRecipeResetPrompt() {
    if (app.dom.saveResetConfirmation.open) app.dom.saveResetConfirmation.close();
    app.dom.btnResetLogger.hidden = false;
    app.dom.btnResetLogger.setAttribute('aria-expanded', 'false');
}
function clearSaveStatus() {
    clearTimeout(saveModalCloseTimer);
    app.dom.saveModal.classList.remove('save-modal-closing');
    closeRecipeResetPrompt();
    clearTimeout(saveStatusTimer);
    app.dom.saveStatus.textContent = '';
    app.dom.saveStatus.classList.remove('visible');
    delete app.dom.saveStatus.dataset.debugText;
    delete app.dom.saveStatus.dataset.status;
}
function showSaveStatus(key, error = false) {
    clearTimeout(saveStatusTimer);
    app.dom.saveStatus.dataset.debugText = key;
    app.dom.saveStatus.dataset.status = error ? 'error' : 'success';
    app.dom.saveStatus.textContent = app.getText(key);
    app.dom.saveStatus.classList.add('visible');
    saveStatusTimer = setTimeout(() => app.dom.saveStatus.classList.remove('visible'), 4000);
}

function closeModal() {
    clearSaveStatus();
    app.dom.saveModal.classList.remove('modal-visible');
    if (app.dom.imagePreview.src) { URL.revokeObjectURL(app.dom.imagePreview.src); }
    app.dom.imagePreview.src = '';
    app.resetWasLongPress(); // <-- תוספת תיקון הבאג
}

function closeModalSlowly(onClosed = () => {}) {
    clearSaveStatus();
    if (!app.dom.saveModal.classList.contains('modal-visible') || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        closeModal();
        onClosed();
        return;
    }
    app.dom.saveModal.classList.add('save-modal-closing');
    app.dom.saveModal.classList.remove('modal-visible');
    saveModalCloseTimer = setTimeout(() => {
        closeModal();
        onClosed();
    }, 900);
}

function closeResizeModal() {
    app.dom.resizeModal.classList.remove('modal-visible');
    app.resetWasLongPress(); // <-- תוספת תיקון הבאג
}

// --- START: Spiral Settings Helper Functions ---
let spiralDraftMethod = null;

function updateGeometricFlowCycleAvailability() {
    const inputs = app.dom.geometricFlowCycleInputs;
    const selected = inputs.filter(input => input.checked);
    for (const input of inputs) input.disabled = selected.length === 1 && selected[0] === input;
}

function showGeometricFlowCycle(enabled) {
    for (const input of app.dom.geometricFlowCycleInputs) input.checked = enabled.includes(input.value);
    updateGeometricFlowCycleAvailability();
}

function showSpiralMethod(method) {
    for (const button of app.dom.spiralMethodButtons) {
        const selected = button.dataset.method === method;
        button.classList.toggle('active', selected);
        button.setAttribute('aria-pressed', String(selected));
        button.title = button.querySelector('span').textContent;
    }
}

function closeSpiralSettingsModal() {
    app.dom.spiralSettingsModal.style.display = 'none';
    app.dom.spiralSettingsModal.classList.remove('modal-visible');
    app.resetWasLongPress(); 
    app.dom.btnSpiral.focus({ preventScroll: true });
}

function openSpiralSettingsModal() {
    spiralDraftMethod = null;
    const expanded = app.usesExpandedGeometricFlow();
    const options = app.dom.geometricFlowCycleOptions;
    options.toggleAttribute('data-expanded', expanded);
    for (const row of options.querySelectorAll('[data-expanded-geometric-flow]')) row.hidden = !expanded;
    for (const toggle of options.querySelectorAll('.toolbar-cycle-toggle')) toggle.hidden = expanded;
    app.dom.btnSpiralSettingsReset.hidden = expanded;
    const cycleHint = document.getElementById('geometricFlowCycleHint');
    cycleHint.hidden = expanded;
    if (expanded) options.removeAttribute('aria-describedby');
    else options.setAttribute('aria-describedby', cycleHint.id);
    showGeometricFlowCycle(app.getGeometricFlowCycle());
    app.dom.spiralSettingsModal.style.display = 'flex';
    // השהייה קטנטנה כדי לאפשר לאנימציה לעבוד כמו שצריך
    setTimeout(() => {
        if (app.dom.spiralSettingsModal.style.display === 'flex') {
            app.dom.spiralSettingsModal.classList.add('modal-visible');
            focusSettingsHeading(app.dom.spiralSettingsModal);
        }
    }, 10);
    
    const currentMethod = (app.getSpiralRules?.() ?? app.spiralRules)?.method;
    const hasCurrentShape = [...app.dom.spiralMethodButtons].some(button =>
        button.dataset.method === currentMethod && !button.parentElement.hidden);
    showSpiralMethod(hasCurrentShape ? currentMethod : app.getGeometricFlowCycle()[0]);
}
// --- END: Spiral Settings Helper Functions ---



function closeColorPickerModal() {
    compactColorPicker?.cancel();
    finishPickerDialogTransition();
    colorPickerHoldOpeningClick = false;
    app.dom.colorPickerModal.classList.remove('modal-visible');
    app.pointerState.longPressTarget = null;
    app.resetWasLongPress(); // <-- תוספת תיקון הבאג
    colorPickerReturnFocus?.focus({ preventScroll: true });
}

let helpReturnFocus = null;
let helpChoiceReturnFocus = null;

function closeHelpModal() {
    colorOrderGuide.close();
    app.dom.helpModal.classList.remove('modal-visible');
    helpReturnFocus?.focus({ preventScroll: true });
    helpReturnFocus = null;
    app.resetWasLongPress(); // <-- תוספת תיקון הבאג
}

let paletteHoldOpeningClick = false;

function closePaletteModal() {
    finishPickerDialogTransition();
    app.cancelMacroPaletteSelection?.();
    paletteHoldOpeningClick = false;
    app.dom.paletteModal.classList.remove('modal-visible');
    app.dom.btnPalette.focus({ preventScroll: true });
    app.resetWasLongPress(); // <-- תוספת תיקון הבאג
}



function closeGolSettingsModal() {
    golCycleMembership = null;
    app.dom.btnGolSettingsSave.disabled = false;
    app.dom.gameOfLifeSettingsModal.classList.remove('modal-visible');
    // --- START MODIFICATION ---
    // (הסרת הקוד הישן שטיפל בגבולות האדומים של שדות הטקסט)
    // --- END MODIFICATION ---
    setTimeout(() => app.dom.gameOfLifeSettingsModal.style.display = 'none', 300);
    app.resetWasLongPress();
}

function closeGravitationalSortSettingsModal() {
    app.dom.gravitationalSortSettingsModal.classList.remove('modal-visible');
    setTimeout(() => app.dom.gravitationalSortSettingsModal.style.display = 'none', 300);
    app.resetWasLongPress();
}


// Phase 1 Addition
function closeAdvancedColorMappingModal() {
    app.dom.advancedColorMappingModal.classList.remove('modal-visible');
    setTimeout(() => app.dom.advancedColorMappingModal.style.display = 'none', 300);
    app.resetWasLongPress();
}


// --- START: Added for Contour Settings ---
function closeContourSettingsModal() {
    clearTimeout(contourOpenTimer);
    clearTimeout(contourCloseTimer);
    app.dom.contourSettingsModal.classList.remove('modal-visible');
    contourCloseTimer = setTimeout(() => app.dom.contourSettingsModal.style.display = 'none', 300);
    app.dom.btnContoursAction?.focus({preventScroll:true});
    app.resetWasLongPress();
}
// --- END: Added for Contour Settings ---


// --- START: Chi Flow Modal Logic ---
    let tempChiAwakening = [];
    let tempChiFlow = [];
    let tempChiReach = 2;
    let tempChiReachOffset = 0;
    let tempChiReachPercent = 100;
let chiCycleMembership = null;
let golCycleMembership = null;
let golGeneticsDraft = 'rgb';
let golDeadColorDraft = 'current';

function refreshGolGeneticsButton() {
    const button = document.getElementById('btnGolGenetics');
    if (!button) return;
    const ordered = golGeneticsDraft === 'palette-order';
    button.setAttribute('aria-checked', String(ordered));
    button.title = app.getText(ordered ? 'gol_genetics_order' : 'gol_genetics_rgb');
    button.setAttribute('aria-label', button.title);
}

const luminanceBird = `<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">${LUMINANCE_SORT_ICON}</svg>`;

function refreshGolDeadColorButton() {
    const button = document.getElementById('btnGolDeadColor');
    if (!button) return;
    const anchored = golDeadColorDraft === 'luminance';
    button.setAttribute('aria-checked', String(anchored));
    button.title = app.getText(anchored ? 'gol_dead_luminance' : 'gol_dead_current');
    button.setAttribute('aria-label', button.title);
}

const CHI_PRESETS = CHI_FLOW_PRESETS;

function setChiReachDraft(rules) {
    tempChiReach = rules.reach;
    tempChiReachOffset = Number.isInteger(rules.reachOffset) ? rules.reachOffset : rules.reach === 0 ? 0 : null;
    tempChiReachPercent = CHI_REACH_PERCENTAGES.includes(rules.reachPercent) ? rules.reachPercent :
        Number.isInteger(rules.reachOffset) || rules.reach !== 0 ? null : 100;
    updateChiReachDisplay();
}

function updateChiReachDisplay() {
    const paletteSize = app.C.PALETTES[app.getActivePaletteIndex()].colors.length;
    const percent = tempChiReachPercent;
    const auto = app.getText('chi_reach_auto');
    const label = percent !== null ? (percent === 100 ? auto : `×${percent / 100}`) :
        tempChiReachOffset === null ? `${app.getText('chi_reach_fixed')}: ${tempChiReach}` :
        tempChiReachOffset === 0 ? auto : `${auto} ${tempChiReachOffset > 0 ? '+' : '−'}${Math.abs(tempChiReachOffset)}`;
    // Old fixed/offset settings remain untouched until the user moves the slider.
    const displayedPercent = percent ?? resolveChiReach(readChiCycleRules(), paletteSize) / getAutoChiReach(paletteSize) * 100;
    const nearest = CHI_REACH_SLIDER_PERCENTAGES.reduce((best, value, index) =>
        Math.abs(value - displayedPercent) < Math.abs(CHI_REACH_SLIDER_PERCENTAGES[best] - displayedPercent) ? index : best, 0);
    app.dom.chiReachSlider.value = nearest;
    document.getElementById('chiReachAutoTick').textContent = auto;
    app.dom.chiReachValue.textContent = label;
    app.dom.chiReachSlider.setAttribute('aria-valuetext', label);
    app.dom.chiReachDesc.textContent = app.getText(percent === null ? 'chi_reach_legacy_note' : 'chi_reach_desc');
}


function refreshLocalizedModalText() {
    document.querySelectorAll('.modal-dismiss').forEach(button => button.setAttribute('aria-label', app.getText('saveModal_close')));
    if (!app.dom.chiFlowSettingsModal.classList.contains('hidden')) updateChiReachDisplay();
    app.dom.chiFlowModalClose.setAttribute('aria-label', app.getText('saveModal_close'));
    updateStartupPalettePreview();
    app.dom.btnPaletteModalClose.setAttribute('aria-label', app.getText('saveModal_close'));
    if (app.dom.paletteModal.classList.contains('modal-visible')) populatePaletteModal();
    document.getElementById('btnStartupPaletteClose').setAttribute('aria-label', app.getText('saveModal_close'));
    const picker = document.getElementById('startupPaletteDialog');
    if (picker.open) {
        picker.dir = app.getCurrentLang() === 'he' ? 'rtl' : 'ltr';
        populateStartupPalettePicker();
    }
    chiCycleMembership?.refresh();
    golCycleMembership?.refresh();
    refreshGolGeneticsButton();
    app.refreshProfiles();
}

function closeChiFlowSettingsModal() {
        chiCycleMembership = null;
        app.dom.btnChiSettingsSave.disabled = false;
        app.dom.chiFlowSettingsModal.classList.add('hidden');
        app.resetWasLongPress(); // <-- תוספת תיקון הבאג
    }


function renderChiFlowChips(container, activeValues, maxVal) {
        container.innerHTML = '';
        for (let i = 1; i <= maxVal; i++) {
            const btn = document.createElement('button');
            btn.textContent = i;
            
            // שימוש בקלאסים של ה-Game of Life
            btn.className = 'gol-chip-btn' + (activeValues.includes(i) ? ' active' : '');
            
            btn.onclick = () => {
                if (activeValues.includes(i)) {
                    activeValues.splice(activeValues.indexOf(i), 1);
                    btn.classList.remove('active');
                } else {
                    activeValues.push(i);
                    activeValues.sort((a, b) => a - b);
                    btn.classList.add('active');
                }
                updateActiveChiPresetButton(); // <-- זו השורה שהוספנו!
                chiCycleMembership?.manualChange();
            };
            container.appendChild(btn);
        }
    }


function updateChiPresetButtons(activeId) {
const btns = [
            app.dom.btnChiPresetTopography, app.dom.btnChiPresetWildfire, 
            app.dom.btnChiPresetCrystals, app.dom.btnChiPresetRipples,
            app.dom.btnChiPresetElectric, app.dom.btnChiPresetFluent, 
            app.dom.btnChiPresetHarmony, app.dom.btnChiPresetNova,
            app.dom.btnChiPresetAlexis, app.dom.btnChiPresetZen
        ];
        btns.forEach(b => {
            if (b.id === activeId) b.classList.add('active');
            else b.classList.remove('active');
        });
    }

function updateActiveChiPresetButton() {
        const arraysAreEqual = (a, b) => a.length === b.length && a.every((val, index) => val === b[index]);

        let activeId = '';
        for (const [presetName, rules] of Object.entries(CHI_PRESETS)) {
            // בודק אם החוקים הזמניים זהים לחוקים של אחד הפריסטים
            if (arraysAreEqual(tempChiAwakening, rules.awakening) &&
                arraysAreEqual(tempChiFlow, rules.flow) &&
                tempChiReach === rules.reach &&
                (tempChiReachPercent === (rules.reachPercent ?? 100) && rules.reach === 0 && !Number.isInteger(rules.reachOffset) ||
                 tempChiReachPercent === null && !Number.isInteger(rules.reachPercent) && (tempChiReachOffset ?? null) === (rules.reachOffset ?? (rules.reach === 0 ? 0 : null)))) {
                activeId = 'btnChiPreset' + presetName;
                break;
            }
        }
        updateChiPresetButtons(activeId);
        chiCycleMembership?.refresh();
    }


    function applyChiPreset(presetName, btnElement) {
        const p = CHI_PRESETS[presetName];
        if (!p) return;
        tempChiAwakening = [...p.awakening];
        tempChiFlow = [...p.flow];
        setChiReachDraft(p);

        renderChiFlowChips(app.dom.chiAwakeningChipsContainer, tempChiAwakening, 8);
        renderChiFlowChips(app.dom.chiFlowChipsContainer, tempChiFlow, 8);

        updateChiPresetButtons(btnElement ? btnElement.id : '');
        chiCycleMembership?.selectPreset(presetName, p);
    }

    function readChiCycleRules() {
        return { awakening: [...tempChiAwakening], flow: [...tempChiFlow], reach: tempChiReachPercent !== null ? 0 : tempChiReach,
            ...(tempChiReachPercent !== null ? { reachPercent: tempChiReachPercent } :
                tempChiReachOffset === null ? {} : { reachOffset: tempChiReachOffset }) };
    }

    function writeChiCycleRules(rules) {
        tempChiAwakening = [...rules.awakening];
        tempChiFlow = [...rules.flow];
        setChiReachDraft(rules);
        renderChiFlowChips(app.dom.chiAwakeningChipsContainer, tempChiAwakening, 8);
        renderChiFlowChips(app.dom.chiFlowChipsContainer, tempChiFlow, 8);
        updateActiveChiPresetButton();
    }

    function saveChiFlowSettings() {
        if (chiCycleMembership.commit()) closeChiFlowSettingsModal();
    }

    function openChiFlowSettingsModal() {
        const currentRules = app.getChiFlowRules();
        tempChiAwakening = [...currentRules.awakening];
        tempChiFlow = [...currentRules.flow];
        setChiReachDraft(currentRules);

        renderChiFlowChips(app.dom.chiAwakeningChipsContainer, tempChiAwakening, 8);
        renderChiFlowChips(app.dom.chiFlowChipsContainer, tempChiFlow, 8);
        

        // טעינת הטקסטים לפי השפה הנוכחית
        app.dom.chiFlowModalTitle.textContent = app.getText('chi_modal_title');
        app.dom.chiAwakeningLabel.textContent = app.getText('chi_awakening_label');
        app.dom.chiAwakeningDesc.textContent = app.getText('chi_awakening_desc');
        app.dom.chiFlowLabel.textContent = app.getText('chi_flow_label');
        app.dom.chiFlowDesc.textContent = app.getText('chi_flow_desc');
        app.dom.chiReachLabel.textContent = app.getText('chi_reach_label');
        updateChiReachDisplay();
        app.dom.btnChiPresetTopography.textContent = app.getText('chi_preset_topography');
        app.dom.btnChiPresetWildfire.textContent = app.getText('chi_preset_wildfire');
        app.dom.btnChiPresetCrystals.textContent = app.getText('chi_preset_crystals');
        app.dom.btnChiPresetRipples.textContent = app.getText('chi_preset_ripples');
app.dom.btnChiPresetElectric.textContent = app.getText('chi_preset_electric');
        app.dom.btnChiPresetFluent.textContent = app.getText('chi_preset_fluent');
        app.dom.btnChiPresetHarmony.textContent = app.getText('chi_preset_harmony');
        app.dom.btnChiPresetNova.textContent = app.getText('chi_preset_nova');
        app.dom.btnChiPresetAlexis.textContent = app.getText('chi_preset_alexis');
        app.dom.btnChiPresetZen.textContent = app.getText('chi_preset_zen');

updateActiveChiPresetButton();
        const defaultChiCycle = app.getDefaultChiFlowCycle();
        chiCycleMembership = bindPresetCycleEditor({
            ...presetCycleDefinition('sandpile'),
            toolbar: document.getElementById('chiCycleToolbar'),
            defaults: defaultChiCycle.slots, defaultSources: defaultChiCycle.sources,
            readRules: readChiCycleRules, writeRules: writeChiCycleRules,
            saveButton: app.dom.btnChiSettingsSave, getText: app.getText
        });
        app.dom.chiFlowSettingsModal.classList.remove('hidden');
        refreshLocalizedModalText();
    }

    // --- END: Chi Flow Modal Logic ---



// --- START: Turing Patterns Modal Logic ---
let tempTuringRules = { feed: 0.034, kill: 0.056, dA: 1.0, dB: 0.5, timeStep: 1.0 };

const TURING_PRESETS = {
    'Coral': { feed: 0.054, kill: 0.062, dA: 1.0, dB: 0.5, timeStep: 1.0 },
    'Maze':  { feed: 0.029, kill: 0.057, dA: 1.0, dB: 0.5, timeStep: 1.0 },

//original
    //  'Spots': { feed: 0.0383, kill: 0.061, dA: 1.0, dB: 0.5, timeStep: 1.0 },


  'Spots': { feed: 0.055, kill: 0.064, dA: 1.0, dB: 0.5, timeStep: 1.0 },
    'Cells': { feed: 0.034, kill: 0.058, dA: 1.0, dB: 0.5, timeStep: 1.0 },
    'Boiling': { feed: 0.075, kill: 0.064, dA: 1.0, dB: 0.5, timeStep: 1.0 },
    'USkate': { feed: 0.015, kill: 0.048, dA: 1.0, dB: 0.5, timeStep: 1.0 },
    'Chaos': { feed: 0.034, kill: 0.056, dA: 1.0, dB: 0.5, timeStep: 1.0 },

    'Waves': { feed: 0.030, kill: 0.054, dA: 1.0, dB: 0.5, timeStep: 1.0 }
};

function closeTuringSettingsModal() {
    app.dom.turingSettingsModal.classList.add('hidden');
    app.resetWasLongPress();
}

// 1. פונקציה חדשה: סנכרון תצוגת הסליידרים
function updateTuringSlidersUI() {
    if(app.dom.turingFeedSlider && app.dom.turingKillSlider) {
        app.dom.turingFeedSlider.value = tempTuringRules.feed;
        app.dom.turingFeedValue.textContent = tempTuringRules.feed.toFixed(3);
        app.dom.turingKillSlider.value = tempTuringRules.kill;
        app.dom.turingKillValue.textContent = tempTuringRules.kill.toFixed(3);
    }
}

function updateTuringPresetButtons(activeId) {
    const btns = [
        app.dom.btnTuringPresetCoral, app.dom.btnTuringPresetMaze, 
        app.dom.btnTuringPresetSpots, app.dom.btnTuringPresetCells,
        app.dom.btnTuringPresetBoiling, app.dom.btnTuringPresetUSkate,
        app.dom.btnTuringPresetChaos, app.dom.btnTuringPresetWaves
    ];
    btns.forEach(b => {
        if (b && b.id === activeId) b.classList.add('active');
        else if (b) b.classList.remove('active');
    });
}

function applyTuringPreset(presetName, btnElement) {
    const p = TURING_PRESETS[presetName];
    if (!p) return;
    tempTuringRules = { ...p };
    
    // עדכון הסליידרים בעקבות בחירת פריסט
    updateTuringSlidersUI();
    updateTuringPresetButtons(btnElement ? btnElement.id : '');
    
    // החלה חיה של השינוי על הלוח!
    app.setTuringRules({ ...tempTuringRules });
}

function saveTuringSettings() {
    app.setTuringRules({ ...tempTuringRules });
    closeTuringSettingsModal();
}

function openTuringSettingsModal() {
    tempTuringRules = { ...app.getTuringRules() };
    
    // משיכת טקסטים מקובץ השפות (אם קיימים)
    if (app.dom.turingModalTitle) app.dom.turingModalTitle.textContent = app.getText('turing_modal_title');
    if (app.dom.btnTuringPresetCoral) app.dom.btnTuringPresetCoral.textContent = app.getText('turing_preset_coral') || 'Coral';
    if (app.dom.btnTuringPresetMaze) app.dom.btnTuringPresetMaze.textContent = app.getText('turing_preset_maze') || 'Maze';
    if (app.dom.btnTuringPresetSpots) app.dom.btnTuringPresetSpots.textContent = app.getText('turing_preset_spots') || 'Spots';
    if (app.dom.btnTuringPresetCells) app.dom.btnTuringPresetCells.textContent = app.getText('turing_preset_cells') || 'Cells';
    if (app.dom.btnTuringPresetBoiling) app.dom.btnTuringPresetBoiling.textContent = app.getText('turing_preset_boiling') || 'Boiling';
    if (app.dom.btnTuringPresetUSkate) app.dom.btnTuringPresetUSkate.textContent = app.getText('turing_preset_uskate') || 'U-Skate';
    if (app.dom.btnTuringPresetChaos) app.dom.btnTuringPresetChaos.textContent = app.getText('turing_preset_chaos') || 'Chaos';
    if (app.dom.btnTuringPresetWaves) app.dom.btnTuringPresetWaves.textContent = app.getText('turing_preset_waves') || 'Waves';

    // עדכון הסליידרים למצב הנוכחי עם הפתיחה
    updateTuringSlidersUI();

    let activeId = '';
    for (const [name, rules] of Object.entries(TURING_PRESETS)) {
        if (rules.feed === tempTuringRules.feed && rules.kill === tempTuringRules.kill) {
            activeId = 'btnTuringPreset' + name;
            break;
        }
    }
    updateTuringPresetButtons(activeId);
    app.dom.turingSettingsModal.classList.remove('hidden');
    app.dom.turingSettingsModal.firstElementChild.scrollTop = 0;
    focusSettingsHeading(app.dom.turingSettingsModal);
}
// --- END: Turing Patterns Modal Logic ---




// --- Modal Management Functions ---

function refreshResizeSteps() {
    const value = Number(app.dom.resizeInput.value);
    document.getElementById('btnResizeValueDown').disabled = app.dom.resizeInput.value !== '' && value <= 1;
    document.getElementById('btnResizeValueUp').disabled = app.dom.resizeInput.value !== '' && value >= 327;
}

function openResizeModal() {
    if (app.isBreathing()) return;
    app.dom.resizeInput.value = app.getN();
    refreshResizeSteps();
    app.dom.resizeModal.classList.add('modal-visible');
    app.dom.resizeInput.focus();
    app.dom.resizeInput.select();
}

// Phase 1 Addition
function openAdvancedColorMappingModal() {
    if (app.isBreathing() || app.isLifePlaying()) return;
    app.dom.adaptModalTitle.textContent = app.getText('adaptModal_title');
    app.dom.adaptModalDesc.textContent = app.getText('adaptModal_desc');
    const needed = app.needsColorAdaptation();
    app.dom.adaptModalStatus.textContent = app.getText(needed ? 'adaptModal_needed' : 'adaptModal_ready');
    app.dom.adaptModalStatus.dataset.needed = String(needed);
    app.dom.btnAdaptColors.disabled = !needed;
    app.dom.btnAdaptColors.textContent = app.getText('adaptModal_confirmBtn');
    app.dom.advancedColorMappingModal.style.display = 'flex';
    setTimeout(() => app.dom.advancedColorMappingModal.classList.add('modal-visible'), 10);
}

function handleConfirmResize() {
    let newSize = parseInt(app.dom.resizeInput.value, 10);
    if (isNaN(newSize) || newSize < 1 || newSize > 327) {
        app.dom.resizeInput.style.borderColor = 'red';
        setTimeout(() => { app.dom.resizeInput.style.borderColor = ''; }, 1000);
        return;
    }
    closeResizeModal();
    if (newSize !== app.getN()) {
         app.resizeBoard(newSize);
    }
}

function selectColor(color) {
    const targetIndex = app.pointerState.longPressTarget;
    app.setIsRainbowModeActive(false);
    app.setSelectedColor(color);
    app.updateGlowEffect();
    app.updateColorPickerButtonUI();
    if (targetIndex !== null && targetIndex > -1) {
        app.performAction(() => {
            const targetIndices = app.getSymmetricIndices(targetIndex);
            app.applyActionToTiles(targetIndices, tile => {
                tile.isGold = false;
                tile.k = app.getSelectedColorIndex();
            });
        });
    }
    renderColorPickerContent();
    app.dom.colorPickerSwatches.querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true });
}

function selectRainbow() {
    const targetIndex = app.pointerState.longPressTarget;
    app.setIsRainbowModeActive(true);
    app.setSelectedColor(null);
    app.updateGlowEffect();
    app.updateColorPickerButtonUI();
    if (targetIndex !== null && targetIndex > -1) {
        app.performAction(() => {
            const targetIndices = app.getSymmetricIndices(targetIndex);
            app.applyActionToTiles(targetIndices, tile => {
                tile.isGold = false;
                const randomIndex = Math.floor(Math.random() * app.paletteLen());
                tile.k = randomIndex;
            });
        });
    }
    renderColorPickerContent();
    app.dom.colorPickerSwatches.querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true });
}

const brushPaletteArrows = [
    { id: 'btnBrushPalettePrevious', backwards: true, label: 'brush_palette_previous' },
    { id: 'btnBrushPaletteNext', backwards: false, label: 'brush_palette_next' }
];

function renderColorPickerContent() {
    const currentPalette = app.C.PALETTES[app.getActivePaletteIndex()];
    const colors = app.getPaletteColors();
    const compact=compactColorPicker?.enabled();
    const totalPages = compact ? 1 : Math.ceil(colors.length / app.C.COLORS_PER_PAGE);
    const selectedColorIndex = app.getSelectedColorIndex();
    const rainbowSelected = app.isRainbowModeActive();

    let currentPage = app.getColorPickerPage();
    if (currentPage >= totalPages) {
        app.setColorPickerPage(0);
        currentPage = 0;
    }

    const displayIcon = currentPalette.iconHTML || currentPalette.emoji || '';
    app.dom.colorPickerPaletteName.innerHTML = displayIcon;
    const paletteLabel = app.getText('tooltip_palette') + ' — ' + getPaletteDisplayName(currentPalette);
    const paletteButton = document.getElementById('btnColorPickerPalette');
    paletteButton.setAttribute('aria-label', paletteLabel);
    paletteButton.title = paletteLabel;
    document.getElementById('brushPickerTitle').setAttribute('aria-label', app.getText('brush_picker_title') + ' — ' + getPaletteDisplayName(currentPalette));
    for (const { id, backwards, label } of brushPaletteArrows) {
        const button = document.getElementById(id);
        const adjacent = app.getAdjacentPaletteIndex(backwards);
        const destination = getPaletteDisplayName(app.C.PALETTES[adjacent]);
        button.disabled = adjacent === app.getActivePaletteIndex() || app.isSelectingMacroPalette();
        button.title = app.getText(label) + ' — ' + destination;
        button.setAttribute('aria-label', button.title);
    }
    document.getElementById('colorPickerPageStatus').textContent = totalPages > 1 ? app.getText('brush_color_page').replace('{n}', currentPage + 1) : '';

    app.dom.colorPickerSwatches.innerHTML = '';
    const frag = document.createDocumentFragment();

    const rainbowSwatch = document.createElement('button');
    rainbowSwatch.type = 'button';
    rainbowSwatch.setAttribute('aria-pressed', String(rainbowSelected));
    rainbowSwatch.className = 'color-swatch' + (rainbowSelected ? ' is-selected' : '');
    if (rainbowSelected) rainbowSwatch.setAttribute('aria-current', 'true');
    const rainbowSwatchInner = document.createElement('div');
    rainbowSwatchInner.className = 'color-swatch-inner';
    rainbowSwatchInner.innerHTML = app.createRainbowIconSVG();
    rainbowSwatch.appendChild(rainbowSwatchInner);
    const paletteCount = document.createElement('span');
    paletteCount.className = 'rainbow-palette-count';
    paletteCount.setAttribute('aria-hidden', 'true');
    for (const digit of String(colors.length)) {
        const line = document.createElement('span');
        line.textContent = digit;
        paletteCount.appendChild(line);
    }
    rainbowSwatch.appendChild(paletteCount);
    rainbowSwatch.setAttribute('aria-label', app.getText('colorPicker_rainbow') + ' — ' + colors.length + ' ' + app.getText('palette_colors'));
    rainbowSwatch.addEventListener('click', () => selectRainbow());
    frag.appendChild(rainbowSwatch);

    const startIndex = compact ? 0 : currentPage * app.C.COLORS_PER_PAGE;
    const endIndex = compact ? colors.length : startIndex + app.C.COLORS_PER_PAGE;
    const pageColors = colors.slice(startIndex, endIndex);

    pageColors.forEach((color, index) => {
        const selected = !rainbowSelected && startIndex + index === selectedColorIndex;
        const swatch = document.createElement('button');
        swatch.type = 'button';
        swatch.setAttribute('aria-pressed', String(selected));
        swatch.className = 'color-swatch' + (selected ? ' is-selected' : '');
        if (selected) swatch.setAttribute('aria-current', 'true');
        const swatchInner = document.createElement('div');
        swatchInner.className = 'color-swatch-inner';
        swatchInner.style.backgroundColor = color;
        
        // --- START: תיקון מסגרת לצבעים כהים ---
        // נמיר את צבע ה-HEX לערכי RGB כדי לבדוק כמה הוא כהה
        const hex = color.replace('#', '');
        const r = parseInt(hex.substring(0, 2), 16);
        const g = parseInt(hex.substring(2, 4), 16);
        const b = parseInt(hex.substring(4, 6), 16);
        
        // חישוב בהירות (Luminance) - הערך נע בין 0 (שחור מוחלט) ל-255 (לבן)
        const luminance = (0.299 * r + 0.587 * g + 0.114 * b);
        
        // אם הצבע כהה (מתחת לערך 40), נוסיף לו קו מתאר לבן עדין ושקוף
        if (luminance < 10) {
            swatchInner.style.border = '1px solid rgba(255, 255, 255, 0.25)';
            // שינוי קטן כדי להבטיח שהמסגרת לא תשנה את גודל הקובייה הפנימית
            swatchInner.style.boxSizing = 'border-box'; 
        }
        // --- END: תיקון מסגרת לצבעים כהים ---

        swatch.appendChild(swatchInner);
        swatch.dataset.color = color;
        swatch.setAttribute('aria-label', `${app.getText('colorPicker_select')} ${color}`);
        swatch.addEventListener('click', () => selectColor(color));
        frag.appendChild(swatch);
    });

    const placeholdersNeeded = compact ? 0 : app.C.COLORS_PER_PAGE - pageColors.length;
    for (let i = 0; i < placeholdersNeeded; i++) {
        const placeholder = document.createElement('div');
        placeholder.className = 'color-swatch';
        placeholder.style.pointerEvents = 'none';
        placeholder.style.opacity = '0';
        frag.appendChild(placeholder);
    }

    app.dom.colorPickerSwatches.appendChild(frag);

    for (const [id, key] of [['btnColorPagePrevious', 'brush_page_previous'], ['btnColorPageNext', 'brush_page_next']]) {
        const button = document.getElementById(id);
        button.hidden = totalPages <= 1;
        button.title = app.getText(key);
        button.setAttribute('aria-label', app.getText(key));
    }
    compactColorPicker?.refresh();
    brushPicker?.refresh();
}

function openColorPickerModal(targetTileIndex = null, { guardOpeningClick = false, returnFocus = document.activeElement } = {}) {
    if (app.isBreathing()) return;
    colorPickerHoldOpeningClick = guardOpeningClick;
    if (!app.dom.colorPickerModal.classList.contains('modal-visible')) colorPickerReturnFocus = returnFocus;
    app.pointerState.longPressTarget = targetTileIndex;
    document.getElementById('brushPaletteStatus').textContent = '';
    const selectedColorIndex = app.getSelectedColorIndex();
    app.setColorPickerPage(!app.isRainbowModeActive() && selectedColorIndex >= 0
        ? Math.floor(selectedColorIndex / app.C.COLORS_PER_PAGE) : 0);
    renderColorPickerContent();
    app.dom.colorPickerModal.classList.add('modal-visible');
    document.getElementById('btnColorPickerCloseTop').focus({ preventScroll: true });
}

function openHelpChoice(trigger) {
    const dialog = document.getElementById('helpChoiceDialog');
    if (dialog.open) return;
    app.pauseSimulationForHelp();
    helpChoiceReturnFocus = trigger;
    dialog.dir = app.getCurrentLang() === 'he' ? 'rtl' : 'ltr';
    const start = document.getElementById('btnHelpStartGuide');
    const note = document.getElementById('helpChoiceUnavailable');
    start.disabled = !app.canStartTutorial();
    note.hidden = !start.disabled;
    if (start.disabled) {
        note.textContent = app.getText(app.isStartupIntroActive() ? 'help_choice_already_active' : 'help_choice_unavailable');
    }
    dialog.showModal();
    (start.disabled ? document.getElementById('btnHelpControlsRules') : start).focus({ preventScroll: true });
}

function openHelpModal({ returnFocus = document.activeElement } = {}) {
    helpReturnFocus = returnFocus;
    activeHelpTab = app.isSimulationMode() ? 'evolution' : 'creation';
    populateHelpModal();
    app.dom.helpModal.classList.add('modal-visible');
    requestAnimationFrame(() => {
        if (app.dom.helpModal.classList.contains('modal-visible')) app.dom.btnHelpModalClose.focus({ preventScroll: true });
    });
}

function openPaletteModal({ guardOpeningClick = false } = {}) {
    if (app.isBreathing()) return;
    paletteHoldOpeningClick = guardOpeningClick;
    populatePaletteModal();
    app.dom.paletteModal.classList.add('modal-visible');
    app.dom.paletteModal.querySelector('[aria-selected="true"]')?.focus({ preventScroll: true });
}

function openPalettesFromColorPicker() {
    if (app.isBreathing()) return;
    transitionPickerDialog({ from: app.dom.colorPickerModal, to: app.dom.paletteModal,
        close: closeColorPickerModal, open: openPaletteModal });
}





function populatePaletteModal() {
    renderPalettePicker(app.dom.paletteModalGrid, {
        palettes: app.C.PALETTES,
        groups: app.C.PALETTE_GROUPS,
        selectedIndex: app.getActivePaletteIndex(),
        getText: app.getText,
        rtl: app.getCurrentLang() === 'he',
        showCurrentLabel: false,
        deferredSelection: true,
        allowCurrentSelection: app.isSelectingMacroPalette(),
        currentPreviewHost: document.getElementById('paletteCurrentPreview'),
        onCurrent() {
            transitionPickerDialog({ from: app.dom.paletteModal, to: app.dom.colorPickerModal,
                close: closePaletteModal,
                open: () => openColorPickerModal(null, { returnFocus: app.dom.btnPalette }) });
        },
        onSelect(index) {
            app.switchToPalette(index);
            closePaletteModal();
        }
    });
}

function updateStartupPalettePreview() {
    const value = document.getElementById('startupPalette').value;
    const icon = document.getElementById('startupPaletteIcon');
    const name = document.getElementById('startupPaletteName');
    if (value === RANDOM_STARTUP_PALETTE) {
        icon.textContent = '✧';
        name.textContent = app.getText('startup_palette_random');
        return;
    }
    const palette = app.C.PALETTES.find(p => p.originalName === value);
    if (!palette) return;
    if (palette.iconHTML) icon.innerHTML = palette.iconHTML;
    else icon.textContent = palette.emoji;
    name.textContent = getPaletteDisplayName(palette);
}

function selectStartupPalette(value) {
    const field = document.getElementById('startupPalette');
    field.value = value;
    field.dispatchEvent(new Event('input', { bubbles: true }));
    updateStartupPalettePreview();
    document.getElementById('startupPaletteDialog').close();
}

function populateStartupPalettePicker() {
    const value = document.getElementById('startupPalette').value;
    const selectedIndex = app.C.PALETTES.findIndex(p => p.originalName === value);
    document.getElementById('btnStartupPaletteRandom').setAttribute('aria-pressed', String(value === RANDOM_STARTUP_PALETTE));
    renderPalettePicker(document.getElementById('startupPaletteGrid'), {
        palettes: app.C.PALETTES,
        groups: app.C.PALETTE_GROUPS.filter(group => group.id !== 'archive').map(group => ({
            ...group, indexes: group.indexes.filter(index => !app.C.PALETTES[index].isArchived)
        })),
        selectedIndex,
        getText: key => app.getText(key === 'palette_current' ? 'startup_palette_picker_title' : key),
        rtl: app.getCurrentLang() === 'he',
        idPrefix: 'startup',
        onSelect: index => selectStartupPalette(app.C.PALETTES[index].originalName)
    });
}




let activeHelpTab = 'creation';
function selectHelpTab(tab) {
    activeHelpTab = tab;
    document.querySelectorAll('[data-help-tab]').forEach(button => {
        const selected = button.dataset.helpTab === tab;
        button.setAttribute('aria-selected', String(selected));
        button.tabIndex = selected ? 0 : -1;
        document.getElementById(button.getAttribute('aria-controls')).hidden = !selected;
    });
    document.getElementById('helpModalContent').scrollTop = 0;
}

function fillHelpControlIcon(iconWrapper, btn, scope) {
    // Copy one visible state, not all variants; scope SVG definition
    // IDs so help icons do not duplicate the live controls' identifiers.
    const btnId = btn.id;
    const rootIcons = [...btn.querySelectorAll(':scope > svg')];
    const sourceIcon = btnId === 'btnPlayPauseLife' ? rootIcons[0] :
        rootIcons.find(icon => getComputedStyle(icon).display !== 'none') || rootIcons[0];
    if (sourceIcon) {
        const copy = sourceIcon.cloneNode(true);
        if (btnId === 'btnPlayPauseLife') {
            const play = copy.querySelector('#iconPlay');
            const pause = copy.querySelector('#iconPause');
            if (play) { play.style.display = 'block'; play.setAttribute('fill', 'currentColor'); }
            if (pause) pause.style.display = 'none';
        }
        copy.style.display = 'block'; iconWrapper.appendChild(copy);
    } else iconWrapper.innerHTML = btn.innerHTML;
    const ids = new Map([...iconWrapper.querySelectorAll('[id]')].map(element => [element.id, `${scope}-${element.id}`]));
    iconWrapper.querySelectorAll('*').forEach(element => {
        if (element.id) element.id = ids.get(element.id);
        [...element.attributes].forEach(attribute => {
            let value = attribute.value;
            ids.forEach((replacement, original) => {
                value = value.replaceAll(`url(#${original})`, `url(#${replacement})`);
                if (value === `#${original}`) value = `#${replacement}`;
            });
            if (value !== attribute.value) element.setAttribute(attribute.name, value);
        });
    });
    iconWrapper.setAttribute('aria-hidden', 'true');
}

function createHelpJump(label, tab, targetId) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'help-guide-jump';
    button.textContent = app.getText(label);
    button.addEventListener('click', () => {
        selectHelpTab(tab);
        const target = document.getElementById(targetId);
        target.focus({ preventScroll: true });
        target.scrollIntoView({ block: 'start' });
    });
    return button;
}

function createCreationGuide() {
    const guide = document.createElement('section');
    guide.setAttribute('aria-labelledby', 'help-creation-guide-title');
    const title = document.createElement('h3');
    title.id = 'help-creation-guide-title';
    title.className = 'help-category-title';
    title.textContent = app.getText('help_creation_guide_title');
    guide.appendChild(title);

    const steps = document.createElement('ol');
    steps.className = 'help-creation-steps';
    for (const [key, controls] of [
        ['prepare', [['btnPalette', 'palette'], ['btnResizeUp', 'board']]],
        ['draw', [['btnColorPicker', 'color'], ['btnColorPicker', 'brush_size'], ['btnBrushMode', 'paint']]],
        ['contours', [['btnContoursAction', 'outline']]]
    ]) {
        const step = document.createElement('li');
        const heading = document.createElement('h4');
        heading.id = 'help-creation-' + key;
        heading.tabIndex = -1;
        heading.textContent = app.getText('help_creation_' + key);
        step.appendChild(heading);
        const actions = document.createElement('ul');
        actions.className = 'help-creation-controls';
        for (const [buttonId, action] of controls) {
            const item = document.createElement('li');
            item.dataset.guideControl = buttonId;
            const icon = document.createElement('span');
            icon.className = 'help-creation-control-icon';
            fillHelpControlIcon(icon, document.getElementById(buttonId), 'help-creation-guide-' + action);
            const description = document.createElement('span');
            description.textContent = app.getText('help_creation_' + action + '_detail');
            item.append(icon, description);
            actions.appendChild(item);
        }
        step.appendChild(actions);
        steps.appendChild(step);
    }
    guide.append(steps, createHelpJump('help_creation_to_evolution', 'evolution', 'help-evolution-how-title'));
    return guide;
}

function createEvolutionGuide() {
    const evolutionIntro = document.createElement('section');
    evolutionIntro.className = 'help-evolution-guide';
    evolutionIntro.setAttribute('aria-labelledby', 'help-evolution-how-title');
    const introTitle = document.createElement('h3');
    introTitle.id = 'help-evolution-how-title';
    introTitle.tabIndex = -1;
    introTitle.className = 'help-evolution-guide-title';
    introTitle.textContent = app.getText('help_how_it_works');
    const header = document.createElement('header');
    header.className = 'help-evolution-guide-header';
    const guideButton = document.createElement('button');
    guideButton.type = 'button';
    guideButton.className = 'help-interactive-guide';
    guideButton.setAttribute('aria-controls', 'startupIntro');
    guideButton.textContent = app.getText('help_interactive_guide');
    guideButton.disabled = !app.canStartTutorial();
    guideButton.addEventListener('click', app.openStartupTutorial);
    header.append(introTitle, guideButton);
    const introSteps = document.createElement('ol');
    introSteps.className = 'help-evolution-steps';
    introSteps.setAttribute('role', 'list');
    for (const [key, actionKey] of [
        ['help_evolution_choose', 'help_choose_action'],
        ['help_evolution_advance', 'help_advance_action'],
        ['help_evolution_explore', 'help_transform_action'],
        ['help_evolution_sort', 'help_sort_action'],
        ['help_evolution_experiment', 'help_experiment_action']
    ]) {
        const step = document.createElement('li');
        const copy = document.createElement('p');
        copy.className = 'help-evolution-copy';
        const action = document.createElement('strong');
        action.textContent = app.getText(actionKey);
        action.className = 'help-step-action';
        const description = app.getText(key).slice(action.textContent.length);
        copy.append(action);
        if (key === 'help_evolution_explore') {
            const repeat = document.createElement('strong');
            repeat.className = 'help-evolution-repeat';
            repeat.textContent = app.getText('help_evolution_repeat_action');
            copy.append(' ', repeat, description.trimStart().slice(repeat.textContent.length));
        } else {
            copy.append(description);
        }
        step.appendChild(copy);
        if (key === 'help_evolution_choose') {
            const drawer = document.createElement('img');
            drawer.className = 'help-evolution-drawer';
            drawer.src = './icons/help-evolution-drawer.png';
            drawer.width = 520;
            drawer.height = 208;
            drawer.alt = app.getText('help_evolution_drawer_alt');
            step.appendChild(drawer);
        } else if (key === 'help_evolution_advance') {
            const controls = document.createElement('div');
            controls.className = 'help-evolution-step-controls';
            for (const [buttonId, label] of [
                ['btnStepForward', 'help_evolution_step_label'],
                ['btnPlayPauseLife', 'help_evolution_play_label']
            ]) {
                const item = document.createElement('span');
                item.className = 'help-evolution-step-control';
                const icon = document.createElement('span');
                fillHelpControlIcon(icon, document.getElementById(buttonId), 'help-evolution-guide-' + buttonId);
                item.append(icon, app.getText(label));
                controls.appendChild(item);
            }
            step.appendChild(controls);
        } else if (key === 'help_evolution_sort') {
            step.appendChild(colorOrderGuide.createCard());
        }
        introSteps.appendChild(step);
    }
    evolutionIntro.append(header, introSteps, createHelpJump('help_evolution_to_drawing', 'creation', 'help-creation-draw'));
    return evolutionIntro;
}

function populateHelpModal() {
    const bodies = Object.fromEntries([...document.querySelectorAll('[data-help-body]')].map(body => [body.dataset.helpBody, body]));
    Object.values(bodies).forEach(body => body.replaceChildren());
    bodies.creation.appendChild(createCreationGuide());
    bodies.evolution.appendChild(createEvolutionGuide());

    // Help reads each factory drawer from above its selector, counterclockwise.
    // This changes the reference list only, never the actual drawer arrangement.
    const helpDrawerOrder = [2, 1, 6, 8, 3, 0, 5, 9, 4];
    const orderedEvolutions = Array.from({length: Math.ceil(DEFAULT_EVOLUTION_LAYOUT.length / EVOLUTION_PAGE_SIZE)}, (_, page) =>
        helpDrawerOrder.map(slot => DEFAULT_EVOLUTION_LAYOUT[page * EVOLUTION_PAGE_SIZE + slot])).flat().filter(Boolean)
        .map(id => EVOLUTION_CATALOG.find(evolution => evolution.id === id));
    const patternButtons = new Set(PATTERN_EVOLUTIONS.map(pattern => pattern.button));

    const categories = {
        inspiration: { tab: 'creation', titleKey: 'help_category_inspiration', buttons: ['btnPalette', 'btnRandom', 'btnInvert', 'btnSpecialReset'] },
        order: { tab: 'creation', titleKey: 'help_category_order', buttons: ['btnCycleSort', 'btnResizeUp', 'btnGap', 'btnDark'] },
        touch: { tab: 'creation', titleKey: 'help_category_touch', buttons: ['btnBrushMode', 'btnSymmetry', 'btnColorPicker'] },
        controls: { tab: 'evolution', titleKey: 'help_category_controls', buttons: ['btnCycleSort', 'btnPlayPauseLife', 'btnStepForward', 'btnWind'] },
        evolution: { tab: 'evolution', titleKey: 'help_category_evolution_modes', buttons: orderedEvolutions.filter(evolution => !patternButtons.has(evolution.button)).map(evolution => evolution.button) },
        geometry: { tab:'evolution', titleKey:'help_category_geometry', buttons: orderedEvolutions.filter(evolution => patternButtons.has(evolution.button)).map(evolution => evolution.button) },
        advanced: { tab: 'tools', titleKey: 'help_category_advanced', buttons: ['btnOpenDebug'] },
        tools: { tab: 'tools', titleKey: 'help_category_tools', buttons: ['btnContoursAction', 'btnUndo', 'btnRedo', 'btnSave', 'btnMacroPlay', 'btnResetBoard'] }
    };

    const helpData = {
        ...Object.fromEntries(PATTERN_EVOLUTIONS.map(({id,button,key}) => [button,app.getText(key)+'\n'+app.getText('help_pattern_'+id)])),
        btnWind: app.getText(document.getElementById('brushWindSelectorToggle').checked ? 'help_wind_selector' : 'help_wind'),
        btnCycleSort: app.getText('help_sort'), btnSpiral: app.getText('help_spiral'), btnMagnetModes: app.getText('help_magnet'),
        btnContour: app.getText('help_contour'), btnContoursAction: app.getText('help_contour_action'), btnSandpile: app.getText('help_sandpile'), btnTuring: app.getText('help_turing'),
        btnNudgeBrighter: app.getText('help_nudge'), btnNudgeDarker: app.getText('help_nudge_backward'),
        btnTree:app.getText('help_tree')+'\n'+app.getText('help_tree_details'),
        btnFibonacci:app.getText('help_fibonacci')+'\n'+app.getText('help_fibonacci_details'),
        btnPulseSparks:app.getText('help_pulseSparks')+'\n'+app.getText('pulse_description'), btnNetwork:app.getText('help_network')+'\n'+app.getText('help_network_details'), btnColorVortices:app.getText('help_ink')+'\n'+app.getText('ink_description'), btnInk:app.getText('help_circular'), btnCymatics:app.getText('help_cymatics'), btnStepForward: app.getText('help_step'), btnIslands: app.getText('help_islands'),
        btnMacroPlay: app.getText('help_macro'), btnOpenDebug: app.getText('help_technicians'),
        'btnPalette': app.getText('help_palette'), 'btnRandom': app.getText('help_random'), 'btnInvert': app.getText('help_invert'),
        'btnSpecialReset': app.getText('help_specialReset'), 'btnResizeUp': app.getText('help_resizeUp'), 'btnResizeDown': app.getText('help_resizeDown'),
        'btnGap': app.getText('help_gap'), 'btnDark': app.getText('help_dark'), 'btnBrushMode': app.getText('help_brushMode'), 'btnSymmetry': app.getText('help_symmetry'),
        'btnColorPicker': app.getText('help_colorPicker'), 'btnShowBreatheMenu': app.getText('help_breathe'),
        'btnGameOfLife': app.getText('help_gameOfLife'), 'btnBrightnessEvo': app.getText('help_brightnessEvo'), 'btnGravitationalSort': app.getText('help_gravitationalSort'),
        'btnErosion': app.getText('help_erosion'), 'btnDla': app.getText('help_dla'), 'btnPlayPauseLife': app.getText('help_playPauseLife'), 'btnUndo': app.getText('help_undo'),
        'btnRedo': app.getText('help_redo'), 'btnSave': app.getText('help_save'), 'btnResetBoard': app.getText('help_resetBoard')
    };

    for (const categoryKey in categories) {
        const category = categories[categoryKey];
        const buttons = category.buttons.filter(id => {
            const button = document.getElementById(id);
            return button && helpData[id] && !button.hasAttribute('data-evolution-feature-hidden');
        });
        if (!buttons.length) continue;
        const contentDiv = bodies[category.tab];
        const titleEl = document.createElement('h3');
        titleEl.className = 'help-category-title';
        titleEl.textContent = app.getText(category.titleKey);
        contentDiv.appendChild(titleEl);

        if (categoryKey === 'geometry') {
            const hint = document.createElement('p');
            hint.className = 'text-sm text-gray-400';
            hint.textContent = app.getText('help_geometry_hint');
            contentDiv.appendChild(hint);
        }
        buttons.forEach(btnId => {
            const btn = document.getElementById(btnId);
            const helpItem = document.createElement('div');
            helpItem.className = 'flex items-center gap-4';
            helpItem.dataset.helpFor = btnId;
            const iconWrapper = document.createElement('div');
            iconWrapper.className = 'help-item-icon-wrapper';
            fillHelpControlIcon(iconWrapper, btn, `help-${category.tab}-${btnId}`);
            const textWrapper = document.createElement('div');
            textWrapper.className = 'text-gray-300 text-sm help-item-text';
            helpData[btnId].split('\n').forEach((text, index) => {
                const paragraph = document.createElement('p');
                paragraph.className = index === 0 ? 'help-main-action' : 'help-extra-actions';
                paragraph.textContent = text;
                textWrapper.appendChild(paragraph);
            });
            helpItem.appendChild(iconWrapper);
            helpItem.appendChild(textWrapper);
            contentDiv.appendChild(helpItem);
        });
    }

    for (const [tab, tips] of [['creation', ['help_tip3', 'help_tip5', 'help_tip6']]]) {
        const contentDiv = bodies[tab];
        const tipsTitle = document.createElement('h3');
        tipsTitle.className = 'help-category-title';
        tipsTitle.textContent = app.getText('help_category_tips');
        contentDiv.appendChild(tipsTitle);

        const tipsContainer = document.createElement('div');
        tipsContainer.className = 'space-y-3 text-sm text-gray-300 pl-2';

        tips.forEach(tipKey => {
            const tipItem = document.createElement('p');
            const accent = document.createElement('span');
            accent.textContent = '*';
            accent.style.color = app.C.GOLD;
            accent.style.marginRight = '8px';
            tipItem.appendChild(accent);
            tipItem.appendChild(document.createTextNode(app.getText(tipKey)));
            tipsContainer.appendChild(tipItem);
        });
        contentDiv.appendChild(tipsContainer);

    }
    const contentDiv = bodies.tools;
    const shortcutsTitle = document.createElement('h3');
    shortcutsTitle.className = 'help-category-title';
    shortcutsTitle.textContent = app.getText('help_category_shortcuts');
    contentDiv.appendChild(shortcutsTitle);

    const shortcutsContainer = document.createElement('div');
    shortcutsContainer.className = 'space-y-2';
    const shortcuts = [
        { keys: ['Alt', '+', '↓'], descriptionKey: 'help_keyboard_sort' },
        { keys: ['Tab', '/', 'Shift', '+', 'Tab'], descriptionKey: 'help_keyboard_focus' },
        { keys: ['Enter', '/', 'Space'], descriptionKey: 'help_keyboard_activate' },
        { keys: ['Esc'], descriptionKey: 'help_keyboard_escape' }
    ];
    shortcuts.forEach(shortcut => {
        const item = document.createElement('div');
        item.className = 'flex items-center justify-between gap-4';
        const description = document.createElement('span');
        description.className = 'text-gray-300 text-sm';
        description.textContent = app.getText(shortcut.descriptionKey);
        const keysWrapper = document.createElement('div');
        shortcut.keys.forEach(key => {
            if (key === '+' || key === '/') {
                keysWrapper.appendChild(document.createTextNode(` ${key} `));
            } else {
                const keyEl = document.createElement('span');
                keyEl.className = 'kbd-key';
                keyEl.textContent = key;
                keysWrapper.appendChild(keyEl);
            }
        });
        item.appendChild(description);
        item.appendChild(keysWrapper);
        shortcutsContainer.appendChild(item);
    });
    contentDiv.appendChild(shortcutsContainer);
    selectHelpTab(activeHelpTab);
}

// --- START: New Preset Button Logic ---

// 1. אובייקט עזר שמכיל את החוקים של כל פריסט

const PRESET_RULES = GAME_OF_LIFE_PRESETS;

// 2. הפונקציה החדשה שבודקת ומעדכנת את כפתורי הפריסט
function updateActivePresetButton() {
  // קח את כל הצ'יפים הפעילים כרגע
  const currentSurvival = [];
  app.dom.golSurvivalChipsContainer.querySelectorAll('.gol-chip-btn.active').forEach(chip => {
    currentSurvival.push(parseInt(chip.dataset.number, 10));
  });
  
  const currentBirth = [];
  app.dom.golBirthChipsContainer.querySelectorAll('.gol-chip-btn.active').forEach(chip => {
    currentBirth.push(parseInt(chip.dataset.number, 10));
  });

  // פונקציית עזר להשוואת שני מערכים
  const arraysAreEqual = (a, b) => 
    a.length === b.length && a.every((val, index) => val === b[index]);

  // סדר את המערכים הנוכחיים לצורך השוואה
  currentSurvival.sort((a,b) => a - b);
  currentBirth.sort((a,b) => a - b);

  // עבור על כל הפריסטים המוכרים
  for (const [buttonId, rules] of Object.entries(PRESET_RULES)) {
    const presetButton = document.getElementById(buttonId);
    if (!presetButton) continue;

    // השווה את החוקים הנוכחיים לחוקי הפריסט (הם כבר ממוינים)
    const survivalMatch = arraysAreEqual(currentSurvival, rules.survival);
    const birthMatch = arraysAreEqual(currentBirth, rules.birth);

    // הדלק או כבה את הכפתור בהתאם
    if (survivalMatch && birthMatch) {
      presetButton.classList.add('active');
    } else {
      presetButton.classList.remove('active');
    }
  }
  golCycleMembership?.refresh();
}

// 3. עדכון פונקציית applyGolPreset הקיימת
function applyGolPreset(survivalArray, birthArray) {
    // עדכון צ'יפים של הישרדות
    app.dom.golSurvivalChipsContainer.querySelectorAll('.gol-chip-btn').forEach(chip => {
        const num = parseInt(chip.dataset.number, 10);
        chip.classList.toggle('active', survivalArray.includes(num));
    });

    // עדכון צ'יפים של לידה
    app.dom.golBirthChipsContainer.querySelectorAll('.gol-chip-btn').forEach(chip => {
        const num = parseInt(chip.dataset.number, 10);
        chip.classList.toggle('active', birthArray.includes(num));
    });
    
    // קריאה לפונקציית הבדיקה החדשה
    updateActivePresetButton();
}
// --- END: New Preset Button Logic ---




function openGolSettingsModal() {
    if (app.isBreathing()) return;
    
    // --- START: MODIFICATION ---
    // במקום להגדיר טקסט, נפעיל את הפונקציה שמעדכנת את הכפתורים
    const rules = app.getGameOfLifeRules();
    golGeneticsDraft = rules.genetics === 'palette-order' ? 'palette-order' : 'rgb';
    golDeadColorDraft = rules.deadColor === 'luminance' ? 'luminance' : 'current';
    applyGolPreset(rules.survival, rules.birth);
updateActivePresetButton();
    // --- END: MODIFICATION ---
    
    golCycleMembership = bindPresetCycleEditor({
        ...presetCycleDefinition('gameOfLife'),
        toolbar: document.getElementById('golCycleToolbar'),
        defaults: [app.C.defaultGameOfLifeRules, PRESET_RULES.btnGolPresetShuffle, PRESET_RULES.btnGolPresetCoral], defaultSources: ['btnGolPresetPaint3', 'btnGolPresetShuffle', 'btnGolPresetCoral'],
        readRules: readGolCycleRules,
        writeRules: rules => applyGolPreset(rules.survival, rules.birth),
        save: (slots, index, sources, yoursRules) => {
            app.setGameOfLifeCycle(slots, index, sources, yoursRules, golGeneticsDraft, golDeadColorDraft);
            app.syncLuminanceAnchor();
        },
        saveButton: app.dom.btnGolSettingsSave, getText: app.getText
    });
    const geneticsButton = document.createElement('button');
    geneticsButton.type = 'button';
    geneticsButton.id = 'btnGolGenetics';
    geneticsButton.className = 'gol-genetics-dot';
    geneticsButton.setAttribute('role', 'switch');
    geneticsButton.addEventListener('click', () => {
        golGeneticsDraft = golGeneticsDraft === 'rgb' ? 'palette-order' : 'rgb';
        refreshGolGeneticsButton();
    });
    document.getElementById('golCycleToolbar').prepend(geneticsButton);
    const deadColorButton = document.createElement('button');
    deadColorButton.type = 'button';deadColorButton.id = 'btnGolDeadColor';
    deadColorButton.className = 'gol-genetics-dot gol-dead-color';
    deadColorButton.innerHTML = luminanceBird;
    deadColorButton.setAttribute('role','switch');
    deadColorButton.addEventListener('click',()=>{
        golDeadColorDraft = golDeadColorDraft === 'current' ? 'luminance' : 'current';
        refreshGolDeadColorButton();
    });
    geneticsButton.after(deadColorButton);
    refreshGolGeneticsButton();refreshGolDeadColorButton();
    app.dom.gameOfLifeSettingsModal.style.display = 'flex';
    setTimeout(() => app.dom.gameOfLifeSettingsModal.classList.add('modal-visible'), 10);
}


// --- START: MODIFICATION ---
// הסרת פונקציית הוולידציה הישנה, אין בה צורך יותר
// function validateRuleString(ruleString) { ... }
// --- END: MODIFICATION ---


function readGolCycleRules() {
    const values = container => [...container.querySelectorAll('.gol-chip-btn.active')].map(chip => parseInt(chip.dataset.number, 10));
    return { survival: values(app.dom.golSurvivalChipsContainer), birth: values(app.dom.golBirthChipsContainer) };
}

function saveGolSettings() {
    if (golCycleMembership.commit()) closeGolSettingsModal();
}

function resetGolSettings() {
    golGeneticsDraft = 'rgb';golDeadColorDraft = 'current';
    refreshGolGeneticsButton();refreshGolDeadColorButton();
    applyGolPreset(app.C.defaultGameOfLifeRules.survival, app.C.defaultGameOfLifeRules.birth);
    golCycleMembership?.manualChange();
}

function refreshGravitationalStrength(direction) {
    const fixedStrength = direction === 'black_hole' || direction === 'pinwheel';
    app.dom.gsStrengthSlider.disabled = fixedStrength;
    app.dom.gravitationalSortSettingsModal.querySelector('[data-gravity-strength]').classList.toggle('gravity-strength-inactive', fixedStrength);
}

let gravityDraftDirection;
const gravityCycleChecks = new Map();

function selectedGravityModes() {
    return [...gravityCycleChecks].filter(([, checkbox]) => checkbox.checked).map(([button]) => button.dataset.direction);
}

function updateGravityCycleAvailability() {
    const selected = selectedGravityModes();
    for (const checkbox of gravityCycleChecks.values()) checkbox.disabled = selected.length === 1 && checkbox.checked;
}

function renderGravitySelection() {
    const {gravitationalSortSettingsModal, gsDirectionButtons} = app.dom;
    const label = app.getText('geometric_flow_cycle_title');
    for (const button of gsDirectionButtons) {
        const name = app.getText(button.dataset.i18nTitle);
        button.setAttribute('aria-label', name);
        button.setAttribute('aria-pressed', String(button.dataset.direction === gravityDraftDirection));
        gravityCycleChecks.get(button).setAttribute('aria-label', label + ' · ' + name);
    }
    const selected = gsDirectionButtons.find(button => button.dataset.direction === gravityDraftDirection);
    gravitationalSortSettingsModal.querySelector('.settings-cycle-current').textContent =
        selected?.getAttribute('aria-label') ?? '';
    setSimulationSettingsHelp(gravitationalSortSettingsModal, LINE_GRAVITY_MODES.includes(gravityDraftDirection)
        ? 'gravityLine' : gravityDraftDirection === 'center_x' ? 'gravityCenter' : 'gravitationalSort');
    refreshGravitationalStrength(gravityDraftDirection);
}

function openGravitationalSortSettingsModal({ direction } = {}) {
    if (app.isBreathing()) return;
    const rules = app.getGravitationalSortRules();
    gravityDraftDirection = direction ?? rules.direction;
    const enabled = app.getGravityCycle();
    for (const [button, checkbox] of gravityCycleChecks) checkbox.checked = enabled.includes(button.dataset.direction);
    updateGravityCycleAvailability();
    const modal = app.dom.gravitationalSortSettingsModal;
    modal.toggleAttribute('data-fixed-direction', Boolean(direction));
    renderGravitySelection();
    app.dom.gsStrengthSlider.value = rules.strength * 100;
    app.dom.gsStrengthValue.textContent = `${Math.round(rules.strength * 100)}%`;
    app.dom.gravitationalSortSettingsModal.style.display = 'flex';
    focusSettingsHeading(app.dom.gravitationalSortSettingsModal);
    setTimeout(() => app.dom.gravitationalSortSettingsModal.classList.add('modal-visible'), 10);
}

function saveGravitationalSortSettings() {
    const fixedDirection = app.dom.gravitationalSortSettingsModal.hasAttribute('data-fixed-direction');
    const newRules = { ...app.getGravitationalSortRules(), direction: gravityDraftDirection };
    if (!app.dom.gsStrengthSlider.disabled) newRules.strength = parseInt(app.dom.gsStrengthSlider.value, 10) / 100;
    if (app.saveGravitySettings(newRules, fixedDirection ? null : selectedGravityModes())) closeGravitationalSortSettingsModal();
}
// --- START: Added for Contour Settings ---
function openContourSettingsModal() {
    if (app.isBreathing()) return;

    // 1. Set all texts from i18n
    if (app.isContourReplayActive()) return;
    clearTimeout(contourOpenTimer);
    clearTimeout(contourCloseTimer);
    app.dom.contourSensitivitySlider.disabled = false;
    app.dom.contourSettingsTitle.textContent = app.getText('contour_modal_title');
    app.dom.contourSensitivityLabel.textContent = app.getText('contour_sensitivity_label');
    app.dom.contourSensitivityDesc.textContent = app.getText('contour_sensitivity_desc');
    app.dom.contourSensitivityLabelLow.textContent = app.getText('contour_sensitivity_low');
    app.dom.contourSensitivityLabelHigh.textContent = app.getText('contour_sensitivity_high');
    app.dom.contourColorLabel.textContent = app.getText('contour_color_label');
    for (const button of app.dom.contourColorButtons) {
        button.title = app.getText('contour_color_' + button.dataset.color);
        button.setAttribute('aria-label', button.title);
    }
    app.dom.btnContourSettingsCancel.textContent = app.getText('gs_modal_cancel'); // Re-use "Cancel"
    app.dom.btnContourSettingsReset.textContent = app.getText('evolution_reset_default');
    app.dom.btnContourSettingsSave.textContent = app.getText('gs_modal_save_close'); // Re-use "Save & Close"

    // 2. Get current rules and set UI elements
    populateContourSettings(app.getContourRules());

    // 3. Show the modal
    app.dom.contourSettingsModal.style.display = 'flex';
    contourOpenTimer = setTimeout(() => {
        app.dom.contourSettingsModal.classList.add('modal-visible');
        requestAnimationFrame(() => requestAnimationFrame(() => {
            if (app.dom.contourSettingsModal.classList.contains('modal-visible')) focusSettingsHeading(app.dom.contourSettingsModal);
        }));
    }, 10);
}

function selectContourLineColor(lineColor) {
    for (const button of app.dom.contourColorButtons) {
        const selected = button.dataset.color === lineColor;
        button.classList.toggle('active', selected);
        button.setAttribute('aria-pressed', String(selected));
    }
}

function populateContourSettings(rules) {
    app.dom.contourSensitivitySlider.value = rules.sensitivity;
    app.dom.contourSensitivityValue.textContent = `${rules.sensitivity}%`; // Set initial text value
    
    selectContourLineColor(rules.lineColor);

}

function saveContourSettings() {
    // 1. Read values from UI
    const newSensitivity = parseInt(app.dom.contourSensitivitySlider.value, 10);
    const activeColorBtn = app.dom.contourSettingsModal.querySelector('.contour-color-btn.active');
    const newLineColor = activeColorBtn ? activeColorBtn.dataset.color : 'darkest'; // Default to darkest if none selected

    // 2. Set new rules
    app.setContourRules({
        sensitivity: newSensitivity,
        lineColor: newLineColor,
    });

    // 3. Close modal
    closeContourSettingsModal();
}
// --- END: Added for Contour Settings ---


let selectedEvoMode = 'brightness'; // ישמור את הבחירה הזמנית של המשתמש




export function initializeModals(appContext) {
    app = appContext;
    colorOrderGuide = createColorOrderGuide({ getText: app.getText, getCurrentLang: app.getCurrentLang });
    for (const host of document.querySelectorAll('[data-luminance-bird]')) host.innerHTML = luminanceBird;
    brushPicker = initializeBrushPicker(app);
    const openSeparatorCycleModal = initializeSeparatorCycleModal(app);
    const openErosionSettingsModal = initializeErosionModal(app);
    const evolutionTuningModals = initializeEvolutionTuningModals(app);
    const cracksSettings = createCracksSettingsDialog(app);
    const helpTabs = [...document.querySelectorAll('[data-help-tab]')];
    helpTabs.forEach((button, index) => {
        button.addEventListener('click', () => selectHelpTab(button.dataset.helpTab));
        button.addEventListener('keydown', event => {
            const rtl = app.getCurrentLang() === 'he';
            let next;
            if (event.key === 'Home') next = 0;
            else if (event.key === 'End') next = helpTabs.length - 1;
            else if (event.key === 'ArrowRight') next = (index + (rtl ? -1 : 1) + helpTabs.length) % helpTabs.length;
            else if (event.key === 'ArrowLeft') next = (index + (rtl ? 1 : -1) + helpTabs.length) % helpTabs.length;
            else return;
            event.preventDefault();
            selectHelpTab(helpTabs[next].dataset.helpTab);
            helpTabs[next].focus();
        });
    });


    const sortDialog = document.getElementById('sortCycleDialog');
    const sortOptions = document.getElementById('sortCycleOptions');
    const sortStatus = document.getElementById('sortCycleStatus');
    const sortOrderToggle = document.getElementById('btnSortOrder');
    let draftSortMethods = [], isOrderingSort = false;
    function updateSortSelection() {
        const inputs = [...sortOptions.querySelectorAll('input')];
        const count = inputs.filter(input => input.checked).length;
        inputs.forEach(input => { input.disabled = input.checked && count === 1; });
    }
    function renderSortOptions() {
        sortOptions.replaceChildren();
        sortOrderToggle.dataset.debugText = isOrderingSort ? 'sort_choose_methods' : 'sort_order';
        sortOrderToggle.textContent = app.getText(sortOrderToggle.dataset.debugText);
        sortOrderToggle.setAttribute('aria-pressed', String(isOrderingSort));
        const methods = isOrderingSort ? draftSortMethods : sortCycleWithInactive(draftSortMethods);
        const modes = methods.map(method => app.SORT_MODES.find(mode => mode.method === method));
        modes.forEach((mode, index) => {
            const row = document.createElement(isOrderingSort ? 'div' : 'label');
            row.className = 'sort-cycle-option' + (isOrderingSort ? ' is-reordering' : '');
            row.dataset.method = mode.method;
            if (!isOrderingSort) {
                const input = document.createElement('input');
                input.type = 'checkbox'; input.value = mode.method;
                input.checked = draftSortMethods.includes(mode.method);
                row.appendChild(input);
            }
            const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
            svg.setAttribute('viewBox', '0 0 24 24');
            svg.setAttribute('stroke-linecap', 'round'); svg.setAttribute('stroke-linejoin', 'round');
            svg.setAttribute('aria-hidden', 'true'); svg.innerHTML = mode.icon;
            const name = document.createElement('span');
            name.id = 'sort-name-' + mode.method;
            name.dataset.debugText = 'startup_sort_' + mode.method;
            name.textContent = app.getText(name.dataset.debugText);
            row.append(svg, name);
            if (isOrderingSort) {
                const position = document.createElement('select');
                position.className = 'sort-order-position';
                position.id = 'sort-position-' + mode.method;
                position.setAttribute('aria-labelledby', `${position.id} ${name.id}`);
                modes.forEach((_, target) => {
                    const option = document.createElement('option');
                    option.value = String(target);
                    option.dataset.position = String(target + 1);
                    option.textContent = `${app.getText('sort_position')} ${target + 1}`;
                    position.appendChild(option);
                });
                position.value = String(index);
                position.addEventListener('change', () => {
                    draftSortMethods = moveSortMethod(draftSortMethods, mode.method, Number(position.value));
                    renderSortOptions();
                    document.getElementById(position.id).focus();
                    sortStatus.textContent = `${name.textContent}: ${draftSortMethods.indexOf(mode.method) + 1} / ${draftSortMethods.length}`;
                });
                row.appendChild(position);
            }
            sortOptions.appendChild(row);
        });
        updateSortSelection();
    }
    function openSortCycleModal() {
        if (app.isBreathing()) return;
        sortStatus.textContent = '';
        draftSortMethods = app.getSortCycleMethods();
        isOrderingSort = false;
        renderSortOptions();
        sortDialog.dir = app.getCurrentLang() === 'he' ? 'rtl' : 'ltr';
        sortDialog.showModal();
        focusSettingsHeading(sortDialog);
    }
    sortOptions.addEventListener('change', event => {
        const input = event.target;
        if (!input.matches('input[type=checkbox]')) return;
        const wasFocused = document.activeElement === input;
        draftSortMethods = input.checked ? [...new Set([...draftSortMethods, input.value])] : draftSortMethods.filter(method => method !== input.value);
        sortStatus.textContent = '';
        renderSortOptions();
        if (wasFocused) sortOptions.querySelector(`input[value="${CSS.escape(input.value)}"]`)?.focus();
    });
    sortOrderToggle.addEventListener('click', () => {
        isOrderingSort = !isOrderingSort;
        sortStatus.textContent = '';
        renderSortOptions();
    });
    document.getElementById('btnResetSortCycle').addEventListener('click', () => {
        draftSortMethods = [...DEFAULT_SORT_CYCLE];
        renderSortOptions();
        sortStatus.textContent = app.getText('sort_cycle_reset_note');
    });
    document.getElementById('sortCycleForm').addEventListener('submit', event => {
        event.preventDefault();
        if (!draftSortMethods.length) { sortStatus.textContent = app.getText('sort_cycle_at_least_one'); return; }
        if (app.saveSortCycleMethods(draftSortMethods)) sortDialog.close();
        else sortStatus.textContent = app.getText('sort_cycle_session');
    });
    document.getElementById('btnCancelSortCycle').addEventListener('click', () => sortDialog.close());
    sortDialog.addEventListener('close', () => app.resetWasLongPress());
    sortDialog.addEventListener('click', event => {
        if (event.target !== sortDialog) return;
        const box = sortDialog.getBoundingClientRect();
        if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) sortDialog.close();
    });

    // Save Modal
    document.getElementById('btnColorPickerPalette').addEventListener('click', openPalettesFromColorPicker);
    const modalDismissActions = {
        btnTechnicianCloseTop: () => app.dom.technicianDialog.close(),
        btnSortCycleCloseTop: () => document.getElementById('sortCycleDialog').close(),
        btnNudgeCloseTop: () => document.getElementById('nudgeSettingsDialog').close(),
        btnRecipeResetCloseTop: () => app.dom.btnCancelResetLogger.click(),
        btnColorPickerCloseTop: closeColorPickerModal,
        btnGolCloseTop: closeGolSettingsModal,
        btnSpiralCloseTop: closeSpiralSettingsModal,
        btnGravityCloseTop: closeGravitationalSortSettingsModal
    };
    Object.entries(modalDismissActions).forEach(([id, close]) => {
        document.getElementById(id).addEventListener('click', close);
    });

    app.dom.btnModalClose.addEventListener('click', closeModal);
    app.dom.saveModal.addEventListener('click', (e) => { if (e.target === app.dom.saveModal) { closeModal(); } });
    const imageOptions = document.getElementById('saveImageOptions');
    app.dom.saveModal.addEventListener('click', e => {
        if (!imageOptions.contains(e.target)) imageOptions.open = false;
    });
    app.dom.saveModal.addEventListener('keydown', e => {
        if (e.key === 'Escape' && imageOptions.open) {
            e.preventDefault(); e.stopPropagation();
            imageOptions.open = false;
            imageOptions.querySelector('summary').focus();
        }
    });
    app.dom.btnSaveImage.addEventListener('click', () => app.downloadImage());
    document.getElementById('btnSaveSettings').addEventListener('click', app.handleSaveSettings);
    app.dom.btnSaveProjectIdea.addEventListener('click', app.handleSaveProject);
    app.dom.btnLoadProjectIdea.addEventListener('click', app.handleLoadProject);
    app.dom.btnResetLogger.addEventListener('click', () => {
        clearSaveStatus();
        app.dom.btnResetLogger.setAttribute('aria-expanded', 'true');
        app.dom.saveResetConfirmation.showModal();
        app.dom.btnCancelResetLogger.focus();
    });
    app.dom.btnCancelResetLogger.addEventListener('click', () => {
        closeRecipeResetPrompt();
        app.dom.btnResetLogger.focus();
    });
    app.dom.btnConfirmResetLogger.addEventListener('click', async () => {
        app.dom.btnConfirmResetLogger.disabled = true;
        try {
            await app.resetArtRecipeLog();
            app.dom.btnSave.focus();
        } finally {
            app.dom.btnConfirmResetLogger.disabled = false;
        }
    });
    app.dom.saveResetConfirmation.addEventListener('cancel', e => {
        e.preventDefault();
        closeRecipeResetPrompt();
        app.dom.btnResetLogger.focus();
    });
    app.dom.saveResetConfirmation.addEventListener('click', e => {
        if (e.target !== app.dom.saveResetConfirmation) return;
        const rect = app.dom.saveResetConfirmation.getBoundingClientRect();
        if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) {
            closeRecipeResetPrompt();
            app.dom.btnResetLogger.focus();
        }
    });
    app.dom.btnSaveLogger.addEventListener('click', app.exportArtRecipeLog);
    app.dom.projectFileInput.addEventListener('change', app.onProjectFileSelected);

    // Resize Modal: these controls edit only the pending value, never the board.
    for (const [id, delta] of [['btnResizeValueDown', -1], ['btnResizeValueUp', 1]]) {
        document.getElementById(id).addEventListener('click', () => {
            const value = parseInt(app.dom.resizeInput.value, 10);
            app.dom.resizeInput.value = Math.max(1, Math.min(327, (Number.isFinite(value) ? value : app.getN()) + delta));
            app.dom.resizeInput.style.borderColor = '';
            refreshResizeSteps();
        });
    }
    app.dom.resizeInput.addEventListener('input', refreshResizeSteps);
    app.dom.btnConfirmResize.addEventListener('click', handleConfirmResize);
    app.dom.resizeInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') { handleConfirmResize(); } });
    app.dom.btnResizeModalClose.addEventListener('click', closeResizeModal);
    app.dom.resizeModal.addEventListener('click', (e) => { if (e.target === app.dom.resizeModal) { closeResizeModal(); } });

    // Color Picker Modal
    // Swallow only the release/click that opened the picker via a held button.
    // A fresh pointerdown or keyboard activation is a deliberate selection.
    app.dom.colorPickerModal.addEventListener('pointerdown', () => { colorPickerHoldOpeningClick = false; });
    app.dom.colorPickerModal.addEventListener('click', event => {
        const openingRelease = colorPickerHoldOpeningClick && event.detail !== 0;
        colorPickerHoldOpeningClick = false;
        if (openingRelease) { event.preventDefault(); event.stopImmediatePropagation(); }
    }, true);
    app.dom.colorPickerModal.addEventListener('keydown', event => {
        if (event.key === 'Escape') { event.preventDefault(); closeColorPickerModal(); }
        if (event.key === 'Tab') {
            const buttons = [...app.dom.colorPickerModal.querySelectorAll('button')].filter(button => !button.disabled && button.getClientRects().length > 0);
            const first = buttons[0], last = buttons.at(-1);
            if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
            else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
        }
    });
    app.dom.colorPickerModal.addEventListener('click', (e) => { if (e.target === app.dom.colorPickerModal) { closeColorPickerModal(); } });
    
    compactColorPicker = createCompactColorPicker({modal:app.dom.colorPickerModal,grid:app.dom.colorPickerSwatches,
        toggle:document.getElementById('compactColorsToggle'),onChange:renderColorPickerContent});
    app.dom.colorPickerSwatches.addEventListener('wheel', handlePaletteWheel, { passive: false });
    for (const { id, backwards } of brushPaletteArrows) {
        document.getElementById(id).addEventListener('click', () => {
            const current = app.getActivePaletteIndex();
            const adjacent = app.getAdjacentPaletteIndex(backwards);
            if (current === adjacent || app.isBreathing() || app.isSelectingMacroPalette()) return;
            app.switchToPalette(adjacent);
            app.setColorPickerPage(0);
            renderColorPickerContent();
            app.dom.colorPickerSwatches.closest('.brush-picker-body').scrollTop = 0;
            document.getElementById('brushPaletteStatus').textContent = getPaletteDisplayName(app.C.PALETTES[adjacent]);
        });
    }
    for (const [id, forward] of [['btnColorPagePrevious', false], ['btnColorPageNext', true]]) {
        document.getElementById(id).addEventListener('click', () => {
            if (compactColorPicker?.enabled() || app.C.PALETTES[app.getActivePaletteIndex()].colors.length <= app.C.COLORS_PER_PAGE) return;
            app.navigateColorPages(forward);
            renderColorPickerContent();
        });
    }
    bindColorPageSwipe(app.dom.colorPickerSwatches, { onPage: forward => {
        if (compactColorPicker?.enabled() || app.C.PALETTES[app.getActivePaletteIndex()].colors.length <= app.C.COLORS_PER_PAGE) return;
        app.navigateColorPages(forward);
        renderColorPickerContent();
    } });

    // Simulation initialization preferences are separate from the current board.
    const initForm = document.getElementById('initSettingsForm');
    const initBoard = document.getElementById('initBoardSize');
    const initBrush = document.getElementById('initBrushSize');
    const initBrushValue = document.getElementById('initBrushValue');
    const initStatus = document.getElementById('initSettingsStatus');
    app.C.SIZES.slice().sort((a, b) => a - b).forEach(size => {
        const option = document.createElement('option');
        option.value = size;
        option.textContent = `${size} × ${size}`;
        initBoard.appendChild(option);
    });
    function fillInitForm(settings) {
        initBoard.value = settings.boardSize;
        initBrush.value = settings.brushSize;
        initBrushValue.value = brushSizeLabel(settings.brushSize);
        initStatus.textContent = '';
    }
    const nudgeSpeed = document.getElementById('nudgeSpeed');
    const nudgeSpeedValue = document.getElementById('nudgeSpeedValue');
    const nudgeAuto = document.getElementById('nudgeAuto');
    function updateNudgeSpeedValue() {
        const { intervalMs: interval, auto } = app.getNudgeSettings();
        const replay = app.isNudgeReplayActive();
        nudgeSpeed.value = String(200 - interval);
        nudgeSpeed.disabled = auto || replay;
        nudgeAuto.checked = auto;
        nudgeAuto.disabled = replay;
        const text = interval === 0 ? app.getText('nudge_fast') : app.getText('nudge_interval').replace('{ms}', interval);
        nudgeSpeedValue.value = text;
        nudgeSpeed.setAttribute('aria-valuetext', text);
    }
    nudgeSpeed.addEventListener('input', () => {
        app.setNudgeInterval(200 - Number(nudgeSpeed.value), false);
        updateNudgeSpeedValue();
    });
    // Store once on release, rather than synchronously writing storage for every drag event.
    nudgeSpeed.addEventListener('change', () => app.persistNudgeSettings());
    nudgeAuto.addEventListener('change', () => {
        app.setNudgeAuto(nudgeAuto.checked);
        updateNudgeSpeedValue();
    });
    const nudgeDialog = document.getElementById('nudgeSettingsDialog');
    const nudgeToolbar = nudgeDialog.querySelector('[data-nudge-modes]');
    const nudgeModeKeys = new Map([
        ['nudgeBrighter', 'help_nudge_forward'], ['nudgeDarker', 'help_nudge_backward']
    ]);
    for (const [mode] of nudgeModeKeys) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'cycle-slot-button';
        button.dataset.nudgeMode = mode;
        const icon = document.getElementById(mode === 'nudgeBrighter' ? 'btnNudgeBrighter' : 'btnNudgeDarker')
            .querySelector('svg').cloneNode(true);
        if (mode === 'nudgeBrighter') icon.querySelector('path').setAttribute('d', 'M8 5 C 8 12, 8 20, 17 20');
        icon.setAttribute('aria-hidden', 'true');
        button.append(icon);
        button.addEventListener('click', () => {
            app.setNudgeSettingsMode(mode);
            renderNudgeMode();
        });
        nudgeToolbar.append(button);
    }
    function renderNudgeMode() {
        const mode = app.getNudgeSettingsMode();
        nudgeToolbar.setAttribute('aria-label', app.getText('tuning_mode'));
        for (const button of nudgeToolbar.children) {
            const key = nudgeModeKeys.get(button.dataset.nudgeMode);
            button.title = app.getText(key).split('\n')[0];
            button.setAttribute('aria-label', button.title);
            button.setAttribute('aria-pressed', String(button.dataset.nudgeMode === mode));
            button.disabled = app.isNudgeReplayActive();
        }
        nudgeDialog.querySelector('.settings-cycle-current').textContent =
            app.getText(nudgeModeKeys.get(mode)).split('\n')[0];
        setSimulationSettingsHelp(nudgeDialog, mode === 'nudgeDarker' ? 'nudgeBackward' : 'nudgeBrighter');
    }
    onLanguageChange(() => { if (nudgeDialog.open) renderNudgeMode(); });
    function openNudgeSettingsModal() {
        updateNudgeSpeedValue();
        renderNudgeMode();
        nudgeDialog.showModal();
        focusSettingsHeading(nudgeDialog);
    }
    document.getElementById('btnCloseNudgeSettings').addEventListener('click', () => nudgeDialog.close());
    nudgeDialog.addEventListener('close', () => {
        app.persistNudgeSettings();
        app.resetWasLongPress();
    });
    nudgeDialog.addEventListener('click', event => {
        if (event.target !== nudgeDialog) return;
        const bounds = nudgeDialog.getBoundingClientRect();
        if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) {
            nudgeDialog.close();
        }
    });
    const interfaceZoom = document.getElementById('interfaceZoom');
    const interfaceZoomValue = document.getElementById('interfaceZoomValue');
    interfaceZoom.value = app.getInterfaceZoom();
    interfaceZoomValue.value = interfaceZoom.value + '%';
    interfaceZoom.addEventListener('input', () => {
        interfaceZoomValue.value = interfaceZoom.value + '%';
        app.setInterfaceZoom(Number(interfaceZoom.value));
    });
    let technicianReturnFocus = app.dom.btnOpenDebug;
    const softBloomToggle = document.getElementById('softBloomToggle');
    const bloomIntensity = document.getElementById('softBloomIntensity');
    const bloomIntensityValue = document.getElementById('softBloomIntensityValue');
    function refreshBloomControls() {
        softBloomToggle.checked = app.getSoftBloom();
        bloomIntensity.disabled = !app.getSoftBloom();
        bloomIntensity.value = app.getSoftBloomIntensity();
        bloomIntensityValue.value = bloomIntensity.value + '%';
    }
    softBloomToggle.addEventListener('change', () => {
        app.setSoftBloom(softBloomToggle.checked);
        refreshBloomControls();
    });
    bloomIntensity.addEventListener('input', () => {
        bloomIntensityValue.value = bloomIntensity.value + '%';
        app.previewSoftBloomIntensity(Number(bloomIntensity.value));
    });
    bloomIntensity.addEventListener('change', () => app.setSoftBloomIntensity(Number(bloomIntensity.value)));
    const rememberModesToggle = document.getElementById('rememberEvolutionModesToggle');
    rememberModesToggle.checked = app.getRememberEvolutionModes();
    rememberModesToggle.addEventListener('change', () => app.setRememberEvolutionModes(rememberModesToggle.checked));
    initializeMacroOverlaySettings({input:document.getElementById('macroControlDimming'),output:document.getElementById('macroControlDimmingValue')});
    const macroActivityToggle = document.getElementById('macroActivityToggle');
    macroActivityToggle.checked = app.getMacroActivity();
    macroActivityToggle.addEventListener('change', () => app.setMacroActivity(macroActivityToggle.checked));
    const smoothRenderingToggle = document.getElementById('smoothRenderingToggle');
    const smoothOption = smoothRenderingToggle.closest('label');
    const smoothNotice = document.getElementById('smoothUnavailableDialog');
    function refreshSmoothControl() {
        smoothRenderingToggle.checked = app.getSmoothRendering();
        const unavailable = !app.isSmoothDisplayAvailable();
        smoothRenderingToggle.setAttribute('aria-disabled', String(unavailable));
        smoothOption.classList.toggle('smooth-unavailable', unavailable);
    }
    smoothOption.addEventListener('click', event => {
        if (app.isSmoothDisplayAvailable()) return;
        event.preventDefault();
        document.getElementById('smoothUnavailablePrompt').textContent = app.getText('smooth_unavailable');
        if (!smoothNotice.open) smoothNotice.showModal();
    });
    smoothRenderingToggle.addEventListener('change', () => {
        if (app.isSmoothDisplayAvailable()) app.setSmoothRendering(smoothRenderingToggle.checked);
        refreshSmoothControl();
    });
    document.getElementById('btnSmoothUnavailableClose').addEventListener('click', () => smoothNotice.close());
    smoothNotice.addEventListener('click', event => {
        if (event.target !== smoothNotice) return;
        const box = smoothNotice.getBoundingClientRect();
        if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) smoothNotice.close();
    });
    smoothNotice.addEventListener('close', () => {
        if (app.dom.technicianDialog.open) smoothRenderingToggle.focus({ preventScroll: true });
    });
    const technicianUpdate = document.getElementById('btnTechnicianUpdate');
    const technicianUpdateStatus = document.getElementById('technicianUpdateStatus');
    technicianUpdate.addEventListener('click', async () => {
        technicianUpdate.disabled = true;
        technicianUpdateStatus.textContent = app.getText('pwa_update_checking');
        try {
            const { applyLatestVersion } = await import('./pwa.js');
            if (await applyLatestVersion(() => {
                if (!app.dom.technicianDialog.open) throw new Error('Technicians closed');
            })) {
                window.location.reload();
                return;
            }
            technicianUpdateStatus.textContent = app.getText('pwa_update_current');
        } catch {
            technicianUpdateStatus.textContent = app.getText('pwa_update_check_failed');
        }
        technicianUpdate.disabled = false;
    });
    const technicianSubgroups = document.querySelectorAll('#abTestSettings > .technician-ab-group, #technicianSettings > .technician-ab-group, #featureSettings > .technician-ab-group');
    const drawerNamesControl = document.getElementById('technicianDrawerNames');
    const drawerNameControls = DRAWER_NAME_OPTIONS.map((options, index) => {
        const fieldset = document.createElement('fieldset');
        const legend = document.createElement('legend');
        const label = document.createElement('span');
        label.dataset.debugText = 'technician_drawer';
        label.textContent = app.getText('technician_drawer');
        legend.append(label, ` ${index + 1}`);
        const choices = document.createElement('div');
        choices.className = 'drawer-name-options';
        const buttons = options.map(name => {
            const button = document.createElement('button');
            button.type = 'button';
            button.value = name;
            if (name) button.lang = 'en';
            else button.dataset.debugText = 'technician_drawer_blank';
            button.textContent = name || app.getText('technician_drawer_blank');
            button.addEventListener('click', () => {
                app.setDrawerName(index, name);
                closeEditor();
                refreshDrawerNameChoices();
            });
            choices.append(button);
            return button;
        });
        const customButton = document.createElement('button');
        customButton.type = 'button';
        customButton.dataset.debugText = 'technician_drawer_custom';
        customButton.textContent = app.getText('technician_drawer_custom');
        const editor = document.createElement('div');
        editor.id = `drawerNameEditor${index + 1}`;
        editor.className = 'drawer-name-editor';
        editor.hidden = true;
        customButton.setAttribute('aria-controls', editor.id);
        customButton.setAttribute('aria-expanded', 'false');

        const input = document.createElement('input');
        input.type = 'text';
        input.dir = 'auto';
        input.maxLength = MAX_DRAWER_NAME_LENGTH;
        input.autocomplete = 'off';
        const inputLabel = document.createElement('label');
        input.id = `drawerCustomName${index + 1}`;
        inputLabel.htmlFor = input.id;
        inputLabel.className = 'sr-only';
        inputLabel.dataset.debugText = 'technician_drawer_custom_label';
        inputLabel.textContent = app.getText('technician_drawer_custom_label');

        const save = document.createElement('button');
        save.type = 'button';
        save.dataset.debugText = 'technician_drawer_name_save';
        save.textContent = app.getText('technician_drawer_name_save');
        const updateSave = () => { save.disabled = !normalizeCustomDrawerName(input.value); };
        function closeEditor() {
            editor.hidden = true;
            customButton.setAttribute('aria-expanded', 'false');
        }
        customButton.addEventListener('click', () => {
            if (editor.hidden) {
                input.value = app.getCustomDrawerName(index);
                updateSave();
                editor.hidden = false;
                customButton.setAttribute('aria-expanded', 'true');
            }
            input.focus();
            input.select();
        });
        input.addEventListener('input', updateSave);
        save.addEventListener('click', () => {
            const name = normalizeCustomDrawerName(input.value);
            if (!name) return;
            app.setDrawerName(index, name, { custom: true });
            closeEditor();
            refreshDrawerNameChoices();
            customButton.focus();
        });
        input.addEventListener('keydown', event => {
            if (event.key !== 'Enter' || event.isComposing) return;
            event.preventDefault();
            save.click();
        });
        editor.addEventListener('keydown', event => {
            if (event.key !== 'Escape' || event.isComposing) return;
            event.preventDefault();
            closeEditor();
            customButton.focus();
        });
        choices.append(customButton);
        editor.append(inputLabel, input, save);
        fieldset.append(legend, choices, editor);
        drawerNamesControl.append(fieldset);
        return { buttons, customButton, closeEditor };
    });

    function refreshDrawerNameChoices() {
        drawerNameControls.forEach(({ buttons, customButton }, index) => {
            const customName = app.getCustomDrawerName(index);
            const activeName = app.getDrawerName(index);
            customButton.title = customName;
            customButton.setAttribute('aria-pressed', String(Boolean(customName)));
            for (const button of buttons) {
                button.setAttribute('aria-pressed', String(!customName && button.value === activeName));
            }
        });
    }

    const turingRuntimeHistory = document.getElementById('turingRuntimeHistoryToggle');
    turingRuntimeHistory.addEventListener('change', () => app.setTuringRuntimeHistory(turingRuntimeHistory.checked));

    const pulseEmissionInterval = document.getElementById('pulseEmissionInterval');
    const pulseCollisionNeighbors = document.getElementById('pulseCollisionNeighbors');
    const pulseShowPulses = document.getElementById('pulseShowPulsesToggle');
    function refreshPulsePreferences() {
        pulseEmissionInterval.value = app.getPulseEmissionInterval();
        pulseShowPulses.checked = app.getPulseVisibility();
        pulseCollisionNeighbors.value = app.getPulseCollisionNeighborMode();
    }
    pulseShowPulses.addEventListener('change', () => app.setPulseVisibility(pulseShowPulses.checked));
    pulseCollisionNeighbors.addEventListener('change', () => {
        app.setPulseCollisionNeighborMode(pulseCollisionNeighbors.value);
        refreshPulsePreferences();
    });
    pulseEmissionInterval.addEventListener('change', () => {
        app.setPulseEmissionInterval(pulseEmissionInterval.valueAsNumber);
        refreshPulsePreferences();
    });
    pulseEmissionInterval.addEventListener('keydown', event => {
        if (event.key === 'Enter' && !event.isComposing) {
            event.preventDefault();
            pulseEmissionInterval.blur();
        }
    });

    function openTechnicianMenu(trigger = app.dom.btnOpenDebug) {
        technicianReturnFocus = trigger;
        if (!technicianUpdate.disabled) technicianUpdateStatus.textContent = '';
        app.refreshProfiles();
        app.refreshLuminanceAnchor();
        hideWorkspaceResetConfirmation();
        workspaceResetStatus.textContent = '';
        delete workspaceResetStatus.dataset.debugText;
        technicianSubgroups.forEach(group => { group.open = false; });
        drawerNameControls.forEach(({ closeEditor }) => closeEditor());
        refreshDrawerNameChoices();
        rememberModesToggle.checked = app.getRememberEvolutionModes();
        macroActivityToggle.checked = app.getMacroActivity();
        refreshSmoothControl();
        refreshBloomControls();
        turingRuntimeHistory.checked = app.getTuringRuntimeHistory();
        refreshPulsePreferences();
        fillInitForm(app.getSimulationInit());
        fillStartupForm(app.getStartupSettings());
        showTechnicianSection();
        app.dom.technicianDialog.showModal();
        document.getElementById('technicianSettingsScroll').scrollTop = 0;
        document.getElementById('btnTechnicianCloseTop').focus({ preventScroll: true });
    }
    app.dom.btnOpenDebug.addEventListener('click', () => openTechnicianMenu());
    initBrush.addEventListener('input', () => {
        initBrushValue.value = brushSizeLabel(Number(initBrush.value));
        initStatus.textContent = '';
    });
    initBoard.addEventListener('change', () => { initStatus.textContent = ''; });
    document.getElementById('btnResetInit').addEventListener('click', () => {
        fillInitForm(DEFAULT_SIM_INIT);
        initStatus.textContent = app.getText('init_defaults_pending');
    });
    initForm.addEventListener('submit', (event) => {
        event.preventDefault();
        const persisted = app.saveSimulationInit({
            ...app.getSimulationInit(), boardSize: Number(initBoard.value), brushSize: Number(initBrush.value)
        });
        initStatus.textContent = app.getText(persisted ? 'init_saved' : 'init_saved_session');
    });
    const startupForm = document.getElementById('startupSettingsForm');
    const technicianSections = ['AbTest', 'Settings', 'Profiles'].map(name => {
        const toggle = document.getElementById('btnConfigure' + name);
        return [toggle, document.getElementById(toggle.getAttribute('aria-controls'))];
    });
    function showTechnicianSection(openSection) {
        for (const [toggle, section] of technicianSections) {
            const expanded = section === openSection;
            section.hidden = !expanded;
            toggle.setAttribute('aria-expanded', String(expanded));
        }
    }
    for (const [toggle, section] of technicianSections) {
        toggle.addEventListener('click', () => {
            showTechnicianSection(section.hidden ? section : undefined);
        });
    }
    document.getElementById('technicianStartupEntry').addEventListener('toggle', event => {
        if (event.currentTarget.open) document.getElementById('btnStartupPalette').focus({ preventScroll:true });
    });
    const startupStatus = document.getElementById('startupSettingsStatus');
    const startupFields = {
        paletteName: 'startupPalette', boardSize: 'startupBoardSize', separatorPx: 'startupSeparator',
        sortMethod: 'startupSort', fill: 'startupFill', brushMode: 'startupBrushMode',
        brushColor: 'startupBrushColor', symmetry: 'startupSymmetry', interfaceMode: 'startupInterface',
        brushSize: 'startupBrushSize'
    };
    function addStartupOptions(id, entries) {
        const select = document.getElementById(id);
        entries.forEach(([value, label, key]) => {
            const option = document.createElement('option');
            option.value = value;
            if (key) option.dataset.debugText = key;
            option.textContent = key ? app.getText(key) : label;
            select.appendChild(option);
        });
    }
    const startupPaletteDialog = document.getElementById('startupPaletteDialog');
    const startupPaletteTrigger = document.getElementById('btnStartupPalette');
    startupPaletteTrigger.addEventListener('click', () => {
        populateStartupPalettePicker();
        startupPaletteDialog.dir = app.getCurrentLang() === 'he' ? 'rtl' : 'ltr';
        startupPaletteDialog.showModal();
        const selected = document.getElementById('startupPalette').value === RANDOM_STARTUP_PALETTE
            ? document.getElementById('btnStartupPaletteRandom')
            : startupPaletteDialog.querySelector('[aria-selected="true"]');
        selected?.focus({ preventScroll: true });
    });
    document.getElementById('btnStartupPaletteRandom').addEventListener('click', () => selectStartupPalette(RANDOM_STARTUP_PALETTE));
    document.getElementById('btnStartupPaletteClose').addEventListener('click', () => startupPaletteDialog.close());
    startupPaletteDialog.addEventListener('close', () => startupPaletteTrigger.focus());
    startupPaletteDialog.addEventListener('click', event => {
        if (event.target !== startupPaletteDialog) return;
        const bounds = startupPaletteDialog.getBoundingClientRect();
        if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) startupPaletteDialog.close();
    });
    addStartupOptions('startupBoardSize', app.C.SIZES.slice().sort((a, b) => a - b).map(n => [n, `${n} × ${n}`]));
    addStartupOptions('startupSeparator', RELATIVE_SEPARATOR_LEVELS.map(level =>
        [level, '', { 5: 'startup_separator_large', 3: 'separator_medium', 1: 'startup_separator_small', 0: 'startup_separator_off' }[level]]));
    addStartupOptions('startupSort', app.SORT_MODES.map(mode => [mode.method, '', 'startup_sort_' + mode.method]));
    addStartupOptions('startupFill', ['random', 'dark', 'light', 'seed'].map(value => [value, '', 'startup_fill_' + value]));
    addStartupOptions('startupBrushMode', ['paint', 'continuous', 'copy'].map(value => [value, '', 'brushMode_' + value]));
    addStartupOptions('startupBrushColor', ['none', 'first', 'darkest', 'lightest', 'rainbow'].map(value => [value, '', 'startup_color_' + value]));
    addStartupOptions('startupSymmetry', app.C.SYMMETRY_MODES.map(value => [value, '', 'symmetry_' + value]));
    addStartupOptions('startupInterface', ['creative', 'simulation'].map(value => [value, '', 'startup_mode_' + value]));
    let startupSkipChoiceDraft = false;
    document.getElementById('openingChoiceToggle').addEventListener('change', event => {
        startupSkipChoiceDraft = !event.target.checked;
    });
    function fillStartupForm(settings) {
        startupSkipChoiceDraft = settings.skipOpeningChoice === true;
        document.getElementById('startupProfile').value = app.getStartupProfile();
        Object.entries(startupFields).forEach(([key, id]) => { document.getElementById(id).value = key === 'separatorPx' ? relativeSeparatorLevel(settings[key]) : settings[key]; });
        document.getElementById('startupBrushValue').value = brushSizeLabel(settings.brushSize);
        updateStartupPalettePreview();
        startupStatus.textContent = '';
    }
    startupForm.addEventListener('input', () => {
        document.getElementById('startupBrushValue').value = brushSizeLabel(Number(document.getElementById('startupBrushSize').value));
        startupStatus.textContent = '';
    });
    document.getElementById('btnResetStartup').addEventListener('click', () => {
        fillStartupForm(app.getDefaultStartupSettings());
        startupStatus.textContent = app.getText('init_defaults_pending');
    });
    document.getElementById('btnUseCurrentStartup').addEventListener('click', () => {
        fillStartupForm({ ...app.getCurrentStartupSettings(), fill: document.getElementById('startupFill').value });
        startupStatus.textContent = app.getText('startup_current_pending');
    });
    startupForm.addEventListener('submit', event => {
        event.preventDefault();
        const settings = Object.fromEntries(Object.entries(startupFields).map(([key, id]) => {
            const value = document.getElementById(id).value;
            return [key, ['boardSize', 'separatorPx', 'brushSize'].includes(key) ? Number(value) : value];
        }));
        settings.skipOpeningChoice = startupSkipChoiceDraft;
        const persisted = app.saveStartupSettings(settings);
        const profilePersisted = app.saveStartupProfile(Number(document.getElementById('startupProfile').value));
        startupStatus.textContent = app.getText(persisted && profilePersisted ? 'startup_saved' : 'startup_saved_session');
    });
    const resetWorkspaceButton = document.getElementById('btnResetWorkspace');
    const resetWorkspaceConfirmation = document.getElementById('workspaceResetConfirmation');
    const workspaceResetStatus = document.getElementById('workspaceResetStatus');
    const confirmWorkspaceReset = document.getElementById('btnConfirmWorkspaceReset');
    function hideWorkspaceResetConfirmation() {
        if (resetWorkspaceConfirmation.open) resetWorkspaceConfirmation.close();
        resetWorkspaceButton.setAttribute('aria-expanded', 'false');
    }
    resetWorkspaceButton.addEventListener('click', () => {
        resetWorkspaceConfirmation.showModal();
        resetWorkspaceButton.setAttribute('aria-expanded', 'true');
        document.getElementById('btnCancelWorkspaceReset').focus();
        workspaceResetStatus.textContent = '';
        delete workspaceResetStatus.dataset.debugText;
    });
    document.getElementById('btnCancelWorkspaceReset').addEventListener('click', () => {
        hideWorkspaceResetConfirmation();
        resetWorkspaceButton.focus();
    });
    document.getElementById('btnWorkspaceResetCloseTop').addEventListener('click', hideWorkspaceResetConfirmation);
    resetWorkspaceConfirmation.addEventListener('cancel', event => {
        event.preventDefault();
        hideWorkspaceResetConfirmation();
    });
    resetWorkspaceConfirmation.addEventListener('click', event => {
        if (event.target !== resetWorkspaceConfirmation) return;
        const box = resetWorkspaceConfirmation.getBoundingClientRect();
        if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) hideWorkspaceResetConfirmation();
    });
    resetWorkspaceConfirmation.addEventListener('close', () => {
        resetWorkspaceButton.setAttribute('aria-expanded', 'false');
        if (app.dom.technicianDialog.open) resetWorkspaceButton.focus();
    });
    confirmWorkspaceReset.addEventListener('click', () => {
        confirmWorkspaceReset.disabled = true;
        try {
            const persisted = app.resetWorkspaceSettings();
            fillInitForm(app.getSimulationInit());
            fillStartupForm(app.getStartupSettings());
            refreshSmoothControl();
            refreshBloomControls();
            hideWorkspaceResetConfirmation();
            const key = persisted ? 'workspace_reset_done' : 'workspace_reset_session';
            workspaceResetStatus.dataset.debugText = key;
            workspaceResetStatus.textContent = app.getText(key);
            resetWorkspaceButton.classList.remove('reset-complete');
            requestAnimationFrame(() => resetWorkspaceButton.classList.add('reset-complete'));
            resetWorkspaceButton.focus();
        } catch (error) {
            hideWorkspaceResetConfirmation();
            workspaceResetStatus.dataset.debugText = 'workspace_reset_error';
            workspaceResetStatus.textContent = app.getText('workspace_reset_error');
        } finally { confirmWorkspaceReset.disabled = false; }
    });
    app.dom.technicianDialog.addEventListener('keydown', (event) => {
        if (event.key !== 'Tab') return;
        const controls = [...app.dom.technicianDialog.querySelectorAll('button:not([disabled]), select, input')]
            .filter(element => element.getClientRects().length);
        const first = controls[0], last = controls[controls.length - 1];
        if (event.shiftKey && document.activeElement === first) {
            event.preventDefault(); last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault(); first.focus();
        }
    });
    app.dom.technicianDialog.addEventListener('click', (event) => {
        if (event.target !== app.dom.technicianDialog) return;
        const bounds = app.dom.technicianDialog.getBoundingClientRect();
        if (event.clientX < bounds.left || event.clientX > bounds.right ||
            event.clientY < bounds.top || event.clientY > bounds.bottom) {
            app.dom.technicianDialog.close();
        }
    });
    app.dom.technicianDialog.addEventListener('close', () => {
        hideWorkspaceResetConfirmation();
        app.resetWasLongPress();
        if (!app.isStartupIntroActive?.() && !app.dom.helpModal.classList.contains('modal-visible')) technicianReturnFocus.focus();
    });

    const helpChoice = document.getElementById('helpChoiceDialog');
    const guideStart = document.getElementById('btnHelpStartGuide');
    const helpChoiceSymbols = document.getElementById('helpChoiceSymbols');
    for (const [selector, part] of [
        ['#btnGameOfLife > svg'],
        ['#btnTree > svg', '.tree-f-icon'],
        ['#iconGsUp'],
        ['#btnNetwork > .network-spatial-icon'],
        ['#btnBrightnessEvo > svg', '[data-brightness-icon="brightness"]']
    ]) {
        const source = document.querySelector(selector);
        const icon = source.cloneNode(!part);
        icon.removeAttribute('id');
        icon.removeAttribute('style');
        if (part) icon.append(source.querySelector(part).cloneNode(true));
        helpChoiceSymbols.append(icon);
    }
    guideStart.addEventListener('click', () => {
        if (!app.canStartTutorial()) return;
        helpChoice.close();
        app.openStartupTutorial();
    });
    document.getElementById('btnHelpControlsRules').addEventListener('click', () => {
        const returnFocus = helpChoiceReturnFocus;
        helpChoice.close();
        openHelpModal({ returnFocus });
    });
    document.getElementById('btnHelpDebug').addEventListener('click', () => {
        const returnFocus = helpChoiceReturnFocus ?? undefined;
        helpChoice.close();
        openTechnicianMenu(returnFocus);
    });
    const isHelpChoiceBackdrop = event => {
        if (event.target !== helpChoice) return false;
        const { left, top, right, bottom } = helpChoice.getBoundingClientRect();
        return event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom;
    };
    // A tap handled on pointerup can also send its synthetic click to the new dialog.
    let helpChoiceHasPointerDown = false;
    let helpChoicePointerDownOutside = false;
    helpChoice.addEventListener('pointerdown', event => {
        helpChoiceHasPointerDown = true;
        helpChoicePointerDownOutside = isHelpChoiceBackdrop(event);
    });
    helpChoice.addEventListener('click', event => {
        if (event.detail !== 0 && !helpChoiceHasPointerDown) {
            event.preventDefault();
            event.stopImmediatePropagation();
        }
    }, true);
    helpChoice.addEventListener('click', event => {
        if (helpChoicePointerDownOutside && isHelpChoiceBackdrop(event)) helpChoice.close();
    });
    helpChoice.addEventListener('close', () => {
        if (helpChoice.open) return;
        helpChoiceHasPointerDown = false;
        helpChoicePointerDownOutside = false;
        if (!app.isStartupIntroActive() && !app.dom.helpModal.classList.contains('modal-visible') && !app.dom.technicianDialog.open) {
            helpChoiceReturnFocus?.focus({ preventScroll: true });
        }
        helpChoiceReturnFocus = null;
    });

    // Written reference.
    app.dom.btnHelpModalClose.addEventListener('click', closeHelpModal);
    app.dom.helpModal.addEventListener('click', (e) => { if (e.target === app.dom.helpModal) { closeHelpModal(); } });
    app.dom.helpModal.addEventListener('keydown', event => {
        if (event.key === 'Escape') { event.preventDefault(); closeHelpModal(); }
    });

    // A held touch can synthesize a click on the newly opened picker. A new
    // pointerdown is a deliberate interaction; the opening release is not.
    app.dom.paletteModal.addEventListener('pointerdown', () => { paletteHoldOpeningClick = false; });
    app.dom.paletteModal.addEventListener('click', event => {
        const openingRelease = paletteHoldOpeningClick && event.detail !== 0;
        paletteHoldOpeningClick = false;
        if (openingRelease) { event.preventDefault(); event.stopImmediatePropagation(); }
    }, true);
    // Palette Modal
    app.dom.btnPaletteModalClose.addEventListener('click', closePaletteModal);
    app.dom.paletteModal.addEventListener('keydown', event => {
        if (event.key === 'Escape') { event.preventDefault(); closePaletteModal(); }
        if (event.key === 'Tab') {
            const targets = [...app.dom.paletteModal.querySelectorAll('button, [tabindex="0"]')]
                .filter(node => !node.disabled && node.tabIndex >= 0 && node.getClientRects().length);
            const first = targets[0], last = targets[targets.length - 1];
            if (event.shiftKey && document.activeElement === first) {
                event.preventDefault(); last?.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault(); first?.focus();
            }
        }
    });
    app.dom.paletteModal.addEventListener('click', (e) => { if (e.target === app.dom.paletteModal) { closePaletteModal(); } });





    // Game of Life Settings Modal
    app.dom.btnGolSettingsSave.addEventListener('click', saveGolSettings);
    app.dom.btnGolSettingsCancel.addEventListener('click', closeGolSettingsModal);
    app.dom.gameOfLifeSettingsModal.addEventListener('click', (e) => { if (e.target === app.dom.gameOfLifeSettingsModal) closeGolSettingsModal(); });
    app.dom.btnGolSettingsReset.addEventListener('click', resetGolSettings);



// --- START: MODIFICATION ---
// הוספת האזנה לכפתורי הצ'יפים החדשים
app.dom.gameOfLifeSettingsModal.querySelectorAll('.gol-chip-btn').forEach(chip => {
    chip.addEventListener('click', () => {
        chip.classList.toggle('active');
        updateActivePresetButton(); // בדוק מחדש אחרי לחיצה ידנית
        golCycleMembership?.manualChange();
    });
});

// עדכון כפתורי ההגדרות המוכנות (Presets) לשימוש בפונקציה החדשה
// הפכנו את האובייקט PRESET_RULES למקור האמת היחיד
for (const [buttonId, rules] of Object.entries(PRESET_RULES)) {
    const button = document.getElementById(buttonId);
    if (button) {
        button.addEventListener('click', () => {
            applyGolPreset(rules.survival, rules.birth);
            golCycleMembership?.selectPreset(buttonId, rules);
        });
    }
}
// --- END: MODIFICATION ---



    // Direction selection and toolbar membership are independent draft controls.
    for (const button of app.dom.gsDirectionButtons) {
        const item = document.createElement('div');
        item.className = 'gravity-cycle-item';
        const label = document.createElement('label');
        label.className = 'toolbar-cycle-toggle';
        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.dataset.gravityCycle = button.dataset.direction;
        button.before(item);
        label.append(checkbox);
        item.append(button, label);
        gravityCycleChecks.set(button, checkbox);
        checkbox.addEventListener('change', updateGravityCycleAvailability);
        button.addEventListener('click', () => {
            gravityDraftDirection = button.dataset.direction;
            renderGravitySelection();
        });
    }
    onLanguageChange(() => {
        if (app.dom.gravitationalSortSettingsModal.style.display === 'flex') renderGravitySelection();
    });
    app.dom.gsStrengthSlider.addEventListener('input', () => {
        app.dom.gsStrengthValue.textContent = `${app.dom.gsStrengthSlider.value}%`;
    });
    app.dom.btnGsSettingsSave.addEventListener('click', saveGravitationalSortSettings);
    app.dom.btnGsSettingsCancel.addEventListener('click', closeGravitationalSortSettingsModal);
    app.dom.gravitationalSortSettingsModal.addEventListener('click', (e) => { if (e.target === app.dom.gravitationalSortSettingsModal) closeGravitationalSortSettingsModal(); });



    // Phase 1 Addition: Advanced Color Mapping Modal
    app.dom.btnAdaptModalClose.addEventListener('click', closeAdvancedColorMappingModal);
    app.dom.advancedColorMappingModal.addEventListener('click', (e) => { if (e.target === app.dom.advancedColorMappingModal) { closeAdvancedColorMappingModal(); } });
    app.dom.btnAdaptColors.addEventListener('click', () => {
        if (!app.needsColorAdaptation()) return;
        app.adaptColors();
        closeAdvancedColorMappingModal();
    });

    // --- START: Added for Contour Settings ---
    app.dom.btnContourModalClose.addEventListener('click', closeContourSettingsModal);
    app.dom.contourSettingsModal.addEventListener('click', (e) => { if (e.target === app.dom.contourSettingsModal) { closeContourSettingsModal(); } });
    app.dom.btnContourSettingsReset.addEventListener('click', () => populateContourSettings(DEFAULT_CONTOUR_ACTION_RULES));
    app.dom.btnContourSettingsSave.addEventListener('click', saveContourSettings);
    app.dom.btnContourSettingsCancel.addEventListener('click', closeContourSettingsModal);
    app.dom.contourSettingsModal.addEventListener('keydown', event => {
        if (event.key === 'Escape') { event.preventDefault(); closeContourSettingsModal(); }
        if (event.key !== 'Tab') return;
        const targets = [...app.dom.contourSettingsModal.querySelectorAll('button, input:not(:disabled)')].filter(e => e.getClientRects().length);
        const first=targets[0],last=targets.at(-1);
        if (event.shiftKey && document.activeElement===first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement===last) { event.preventDefault(); first.focus(); }
    });

    // Listen for slider changes to update the text value
    app.dom.contourSensitivitySlider.addEventListener('input', () => {
        app.dom.contourSensitivityValue.textContent = `${app.dom.contourSensitivitySlider.value}%`;
    });

    app.dom.contourColorButtons.forEach(btn => {
        btn.addEventListener('click', () => selectContourLineColor(btn.dataset.color));
    });
    // --- END: Added for Contour Settings ---


// --- START: Added for Chi Flow Settings ---

    app.dom.chiFlowModalClose.addEventListener('click', closeChiFlowSettingsModal);
    app.dom.btnChiSettingsCancel.addEventListener('click', closeChiFlowSettingsModal);
    app.dom.btnChiSettingsSave.addEventListener('click', saveChiFlowSettings);
    app.dom.chiFlowSettingsModal.addEventListener('click', (e) => { if (e.target === app.dom.chiFlowSettingsModal) closeChiFlowSettingsModal(); });


app.dom.chiReachSlider.addEventListener('input', (e) => {
    tempChiReach = 0;
    tempChiReachOffset = null;
    tempChiReachPercent = CHI_REACH_SLIDER_PERCENTAGES[Number(e.target.value)];
    updateChiReachDisplay();
    updateActiveChiPresetButton(); // <-- שינינו את שם הפונקציה כאן
    chiCycleMembership?.manualChange();
});


app.dom.btnChiSettingsReset.addEventListener('click', () => applyChiPreset('Nova', app.dom.btnChiPresetNova));
    app.dom.btnChiPresetTopography.addEventListener('click', (e) => applyChiPreset('Topography', e.currentTarget));
    app.dom.btnChiPresetWildfire.addEventListener('click', (e) => applyChiPreset('Wildfire', e.currentTarget));
    app.dom.btnChiPresetCrystals.addEventListener('click', (e) => applyChiPreset('Crystals', e.currentTarget));
    app.dom.btnChiPresetRipples.addEventListener('click', (e) => applyChiPreset('Ripples', e.currentTarget));
app.dom.btnChiPresetElectric.addEventListener('click', (e) => applyChiPreset('Electric', e.currentTarget));
    app.dom.btnChiPresetFluent.addEventListener('click', (e) => applyChiPreset('Fluent', e.currentTarget));
    app.dom.btnChiPresetHarmony.addEventListener('click', (e) => applyChiPreset('Harmony', e.currentTarget));
    app.dom.btnChiPresetNova.addEventListener('click', (e) => applyChiPreset('Nova', e.currentTarget));
    app.dom.btnChiPresetAlexis.addEventListener('click', (e) => applyChiPreset('Alexis', e.currentTarget));
    app.dom.btnChiPresetZen.addEventListener('click', (e) => applyChiPreset('Zen', e.currentTarget));


// --- END: Added for Chi Flow Settings ---

// --- START: Added for Turing Settings ---
    app.dom.turingModalClose.addEventListener('click', closeTuringSettingsModal);
    app.dom.btnTuringSettingsCancel.addEventListener('click', closeTuringSettingsModal);
    app.dom.btnTuringSettingsSave.addEventListener('click', saveTuringSettings);
    app.dom.turingSettingsModal.addEventListener('click', (e) => { if (e.target === app.dom.turingSettingsModal) closeTuringSettingsModal(); });

    app.dom.btnTuringPresetCoral.addEventListener('click', (e) => applyTuringPreset('Coral', e.target));
    app.dom.btnTuringPresetMaze.addEventListener('click', (e) => applyTuringPreset('Maze', e.target));
    app.dom.btnTuringPresetSpots.addEventListener('click', (e) => applyTuringPreset('Spots', e.target));
    app.dom.btnTuringPresetCells.addEventListener('click', (e) => applyTuringPreset('Cells', e.target));
    app.dom.btnTuringPresetBoiling.addEventListener('click', (e) => applyTuringPreset('Boiling', e.target));
    app.dom.btnTuringPresetUSkate.addEventListener('click', (e) => applyTuringPreset('USkate', e.target));
    app.dom.btnTuringPresetChaos.addEventListener('click', (e) => applyTuringPreset('Chaos', e.target));
    app.dom.btnTuringPresetWaves.addEventListener('click', (e) => applyTuringPreset('Waves', e.target));

    // --- תוספת הסליידרים החדשים (Live Update) ---
    if (app.dom.turingFeedSlider && app.dom.turingKillSlider) {
        app.dom.turingFeedSlider.addEventListener('input', (e) => {
            const val = parseFloat(e.target.value);
            tempTuringRules.feed = val;
            app.dom.turingFeedValue.textContent = val.toFixed(3);
            app.setTuringRules({ ...tempTuringRules }); // עדכון חי בזמן גרירה
            updateTuringPresetButtons(''); // כיבוי כפתורי פריסט (כי כיוונו אישית)
        });

        app.dom.turingKillSlider.addEventListener('input', (e) => {
            const val = parseFloat(e.target.value);
            tempTuringRules.kill = val;
            app.dom.turingKillValue.textContent = val.toFixed(3);
            app.setTuringRules({ ...tempTuringRules }); // עדכון חי בזמן גרירה
            updateTuringPresetButtons(''); // כיבוי כפתורי פריסט
        });
    }
    // --- END: Added for Turing Settings ---




// --- START: Added for Spiral Settings ---
    app.dom.btnSpiralSettingsCancel.addEventListener('click', closeSpiralSettingsModal);
    app.dom.btnSpiralSettingsReset.addEventListener('click', () => showGeometricFlowCycle(app.getDefaultGeometricFlowCycle()));
    app.dom.geometricFlowCycleOptions.addEventListener('change', updateGeometricFlowCycleAvailability);
    app.dom.btnSpiralSettingsSave.addEventListener('click', () => {
        const enabled = app.dom.geometricFlowCycleInputs.filter(input => input.checked).map(input => input.value);
        if (!app.saveGeometricFlowCycle(enabled)) return;
        if (spiralDraftMethod) app.syncSpiralModeFromModal(spiralDraftMethod);
        closeSpiralSettingsModal();
    });


// שינוי עיצוב הכפתורים כשלוחצים עליהם (איזה מהם פעיל)
    app.dom.spiralMethodButtons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            spiralDraftMethod = e.currentTarget.dataset.method;
            showSpiralMethod(spiralDraftMethod);
        });
    });


    // סגירת החלון בלחיצה על הרקע השחור מסביב
    app.dom.spiralSettingsModal.addEventListener('click', (e) => { 
        if (e.target === app.dom.spiralSettingsModal) closeSpiralSettingsModal(); 
    });
    app.dom.spiralSettingsModal.addEventListener('keydown', event => {
        if (event.key === 'Escape') {
            event.preventDefault();
            closeSpiralSettingsModal();
        }
    });
    // --- END: Added for Spiral Settings ---

    // --- MAGNET SETTINGS ---
    app.dom.btnMagnetModalClose.addEventListener('click', closeMagnetSettingsModal);
    app.dom.magnetSettingsModal.addEventListener('click', e => { 
        if (e.target === app.dom.magnetSettingsModal) closeMagnetSettingsModal(); 
    });
    app.dom.btnMagnetSettingsCancel.addEventListener('click', closeMagnetSettingsModal);
    app.dom.btnMagnetSettingsSave.addEventListener('click', saveMagnetSettings);

// ====================== MAGNET SETTINGS MODAL ======================
let tempMagnetRules = { method: 'magnet', anchorColorIndex: -1 };
let tempMagnetAnchorLimit = 300;
// The six accents are shared with the Save actions: copper, slate, ochre,
// burgundy, olive and muted gold. Keep tile colors independent of artwork.
const magnetMethodIcons = {
    field_magnet: 'iconModeFieldMagnet',
    field_cosmic_magnet: 'iconModeFieldCosmicMagnet',
    magnet: 'iconModeMagnet',
    cosmic_magnet: 'iconModeCosmicMagnet',
    time_magnet: 'iconModeTimeMagnet',
    expand: 'iconModeExpand'
};

function closeMagnetSettingsModal() {
    app.dom.magnetSettingsModal.style.display = 'none';
    app.resetWasLongPress();
}

function updateMagnetMethod() {
    const {method} = tempMagnetRules;
    const {magnetMethodContainer, magnetSettingsModal} = app.dom;
    for (const button of magnetMethodContainer.children) {
        const label = app.getText('magnet_method_' + button.dataset.method);
        button.title = label;
        button.setAttribute('aria-label', label);
        button.setAttribute('aria-pressed', String(button.dataset.method === method));
    }
    const caption = magnetSettingsModal.querySelector('.settings-cycle-current');
    const name = app.getText('magnet_method_' + method);
    if (caption.textContent !== name) caption.textContent = name;
    setSimulationSettingsHelp(magnetSettingsModal, method === 'magnet' ? 'magnet' : 'magnet_' + method);
}

onLanguageChange(() => {
    if (app?.dom.magnetSettingsModal.style.display === 'flex') updateMagnetMethod();
});

function renderMagnetMethodButtons() {
    const container = app.dom.magnetMethodContainer;
    if (!container.childElementCount) {
        for (const method of MAGNET_METHODS) {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'cycle-slot-button';
            button.dataset.method = method;
            const icon = document.getElementById(magnetMethodIcons[method]).cloneNode(true);
            icon.removeAttribute('id');
            icon.style.display = 'block';
            icon.setAttribute('aria-hidden', 'true');
            button.append(icon);
            button.addEventListener('click', () => {
                tempMagnetRules.method = method;
                updateMagnetMethod();
                renderMagnetLimitButtons();
            });
            container.append(button);
        }
    }
    updateMagnetMethod();
}

function renderMagnetLimitButtons() {
    const container = document.getElementById('magnetAnchorLimit');
    container.replaceChildren();
    const combined = isCombinedMagnetMode(tempMagnetRules.method);
    container.closest('section').hidden = combined;
    const accents = ['#607D8B', '#6B8E23', '#CD853F', '#FF7F50', '#C2A14A'];
    for (const [index, limit] of app.magnetAnchorLimits.entries()) {
        const button = document.createElement('button');
        button.type = 'button'; button.className = 'magnet-limit-button';
        button.disabled = combined;
        button.dataset.limit = String(limit);
        button.textContent = limit.toLocaleString('en-US');
        button.style.setProperty('--magnet-accent', accents[index]);
        button.setAttribute('aria-pressed', String(tempMagnetAnchorLimit === limit));
        button.addEventListener('click', () => {
            tempMagnetAnchorLimit = limit;
            for (const sibling of container.children) sibling.setAttribute('aria-pressed', String(sibling === button));
        });
        container.appendChild(button);
    }
}

function renderMagnetAnchorSwatches() {
    const anchored = tempMagnetRules.anchorColor === 'luminance';
    let toggle = document.getElementById('btnMagnetAnchorColor');
    if (!toggle) {
        toggle = document.createElement('button');
        toggle.type = 'button'; toggle.id = 'btnMagnetAnchorColor';
        toggle.className = 'gol-genetics-dot gol-dead-color';
        toggle.innerHTML = luminanceBird;
        toggle.setAttribute('role', 'switch');
        const heading = document.createElement('div');
        heading.className = 'flex items-center justify-center gap-2';
        app.dom.magnetAnchorLabel.before(heading);
        heading.append(app.dom.magnetAnchorLabel, toggle);
        toggle.addEventListener('click', () => {
            if (tempMagnetRules.anchorColor === 'luminance') delete tempMagnetRules.anchorColor;
            else tempMagnetRules.anchorColor = 'luminance';
            renderMagnetAnchorSwatches();
        });
    }
    toggle.setAttribute('aria-checked', String(anchored));
    toggle.title = app.getText(anchored ? 'magnet_anchor_luminance' : 'magnet_anchor_current');
    toggle.setAttribute('aria-label', toggle.title);

    const manualAnchor = document.getElementById('magnetManualAnchor');
    const rootWrapper = document.getElementById('magnetRootWrapper');
    const container = app.dom.magnetAnchorSwatches;
    manualAnchor.hidden = anchored;
    rootWrapper.replaceChildren();
    container.replaceChildren();
    if (anchored) return;

    const currentPalette = app.getPaletteColors();
    const selectedAnchor = tempMagnetRules.anchorColorIndex ?? -1;

    // איור ליקוי חמה (SVG) לכפתור הגדול (עם שוליים מימין)
    const eclipseIcon = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="margin-right: 12px;">
        <circle cx="12" cy="12" r="9" stroke="gold" stroke-dasharray="2 4" stroke-linecap="round"/>
        <circle cx="12" cy="12" r="6" fill="#111" stroke="gold" stroke-width="0.5"/>
    </svg>`;

    // איור ליקוי חמה (SVG) מרוכז לאינדיקטור הקטן (בלי שוליים, כדי שיישב בדיוק באמצע)
    const indicatorEclipseIcon = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
        <circle cx="12" cy="12" r="9" stroke="gold" stroke-dasharray="2 4" stroke-linecap="round"/>
        <circle cx="12" cy="12" r="6" fill="#111" stroke="gold" stroke-width="0.5"/>
    </svg>`;

    // הגדרת משתנים לאינדיקטור - איזה צבע ותוכן נציג?
    let displayColor = '';
    let displayContent = '';
    
    if (selectedAnchor === -1) {
        // מצב Root: מציגים את הצבע הכהה (אינדקס 0) ואת אייקון ליקוי החמה המרוכז
        displayColor = currentPalette[0];
        displayContent = indicatorEclipseIcon; 
    } else {
        // נבחר עוגן: מציגים את הצבע והאינדקס שלו
        displayColor = currentPalette[tempMagnetRules.anchorColorIndex];
        displayContent = tempMagnetRules.anchorColorIndex;
    }

    // יצירת כפתור ה-Root 
    const rootBtn = document.createElement('button');
    rootBtn.className = `flex-1 flex items-center justify-center p-3 rounded-2xl border-2 transition-all font-bold text-lg tracking-widest ${
        selectedAnchor === -1
        ? 'border-gold-400 text-gold-400 bg-gray-900 shadow-[0_0_0_3px_rgba(255,215,0,0.3)]' 
        : 'border-gray-600 hover:border-gray-400 text-gray-400'
    }`;
    rootBtn.innerHTML = `${eclipseIcon} <span data-debug-text="magnet_root">${app.getText('magnet_root')}</span>`;
    rootBtn.setAttribute('aria-pressed', String(selectedAnchor === -1));
    rootBtn.onclick = () => {
        tempMagnetRules.anchorColorIndex = -1;
        renderMagnetAnchorSwatches();
    };

// יצירת קוביית האינדיקטור שתשב מימין
const indicator = document.createElement('div');
indicator.className = `w-14 h-14 flex-shrink-0 rounded-2xl border-2 flex items-center justify-center font-bold text-lg text-white shadow-lg transition-all ${
    tempMagnetRules.anchorColorIndex === -1 
    ? 'border-gold-400 scale-105' 
    : 'border-gold-400 shadow-[0_0_0_3px_rgba(255,215,0,0.3)]'
}`;

    indicator.style.backgroundColor = displayColor;
    indicator.style.textShadow = '0px 1px 3px rgba(0,0,0,0.8)';
    
    if (tempMagnetRules.anchorColorIndex === -1) {
        indicator.style.borderColor = '#C2A14A';
    }
    


    // שינינו כאן מ-textContent ל-innerHTML כדי שידע לרנדר את ה-SVG (האייקון)
    indicator.innerHTML = displayContent;

    // הוספת שניהם לתוך העטיפה
    rootWrapper.appendChild(rootBtn);
    rootWrapper.appendChild(indicator);
    

    // 2. רינדור שאר הצבעים בתוך הקונטיינר הנגלל
currentPalette.forEach((color, index) => {

        const swatch = document.createElement('button');
        swatch.type = 'button';
        swatch.setAttribute('aria-label', String(index));
        swatch.className = 'magnet-anchor-swatch';
        swatch.setAttribute('aria-pressed', String(selectedAnchor === index));
        swatch.style.backgroundColor = color;
        
        swatch.addEventListener('click', () => {
            tempMagnetRules.anchorColorIndex = index;
            renderMagnetAnchorSwatches();
            container.children[index].focus({ preventScroll: true });
        });
        
        container.appendChild(swatch);
    });
}

function openMagnetSettingsModal() {
    // התיקון שלנו: שימוש ב"טלפון" כדי למשוך את הנתונים העדכניים והאמיתיים מהמוח 
    const currentRules = app.getMagnetRules();
    tempMagnetRules = { ...currentRules };
    tempMagnetAnchorLimit = app.getMagnetAnchorLimit();
    app.dom.btnMagnetModalClose.setAttribute('aria-label', app.getText('saveModal_close'));
    app.dom.magnetSettingsTitle.textContent = app.getText('magnet_modal_title');
    app.dom.magnetModeLabel.textContent = app.getText('magnet_mode_label');
    app.dom.magnetAnchorLabel.textContent = app.getText('magnet_anchor_label');

    renderMagnetMethodButtons();
    renderMagnetLimitButtons();
    renderMagnetAnchorSwatches();

    app.dom.magnetSettingsModal.style.display = 'flex';
    focusSettingsHeading(app.dom.magnetSettingsModal);
    setTimeout(() => app.dom.magnetSettingsModal.classList.add('modal-visible'), 10);
}

function saveMagnetSettings() {
    // התיקון שלנו: שימוש ב"טלפון" כדי לשמור את הנתונים חזרה בצורה מסודרת
    app.setMagnetRules({ ...tempMagnetRules });
    app.setMagnetAnchorLimit(tempMagnetAnchorLimit, { record: false });

    if (typeof app.syncMagnetFromModal === 'function') {
        app.syncMagnetFromModal(tempMagnetRules.method, tempMagnetRules.anchorColorIndex);
    }

    app.syncLuminanceAnchor();
    closeMagnetSettingsModal();
}


return {
        browseEvolutionPreset,
        refreshLocalizedModalText,
        refreshTechnicianSettings: () => {
            app.refreshLuminanceAnchor();
            rememberModesToggle.checked = app.getRememberEvolutionModes();
            refreshSmoothControl();
            fillInitForm(app.getSimulationInit());
            fillStartupForm(app.getStartupSettings());
        },
        closeModalSlowly,
        showSaveStatus, clearSaveStatus,
        openTechnicianMenu,
        refreshPulsePreferences,
        openSortCycleModal,
        openSeparatorCycleModal,
        openResizeModal,
        openNudgeSettingsModal,
        openErosionSettingsModal,
        ...evolutionTuningModals,
        openColorPickerModal,
        openHelpChoice,
        openHelpModal,
        closeHelpModal,
        openPaletteModal,
        openGolSettingsModal,
        openGravitationalSortSettingsModal,
        openAdvancedColorMappingModal, // Phase 1 Addition
        openContourSettingsModal,
        openCracksSettingsModal: cracksSettings.open, // <-- ADDED HERE
openChiFlowSettingsModal,
openTuringSettingsModal,
        closeModal,
        renderColorPickerContent,
        populateHelpModal,
openSpiralSettingsModal,
openMagnetSettingsModal,
        populatePaletteModal
    };
}
