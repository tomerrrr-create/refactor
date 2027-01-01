import { setSimulationSettingsHelp } from './simulation-settings-help.js';
import { focusSettingsHeading } from './dialog-focus.js';
export const WIND_SETTINGS_KEY = 'colorGridWindSettingsV1';
export const WIND_MODE_SEQUENCE = Object.freeze(['paint', 'ripple', 'displace']);
export const DEFAULT_WIND_SETTINGS = Object.freeze({ mode: WIND_MODE_SEQUENCE[0], strength: 1, speed: 1, range: 1, colorSpan: 1.25, trail: true });
export function nextWindEffect(mode) {
    return WIND_MODE_SEQUENCE[(WIND_MODE_SEQUENCE.indexOf(mode) + 1) % WIND_MODE_SEQUENCE.length];
}
const WIND_BOARD_FRAME = '<rect x="2.45" y="2.45" width="19.1" height="19.1" stroke="#93979e" stroke-width=".85"/>';
const WIND_ICON_SHAPES = Object.freeze({
    paint: `<g class="wind-board-preview">
        <path d="M2.85 6.02A12.15 12.15 0 0 1 20.22 21.15" stroke="#62b7aa" stroke-width="1.1"/>
        <path d="M2.85 12.03A7.6 7.6 0 1 1 15.01 21.15" stroke="#df756a" stroke-width="1.1"/>
        <circle cx="9" cy="16.5" r="4" stroke="#efad47" stroke-width="1.1"/>
        <circle cx="9" cy="16.5" r=".7" fill="#d3d5d8" stroke="none"/>
        ${WIND_BOARD_FRAME}
    </g>`,
    ripple: `<g class="wind-board-preview">
        <circle cx="12" cy="12" r="6.35" stroke="#c9cdd2" stroke-width="1.15"/>
        <path d="M2.45 10.15H4.3c.66 0 1.04-.4 1.7-.4.98 0 1.44.84 2.53.84h6.94c1.09 0 1.55-.84 2.53-.84.66 0 1.04.4 1.7.4h1.85
            M2.45 12H4.3c.66 0 1.04-.4 1.7-.4.98 0 1.44.84 2.53.84h6.94c1.09 0 1.55-.84 2.53-.84.66 0 1.04.4 1.7.4h1.85
            M2.45 13.85H4.3c.66 0 1.04-.4 1.7-.4.98 0 1.44.84 2.53.84h6.94c1.09 0 1.55-.84 2.53-.84.66 0 1.04.4 1.7.4h1.85"
            stroke="#8d96a0" stroke-width=".85"/>
        ${WIND_BOARD_FRAME}
    </g>`,
    displace: `<circle cx="7.1" cy="12" r="1.07" fill="currentColor" stroke="none"/>
        <path d="M4 16.1C7.7 15.9 8.8 17.8 12.1 16.1c3.1-1.6 3.45-6.4 7.75-7.6"/>`
});

