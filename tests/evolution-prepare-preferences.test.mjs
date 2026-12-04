import test from 'node:test';
import assert from 'node:assert/strict';
import { createPrepareStripPreferences, PREPARE_STRIP_KEYS, createSortStripPreference, SORT_STRIP_ALL_KEY } from '../js/evolution-prepare-strip.js';
function toggle() {
    let change;
    return { checked: false, addEventListener: (_, fn) => { change = fn; }, set(value) { this.checked = value; change(); } };
}
test('touch defaults on, mouse defaults off and each switch persists independently', () => {
    const values = new Map(), storage = { getItem: key => values.get(key), setItem: (key, value) => values.set(key, value) };
    const touchToggle = toggle(), mouseToggle = toggle(); let changes = 0;
    const preferences = createPrepareStripPreferences({ touchToggle, mouseToggle, storage, onChange: () => changes++ });
    assert(preferences.enabled(true)); assert(!preferences.enabled(false));
    touchToggle.set(false); mouseToggle.set(true);
    assert(!preferences.enabled(true)); assert(preferences.enabled(false)); assert.equal(changes, 2);
    assert.deepEqual([...values], [[PREPARE_STRIP_KEYS.touch, 'false'], [PREPARE_STRIP_KEYS.mouse, 'true']]);
    const reopened = createPrepareStripPreferences({ touchToggle: toggle(), mouseToggle: toggle(), storage });
    assert(!reopened.enabled(true)); assert(reopened.enabled(false));
});
test('unavailable or malformed storage preserves defaults and current-session changes', () => {
    for (const storage of [{ getItem() { throw Error('Blocked'); }, setItem() { throw Error('Blocked'); } }, { getItem: () => 'invalid', setItem() {} }]) {
        const touchToggle = toggle(), mouseToggle = toggle();
        const preferences = createPrepareStripPreferences({ touchToggle, mouseToggle, storage });
        assert(preferences.enabled(true)); assert(!preferences.enabled(false));
        assert.doesNotThrow(() => touchToggle.set(false)); assert.doesNotThrow(() => mouseToggle.set(true));
        assert(!preferences.enabled(true)); assert(preferences.enabled(false));
    }
});

test('sort strip shows all methods by default, persists its independent switch and survives blocked storage', () => {
    const values = new Map(), storage = { getItem: key => values.get(key), setItem: (key, value) => values.set(key, value) };
    const control = toggle(); let changes = 0;
    const preference = createSortStripPreference({ toggle: control, storage, onChange: () => changes++ });
    assert(preference.enabled()); assert(control.checked);
    control.set(false); assert(!preference.enabled()); assert.equal(changes, 1);
    assert.deepEqual([...values], [[SORT_STRIP_ALL_KEY, 'false']]);
    assert(!createSortStripPreference({ toggle: toggle(), storage }).enabled());
    control.set(true); assert(createSortStripPreference({ toggle: toggle(), storage }).enabled());
    const blocked = toggle(), session = createSortStripPreference({ toggle: blocked, storage: { getItem() { throw Error('Blocked'); }, setItem() { throw Error('Blocked'); } } });
    assert(session.enabled()); assert.doesNotThrow(() => blocked.set(false)); assert(!session.enabled());
});
