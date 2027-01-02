import { getText } from './i18n.js';

const FADING_SETTINGS = new Set([
    'gameOfLifeSettingsModal', 'gravitationalSortSettingsModal', 'contourSettingsModal', 'spiralSettingsModal'
]);

export function initializeSettingsDisclosure(card, dialog, headingId) {
    const panel = card.parentElement;
    const modal = dialog.closest('.fixed.inset-0') ?? dialog;
    panel.classList.add('simulation-settings-panel');
    (modal.matches('dialog') ? modal : panel).classList.add('simulation-settings-surface');

    const settings = [...panel.children].slice([...panel.children].indexOf(card) + 1)
        .filter(element => !element.classList.contains('simulation-settings-footer'));
    if (settings.length === 0) return;

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'macro-play-btn simulation-settings-disclosure';
    const icon = document.querySelector('#btnMacroPlay svg').cloneNode(true);
    icon.setAttribute('aria-hidden', 'true');
    button.append(icon);

    settings.forEach((element, index) => { element.id ||= headingId + 'Controls' + index; });
    button.setAttribute('aria-controls', settings.map(element => element.id).join(' '));
    card.after(button);

    let expanded = false;
    let wasOpen = false;

    function translate() {
        const label = getText(expanded ? 'simulation_controls_collapse' : 'simulation_controls_expand');
        button.setAttribute('aria-label', label);
        button.title = label;
    }

    function render() {
        button.setAttribute('aria-expanded', String(expanded));
        panel.toggleAttribute('data-settings-expanded', expanded);
        translate();
    }

    button.addEventListener('click', () => {
        expanded = !expanded;
        render();
    });

    function syncOpening() {
        const open = modal.matches('dialog') ? modal.open
            : FADING_SETTINGS.has(modal.id) ? modal.classList.contains('modal-visible')
            : !modal.hidden && getComputedStyle(modal).display !== 'none';
        if (open && !wasOpen) {
            expanded = false;
            render();
        }
        wasOpen = open;
    }

    const observer = new MutationObserver(syncOpening);
    observer.observe(modal, { attributes: true, attributeFilter: ['open', 'hidden', 'class', 'style'] });

    render();
    return translate;
}