export function createWindModeIcon(mode) {
    const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    for (const [name, value] of Object.entries({
        viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
        'stroke-width': '1.38', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true'
    })) icon.setAttribute(name, value);
    icon.innerHTML = WIND_ICON_SHAPES[mode];
    return icon;
}
const WIND_MODES = ['displace', 'paint', 'ripple'];
function normalizeFlatSettings(value) {
    const mode = WIND_MODES.includes(value?.mode) ? value.mode : DEFAULT_WIND_SETTINGS.mode;
    const result = { ...DEFAULT_WIND_SETTINGS, mode, strength: mode === 'ripple' ? 3 : 1 };
    for (const [field, min, max, step] of [['speed', .25, 3, .25], ['range', .15, 1, .05], ['colorSpan', .25, 3, .25], ['strength', .25, mode === 'ripple' ? 10 : 3, .25]]) {
        const item = value?.[field];
        if (typeof item === 'number' && Number.isFinite(item) && item >= min && item <= max &&
            Math.abs(item / step - Math.round(item / step)) < 1e-7) result[field] = item;
    }
    if (WIND_MODES.includes(value?.mode)) result.mode = value.mode;
    if (typeof value?.trail === 'boolean') result.trail = value.trail;
    return result;
}
function modeValues(value, selectedMode) {
    const { mode, ...fields } = normalizeFlatSettings({ ...value, ...(selectedMode ? { mode: selectedMode } : {}) });
    return fields;
}
// Only the original two modes inherit legacy shared preferences from each other.
// Local ripple keeps its own defaults and must not change the other modes.
const modeFallback = (value, mode) => mode === value.mode || (mode !== 'ripple' && value.mode !== 'ripple') ? value : undefined;
export function normalizeWindSettings(value) {
    const flat = normalizeFlatSettings(value);
    if (!value?.modes || typeof value.modes !== 'object') return flat;
    const modes = Object.fromEntries(WIND_MODES.map(mode => [mode, modeValues(value.modes[mode] ?? modeFallback(flat, mode), mode)]));
    return { ...modes[flat.mode], mode: flat.mode, modes };
}
// Migrate old shared settings once, preserving both original modes. New local
// ripples start at defaults. Subsequent edits belong only to the selected mode.
export function selectWindMode(value, mode) {
    const current = normalizeWindSettings(value);
    const modes = current.modes ?? Object.fromEntries(WIND_MODES.map(key => [key, modeValues(modeFallback(current, key), key)]));
    const selected = WIND_MODES.includes(mode) ? mode : current.mode;
    return { ...modes[selected], mode: selected, modes };
}
export function loadWindSettings(storage) {
    try { return normalizeWindSettings(JSON.parse((storage ?? localStorage).getItem(WIND_SETTINGS_KEY))); }
    catch { return { ...DEFAULT_WIND_SETTINGS }; }
}
export function saveWindSettings(settings, storage) {
    try { (storage ?? localStorage).setItem(WIND_SETTINGS_KEY, JSON.stringify(normalizeWindSettings(settings))); return true; }
    catch { return false; }
}

