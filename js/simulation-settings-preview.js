import { getCurrentLang, getText } from './i18n.js';

const labels = {
    en: { before:'Before', after:'After', examples:'Preview examples', brightness:'Brightness', contrast:'Contrast' },
    he: { before:'לפני', after:'אחרי', examples:'תצוגות מקדימות', brightness:'בהירות', contrast:'ניגודיות' },
    ru: { before:'До', after:'После', examples:'Примеры', brightness:'Яркость', contrast:'Контраст' },
    nl: { before:'Voor', after:'Na', examples:'Voorbeelden', brightness:'Helderheid', contrast:'Contrast' }
};

const examples = {
    dla: 'dla', contour: 'cracks', gameOfLife: 'life', islands: 'islands',
    magnet: 'magnet', gravitationalSort: 'gravity', sandpile: 'chi', erosion: 'erosion',
    breathe: 'breathe', turing: 'turing', cymatics: 'resonance', polyrhythm: 'polyrhythm',
    nudgeBrighter: 'nudge', ink: 'ink-swirl', network: 'network', pulseSparks: 'pulse',
    oil: 'oil', contourAction: 'contours', wind: 'wind', spiral: 'geometric',
    crystal: 'crystal', 'pinwheel-map': 'pinwheel', octagonal: 'octagonal',
    apollonian: 'apollonian', voronoi: 'voronoi',
    brightness:'brightness', contrast:'contrast',
    erosionForward:'erosion-forward', erosionSideways:'erosion-sideways',
    gravityLine:'gravity-line', gravityCenter:'gravity-center',
    nudgeBackward:'nudge-backward', treeLush:'tree-lush', treeRegular:'tree-regular',
    tree:'tree-regular',
    fibonacci:'fibonacci', vorticesCycle:'circular-turbine',
    'golden-waves':'fibonacci-waves', recursive:'fibonacci', corners:'fibonacci-corners', bloom:'fibonacci-bloom',
    'circular-turbine2':'circular-turbine', 'circular-black_hole':'circle-inward',
    'circular-a':'circular-a', 'circular-left':'circular-left', 'circular-tornado':'circular-tornado',
    'wind-ripple':'wind-ripple', 'wind-displace':'wind-displace',
    'ink-whirlpools':'ink-whirlpools', 'ink-balanced':'ink-balanced', 'ink-thick':'ink-thick',
    'ink-gentle':'ink-gentle', 'ink-rising':'ink-rising',
    polyrhythmSquareRotation: 'polyrhythm-square-rotation',
    polyrhythmCircles: 'polyrhythm-circles',
    polyrhythmCircleRotation: 'polyrhythm-circle-rotation',
    magnet_field_cosmic_magnet: 'magnet-field-cosmic',
    magnet_field_magnet: 'magnet-field',
    magnet_cosmic_magnet: 'magnet-cosmic',
    magnet_time_magnet: 'magnet-time',
    magnet_expand: 'magnet-expand'
};

// Use the same starting board when comparing related simulation modes.
const sharedStartingBoards = {
    'magnet-field-cosmic':'magnet-field',
    'magnet-cosmic':'magnet-field',
    'magnet-time':'magnet-field',
    'magnet-expand':'magnet-field',
    'polyrhythm-square-rotation':'polyrhythm-circles',
    'polyrhythm-circle-rotation':'polyrhythm-circles',
    'gravity-line':'gravity-center',
    'nudge-backward':'gravity-center',
    'ink-balanced':'ink-whirlpools', 'ink-thick':'ink-whirlpools',
    'ink-gentle':'ink-whirlpools', 'ink-rising':'ink-whirlpools'
};

export function renderSimulationSettingsPreview(container, key, preferred) {
    const group = examples[key];
    if (!group) {
        container.replaceChildren();
        return;
    }
    const copy = labels[getCurrentLang()] ?? labels.en;
    const options = typeof group === 'string' ? [[group]] : group;
    const controls = document.createElement('div');
    controls.className = 'simulation-preview-options';
    controls.setAttribute('role', 'group');
    controls.setAttribute('aria-label', copy.examples);
    const pair = document.createElement('div');
    pair.className = 'simulation-preview-pair';
    const arrow = document.createElement('span');
    arrow.className = 'simulation-preview-arrow';
    arrow.setAttribute('aria-hidden', 'true');
    arrow.textContent = getCurrentLang() === 'he' ? '←' : '→';

    const panels = ['before', 'after'].map(phase => {
        const figure = document.createElement('figure');
        const image = document.createElement('img');
        image.alt = '';
        image.loading = 'lazy';
        image.decoding = 'async';
        image.width = image.height = 192;
        const caption = document.createElement('figcaption');
        caption.textContent = copy[phase];
        figure.append(image, caption);
        return {phase, figure, image};
    });

    function show(id) {
        container.dataset.example = id;
        for (const {phase, image} of panels) {
            const sample = phase === 'before' ? sharedStartingBoards[id] ?? id : id;
            image.src = new URL(`../icons/settings-help/${sample}-${phase}.webp`, import.meta.url);
        }
        for (const button of controls.children) {
            button.setAttribute('aria-pressed', String(button.dataset.example === id));
        }
    }

    if (options.length > 1) {
        for (const [id, label] of options) {
            const button = document.createElement('button');
            button.type = 'button';
            button.dataset.example = id;
            button.textContent = label ? getText(label) : copy[id];
            button.addEventListener('click', () => show(id));
            controls.append(button);
        }
    }
    pair.append(panels[0].figure, arrow, panels[1].figure);
    const current = preferred ?? container.dataset.example;
    show(options.some(([id]) => id === current) ? current : options[0][0]);
    container.replaceChildren(...(controls.childElementCount ? [controls, pair] : [pair]));
}
