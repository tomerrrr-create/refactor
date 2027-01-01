// Announce the window title on entry without marking a setting as selected.
// A negative tab index leaves ordinary Tab navigation on the real controls.
export function focusSettingsHeading(dialog) {
    const heading = dialog.querySelector('h1, h2');
    if (!heading) return;
    heading.tabIndex = -1;
    heading.classList.add('settings-entry-heading');
    heading.focus({ preventScroll: true });
}

// Track the most recent real input so a touch dismissal does not leave a
// toolbar button focused, including native dialogs that restore it on close.
let touchInput = false;

if (typeof document !== 'undefined') {
    document.addEventListener('pointerdown', event => {
        touchInput = event.pointerType === 'touch' || event.pointerType === 'pen';
    }, true);
    document.addEventListener('keydown', () => { touchInput = false; }, true);
}

export function restoreDialogFocus(opener, dialog) {
    if (!touchInput) {
        opener?.focus({ preventScroll: true });
        return;
    }
    const focused = document.activeElement;
    if (focused === opener || dialog.contains(focused)) focused?.blur();
}
