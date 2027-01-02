// Compare preference snapshots without making their property order significant.
export function settingsMatch(value, defaults) {
    if (Object.is(value, defaults)) return true;
    if (!value || !defaults || typeof value !== 'object' || typeof defaults !== 'object'
        || Array.isArray(value) !== Array.isArray(defaults)) return false;
    const keys = Object.keys(defaults);
    return keys.length === Object.keys(value).length
        && keys.every(key => Object.hasOwn(value, key) && settingsMatch(value[key], defaults[key]));
}

export function renderSettingsResetDot(button, getText, atDefaults) {
    const label = getText('settings_reset_all');
    button.title = label;
    button.setAttribute('aria-label', label);
    button.disabled = atDefaults;
}
