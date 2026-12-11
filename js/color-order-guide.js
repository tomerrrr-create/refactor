import { SORT_MODES, sortColorsArray } from './colors.js';
import { PALETTES } from './data/palettes.js';
import { getPaletteDisplayName } from './palette-display-names.js';
import { onLanguageChange } from './i18n.js';

// A fixed reference palette makes rows comparable and never touches live colors.
const journey = PALETTES.find(palette => palette.originalName === 'Journey');
const referenceColors = Object.freeze([...(journey.originalColors ?? journey.colors)]);

function symbol(mode) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    // Use the toolbar's actual glyphs, including their individual fills/strokes.
    svg.innerHTML = mode.icon;
    return svg;
}

export function createColorOrderGuide({ getText, getCurrentLang }) {
    let dialog, returnFocus, expanded;

    function render() {
        dialog.dir = getCurrentLang() === 'he' ? 'rtl' : 'ltr';
        dialog.querySelector('h2').textContent = getText('color_order_comparison_title');
        dialog.querySelector('[data-close]').setAttribute('aria-label', getText('saveModal_close'));
        dialog.querySelector('[data-comparison-hint]').textContent = getText('color_order_comparison_hint');
        dialog.querySelector('[data-reference-palette]').textContent = getText('color_order_reference_palette')
            .replace('{name}', getPaletteDisplayName(journey, getCurrentLang())).replace('{n}', referenceColors.length);
        const list = dialog.querySelector('[data-comparison-list]');
        list.replaceChildren();
        SORT_MODES.forEach(mode => {
            const item = document.createElement('div');
            item.setAttribute('role', 'listitem');
            const row = document.createElement('button');
            row.type = 'button';
            row.className = 'sort-comparison-row';
            row.dataset.sortComparison = mode.method;
            row.setAttribute('aria-expanded', String(expanded === mode.method));
            row.setAttribute('aria-controls', 'sort-explanation-' + mode.method);
            const glyph = document.createElement('span');
            glyph.className = 'sort-comparison-symbol';
            glyph.appendChild(symbol(mode));
            const name = document.createElement('span');
            name.className = 'sort-comparison-name';
            name.textContent = getText('startup_sort_' + mode.method);
            const colors = document.createElement('span');
            colors.className = 'sort-comparison-colors';
            colors.setAttribute('aria-hidden', 'true');
            sortColorsArray([...referenceColors], mode.method).forEach(color => {
                const tile = document.createElement('span');
                tile.dataset.color = color;
                tile.style.backgroundColor = color;
                colors.appendChild(tile);
            });
            const description = document.createElement('p');
            description.id = 'sort-explanation-' + mode.method;
            description.className = 'sort-comparison-description';
            description.textContent = getText('sort_description_' + mode.method);
            description.hidden = expanded !== mode.method;
            row.append(glyph, name, colors);
            row.addEventListener('click', () => {
                expanded = expanded === mode.method ? undefined : mode.method;
                list.querySelectorAll('[data-sort-comparison]').forEach(button => {
                    const open = button.dataset.sortComparison === expanded;
                    button.setAttribute('aria-expanded', String(open));
                    button.nextElementSibling.hidden = !open;
                });
            });
            item.append(row, description);
            list.appendChild(item);
        });
    }

    function open(trigger) {
        if (!dialog) {
            dialog = document.createElement('dialog');
            dialog.id = 'colorOrderComparisonDialog';
            dialog.className = 'color-order-comparison-dialog';
            dialog.setAttribute('aria-labelledby', 'colorOrderComparisonTitle');
            dialog.setAttribute('aria-describedby', 'colorOrderComparisonHint');
            dialog.innerHTML = `<header class="color-order-comparison-header"><div><h2 id="colorOrderComparisonTitle" tabindex="-1"></h2><p data-reference-palette></p></div><button type="button" data-close><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M6 18 18 6"/></svg></button></header><p id="colorOrderComparisonHint" data-comparison-hint></p><div class="sort-comparison-list" role="list" data-comparison-list></div>`;
            dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
            dialog.addEventListener('click', event => {
                if (event.target !== dialog) return;
                const bounds = dialog.getBoundingClientRect();
                if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
            });
            dialog.addEventListener('keydown', event => {
                if (event.key === 'Escape') event.stopPropagation();
            });
            dialog.addEventListener('close', () => {
                const target = returnFocus?.isConnected ? returnFocus : document.querySelector('.help-color-order-note');
                target?.focus({ preventScroll: true });
            });
            document.body.appendChild(dialog);
        }
        returnFocus = trigger;
        expanded = undefined;
        render();
        if (!dialog.open) dialog.showModal();
        dialog.scrollTop = 0;
        dialog.querySelector('h2').focus({ preventScroll: true });
    }

    onLanguageChange(() => { if (dialog?.open) render(); });

    return {
        createCard() {
            const card = document.createElement('button');
            card.type = 'button';
            card.className = 'help-color-order-note';
            card.setAttribute('aria-haspopup', 'dialog');
            const strip = modes => {
                const row = document.createElement('span');
                row.className = 'help-sort-symbols';
                row.setAttribute('aria-hidden', 'true');
                modes.forEach(mode => {
                    const glyph = document.createElement('span');
                    glyph.dataset.sortSymbol = mode.method;
                    glyph.appendChild(symbol(mode));
                    row.appendChild(glyph);
                });
                return row;
            };
            const copy = document.createElement('span');
            copy.className = 'help-color-order-copy';
            copy.textContent = getText('help_tip1');
            const invitation = document.createElement('span');
            invitation.className = 'help-color-order-invitation';
            invitation.textContent = getText('color_order_open');
            const middle = Math.ceil(SORT_MODES.length / 2);
            card.append(strip(SORT_MODES.slice(0, middle)), copy, strip(SORT_MODES.slice(middle)), invitation);
            card.addEventListener('click', () => open(card));
            return card;
        },
        close() { if (dialog?.open) dialog.close(); }
    };
}
