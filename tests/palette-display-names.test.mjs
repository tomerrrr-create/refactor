import test from 'node:test';
import assert from 'node:assert/strict';
import { getPaletteDisplayName } from '../js/palette-display-names.js';

// Palette data still uses the old translation lookup. Suppress its known
// missing-key warnings only while importing the data for this test.
const warn = console.warn;
let PALETTES;
let PALETTE_GROUPS;
try {
    console.warn = () => {};
    ({ PALETTES, PALETTE_GROUPS } = await import('../js/constants.js'));
} finally {
    console.warn = warn;
}

test('Eternal Gems extends Gems with 264 unique colors at a stable palette index', () => {
    const gems = PALETTES.find(palette => palette.originalName === 'Gems');
    const eternalGemsIndex = 79;
    const eternalGems = PALETTES[eternalGemsIndex];
    assert.equal(eternalGems.originalName, 'Eternal Gems');
    assert.equal(eternalGems.colors.length, 264);
    assert.ok(eternalGems.colors.every(color => /^#[\da-f]{6}$/i.test(color)));

    const colors = new Set(eternalGems.colors.map(color => color.toUpperCase()));
    assert.equal(colors.size, 264);
    assert.ok(gems.colors.every(color => colors.has(color.toUpperCase())));
    assert.ok(PALETTE_GROUPS.find(group => group.id === 'continuous').indexes.includes(eternalGemsIndex));
});

test('Jasmine Nebula and Eclipse retain their 264 distinct colors and recording identities', () => {
    const original = PALETTES.find(palette => palette.originalName === 'Jasmine Stardust Aura');
    const [nebula, eclipse] = [PALETTES[80], PALETTES[81]];
    assert.equal(nebula.originalName, 'Jasmine Nebula 264');
    assert.equal(eclipse.originalName, 'Jasmine Eclipse 264');
    for (const palette of [nebula, eclipse]) {
        assert.equal(palette.colors.length, 264);
        assert.equal(new Set(palette.colors).size, 264);
        assert.ok(palette.colors.every(color => /^#[0-9A-F]{6}$/.test(color)));
    }
    assert.ok(original.colors.every(color => nebula.colors.includes(color)));
});

test('palette archive changes retain recording identities and update category membership', () => {
    for (const [index, name, group] of [
        [50, 'Air', 'archive'],
        [64, 'Opaline Trance 264', 'archive'],
        [71, 'Baby First Gaze', 'archive'],
        [72, 'Silent Enigma', 'continuous'],
        [80, 'Jasmine Nebula 264', 'archive']
    ]) {
        assert.equal(PALETTES[index].originalName, name);
        assert.equal(PALETTES[index].colors.length, 264);
        assert.deepEqual(PALETTE_GROUPS.filter(item => item.indexes.includes(index)).map(item => item.id), [group]);
    }
});

test('active palettes retain stable recording identities and group sizes', () => {
    for (const [index, name, count, group] of [
        [81, 'Jasmine Eclipse 264', 264, 'continuous'],
        [82, 'Lichen Signal', 64, 'extended'],
        [83, 'Porcelain Signal', 64, 'extended'],
        [84, 'Tidal Clay', 264, 'continuous'],
        [85, 'Winter of Japan', 264, 'continuous'],
        [86, 'Childhood in Gothenburg', 264, 'continuous'],
        [87, 'Forest Light', 264, 'continuous']
    ]) {
        const palette = PALETTES[index];
        assert.equal(palette.originalName, name);
        assert.equal(palette.colors.length, count);
        assert.equal(new Set(palette.colors).size, count);
        assert.ok(palette.colors.every(color => /^#[0-9A-F]{6}$/.test(color)));
        assert.deepEqual(PALETTE_GROUPS.filter(item => item.indexes.includes(index)).map(item => item.id), [group]);
    }
});

test('Forest Light stays green from its deepest shadows to its lightest leaves', () => {
    const {colors, iconHTML} = PALETTES.find(palette => palette.originalName === 'Forest Light');
    for (const color of colors) {
        const rgb = Number.parseInt(color.slice(1), 16);
        const red = rgb >> 16;
        const green = (rgb >> 8) & 255;
        const blue = rgb & 255;
        assert.ok(green > red && green > blue, color);
    }
    const iconColors = [...iconHTML.matchAll(/(?:fill|stroke)="(#[0-9A-F]{6})"/g)].map(match => match[1]);
    assert.ok(new Set(iconColors).size > 1);
    assert.ok(iconColors.every(color => colors.includes(color)));
    assert.equal(PALETTES.filter(palette => palette.iconHTML === iconHTML).length, 1);
});

test('all active and archived palette labels are localized without changing recording identities', () => {
    const before = JSON.stringify(PALETTES);
    for (const palette of PALETTES) {
        const frozen = Object.freeze({ ...palette });
        for (const lang of ['en', 'he', 'ru', 'nl']) {
            const label = getPaletteDisplayName(frozen, lang);
            assert.equal(typeof label, 'string');
            assert.ok(label.length > 0, `${palette.originalName}: ${lang}`);
            if (lang === 'he') assert.match(label, /[א-ת]/, palette.originalName);
            if (lang === 'ru') assert.match(label, /[А-Яа-яЁё]/, palette.originalName);
            if (lang === 'en' || lang === 'nl') assert.doesNotMatch(label, /[א-תА-Яа-яЁё]/);
        }
    }
    assert.equal(JSON.stringify(PALETTES), before);
});

test('a corrected display label preserves the exact original galaxy name used by saved files', () => {
    const palette = Object.freeze({ originalName: 'זוהר הגלסיות', name: 'זוהר הגלסיות' });
    assert.equal(getPaletteDisplayName(palette, 'en'), 'Galactic Glow');
    assert.equal(getPaletteDisplayName(palette, 'he'), 'זוהר הגלקסיות');
    assert.equal(palette.name, 'זוהר הגלסיות');
    assert.equal(palette.originalName, 'זוהר הגלסיות');
});

test('unknown palettes and unsupported languages retain readable fallback labels', () => {
    assert.equal(getPaletteDisplayName({ originalName: 'Journey', name: 'מסע' }, 'fr'), 'Journey');
    assert.equal(getPaletteDisplayName({ originalName: 'Future palette', name: 'Future label' }, 'he'), 'Future label');
    assert.equal(getPaletteDisplayName({ originalName: 'Future palette' }, 'he'), 'Future palette');
});

test('approved family names change presentation only and remain distinct without numeric suffixes', () => {
    const expected = {
        'Focus 64': ['Soft Focus', 'מיקוד רך'],
        'Focus 264': ['Deep Focus', 'מיקוד עמוק'],
        'Ancient 264': ['Ancient Echoes', 'הדי קדם'],
        'Night Rainbow 264': ['Midnight Rainbow', 'קשת חצות'],
        'Zionism 64': ['Zion Light', 'אור ציון'],
        'Zionism 264': ['Zion Spirit', 'רוח ציון'],
        'Winter of Japan': ['Winter of Japan', 'החורף של יפן'],
        'Childhood in Gothenburg': ['Childhood in Gothenburg', 'הילדות בגוטנבורג']
    };
    for (const [id, labels] of Object.entries(expected)) {
        const palette = PALETTES.find(p => p.originalName === id);
        const before = JSON.stringify(palette);
        assert.deepEqual(['en', 'he'].map(lang => getPaletteDisplayName(palette, lang)), labels);
        for (const lang of ['en', 'he', 'ru', 'nl']) assert.doesNotMatch(getPaletteDisplayName(palette, lang), /\d/u);
        assert.equal(JSON.stringify(palette), before, 'Display names must not alter recording identities or colors');
    }
    for (const family of [['Focus', 'Focus 64', 'Focus 264'], ['Ancient', 'Ancient 264'],
        ['Night Rainbow', 'Night Rainbow 264'], ['Zionism', 'Zionism 64', 'Zionism 264']]) {
        for (const lang of ['en', 'he', 'ru', 'nl']) {
            const names = family.map(originalName => getPaletteDisplayName({ originalName }, lang));
            assert.equal(new Set(names).size, family.length);
        }
    }
});

test('approved size suffix removals preserve original palette and recording names in all languages', () => {
    const names = {
        'Ice & Fire 64': 'Ice & Fire', 'Ancient Mythos 264': 'Ancient Mythos',
        'Opaline Trance 264': 'Opaline Trance', 'Blue Hypnosis 264': 'Blue Hypnosis',
        'Glacier Pulse 264': 'Glacier Pulse', 'Autumn into Winter 264': 'Autumn into Winter',
        'Jade Tides 264': 'Jade Tides',
        'Golden Midnight Extended': 'Midnight Glow', 'Northern Lights HD': 'Aurora Veil'
    };
    for (const [id, display] of Object.entries(names)) {
        const palette = PALETTES.find(p => p.originalName === id);
        const before = JSON.stringify(palette);
        assert.equal(getPaletteDisplayName(palette, 'en'), display);
        for (const lang of ['en', 'he', 'ru', 'nl']) assert.doesNotMatch(getPaletteDisplayName(palette, lang), /\d/u);
        assert.equal(JSON.stringify(palette), before);
    }
    assert.equal(getPaletteDisplayName({ originalName: 'Primavera Porteña 264' }, 'en'), 'Buenos Aires');
});

test('Argentina family uses place names in every language without changing stored palette identities', () => {
    const expected = {
        'Argentine Spring': ['Argentina', 'ארגנטינה', 'Аргентина', 'Argentinië'],
        'Aires de Primavera': ['Mendoza', 'מנדוסה', 'Мендоса', 'Mendoza'],
        'Primavera Porteña 264': ['Buenos Aires', 'בואנוס איירס', 'Буэнос-Айрес', 'Buenos Aires']
    };
    for (const [id, names] of Object.entries(expected)) {
        const palette = PALETTES.find(p => p.originalName === id);
        const before = JSON.stringify(palette);
        assert.deepEqual(['en', 'he', 'ru', 'nl'].map(lang => getPaletteDisplayName(palette, lang)), names);
        assert.equal(JSON.stringify(palette), before);
    }
});
