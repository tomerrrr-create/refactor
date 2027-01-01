import { moveSettingsResetDot, renderSettingsResetDot, settingsMatch } from './settings-reset-dot.js';
import { INITIAL_OIL_RULES } from './simulations/oil.js';
import { createOilSettingsFields } from './oil-settings-dialog.js';
import { TESSELLATION_MODES } from './evolution-drawer-settings.js';
import { createSettingsRangeStepper } from './settings-range-stepper.js';
import { focusSettingsHeading } from './dialog-focus.js';
import { setSimulationSettingsHelp } from './simulation-settings-help.js';
import { INITIAL_EVOLUTION_TUNING, EVOLUTION_TUNING_LIMITS } from './evolution-tuning.js';
import { onLanguageChange } from './i18n.js';
import { FIBONACCI_MODES, DEFAULT_FIBONACCI_COLOR_ADVANCE, FIBONACCI_COLOR_ADVANCE_RANGE, DEFAULT_RECURSIVE_SPIRAL_SETTINGS, RECURSIVE_SPIRAL_LIMITS, RECURSIVE_BRANCH_STARTS, DEFAULT_CORNER_ROUNDNESS, CORNER_ROUNDNESS_RANGE, DEFAULT_BLOOM_ROTATION, BLOOM_ROTATION_OPTIONS } from './simulations/fibonacci.js';
import { CLASSIC_CRYSTAL_SETTINGS, CRYSTAL_LIMITS, DEFAULT_CRYSTAL_PREFERENCES, DEFAULT_CRYSTAL_SETTINGS } from './simulations/fibonacci-crystal.js';
import { DEFAULT_MAP_PREFERENCES, MAP_LIMITS } from './simulations/fibonacci-maps.js';
import { MIN_PATTERN_GROWTH_SPEED, resolvePatternGrowthSpeed } from './simulations/pattern-growth.js';

const definitions = {
    brightnessEvo: { title: 'tuning_brightness_title', button: 'btnBrightnessEvo',
        modes: ['brightness', 'contrast'], fields: ['smoothing', 'contrast'] },
    breathe: { title: 'tuning_breathe_title', button: 'btnShowBreatheMenu',
        modes: ['solo', 'group', 'random-cell', 'random-color'], fields: ['speed', 'depth'] },
    fibonacci: { title: 'tuning_fibonacci_title', button: 'btnFibonacci',
        fields: ['sourceCount', 'roundness', 'colorAdvance', 'branchStart', 'branchLimit', 'backgroundPace', 'growthSpeed', 'tileSize', 'circleMinimum', 'seedDensity', 'crystalEdges'],
        modeDefaults: { recursive: DEFAULT_RECURSIVE_SPIRAL_SETTINGS, corners: { ...DEFAULT_RECURSIVE_SPIRAL_SETTINGS, roundness: DEFAULT_CORNER_ROUNDNESS }, bloom: { rotation: DEFAULT_BLOOM_ROTATION }, 'golden-waves': { smartSources: true, sourceCount: 2 }, crystal: DEFAULT_CRYSTAL_PREFERENCES, ...DEFAULT_MAP_PREFERENCES },
        defaults: { colorAdvance: DEFAULT_FIBONACCI_COLOR_ADVANCE },
        limits: { sourceCount: [2,8,1], roundness: CORNER_ROUNDNESS_RANGE, colorAdvance: FIBONACCI_COLOR_ADVANCE_RANGE, ...RECURSIVE_SPIRAL_LIMITS, ...CRYSTAL_LIMITS, ...MAP_LIMITS } },
    islands: { title: 'tuning_islands_title', button: 'btnIslands', modes: ['classic','oil'], fields: ['activity'] },
    dla: { title: 'dla_modal_title', button: 'btnDla', modes: ['genetics', 'no-genetics'], fields: ['batchSize'] }
};
const breatheModeIcons = { solo: 'iconBreatheSolo', group: 'iconBreatheGroup', 'random-cell': 'iconBreatheRandomCell', 'random-color': 'iconBreatheRandomColor' };
const crystalPresets = {
    classic: CLASSIC_CRYSTAL_SETTINGS,
    fine: DEFAULT_CRYSTAL_SETTINGS,
    bold: { growthSpeed: 25, tileSize: 3, crystalEdges: 200 },
    soft: { growthSpeed: 25, tileSize: 3, crystalEdges: 50 }
};
const percentage = value => `${Math.round(value * 100)}%`;
function format(field, value, getText) {
    if (field === 'batchSize' || field === 'branchLimit' || field === 'sourceCount') return String(value);
    if (field === 'roundness') return getText('tuning_roundness_' + value);
    if (field === 'branchStart') return String(RECURSIVE_BRANCH_STARTS[value]);
    if (field === 'backgroundPace') return percentage(value / 3);
    if (field === 'tileSize' || field === 'circleMinimum') return getText('tuning_tileSize_' + value);
    if (field === 'seedDensity') return getText('tuning_seedDensity_' + value);
    if (['colorAdvance', 'growthSpeed', 'crystalEdges'].includes(field)) return `${value}%`;
    return percentage(value);
}

