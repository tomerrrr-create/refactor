import test from 'node:test';
import assert from 'node:assert/strict';
import { createModeLayout, validateModeLayout, loadModeLayout, nextLayoutMode, LAYOUT_MODES, MODE_LAYOUT_KEY } from '../js/simulation-mode-layout.js';

test('a mode layout is a complete, unique partition with independent order and cycle membership', () => {
    const layout = createModeLayout();
    const { gravitationalSort, spiral, ink } = layout.families;
    const [center] = gravitationalSort.splice(gravitationalSort.findIndex(mode => mode.id === 'center_x'), 1);
    assert.equal(center.id, 'center_x');
    spiral.unshift(center);
    assert.deepEqual(validateModeLayout(layout), layout);
    const stored = { getItem: key => key === MODE_LAYOUT_KEY ? JSON.stringify(layout) : null };
    assert.deepEqual(loadModeLayout(stored), layout);
    assert.equal(loadModeLayout({ getItem: () => '[invalid' }), null);
    ink.push(center);
    assert.equal(validateModeLayout(layout), null);
    ink.pop();
    spiral.pop();
    assert.equal(validateModeLayout(layout), null);
});

test('a draft starts from native cycle preferences and reset restores factory choices', () => {
    const draft = createModeLayout({ gravitationalSort: ['right'], spiral: ['down'], ink: ['a'], cymatics: ['clouds'] });
    assert.deepEqual(draft.families.ink.filter(mode => mode.inCycle).map(mode => mode.id), ['a']);
    assert.deepEqual(draft.families.cymatics.filter(mode => mode.inCycle).map(mode => mode.id), ['clouds']);
    const original = createModeLayout();
    const active = family => original.families[family].filter(mode => mode.inCycle).map(mode => mode.id);
    assert.deepEqual(active('gravitationalSort'), ['up', 'right', 'horizontal_gravity', 'vertical_gravity', 'center_x']);
    assert.deepEqual(active('spiral'), ['radial', 'down', 'pinwheel']);
    assert.deepEqual(active('ink'), ['turbine2', 'left']);
    const legacy = structuredClone(original);
    legacy.families.gravitationalSort.unshift(legacy.families.spiral.pop());
    legacy.families.spiral.unshift({id:'flow',inCycle:true});
    legacy.families.ink.push(...legacy.families.cymatics.filter(({ id }) => ['circular', 'cosmic'].includes(id)));
    assert.deepEqual(active('cymatics'), ['circular', 'cosmic']);
    delete legacy.families.cymatics;
    const inheritedResonance = ['grid','interference','diagonal','clouds','heart'].map(id=>({id,inCycle:id!=='grid' && id!=='clouds'}));
    const upgraded = { ...legacy, families: { ...legacy.families, spiral: legacy.families.spiral.slice(1), cymatics: inheritedResonance } };
    assert.deepEqual(validateModeLayout(legacy), upgraded, 'Older exports keep their assignments');
    assert.deepEqual(loadModeLayout({ getItem: () => JSON.stringify(legacy) }), upgraded);
    legacy.families.ink.pop();
    legacy.families.ink.push({ id: 'heart', inCycle: true });
    assert.equal(validateModeLayout(legacy), null, 'Incomplete legacy layouts cannot smuggle in new modes');
    assert.equal(original.families.ink.filter(mode => mode.inCycle).some(mode => mode.id === 'a'), false);
    assert.equal(Object.values(original.families).flat().length, LAYOUT_MODES.size);
});

test('cycles follow assigned order and keep parked and empty families selectable through settings', () => {
    const entries = [
        { id: 'pinwheel', inCycle: true }, { id: 'a', inCycle: false },
        { id: 'right', inCycle: true }, { id: 'down', inCycle: false }
    ];
    assert.equal(nextLayoutMode(entries, undefined, 'right', false), 'right');
    assert.equal(nextLayoutMode(entries, undefined, 'a', false), 'pinwheel');
    assert.equal(nextLayoutMode(entries, 'a', undefined, false), 'right');
    assert.equal(nextLayoutMode(entries, 'right', undefined, false), 'off');
    assert.equal(nextLayoutMode(entries, 'right', undefined, true), 'pinwheel');
    assert.equal(nextLayoutMode(entries, 'down', undefined, true), 'pinwheel');
    assert.equal(nextLayoutMode(entries.filter(mode => !mode.inCycle), 'a', undefined, true), undefined);
    assert.equal(nextLayoutMode([], undefined, undefined, false), undefined);
});
