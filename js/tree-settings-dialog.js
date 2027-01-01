import { moveSettingsResetDot, renderSettingsResetDot } from './settings-reset-dot.js';
import { defaultTreeRulesForMode, treeControlsForMode, treePresetsForMode, validateTreeRules } from './tree-settings.js';
import { focusSettingsHeading } from './dialog-focus.js';
import { setSimulationSettingsHelp } from './simulation-settings-help.js';

export function createTreeSettingsDialog({
    getRules, getModes, getRulesForMode, saveRules, canOpen, getText, getLang, onLanguageChange, button
}) {
    // Topic order is shared by the tabs, panels and keyboard navigation.
    const groups = [
        ['growth', 'treeGrowthHeading', 'tree_growth_group'],
        ['branching', 'treeBranchingHeading', 'tree_branching_group'],
        ['renewal', 'treeRenewalHeading', 'tree_renewal_group'],
        ['bending', 'treeBendingHeading', 'tree_bending_group'],
        ['foliage', 'treeFoliageHeading', 'tree_foliage_group'],
        ['fruit', 'treeFruitHeading', 'tree_fruit_group'],
        ['seasons', 'treeSeasonsHeading', 'tree_seasons_group'],
        ['aging', 'treeAgingHeading', 'tree_aging_group']
    ];
    const panels = groups.map(([group, id]) =>
        `<section class="cracks-settings-panel cracks-growth-panel tree-settings-group" data-tree-group="${group}" id="tree-panel-${group}" role="tabpanel" tabindex="0" aria-labelledby="tree-tab-${group}" aria-describedby="tree-intro-${group}" hidden><h3 id="${id}"></h3><p class="tree-topic-intro" id="tree-intro-${group}"></p><div data-tree-controls="${group}"></div>${group === 'bending' ? '<button type="button" data-reset-bending></button>' : ''}</section>`
    ).join('');
    const tabs = groups.map(([group]) =>
        `<button type="button" role="tab" id="tree-tab-${group}" data-tree-tab="${group}" aria-controls="tree-panel-${group}" aria-selected="false" tabindex="-1"></button>`
    ).join('');
    const dialog = document.createElement('dialog');
    dialog.id = 'treeSettingsDialog';
    dialog.className = 'cracks-settings-dialog';
    dialog.setAttribute('aria-labelledby', 'treeSettingsTitle');
    dialog.innerHTML = `<form>
        <header class="cracks-settings-header"><h2 id="treeSettingsTitle"></h2><button type="button" data-close>×</button></header>
        <section class="settings-cycle-selection" data-settings-cycle-intro>
            <div class="preset-cycle-toolbar" data-tree-modes role="group"></div>
            <p class="settings-cycle-current" aria-live="polite"></p>
        </section>
        <div class="tree-settings-nav"><div class="tree-presets" role="group" hidden></div><div class="tree-settings-tabs" role="tablist">${tabs}</div></div>
        <details class="tree-advanced" hidden><summary></summary><div class="tree-advanced-editor"></div></details>
        <div class="cracks-settings-body">${panels}</div>
        <footer class="cracks-settings-actions"><button type="button" data-cancel></button><button type="submit" class="save-btn"></button><button type="button" data-reset></button></footer>
    </form>`;
    document.body.append(dialog);
    const presetGroup = dialog.querySelector('.tree-presets');
    const tablist = dialog.querySelector('[role=tablist]');
    const body = dialog.querySelector('.cracks-settings-body');
    const advanced = dialog.querySelector('.tree-advanced');
    const editor = dialog.querySelector('.tree-advanced-editor');
    let presetButtons = [];
    const cycleToolbar = dialog.querySelector('[data-tree-modes]');
    const modeName = mode => getText('tree_mode_' + mode);
    let draft, activeGroup = 'growth';
    const modeDrafts = new Map();
    const editedModes = new Set();
    const currentMode = () => draft.mode ?? 'classic';
    const usesAdvanced = () => presetButtons.length > 0;
    const reset = dialog.querySelector('[data-reset]');
    let cycleModes = [];
    const defaultsFor = mode => validateTreeRules(defaultTreeRulesForMode(mode));

    // Available controls come from the selected Tree mode; each belongs to one topic.
    const bendingKeys = new Set(['bendingDelay', 'bending']);
    const controls = () => treeControlsForMode(draft?.mode);
    const groupFor = c =>
        c.key === 'agingEnabled' ? 'aging' :
        ['flowerDensity', 'fruitDensity'].includes(c.key) ? 'fruit' :
        ['seasonsEnabled', 'seasonLength'].includes(c.key) ? 'seasons' :
        ['leafDensity', 'leafColorVariety', 'leafSize'].includes(c.key) ? 'foliage' :
        bendingKeys.has(c.key) ? 'bending' :
        ['renewal', 'thickening'].includes(c.key) ? 'renewal' :
        ['branchChance', 'branchInterval', 'curvature'].includes(c.key) ? 'branching' :
        'growth';

    // Render the working draft without applying it to the simulation or profile.
    function render() {
        dialog.dir = getLang() === 'he' ? 'rtl' : 'ltr';
        const mode = currentMode();
        dialog.querySelector('h2').textContent = getText('help_tree');
        cycleToolbar.setAttribute('aria-label', getText('tuning_mode'));
        for (const button of cycleToolbar.querySelectorAll('[data-mode]')) {
            button.title = modeName(button.dataset.mode);
            button.setAttribute('aria-label', button.title);
            button.setAttribute('aria-pressed', String(button.dataset.mode === mode));
        }
        dialog.querySelector('.settings-cycle-current').textContent = modeName(mode);
        setSimulationSettingsHelp(dialog, ['living-h','living-g'].includes(mode) ? 'treeLush' : mode === 'living-f' ? 'treeRegular' : 'tree');
        dialog.querySelector('[data-close]').setAttribute('aria-label', getText('saveModal_close'));
        for (const [selector, key] of [
            ['[data-cancel]', 'gs_modal_cancel'],
            ['[type=submit]', 'gs_modal_save_close']
        ])
            dialog.querySelector(selector).textContent = getText(key);
        const atDefaults = cycleModes.every(id => {
            const rules = id === mode ? draft : modeDrafts.get(id) ?? getRulesForMode(id);
            const defaults = defaultsFor(id);
            return treeControlsForMode(id).every(({key}) => rules[key] === defaults[key]);
        });
        renderSettingsResetDot(reset, getText, atDefaults);
        advanced.querySelector('summary').textContent = getText('pulse_engine_tuning');
        tablist.setAttribute('aria-label', getText('tree_settings_topics'));
        tablist.dir = body.dir = dialog.dir;
        presetGroup.setAttribute('aria-label', getText('evolution_presets'));
        for (const {button, id, rules} of presetButtons) {
            button.textContent = getText('tree_preset_' + id);
            button.setAttribute('aria-pressed', String(controls().every(({key}) => rules[key] === draft[key])));
        }

        for (const [group, id, label] of groups) {
            dialog.querySelector('#' + id).textContent = getText(label);
            const available = controls().some(c => groupFor(c) === group),
                selected = group === activeGroup,
                tab = dialog.querySelector(`[data-tree-tab=${group}]`);
            tab.textContent = getText(label);
            tab.hidden = !available;
            tab.setAttribute('aria-selected', String(selected));
            tab.tabIndex = selected ? 0 : -1;
            dialog.querySelector('#tree-intro-' + group).textContent = getText('tree_' + group + '_intro');
            dialog.querySelector(`[data-tree-group=${group}]`).hidden = !available || !selected;
        }
        dialog.querySelector('[data-reset-bending]').textContent = getText('tree_reset_bending');

        for (const c of controls()) {
            const input = dialog.querySelector('#tree-' + c.key);
            dialog.querySelector(`label[for="${input.id}"]`).textContent = getText(c.label);
            dialog.querySelector('#tree-help-' + c.key).textContent = getText((usesAdvanced() ? 'tree_brief_' : 'tree_help_') + c.key);
            if (c.type === 'checkbox') {
                input.checked = draft[c.key] ?? false;
                continue;
            }
            input.disabled = c.key === 'seasonLength' && !draft.seasonsEnabled;
            const text = draft[c.key] + (c.unit === 'generations' ? ' ' + getText('tree_generations') :
                c.key === 'branchInterval' ? '' : '%');
            input.value = draft[c.key];
            input.setAttribute('aria-valuetext', text);
            input.style.setProperty('--range-fill', ((draft[c.key] - c.min) / (c.max - c.min) * 100) + '%');
            dialog.querySelector(`output[for="${input.id}"]`).value = text;
        }
    }

    function selectGroup(group, focus = false) {
        if (!controls().some(c => groupFor(c) === group)) return;
        activeGroup = group;
        render();
        body.scrollTop = 0;
        const tab = dialog.querySelector(`[data-tree-tab=${group}]`);
        if (focus) tab.focus({ preventScroll: true });
        tab.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }

    // Tab changes keep the draft intact; arrow direction follows the dialog language.
    tablist.addEventListener('click', e => {
        const tab = e.target.closest('[data-tree-tab]');
        if (tab) selectGroup(tab.dataset.treeTab);
    });
    tablist.addEventListener('keydown', e => {
        const arrows = usesAdvanced() ? ['ArrowUp', 'ArrowDown'] : ['ArrowLeft', 'ArrowRight'];
        if (![...arrows, 'Home', 'End'].includes(e.key)) return;
        const available = groups.map(([group]) => group).filter(group =>
            controls().some(c => groupFor(c) === group)
        ), index = available.indexOf(activeGroup);
        const delta = (e.key === arrows[1] ? 1 : -1) * (!usesAdvanced() && dialog.dir === 'rtl' ? -1 : 1);
        const next = e.key === 'Home' ? 0 : e.key === 'End' ? available.length - 1 :
            (index + delta + available.length) % available.length;
        e.preventDefault();
        selectGroup(available[next], true);
    });

    body.addEventListener('input', e => {
        const key = e.target.dataset.treeSetting;
        if (key) {
            draft[key] = e.target.type === 'checkbox' ? e.target.checked : Number(e.target.value);
            editedModes.add(currentMode());
            render();
        }
    });

    // Resets edit the draft only. Submission validates it and delegates application to saveRules.
    for (const selector of ['[data-close]', '[data-cancel]'])
        dialog.querySelector(selector).addEventListener('click', () => dialog.close());
    reset.addEventListener('click', () => {
        const mode = currentMode();
        for (const id of cycleModes) {
            const defaults = defaultsFor(id);
            modeDrafts.set(id, defaults);
            editedModes.add(id);
        }
        draft = modeDrafts.get(mode);
        render();
    });
    dialog.querySelector('[data-reset-bending]').addEventListener('click', () => {
        const defaults = defaultTreeRulesForMode(draft.mode);
        editedModes.add(currentMode());
        draft.bendingDelay = defaults.bendingDelay;
        draft.bending = defaults.bending;
        render();
    });
    dialog.querySelector('form').addEventListener('submit', e => {
        e.preventDefault();
        const mode = currentMode();
        modeDrafts.set(mode, draft);
        const edited = [...editedModes].filter(id => id !== mode).map(id => validateTreeRules(modeDrafts.get(id)));
        if (editedModes.has(mode)) edited.push(validateTreeRules(draft));
        if (saveRules(mode, edited) !== false) dialog.close();
    });

    // Dismiss only when the gesture both starts and finishes outside the dialog.
    let outside = false;
    const isOutside = e => {
        const r = dialog.getBoundingClientRect();
        return e.target === dialog &&
            (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom);
    };
    dialog.addEventListener('pointerdown', e => { outside = isOutside(e); });
    dialog.addEventListener('click', e => {
        if (outside && isOutside(e)) dialog.close();
        outside = false;
    });
    dialog.addEventListener('close', () => {
        if (dialog.open) return;
        draft = null;
        button.focus({ preventScroll: true });
    });
    onLanguageChange(() => { if (dialog.open) render(); });

    function renderMode() {
        activeGroup = 'growth';
        presetButtons = treePresetsForMode(draft.mode).map(({id, rules}) => {
            const button = document.createElement('button');
            button.type = 'button';
            button.dataset.treePreset = id;
            button.addEventListener('click', () => {
                draft = {...draft, ...rules};
                editedModes.add(currentMode());
                render();
            });
            return {button, id, rules};
        });
        const presetLayout = usesAdvanced();
        dialog.toggleAttribute('data-tree-presets-layout', presetLayout);
        advanced.hidden = !presetLayout;
        advanced.open = false;
        if (presetLayout) editor.append(tablist, body);
        else {
            presetGroup.after(tablist);
            advanced.after(body);
        }
        tablist.setAttribute('aria-orientation', presetLayout ? 'vertical' : 'horizontal');
        for (const panel of body.querySelectorAll('[role=tabpanel]')) {
            if (presetLayout) panel.removeAttribute('aria-describedby');
            else panel.setAttribute('aria-describedby', 'tree-intro-' + panel.dataset.treeGroup);
        }
        presetGroup.replaceChildren(...presetButtons.map(({button}) => button));
        presetGroup.hidden = presetButtons.length === 0;
        // Rebuild mode-specific controls from a fresh draft on each opening.
        for (const [group] of groups)
            dialog.querySelector(`[data-tree-controls=${group}]`).innerHTML = controls()
                .filter(c => groupFor(c) === group)
                .map(c => c.type === 'checkbox' ?
                    `<div class="cracks-control tree-season-toggle"><label for="tree-${c.key}"></label><input id="tree-${c.key}" data-tree-setting="${c.key}" aria-describedby="tree-help-${c.key}" class="technician-switch" type="checkbox" role="switch"><p class="tree-control-help" id="tree-help-${c.key}"></p></div>` :
                    `<div class="cracks-control"><label for="tree-${c.key}"></label><output for="tree-${c.key}"></output><p class="tree-control-help" id="tree-help-${c.key}"></p><input id="tree-${c.key}" data-tree-setting="${c.key}" aria-describedby="tree-help-${c.key}" type="range" min="${c.min}" max="${c.max}" step="${c.step}"></div>`
                ).join('');
        render();
    }

    function createModeButton(mode) {
        const option = document.createElement('button');
        option.type = 'button';
        option.className = 'cycle-slot-button';
        option.dataset.mode = mode;
        const source = button.querySelector('svg');
        const icon = source.cloneNode(false);
        const selector = {classic:'.tree-classic-icon', 'living-f':'.tree-f-icon', 'living-h':'.tree-h-icon'}[mode] ?? '.tree-living-icon';
        const shape = source.querySelector(selector).cloneNode(true);
        if (shape.matches('text')) shape.textContent = ({'living-a':'א׳',living:'ב׳','living-c':'ג׳','living-d':'ד׳','living-e':'ה׳','living-g':'ז׳'})[mode] ?? '';
        icon.setAttribute('aria-hidden', 'true');
        icon.append(shape);
        option.append(icon);
        option.addEventListener('click', () => {
            const current = currentMode();
            if (mode === current) return;
            modeDrafts.set(current, draft);
            draft = modeDrafts.get(mode) ?? getRulesForMode(mode);
            renderMode();
        });
        return option;
    }

    return {
        open() {
            if (dialog.open || !canOpen()) return;
            draft = validateTreeRules(getRules());
            modeDrafts.clear();
            editedModes.clear();
            cycleModes = [...new Set([...getModes(), currentMode()])];
            cycleToolbar.replaceChildren(...cycleModes.map(createModeButton));
            moveSettingsResetDot(reset, cycleToolbar);
            renderMode();
            dialog.showModal();
            tablist.scrollTop = body.scrollTop = 0;
            focusSettingsHeading(dialog);
        }
    };
}