export function initializeEvolutionTuningModals(app) {
    const openers = {};
    for (const [simulation, definition] of Object.entries(definitions)) {
        const dialog = document.createElement('dialog');
        dialog.id = `${simulation}TuningDialog`;
        dialog.className = 'erosion-settings-dialog evolution-tuning-dialog';
        dialog.setAttribute('aria-labelledby', `${simulation}TuningTitle`);
        const dla = simulation === 'dla';
        const patterns = simulation === 'fibonacci';
        const brightness = simulation === 'brightnessEvo';
        const isFibonacciCycle = () => FIBONACCI_MODES.includes(mode);
        const islands = simulation === 'islands';
        const iconCycle = dla || brightness || islands;
        const modeLabel = value => app.getText(islands ? (value === 'oil' ? 'help_oil' : 'tuning_mode_islands_classic') : 'tuning_mode_' + value);
        // Static structure only; all labels and values use textContent.
        dialog.innerHTML = `<form>
            <button type="button" class="modal-dismiss" data-close><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M6 18 18 6"/></svg></button>
            ${iconCycle ? '' : '<div class="tuning-heading-icon" aria-hidden="true"></div>'}
            <h2 id="${simulation}TuningTitle"></h2>
            ${iconCycle || patterns ? `<section class="settings-cycle-selection" data-settings-cycle-intro>
                <div class="preset-cycle-toolbar" role="group"></div>
                <p class="settings-cycle-current" aria-live="polite"></p>
            </section>` : '<div class="tuning-modes" role="group"></div>'}
            ${simulation === 'fibonacci' ? `<div class="tuning-bloom-pattern" data-bloom-pattern hidden>
                <p id="fibonacciGrowthPatternLabel"></p>
                <div class="tuning-modes" role="group" aria-labelledby="fibonacciGrowthPatternLabel"></div>
            </div>` : ''}
            <div class="tuning-fields"></div>
            ${simulation === 'fibonacci' ? '<label data-smart-sources hidden><input type="checkbox" id="fibonacciSmartSources"><span></span></label>' : ''}
            <div class="init-settings-actions"><button type="button" data-reset></button><button type="button" data-cancel></button><button type="submit" class="save-btn"></button></div>
        </form>`;
        document.body.append(dialog);
        let draft = null, mode;
        let patternDrafts, patternModes = [];
        const sourceChoice = dialog.querySelector('[data-smart-sources]');
        sourceChoice?.querySelector('input').addEventListener('change',event=>{ if(draft) { draft.smartSources=event.target.checked; renderReset(); } });
        const modeGroup = dialog.querySelector('.tuning-modes, .preset-cycle-toolbar');
        const currentMode = dialog.querySelector('.settings-cycle-current');
        const cycle = modeGroup.closest('[data-settings-cycle-intro]');
        const patternOptions = new Map();
        const oil = islands ? createOilSettingsFields({getText:app.getText,getLang:app.getCurrentLang,onChange:renderReset}) : null;
        if (oil) dialog.querySelector('.tuning-fields').after(oil.element);
        const patternField = dialog.querySelector('[data-bloom-pattern]');
        const patternLabel = patternField?.querySelector('p');
        const patternButtons = patternField?.querySelector('.tuning-modes');
        if (patternButtons) {
            for (const value of BLOOM_ROTATION_OPTIONS) {
                const button = document.createElement('button');
                button.type = 'button';
                button.value = value;
                button.addEventListener('click', () => {
                    if (!draft) return;
                    draft.rotation = value;
                    render();
                });
                patternButtons.append(button);
            }
        }
        const presetButtons = new Map();
        const presetGroup = definition.modeDefaults ? document.createElement('div') : null;
        if (presetGroup) {
            presetGroup.className = 'tuning-modes crystal-tuning-presets';
            presetGroup.setAttribute('role', 'group');
            presetGroup.hidden = true;
            for (const [name, settings] of Object.entries(crystalPresets)) {
                const button = document.createElement('button');
                button.type = 'button';
                button.dataset.crystalPreset = name;
                button.addEventListener('click', () => {
                    if (!draft) return;
                    Object.assign(draft, settings);
                    render();
                });
                presetButtons.set(button, settings);
                presetGroup.append(button);
            }
            dialog.querySelector('.tuning-fields').before(presetGroup);
        }
        const fields = new Map();
        const reset = dialog.querySelector('[data-reset]');
        const usesResetDot = simulation !== 'breathe';
        const defaults = definition.defaults ?? INITIAL_EVOLUTION_TUNING[simulation];
        function renderReset() {
            if (!usesResetDot) {
                reset.textContent = app.getText('evolution_reset_default');
                return;
            }
            if (!draft) {
                renderSettingsResetDot(reset, app.getText, true);
                return;
            }
            const atDefaults = patterns ? draft.colorAdvance === defaults.colorAdvance && patternModes.every(id => {
                const expected = definition.modeDefaults[id] ?? {};
                const rules = id === mode ? draft : patternDrafts[id] ?? app.getPatternSettings(id);
                return Object.entries(expected).every(([key, value]) => rules[key] === value);
            }) : settingsMatch(draft, defaults) && (!oil || settingsMatch(oil.read(), INITIAL_OIL_RULES));
            renderSettingsResetDot(reset, app.getText, atDefaults);
        }
        function render() {
            dialog.dir = app.getCurrentLang() === 'he' ? 'rtl' : 'ltr';
            if (brightness && mode) setSimulationSettingsHelp(dialog, mode);
            if (oil && mode) {
                const isOil = mode === 'oil';
                setSimulationSettingsHelp(dialog, isOil ? 'oil' : 'islands');
                oil.element.hidden = !isOil;
                dialog.querySelector('.tuning-fields').hidden = isOil;
                if (isOil && draft) oil.render();
            }
            if(sourceChoice) {
                sourceChoice.hidden = mode !== 'golden-waves';
                sourceChoice.querySelector('span').textContent = app.getText('golden_waves_smart_sources');
                sourceChoice.querySelector('input').checked = draft?.smartSources === true;
            }
            const modeDefaults = definition.modeDefaults?.[mode];
            const compact = Boolean(modeDefaults);
            dialog.toggleAttribute('data-compact-pattern', compact);
            const stepperMode = TESSELLATION_MODES.includes(mode) || mode === 'apollonian' || mode === 'voronoi';
            dialog.toggleAttribute('data-compact-stepper', stepperMode);
            const modeTitle = app.getText(modeDefaults ? 'tuning_' + mode + '_title' : definition.title);
            const combined = patternOptions.size > 1;
            dialog.querySelector('h2').textContent = isFibonacciCycle() ? app.getText('tuning_fibonacci_title')
                : combined ? app.getText('drawer_tessellations') : modeTitle;
            if (patterns && mode) {
                setSimulationSettingsHelp(dialog, !cycle.hidden ? mode : 'fibonacci');
                for (const [value, button] of patternOptions) {
                    const label = app.getText('tuning_' + value + '_title');
                    button.setAttribute('aria-pressed', String(mode === value));
                    button.setAttribute('aria-label', label);
                    button.title = label;
                }
                currentMode.hidden = !combined;
                if (currentMode.textContent !== modeTitle) currentMode.textContent = modeTitle;
            }
            dialog.querySelector('[data-close]').setAttribute('aria-label', app.getText('saveModal_close'));
            renderReset();
            dialog.querySelector('[data-cancel]').textContent = app.getText('gs_modal_cancel');
            dialog.querySelector('[type=submit]').textContent = app.getText('gs_modal_save_close');
            modeGroup.setAttribute('aria-label', app.getText('tuning_mode'));
            for (const button of patterns ? [] : modeGroup.querySelectorAll('[data-mode]')) {
                const label = modeLabel(button.dataset.mode);
                if (simulation === 'breathe' || iconCycle) {
                    button.title = label; button.setAttribute('aria-label', label);
                } else button.textContent = label;
                button.setAttribute('aria-pressed', String(button.dataset.mode === mode));
            }
            if (iconCycle && mode) {
                const label = modeLabel(mode);
                if (currentMode.textContent !== label) currentMode.textContent = label;
            }
            if (patternField) {
                patternField.hidden = mode !== 'bloom';
                patternLabel.textContent = app.getText('tuning_rotation');
                for (const button of patternButtons.children) {
                    button.textContent = app.getText('tuning_rotation_' + button.value);
                    button.setAttribute('aria-pressed', String(draft?.rotation === Number(button.value)));
                }
            }
            if (presetGroup) {
                presetGroup.hidden = mode !== 'crystal';
                presetGroup.setAttribute('aria-label', app.getText('evolution_presets'));
                for (const [button, settings] of presetButtons) {
                    button.textContent = app.getText('tuning_crystal_preset_' + button.dataset.crystalPreset);
                    const selected = draft && Object.entries(settings).every(([key, value]) => draft[key] === value);
                    button.setAttribute('aria-pressed', String(Boolean(selected)));
                }
            }
            for (const [field, { row, label, note, input, output, stepper, autoToggle, autoText }] of fields) {
                row.hidden = Boolean(definition.modeDefaults && field !== 'colorAdvance' && !Object.hasOwn(modeDefaults ?? {}, field));
                if (brightness) row.hidden = field !== (mode === 'contrast' ? 'contrast' : 'smoothing');
                if (row.hidden) continue;
                label.textContent = app.getText('tuning_' + field);
                if (note) {
                    note.hidden = compact && field !== 'branchStart';
                    if (note.hidden) input.removeAttribute('aria-describedby');
                    else {
                        note.textContent = app.getText('tuning_' + field + '_note');
                        input.setAttribute('aria-describedby', note.id);
                    }
                }
                if (!draft) continue;
                let value = draft[field];
                if (autoToggle) {
                    const automatic = draft.growthSpeedAuto === true;
                    const [min, , step] = definition.limits[field];
                    autoToggle.checked = automatic;
                    autoText.textContent = app.getText('tuning_growth_auto');
                    input.disabled = automatic;
                    input.min = automatic ? MIN_PATTERN_GROWTH_SPEED : min;
                    input.step = automatic ? 1 : step;
                    value = resolvePatternGrowthSpeed(draft, app.getTuningPaletteSize());
                }
                input.value = value;
                output.value = format(field, value, app.getText);
                input.setAttribute('aria-valuetext', output.value);
                if (stepper) {
                    output.hidden = stepperMode;
                    stepper.render(stepperMode, output.value);
                }
            }
        }
        for (const value of definition.modes ?? []) {
            const button = document.createElement('button');
            button.type = 'button'; button.dataset.mode = value;
            if (simulation === 'breathe') {
                const icon = document.getElementById(breatheModeIcons[value]).cloneNode(true);
                icon.removeAttribute('id'); icon.style.display = 'block';
                icon.setAttribute('aria-hidden', 'true');
                button.append(icon);
            }
            if (dla) {
                button.className = 'cycle-slot-button';
                const icon = document.querySelector('#btnDla > svg').cloneNode(true);
                icon.setAttribute('aria-hidden', 'true');
                for (const node of icon.querySelectorAll('circle')) node.removeAttribute('id');
                if (value === 'no-genetics') {
                    icon.setAttribute('fill', 'none');
                    icon.setAttribute('stroke', 'currentColor');
                    icon.setAttribute('stroke-width', '1.8');
                }
                button.append(icon);
            }
            if (brightness || islands) {
                button.className = 'cycle-slot-button';
                const source = document.querySelector(islands
                    ? (value === 'oil' ? '#iconIslandsOil' : '#iconIslands') : '#btnBrightnessEvo > svg');
                const svg = source.cloneNode(islands);
                svg.removeAttribute('id');
                svg.removeAttribute('style');
                svg.setAttribute('aria-hidden', 'true');
                if (brightness) svg.append(source.querySelector(`[data-brightness-icon="${value}"]`).cloneNode(true));
                else {
                    svg.removeAttribute('class');
                    svg.querySelector('.islands-proximity-mark')?.remove();
                }
                button.append(svg);
            }
            button.addEventListener('click', () => { mode = value; render(); });
            modeGroup.append(button);
        }
        if (usesResetDot) moveSettingsResetDot(reset, modeGroup);
        modeGroup.classList.toggle('breathe-mode-icons', simulation === 'breathe');
        modeGroup.hidden = !patterns && !definition.modes;
        for (const field of definition.fields) {
            const row = document.createElement('div'); row.className = 'tuning-field';
            const id = `${simulation}Tuning_${field}`;
            row.innerHTML = `<label for="${id}"></label><output for="${id}"></output><input id="${id}" type="range"/>${dla ? '' : `<p id="${id}Note"></p>`}`;
            const [min, max, step] = (definition.limits ?? EVOLUTION_TUNING_LIMITS[simulation])[field];
            const input = row.querySelector('input');
            Object.assign(input, { min, max, step });
            const nodes = { row, input, label: row.querySelector('label'), output: row.querySelector('output'), note: row.querySelector('p') };
            if (field === 'growthSpeed') {
                nodes.label.id = id + 'Label';
                const heading = document.createElement('div');
                heading.className = 'tuning-growth-heading';
                heading.innerHTML = '<label class="tuning-growth-auto"><input type="checkbox" data-growth-auto><span></span></label>';
                nodes.label.before(heading);
                heading.prepend(nodes.label);
                nodes.autoToggle = heading.querySelector('input');
                nodes.autoText = heading.querySelector('span');
                nodes.autoText.id = id + 'AutoLabel';
                nodes.autoToggle.setAttribute('aria-labelledby', id + 'Label ' + nodes.autoText.id);
                nodes.autoToggle.addEventListener('change', () => {
                    if (!draft) return;
                    draft.growthSpeedAuto = nodes.autoToggle.checked;
                    render();
                });
            }
            if (patterns && ['growthSpeed', 'tileSize', 'circleMinimum', 'seedDensity', 'crystalEdges', 'colorAdvance'].includes(field)) {
                nodes.label.id = id + 'Label';
                nodes.stepper = createSettingsRangeStepper(input, nodes.label, app.getText);
                nodes.input.before(nodes.stepper.group);
                nodes.stepper.render(false);
            }
            fields.set(field, nodes);
            input.addEventListener('input', () => { if (draft) { draft[field] = Number(input.value); render(); } });
            dialog.querySelector('.tuning-fields').append(row);
        }
        const close = () => dialog.close();
        dialog.querySelector('[data-close]').addEventListener('click', close);
        dialog.querySelector('[data-cancel]').addEventListener('click', close);
        reset.addEventListener('click', () => {
            if (patterns) {
                patternDrafts = Object.fromEntries(patternModes.map(id => [id, { ...definition.modeDefaults[id] }]));
            }
            draft = { ...defaults, ...definition.modeDefaults?.[mode] };
            oil?.reset();
            render();
        });
        dialog.querySelector('form').addEventListener('submit', event => {
            event.preventDefault();
            if (!draft) return;
            const saved = oil ? app.saveIslandsSettings(draft, oil.read(), mode) :
                app.saveEvolutionTuning(simulation, draft, mode, patternDrafts);
            if (saved) close();
        });
        dialog.addEventListener('close', () => {
            if (!dialog.open) draft = null;
            app.resetWasLongPress();
        });
        const outside = event => {
            const box = dialog.getBoundingClientRect();
            return event.target === dialog && (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom);
        };
        let startedOutside = false;
        dialog.addEventListener('pointerdown', event => { startedOutside = outside(event); });
        dialog.addEventListener('click', event => { if (startedOutside && outside(event)) close(); startedOutside = false; });
        onLanguageChange(render);
        openers[simulation] = () => {
            if (!app.canEditEvolutionTuning(simulation) || dialog.open) return;
            draft = { ...app.getEvolutionTuning()[simulation] };
            mode = app.getEvolutionTuningMode(simulation);
            if (oil) oil.load(app.getIslandsOilSettings());
            if (patterns) {
                patternDrafts = {};
                const choices = isFibonacciCycle()
                    ? FIBONACCI_MODES.map(id => ({id, button:definition.button}))
                    : app.getPatternSettingsModes(mode);
                patternModes = choices.map(({id}) => id);
                cycle.hidden = !choices.length;
                patternOptions.clear();
                modeGroup.replaceChildren();
                for (const {id, button: triggerId} of choices) {
                    const iconSelector = isFibonacciCycle() ? `[data-fibonacci-icon="${id}"]` : '';
                    const icon = document.querySelector(`#${triggerId} > svg${iconSelector}`).cloneNode(true);
                    icon.removeAttribute('style');
                    if (choices.length === 1) {
                        const mark = document.createElement('span');
                        mark.className = 'cycle-slot-button settings-cycle-mark';
                        mark.setAttribute('aria-hidden', 'true');
                        mark.append(icon);
                        modeGroup.append(mark);
                        continue;
                    }
                    const button = document.createElement('button');
                    button.type = 'button';
                    button.className = 'cycle-slot-button';
                    button.dataset.mode = id;
                    button.append(icon);
                    button.addEventListener('click', () => {
                        if (mode === id) return;
                        const colorAdvance = draft.colorAdvance;
                        patternDrafts[mode] = draft;
                        if (['corners','recursive'].includes(mode)) {
                            const other = mode === 'corners' ? 'recursive' : 'corners';
                            for (const key of Object.keys(DEFAULT_RECURSIVE_SPIRAL_SETTINGS)) {
                                if (patternDrafts[other]) patternDrafts[other][key] = draft[key];
                            }
                        }
                        const sharedSpiral = ['corners','recursive'].includes(id)
                            ? patternDrafts[id === 'corners' ? 'recursive' : 'corners'] : null;
                        mode = id;
                        draft = { ...(patternDrafts[id] ?? app.getPatternSettings(id)), ...sharedSpiral, colorAdvance };
                        if (id === 'corners') {
                            draft.roundness = patternDrafts.corners?.roundness ?? app.getPatternSettings(id).roundness;
                        }
                        render();
                    });
                    patternOptions.set(id, button);
                    modeGroup.append(button);
                }
                moveSettingsResetDot(reset, modeGroup);
            }
            const headingIcon = dialog.querySelector('.tuning-heading-icon');
            if (headingIcon) {
                headingIcon.hidden = Boolean(patterns && !cycle.hidden);
                const trigger = document.getElementById(app.getEvolutionTuningTrigger?.(simulation) ?? definition.button);
                const icons = [...trigger.querySelectorAll(':scope > svg')];
                const icon = (icons.find(svg => getComputedStyle(svg).display !== 'none') ?? icons[0])?.cloneNode(true);
                // Strip IDs to avoid duplicate SVG references in the document.
                if (icon) {
                    icon.removeAttribute('id');
                    icon.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'));
                }
                headingIcon.replaceChildren(...(icon ? [icon] : []));
            }
            render();
            dialog.showModal();
            if (dialog.hasAttribute('data-compact-stepper')) dialog.scrollTop = 0;
            focusSettingsHeading(dialog);
        };
    }
    return {
        openBrightnessSettingsModal: openers.brightnessEvo,
        openFibonacciSettingsModal: openers.fibonacci,
        openBreatheSettingsModal: openers.breathe,
        openIslandsSettingsModal: openers.islands,
        openDlaSettingsModal: openers.dla
    };
}