export function createWindSettingsDialog({ getText, getLang, onLanguageChange, getSettings, onSave, onOpen, trigger }) {
    const dialog = document.createElement('dialog');
    dialog.id = 'windSettingsDialog'; dialog.className = 'erosion-settings-dialog evolution-tuning-dialog wind-settings-dialog';
    dialog.setAttribute('aria-labelledby', 'windSettingsTitle');
    dialog.innerHTML = `<form><button type="button" class="modal-dismiss" data-close>×</button>
        <h2 id="windSettingsTitle"></h2>
        <section class="settings-cycle-selection" data-settings-cycle-intro>
            <div id="windModeButtons" class="preset-cycle-toolbar" role="group"></div>
            <p class="settings-cycle-current" aria-live="polite"></p>
        </section>
        <p class="wind-settings-note"><span data-mode-description></span> <span data-reset-note></span></p>
        <div class="wind-settings-fields"></div>
        <div class="init-settings-actions"><button type="button" data-reset></button><button type="button" data-cancel></button><button type="submit" class="save-btn"></button></div></form>`;
    document.body.append(dialog);
    let draft = null;
    const modeGroup = dialog.querySelector('#windModeButtons');
    for (const mode of WIND_MODE_SEQUENCE) {
        const button = document.createElement('button');
        button.type = 'button'; button.className = 'cycle-slot-button'; button.dataset.mode = mode;
        button.append(createWindModeIcon(mode));
        button.addEventListener('click', () => { if (draft) { draft = selectWindMode(draft, mode); render(); } });
        modeGroup.append(button);
    }
    const fields = new Map();
    for (const [field, min, max, step] of [['speed', .25, 3, .25], ['range', .15, 1, .05], ['colorSpan', .25, 3, .25], ['strength', .25, 3, .25], ['trail']]) {
        const row = document.createElement('div'); row.className = 'wind-settings-field';
        row.innerHTML = `<label for="wind_${field}"></label><output for="wind_${field}"></output><input id="wind_${field}"/>${field === 'trail' ? '<p id="wind_trail_note"></p>' : ''}`;
        const input = row.querySelector('input'); input.type = field === 'trail' ? 'checkbox' : 'range';
        if (field !== 'trail') Object.assign(input, { min, max, step });
        if (field === 'trail') input.setAttribute('aria-describedby', 'wind_trail_note');
        input.addEventListener('input', () => { if (draft) { draft[field] = field === 'trail' ? input.checked : Number(input.value); draft.modes[draft.mode][field] = draft[field]; render(); } });
        fields.set(field, { row, input }); dialog.querySelector('.wind-settings-fields').append(row);
    }
    function render() {
        dialog.dir = getLang() === 'he' ? 'rtl' : 'ltr';
        dialog.querySelector('h2').textContent = getText('wind_settings');
        dialog.querySelector('[data-close]').setAttribute('aria-label', getText('saveModal_close'));
        dialog.querySelector('[data-reset]').textContent = getText('evolution_reset_default');
        dialog.querySelector('[data-cancel]').textContent = getText('gs_modal_cancel');
        dialog.querySelector('[type=submit]').textContent = getText('gs_modal_save_close');
        modeGroup.setAttribute('aria-label', getText('wind_mode'));
        dialog.querySelector('[data-reset-note]').textContent = getText('wind_mode_settings_note');
        for (const button of modeGroup.children) {
            const label = getText('wind_mode_' + button.dataset.mode);
            button.title = label; button.setAttribute('aria-label', label);
            button.setAttribute('aria-pressed', String(button.dataset.mode === draft?.mode));
        }
        if (draft) {
            const label = getText('wind_mode_' + draft.mode);
            const selected = dialog.querySelector('.settings-cycle-current');
            if (selected.textContent !== label) selected.textContent = label;
            dialog.querySelector('[data-mode-description]').textContent = getText('wind_mode_' + draft.mode + '_note');
            setSimulationSettingsHelp(dialog, draft.mode === 'paint' ? 'wind' : 'wind-' + draft.mode);
        }
        for (const [field, { row, input }] of fields) {
            row.hidden = Boolean(draft && (field === 'colorSpan' && draft.mode !== 'paint' || field === 'strength' && draft.mode === 'paint'));
            input.disabled = row.hidden;
            row.querySelector('label').textContent = getText('wind_' + field);
            if (field === 'trail') row.querySelector('p').textContent = getText('wind_trail_note');
            if (!draft) continue;
            if (field === 'trail') { input.checked = draft.trail; row.querySelector('output').hidden = true; }
            else {
                if (field === 'strength') input.max = draft.mode === 'ripple' ? '10' : '3';
                input.value = draft[field];
                const text = field === 'colorSpan' ? `${draft[field]}×` : `${Math.round(draft[field] * 100)}%`;
                row.querySelector('output').value = text; input.setAttribute('aria-valuetext', text);
            }
        }
    }
    const close = () => dialog.close();
    dialog.querySelector('[data-close]').addEventListener('click', close);
    dialog.querySelector('[data-cancel]').addEventListener('click', close);
    dialog.querySelector('[data-reset]').addEventListener('click', () => { draft.modes[draft.mode] = modeValues(undefined, draft.mode); Object.assign(draft, draft.modes[draft.mode]); render(); });
    dialog.querySelector('form').addEventListener('submit', event => { event.preventDefault(); onSave(normalizeWindSettings(draft)); close(); });
    dialog.addEventListener('close', () => { if (!dialog.open) { draft = null; if (trigger.isConnected) trigger.focus({ preventScroll: true }); } });
    const outside = event => { const r = dialog.getBoundingClientRect(); return event.target === dialog && (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom); };
    let startedOutside = false;
    dialog.addEventListener('pointerdown', event => { startedOutside = outside(event); });
    dialog.addEventListener('click', event => { if (startedOutside && outside(event)) close(); startedOutside = false; });
    onLanguageChange(render);
    return { dialog, open() { if (dialog.open) return; onOpen(); draft = selectWindMode(getSettings()); render(); dialog.showModal(); focusSettingsHeading(dialog); } };
}
