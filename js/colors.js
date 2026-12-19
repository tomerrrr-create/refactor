// js/colors.js

/**
 * ==========================================
 * COLORS.JS - Color Management & Sorting Utilities
 * ==========================================
 * This file centralizes all logic and mathematics related to color management in the application.
 * 
 * Responsibilities:
 * 1. Color conversions (e.g., HEX to RGB).
 * 2. Calculating color properties (luminance, temperature, hue).
 * 3. Advanced algorithms for sorting color palettes (design modes, rainbow, reversed, etc.).
 * 
 * Note: The functions in this file are "pure" - 
 * they only perform calculations and do not directly modify the user interface (UI) or the board state.
 */

// --- הגדרות מיון עיצוב אלכימיה ---
export const LUMINANCE_SORT_ICON = '<path d="M3.5 5.5Q3.5 4.2 5 4Q5.3 3 6.5 3H10.4Q11.4 3 11.8 4.2L13 7.6 21 21Q15 18.5 10.5 15.5Q7.5 13.5 6.3 10Q5.7 8.5 6.2 6.8Q6.5 5.2 3.5 5.5Z M12 8.4Q8.5 8.6 10 12Q11 14 21 21 M9 15.8L8 21 M12 16.5l.7 2 M12.6 20v1 M6 21h9" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>';

export const SORT_MODES = [
    { method: 'luminance', icon: LUMINANCE_SORT_ICON },
    { method: 'dark-rainbow', icon: '<path d="M3 17A9 9 0 0 1 20.46 13.92 M20.86 15.44A9 9 0 0 1 21 17 M5 18A7 7 0 0 1 18.58 15.61 M18.89 16.78A7 7 0 0 1 19 18 M7 19a5 5 0 0 1 10 0" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>' },
    { method: 'reversed', icon: '<path fill="currentColor" stroke="none" d="M12 2.3c.46 2.8.72 5.34.59 7.15a.59.59 0 0 1-1.18 0c-.13-1.81.13-4.35.59-7.15ZM12 21.7c-.46-2.8-.72-5.34-.59-7.15a.59.59 0 0 1 1.18 0c.13 1.81-.13 4.35-.59 7.15ZM5 7.8c2.12.73 3.94 1.51 5.07 2.35a.54.54 0 0 1-.57.91C8.17 10.55 6.55 9.36 5 7.8ZM19.2 7.35c-1.53 1.58-3.25 2.81-4.75 3.53a.54.54 0 0 1-.57-.91c1.2-.92 3.25-1.8 5.32-2.62ZM5 16.2c1.55-1.56 3.17-2.75 4.5-3.26a.54.54 0 0 1 .57.91C8.94 14.69 7.12 15.47 5 16.2ZM19.2 16.65c-2.07-.82-4.12-1.7-5.32-2.62a.54.54 0 0 1 .57-.91c1.5.72 3.22 1.95 4.75 3.53Z"/>' },
    { method: 'center-out', icon: '<path d="M3 12Q12 3 21 12Q12 21 3 12Z" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/><circle cx="12" cy="12" r="2" fill="currentColor" stroke="none"/>' },
    { method: 'temperature', icon: '<path fill="currentColor" stroke="none" d="M6.5 8.7c.9 2.65.38 3.87-.98 5.8-1.48 2.14-1.47 4.44 1.06 6.58-3.89-1.57-4.43-4.95-2.54-7.65 1.19-1.7 2.54-2.81 2.46-4.73ZM14.14 2.65c.8 4.21-.59 5.3-2.38 7.72-1.21 1.63-1.24 3.05.12 5.08 1.4 2.09 1.59 3.74.36 5.77.09-2.29-.68-3.39-1.83-5.05-1.74-2.51-1.78-4.47-.2-6.69 1.66-2.32 3.6-3.57 3.93-6.83Zm-.34 5.57c.12 2.44-1.49 3.96-.82 6.52-1.69-2.51-.37-4.73.82-6.52ZM19.65 9.38c-1.27 2.18-.9 3.11.47 4.92 1.73 2.28 1.17 4.84-1.97 6.81 1.61-2.54 1.68-4.1.14-6-1.48-1.83-1-4.04 1.36-5.73Z"/>' },
    { method: 'outside-in', icon: '<path d="M3 10Q12 19 21 10 M7 13l-1.5 2 M12 14.5V17 M17 13l1.5 2" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>' },
    { method: 'rainbow-fold', icon: '<path d="M12 11C7 7 8 3 12 3C16 3 17 7 12 11C17 7 21 9 21 12C21 16 17 17 12 13C7 17 3 16 3 12C3 9 7 7 12 11Z M12 13q1 5-2 8" fill="none" stroke="currentColor" stroke-width="1.2"/>' },
    { method: 'hue', icon: '<g fill="none" stroke="currentColor" stroke-width="1.2"><circle cx="12" cy="12" r="2"/><circle cx="12" cy="12" r="8" stroke-dasharray="3 3.3"/></g>' },
    { method: 'zig-zag', icon: '<path d="M3 16l5-8 8 8 5-8" fill="none" stroke="currentColor" stroke-width="1.2"/>' },
    { method: 'zen-void', icon: '<path d="M5 8Q3 4 8 5C12 6 16 6 19 5L5 19C8 18 12 18 16 19Q21 20 19 16" fill="none" stroke="currentColor" stroke-width="1.2"/>' },
    { method: 'circular-gradient', icon: '<path d="M2.1 17.3C2.1 11.3 6 7.45 10.9 7.45c4.8 0 8.4 3.45 8.8 7.9M4.7 17.3c0-4.1 2.65-7.05 6.2-7.05 2.6 0 4.6 1.3 5.5 3.45M14.5 19c-1.13 0-1.95-.76-1.95-1.74 0-1.02.85-1.8 1.99-1.8.29-1.15 1.3-1.91 2.52-1.91 1.27 0 2.3.72 2.64 1.8 1.23-.21 2.3.59 2.3 1.77 0 1.06-.9 1.88-2 1.88Z" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/>' },
    { method: 'circular-gradient-light', icon: '<path d="M15.8 4.96a8 8 0 1 1-7.6 0" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round"/><circle cx="12" cy="4" r="1.65" fill="currentColor" stroke="none"/>' }
];

