import { circularGradientSourceSignature, sortColorsArray } from './colors.js';
import { CIRCULAR_GRADIENT_ORDERS } from './data/circular-gradient-orders.js';

export function sortCataloguePalette(palette, method) {
    const source = palette.originalColors ?? palette.colors;
    if (method === 'circular-gradient' || method === 'circular-gradient-light') {
        const entry = CIRCULAR_GRADIENT_ORDERS[palette.originalName];
        if (entry?.indices?.length === source.length && entry.signature === circularGradientSourceSignature(source)) {
            const start = method === 'circular-gradient-light' ? entry.lightStart : 0;
            return entry.indices.map((_, offset) => source[entry.indices[(start + offset) % source.length]]);
        }
    }
    return sortColorsArray(source, method);
}
