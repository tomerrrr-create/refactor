// Compare preference snapshots without making their property order significant.
export function settingsMatch(value, defaults) {
    if (Object.is(value, defaults)) return true;
    if (!value || !defaults || typeof value !== 'object' || typeof defaults !== 'object'
        || Array.isArray(value) !== Array.isArray(defaults)) return false;
    const keys = Object.keys(defaults);
    return keys.length === Object.keys(value).length
        && keys.every(key => Object.hasOwn(value, key) && settingsMatch(value[key], defaults[key]));
}

export function moveSettingsResetDot(button, toolbar) {
    button.classList.add('cycle-reset-dot');
    button.replaceChildren();
    button.removeAttribute('data-debug-text');
    if (toolbar.getAttribute('aria-hidden') === 'true') {
        for (const child of toolbar.children) {
            if (child !== button) child.setAttribute('aria-hidden', 'true');
        }
        toolbar.removeAttribute('aria-hidden');
    }
    toolbar.append(button);
    return button;
}

export function renderSettingsResetDot(button, getText, atDefaults) {
    const label = getText('settings_reset_all');
    button.title = label;
    button.setAttribute('aria-label', label);
    button.disabled = atDefaults;
}