export function normalizeSortMethod(method) {
    return SORT_MODES.some(mode => mode.method === method) ? method : 'luminance';
}

export function adjustBrightness(hex, factor) {
    const rgb = hexToRgb(hex);
    if (!rgb) return 'rgb(0,0,0)';
    const r = Math.round(Math.max(0, Math.min(255, rgb[0] * factor)));
    const g = Math.round(Math.max(0, Math.min(255, rgb[1] * factor)));
    const b = Math.round(Math.max(0, Math.min(255, rgb[2] * factor)));
    return `rgb(${r},${g},${b})`;
}

export function hexToRgb(hex) {

    // הגנה קריטית: אם אין צבע או שזה לא טקסט (למשל undefined), נחזיר שחור במקום לקרוס
    if (!hex || typeof hex !== 'string') return [0, 0, 0];
    
    // מניחים שהפורמט הוא תמיד #RRGGBB
    const rgb = parseInt(hex.substring(1), 16);
    return [
        (rgb >> 16) & 0xff, // R
        (rgb >> 8) & 0xff,  // G
        (rgb >> 0) & 0xff   // B
    ];
}

// Relative sRGB luminance is used for UI contrast, independently of the palette sort.
export function getRelativeLuminance(hex) {
    const fullHex = /^#[0-9a-f]{3}$/i.test(hex)
        ? '#' + [...hex.slice(1)].map(digit => digit.repeat(2)).join('')
        : hex;
    const [r, g, b] = hexToRgb(fullHex).map(channel => {
        const value = channel / 255;
        return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function lerp(start, end, amt) {
    return (1 - amt) * start + amt * end;
}

export function getLuminance(hex) {
    const rgb = parseInt(hex.substring(1), 16);
    const r = (rgb >> 16) & 0xff;
    const g = (rgb >> 8) & 0xff;
    const b = (rgb >> 0) & 0xff;
    return Math.sqrt(0.299 * (r * r) + 0.587 * (g * g) + 0.114 * (b * b));
}

// Resolve the Luminance-first color in the current order, using the original
// palette to break ties exactly like the Luminance sort.
export function firstLuminanceIndex(palette, originalPalette = palette) {
    if (!palette.length) return 0;
    const reference = originalPalette?.length ? originalPalette : palette;
    let darkest = reference[0];
    for (const color of reference) if (getLuminance(color) < getLuminance(darkest)) darkest = color;
    const index = palette.indexOf(darkest);
    if (index >= 0) return index;
    return palette.reduce((best, color, i) => getLuminance(color) < getLuminance(palette[best]) ? i : best, 0);
}

export function getHue(hex) {
    const rgb = hexToRgb(hex);
    if (!rgb) return 0;
    const r = rgb[0] / 255, g = rgb[1] / 255, b = rgb[2] / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h = 0;
    if (max !== min) {
        const d = max - min;
        switch (max) {
            case r: h = (g - b) / d + (g < b ? 6 : 0); break;
            case g: h = (b - r) / d + 2; break;
            case b: h = (r - g) / d + 4; break;
        }
        h /= 6;
    }
    return h * 360;
}

export function getHSV(hex) {
    const rgb = hexToRgb(hex);
    if (!rgb) return { h: 0, s: 0, v: 0 };
    const r = rgb[0] / 255, g = rgb[1] / 255, b = rgb[2] / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    const v = max;
    const d = max - min;
    const s = max === 0 ? 0 : d / max;
    let h = 0;
    if (max !== min) {
        switch (max) {
            case r: h = (g - b) / d + (g < b ? 6 : 0); break;
            case g: h = (b - r) / d + 2; break;
            case b: h = (r - g) / d + 4; break;
        }
        h /= 6;
    }
    return { h: h * 360, s: s, v: v };
}

export function toOklab(hex) {
    const [r,g,b] = hexToRgb(hex).map(channel => {
        const srgb = channel / 255;
        return srgb <= .04045 ? srgb / 12.92 : ((srgb + .055) / 1.055) ** 2.4;
    });
    const l = Math.cbrt(.4122214708*r + .5363325363*g + .0514459929*b);
    const m = Math.cbrt(.2119034982*r + .6806995451*g + .1073969566*b);
    const s = Math.cbrt(.0883024619*r + .2817188376*g + .6299787005*b);
    return [
        .2104542553*l + .7936177850*m - .0040720468*s,
        1.9779984951*l - 2.4285922050*m + .4505937099*s,
        .0259040371*l + .7827717662*m - .8086757660*s
    ];
}

// Recipes store the method rather than the resulting order. Keep this
// algorithm and its tie-breaking stable for the circular-gradient ID.
const circularGradientCache = new Map();
const MAX_CACHED_GRADIENTS = 128;
const MAX_GRADIENT_PASSES = 20;

// Match generated orders to the exact input order used by the algorithm.
export function circularGradientSourceSignature(colors) {
    const source = colors.join(',');
    let signature = 2166136261;
    for (let index = 0; index < source.length; index++) {
        signature = Math.imul(signature ^ source.charCodeAt(index), 16777619);
    }
    return signature >>> 0;
}

function nearestColorCycle(costs, start) {
    const count = costs.length;
    const order = [start];
    const visited = new Uint8Array(count);
    visited[start] = 1;
    while (order.length < count) {
        const distances = costs[order.at(-1)];
        let best = -1;
        let bestCost = Infinity;
        // Source palette order breaks ties, including repeated colors.
        for (let next = 0; next < count; next++) {
            if (!visited[next] && distances[next] < bestCost) {
                best = next;
                bestCost = distances[next];
            }
        }
        order.push(best);
        visited[best] = 1;
    }
    return order;
}

function smoothColorCycle(order, costs) {
    const count = order.length;
    for (let pass = 0; pass < MAX_GRADIENT_PASSES; pass++) {
        let improved = false;
        for (let first = 0; first < count - 2; first++) {
            for (let last = first + 2; last < count; last++) {
                if (first === 0 && last === count - 1) continue;
                const a = order[first], b = order[first + 1];
                const c = order[last], d = order[(last + 1) % count];
                if (costs[a][c] + costs[b][d] + 1e-12 >= costs[a][b] + costs[c][d]) continue;
                // Reversing the intervening arc replaces just the two end links.
                for (let left = first + 1, right = last; left < right; left++, right--) {
                    const moved = order[left];
                    order[left] = order[right];
                    order[right] = moved;
                }
                improved = true;
            }
        }
        if (!improved) break;
    }
    return order.reduce((cost, from, index) => cost + costs[from][order[(index + 1) % count]], 0);
}

function sortCircularGradient(colors) {
    const count = colors.length;
    if (count < 2) return [...colors];
    const cacheKey = colors.join(',');
    const cached = circularGradientCache.get(cacheKey);
    if (cached) return [...cached];

    const coordinates = colors.map(toOklab);
    // Squared perceptual distances give large jumps extra weight.
    const costs = coordinates.map(() => new Float64Array(count));
    for (let from = 0; from < count; from++) {
        const [l,a,b] = coordinates[from];
        for (let to = from + 1; to < count; to++) {
            const [otherL,otherA,otherB] = coordinates[to];
            costs[from][to] = costs[to][from] = (l-otherL)**2 + (a-otherA)**2 + (b-otherB)**2;
        }
    }
    const byLightness = [...colors.keys()].sort((a,b) => getLuminance(colors[a]) - getLuminance(colors[b]));
    const starts = [0, Math.floor(count / 3), Math.floor(2 * count / 3), count - 1];
    let best;
    let bestCost = Infinity;
    for (const start of new Set(starts.map(rank => byLightness[rank]))) {
        const order = nearestColorCycle(costs,start);
        const cost = smoothColorCycle(order,costs);
        if (cost < bestCost) {
            best = order;
            bestCost = cost;
        }
    }
    // Open the cycle at its darkest color while keeping the closing edge.
    const seam = best.indexOf(byLightness[0]);
    const sorted = [...best.slice(seam), ...best.slice(0,seam)].map(index => colors[index]);
    if (circularGradientCache.size === MAX_CACHED_GRADIENTS) {
        circularGradientCache.delete(circularGradientCache.keys().next().value);
    }
    circularGradientCache.set(cacheKey,sorted);
    return [...sorted];
}

export function sortColorsArray(colorsArray, method) {
    if (method === 'circular-gradient') return sortCircularGradient(colorsArray);
    if (method === 'circular-gradient-light') {
        const loop = sortCircularGradient(colorsArray);
        if (loop.length < 2) return loop;
        let start = 0;
        let brightest = getLuminance(loop[0]);
        for (let index = 1; index < loop.length; index++) {
            const luminance = getLuminance(loop[index]);
            if (luminance > brightest) {
                brightest = luminance;
                start = index;
            }
        }
        return [...loop.slice(start), ...loop.slice(0, start)];
    }
    const sortedByLuminance = [...colorsArray].sort((a, b) => getLuminance(a) - getLuminance(b));

    switch (method) {
        case 'zen-void': {
            let rSum = 0, gSum = 0, bSum = 0;
            colorsArray.forEach(c => {
                const rgb = hexToRgb(c) || { r: 0, g: 0, b: 0 };
                rSum += rgb[0]; gSum += rgb[1]; bSum += rgb[2]; // Fixed: hexToRgb returns an array [r,g,b]
            });
            const len = colorsArray.length;
            const avgR = rSum / len, avgG = gSum / len, avgB = bSum / len;

            return [...colorsArray].sort((a, b) => {
                const rgbA = hexToRgb(a) || [0, 0, 0];
                const rgbB = hexToRgb(b) || [0, 0, 0];
                const distA = Math.hypot(rgbA[0] - avgR, rgbA[1] - avgG, rgbA[2] - avgB);
                const distB = Math.hypot(rgbB[0] - avgR, rgbB[1] - avgG, rgbB[2] - avgB);
                return distA - distB;
            });
        }
        case 'zig-zag': {
            const reversedLuminance = [...sortedByLuminance].reverse();
            const mid = Math.floor(reversedLuminance.length / 2);
            const darkHalf = reversedLuminance.slice(mid);
            const lightHalf = reversedLuminance.slice(0, mid);
            return [...darkHalf, ...lightHalf];
        }
        case 'rainbow-fold':
        case 'outside-in': {
            const base = method === 'rainbow-fold'
                ? sortColorsArray(colorsArray, 'dark-rainbow')
                : sortedByLuminance;
            const outsideInArray = new Array(base.length);
            let left = 0;
            let right = base.length - 1;
            for (let i = 0; i < base.length; i++) {
                if (i % 2 === 0) {
                    outsideInArray[left] = base[i];
                    left++;
                } else {
                    outsideInArray[right] = base[i];
                    right--;
                }
            }
            return outsideInArray;
        }
        case 'center-out': {
            const centerOut = new Array(sortedByLuminance.length);
            let center = Math.floor(sortedByLuminance.length / 2);
            let left = center - 1; let right = center + 1;
            centerOut[center] = sortedByLuminance[0];
            for(let i = 1; i < sortedByLuminance.length; i++) {
                if (i % 2 !== 0) {
                    if (right < sortedByLuminance.length) centerOut[right++] = sortedByLuminance[i];
                    else centerOut[left--] = sortedByLuminance[i];
                } else {
                    if (left >= 0) centerOut[left--] = sortedByLuminance[i];
                    else centerOut[right++] = sortedByLuminance[i];
                }
            }
            return centerOut;
        }
        case 'reversed':
            return [...sortedByLuminance].reverse();
        case 'hue':
            return [...colorsArray].sort((a, b) => {
                const hueDiff = getHue(a) - getHue(b);
                if (Math.abs(hueDiff) < 1) {
                    return getLuminance(a) - getLuminance(b);
                }
                return hueDiff;
            });
        case 'dark-rainbow': {
            const darks = [];
            const lights = [];
            const colors = [];
            
            colorsArray.forEach(hex => {
                const hsv = getHSV(hex);
                const lum = getLuminance(hex);
                if (hsv.s < 0.12 || hsv.v < 0.08) {
                    if (lum < 128) darks.push(hex);
                    else lights.push(hex);
                } else {
                    colors.push(hex);
                }
            });

            darks.sort((a, b) => getLuminance(a) - getLuminance(b));
            lights.sort((a, b) => getLuminance(a) - getLuminance(b));

            colors.sort((a, b) => {
                const hsvA = getHSV(a);
                const hsvB = getHSV(b);
                const hueA = (hsvA.h + 30) % 360;
                const hueB = (hsvB.h + 30) % 360;
                const bucketSize = 20; 
                const bucketA = Math.floor(hueA / bucketSize);
                const bucketB = Math.floor(hueB / bucketSize);
                
                if (bucketA === bucketB) {
                    const lumA = getLuminance(a);
                    const lumB = getLuminance(b);
                    return bucketA % 2 === 0 ? lumA - lumB : lumB - lumA;
                }
                return bucketA - bucketB;
            });

            return [...darks, ...colors, ...lights];
        }
        case 'temperature':
            return [...colorsArray].sort((a, b) => {
                const rgbA = hexToRgb(a) || [0,0,0];
                const rgbB = hexToRgb(b) || [0,0,0];
                const tempA = rgbA[0] - rgbA[2];
                const tempB = rgbB[0] - rgbB[2];
                const tempDiff = tempB - tempA; 
                if (tempDiff === 0) {
                    return getLuminance(a) - getLuminance(b);
                }
                return tempDiff;
            });
        case 'luminance':
        default:
            return sortedByLuminance;
    }
}


// --- Genetics & Simulation Color Helpers ---
export function getGeneticColor(parentHexColors, method = 'randomMix') {
    if (parentHexColors.length === 0) return 'rgb(0,0,0)';
    
    // שימוש ב-hexToRgb הקיים ב-colors.js (מחזיר מערך [r, g, b])
    const parentRgbColors = parentHexColors.map(hexToRgb).filter(Boolean);
    if (parentRgbColors.length === 0) return 'rgb(0,0,0)';
  
    let r, g, b;
  
    switch (method) {
        case 'average':
            r = Math.round(parentRgbColors.reduce((sum, c) => sum + c[0], 0) / parentRgbColors.length);
            g = Math.round(parentRgbColors.reduce((sum, c) => sum + c[1], 0) / parentRgbColors.length);
            b = Math.round(parentRgbColors.reduce((sum, c) => sum + c[2], 0) / parentRgbColors.length);
            break;
        case 'dominant':
            let dominantColor = parentRgbColors[0];
            let maxLuminance = -1;
            parentRgbColors.forEach((c, i) => {
                const hex = parentHexColors[i];
                const lum = getLuminance(hex);
                if (lum > maxLuminance) {
                    maxLuminance = lum;
                    dominantColor = c;
                }
            });
            r = dominantColor[0];
            g = dominantColor[1];
            b = dominantColor[2];
            break;
        case 'randomMix':
        default:
            const getRandomComponent = (index) => {
                const randomIndex = Math.floor(Math.random() * parentRgbColors.length);
                return parentRgbColors[randomIndex][index];
            };
            r = getRandomComponent(0);
            g = getRandomComponent(1);
            b = getRandomComponent(2);
            break;
    }
  
    return `rgb(${r}, ${g}, ${b})`;
}
  
export function findClosestColorIndex(targetRgb, colorPalette) {
    let closestIndex = 0;
    let minDistance = Infinity;
    const target = targetRgb.match(/\d+/g).map(Number);
  
    colorPalette.forEach((hex, index) => {
        const rgb = hexToRgb(hex); // מחזיר מערך [r, g, b]
        if (!rgb) return;
        const dist = Math.sqrt(
            Math.pow(target[0] - rgb[0], 2) +
            Math.pow(target[1] - rgb[1], 2) +
            Math.pow(target[2] - rgb[2], 2)
        );
        if (dist < minDistance) {
            minDistance = dist;
            closestIndex = index;
        }
    });
    return closestIndex;
}
