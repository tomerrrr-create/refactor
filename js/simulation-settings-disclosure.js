import { getText } from './i18n.js';

const FADING_SETTINGS = new Set([
    'gameOfLifeSettingsModal', 'gravitationalSortSettingsModal', 'contourSettingsModal', 'spiralSettingsModal'
]);
const DRAFT_FIELDS = 'input, select, textarea, output, button[aria-pressed], button[aria-checked], .gol-chip-btn, .gol-preset-btn';

function draftSnapshot(panel) {
    return JSON.stringify([...panel.querySelectorAll(DRAFT_FIELDS)].map(control => [
        control.id,
        control.value,
        control.checked,
        control.getAttribute('aria-pressed'),
        control.getAttribute('aria-checked'),
        control.classList.contains('active')
    ]));
}

export function initializeSettingsDisclosure(card, dialog, headingId) {
    const panel = card.parentElement;
    const modal = dialog.closest('.fixed.inset-0') ?? dialog;
    panel.classList.add('simulation-settings-panel');
    (modal.matches('dialog') ? modal : panel).classList.add('simulation-settings-surface');

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'macro-play-btn simulation-settings-disclosure';
    const icon = document.querySelector('#btnMacroPlay svg').cloneNode(true);
    icon.setAttribute('aria-hidden', 'true');
    button.append(icon);

    const settings = [...panel.children].slice([...panel.children].indexOf(card) + 1);
    settings.forEach((element, index) => { element.id ||= headingId + 'Controls' + index; });
    button.setAttribute('aria-controls', settings.map(element => element.id).join(' '));
    card.after(button);

    let expanded = false;
    let dirty = false;
    let baseline = null;

    function translate() {
        const label = getText(expanded ? 'simulation_controls_collapse' : 'simulation_controls_expand');
        button.setAttribute('aria-label', label);
        button.title = label;
    }

    function render() {
        button.setAttribute('aria-expanded', String(expanded));
        panel.toggleAttribute('data-settings-expanded', expanded);
        panel.toggleAttribute('data-settings-dirty', dirty);
        translate();
    }

    function markEdited() {
        if (baseline === null || dirty) return;
        dirty = true;
        panel.setAttribute('data-settings-dirty', '');
    }

    function checkDraft() {
        if (baseline !== null && !dirty && draftSnapshot(panel) !== baseline) markEdited();
    }

    button.addEventListener('click', () => {
        if (expanded) checkDraft();
        expanded = !expanded;
        render();
    });

    // Determine the initial draft after the dialog has populated its controls.
    function syncOpening() {
        const open = modal.matches('dialog') ? modal.open
            : FADING_SETTINGS.has(modal.id) ? modal.classList.contains('modal-visible')
            : !modal.hidden && getComputedStyle(modal).display !== 'none';
        if (!open) {
            baseline = null;
        } else if (baseline === null) {
            baseline = draftSnapshot(panel);
            expanded = dirty = false;
            render();
        }
    }

    const observer = new MutationObserver(syncOpening);
    observer.observe(modal, { attributes: true, attributeFilter: ['open', 'hidden', 'class', 'style'] });
    panel.addEventListener('input', event => {
        if (event.target.matches('input, select, textarea')) markEdited();
    });
    panel.addEventListener('change', event => {
        if (event.target.matches('input, select, textarea')) markEdited();
    });
    panel.addEventListener('click', event => {
        if (event.target.closest('button:not(.simulation-settings-disclosure, .simulation-settings-close)')) {
            queueMicrotask(checkDraft);
        }
    });

    render();
    return translate;
}
