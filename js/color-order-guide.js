import { SORT_MODES, sortColorsArray } from './colors.js';
import { PALETTES } from './data/palettes.js';
import { onLanguageChange } from './i18n.js';

// A fixed reference palette makes rows comparable and never touches live colors.
const referencePalette = PALETTES.find(palette => palette.originalName === 'Focus 264');
const referenceColors = Object.freeze([...(referencePalette.originalColors ?? referencePalette.colors)]);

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
    let dialog, returnFocus, showingDescription;

    function render() {
        dialog.dir = getCurrentLang() === 'he' ? 'rtl' : 'ltr';
        dialog.querySelector('h2').textContent = getText('color_order_comparison_title');
        dialog.querySelector('[data-close]').setAttribute('aria-label', getText('saveModal_close'));
        dialog.querySelector('[data-comparison-hint]').textContent = getText('color_order_comparison_hint');
        const list = dialog.querySelector('[data-comparison-list]');
        list.replaceChildren();
        SORT_MODES.forEach(mode => {
            const item = document.createElement('div');
            item.setAttribute('role', 'listitem');
            const row = document.createElement('button');
            row.type = 'button';
            row.className = 'sort-comparison-row';
            row.dataset.sortComparison = mode.method;
            row.setAttribute('aria-label', getText('startup_sort_' + mode.method));
            row.setAttribute('aria-pressed', String(showingDescription === mode.method));
            const glyph = document.createElement('span');
            glyph.className = 'sort-comparison-symbol';
            glyph.appendChild(symbol(mode));
            const content = document.createElement('span');
            content.className = 'sort-comparison-content';
            const colors = document.createElement('span');
            colors.className = 'sort-comparison-colors';
            colors.setAttribute('aria-hidden', 'true');
            const orderedColors = sortColorsArray([...referenceColors], mode.method);
            colors.style.backgroundImage = `linear-gradient(to right, ${orderedColors.join(', ')})`;
            const description = document.createElement('span');
            description.id = 'sort-explanation-' + mode.method;
            description.className = 'sort-comparison-description';
            description.textContent = getText('sort_description_' + mode.method);
            description.setAttribute('aria-hidden', String(showingDescription !== mode.method));
            if (showingDescription === mode.method) row.setAttribute('aria-describedby', description.id);
            content.append(colors, description);
            row.append(glyph, content);
            row.addEventListener('click', () => {
                showingDescription = showingDescription === mode.method ? undefined : mode.method;
                list.querySelectorAll('[data-sort-comparison]').forEach(button => {
                    const show = button.dataset.sortComparison === showingDescription;
                    const explanation = button.querySelector('.sort-comparison-description');
                    button.setAttribute('aria-pressed', String(show));
                    explanation.setAttribute('aria-hidden', String(!show));
                    if (show) button.setAttribute('aria-describedby', explanation.id);
                    else button.removeAttribute('aria-describedby');
                });
            });
            item.appendChild(row);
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
            dialog.innerHTML = `<header class="color-order-comparison-header"><h2 id="colorOrderComparisonTitle" tabindex="-1"></h2><button type="button" data-close><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M6 18 18 6"/></svg></button></header><p id="colorOrderComparisonHint" data-comparison-hint></p><div class="sort-comparison-list" role="list" data-comparison-list></div>`;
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
        showingDescription = undefined;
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
