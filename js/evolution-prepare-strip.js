// A nonmodal, single-row picker. Only the control panel is dimmed; the board
// remains visible and its simulation continues while a next mode is prepared.
export const PREPARE_STRIP_KEYS = { touch: 'colorGridPrepareStripTouch', mouse: 'colorGridPrepareStripMouse' };
export const SORT_STRIP_ALL_KEY = 'colorGridSortStripAllMethods';
export function createSortStripPreference({ toggle, storage, onChange = () => {} }) {
    let enabled = true;
    try {
        storage ??= globalThis.localStorage;
        enabled = storage?.getItem(SORT_STRIP_ALL_KEY) !== 'false';
    } catch {}
    toggle.checked = enabled;
    toggle.addEventListener('change', () => {
        enabled = toggle.checked;
        try { storage?.setItem(SORT_STRIP_ALL_KEY, String(enabled)); } catch {}
        onChange();
    });
    return { enabled: () => enabled };
}
export function createPrepareStripPreferences({ touchToggle, mouseToggle, storage, onChange = () => {} }) {
    const values = { touch: true, mouse: false };
    try { storage ??= globalThis.localStorage; } catch {}
    for (const [type, toggle] of [['touch', touchToggle], ['mouse', mouseToggle]]) {
        try {
            const saved = storage?.getItem(PREPARE_STRIP_KEYS[type]);
            if (saved === 'true' || saved === 'false') values[type] = saved === 'true';
        } catch { /* Keep defaults when browser storage is unavailable. */ }
        toggle.checked = values[type];
        toggle.addEventListener('change', () => {
            values[type] = toggle.checked;
            try { storage?.setItem(PREPARE_STRIP_KEYS[type], String(toggle.checked)); } catch {}
            onChange();
        });
    }
    return { enabled: touch => values[touch ? 'touch' : 'mouse'] };
}

export function createEvolutionPrepareStrip({ controls, board, canPrepare, modes, current, icon, label, prepare, stripId = 'evolutionPrepareStrip', minimumModes = 2, currentFirst = () => true }) {
    const strip = document.createElement('div');
    strip.id = stripId;
    strip.className = 'evolution-prepare-strip';
    strip.setAttribute('role', 'group');
    strip.hidden = true;
    const shade = document.createElement('div');
    shade.className = 'evolution-prepare-shade';
    shade.dataset.strip = stripId;
    shade.hidden = true;
    shade.setAttribute('aria-hidden', 'true');
    document.body.append(shade, strip);
    let target = null, simulation = null, phase = 'closed', revision = 0, pressedChoice = null;
    // A hold can reveal the strip under the pointer before its opening release.
    // Only a fresh press on an entry (or keyboard activation) may select it.
    strip.addEventListener('pointerdown', event => { pressedChoice = event.target.closest('button'); });
    const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
    function cancelAnimations() {
        for (const element of [strip, shade]) for (const animation of element.getAnimations()) animation.cancel();
    }
    function animateOpacity(from, to, duration) {
        return Promise.allSettled([strip, shade].map((element, index) => element.animate(
            [{ opacity: from[index] }, { opacity: to }],
            { duration, easing: 'ease-in-out', fill: 'forwards' }
        ).finished));
    }

    function close({ focus = false, immediate = false } = {}) {
        if (phase === 'closed' || (phase === 'closing' && !immediate)) return;
        const previous = target;
        const token = ++revision;
        const from = [strip, shade].map(element => getComputedStyle(element).opacity);
        cancelAnimations();
        phase = strip.dataset.phase = 'closing';
        strip.inert = true;
        strip.setAttribute('aria-hidden', 'true');
        if (previous) previous.setAttribute('aria-expanded', 'false');
        if (focus && previous?.isConnected) previous.focus({ preventScroll: true });
        const finish = () => {
            if (revision !== token) return;
            cancelAnimations();
            target = simulation = null;
            phase = strip.dataset.phase = 'closed';
            strip.hidden = shade.hidden = true;
            strip.replaceChildren();
            controls.classList.remove('mode-preparing');
        };
        if (immediate || reducedMotion()) finish();
        else animateOpacity(from, 0, 220).then(finish);
    }
    function open(button, id, { surface = controls, keepBoardClear = true } = {}) {
        if (!canPrepare(id) || modes(id).length < minimumModes) return false;
        close({ immediate: true });
        target = button; simulation = id;
        pressedChoice = null;
        const token = ++revision;
        phase = strip.dataset.phase = 'opening';
        strip.inert = false;
        strip.removeAttribute('aria-hidden');
        strip.setAttribute('aria-label', button.getAttribute('aria-label') || button.title);
        button.setAttribute('aria-controls', strip.id);
        button.setAttribute('aria-expanded', 'true');
        const selected = current(id);
        const cycle = modes(id);
        const ordered = currentFirst(id) && cycle.includes(selected) ? [selected, ...cycle.filter(mode => mode !== selected)] : cycle;
        for (const mode of ordered) {
            const index = cycle.indexOf(mode);
            const choice = document.createElement('button');
            choice.type = 'button';
            choice.dataset.mode = String(mode);
            choice.setAttribute('aria-label', label(id, mode, index));
            choice.title = choice.getAttribute('aria-label');
            const symbol = icon(button, id, mode);
            if (symbol) choice.append(symbol);
            else choice.textContent = String(index + 1);
            choice.addEventListener('click', event => {
                if (phase === 'closing') return;
                if (event.detail !== 0 && pressedChoice !== choice) return;
                pressedChoice = null;
                if (canPrepare(id) && modes(id).includes(mode)) prepare(id, mode);
                close({ focus: true });
            });
            strip.append(choice);
        }
        controls.classList.add('mode-preparing');
        strip.hidden = shade.hidden = false;
        const panel = surface.getBoundingClientRect(), anchor = button.getBoundingClientRect();
        Object.assign(shade.style, { left: panel.left + 'px', top: panel.top + 'px', width: panel.width + 'px', height: panel.height + 'px' });
        strip.style.maxWidth = Math.max(44, Math.min(panel.width, innerWidth - 16)) + 'px';
        const width = strip.getBoundingClientRect().width;
        const left = Math.max(8, Math.min(innerWidth - width - 8, anchor.left + anchor.width / 2 - width / 2));
        const top = Math.max(keepBoardClear ? board.getBoundingClientRect().bottom + 4 : 8, anchor.top - strip.offsetHeight - 5);
        Object.assign(strip.style, { left: left + 'px', top: top + 'px' });
        strip.scrollLeft = 0;
        if (reducedMotion()) phase = strip.dataset.phase = 'open';
        else animateOpacity([0, 0], 1, 160).then(() => {
            if (revision === token && phase === 'opening') phase = strip.dataset.phase = 'open';
        });
        return true;
    }
    shade.addEventListener('pointerdown', event => { event.preventDefault(); close(); });
    document.addEventListener('pointerdown', event => {
        if (target && !strip.contains(event.target) && !target.contains(event.target) && event.target !== shade) close();
    }, true);
    document.addEventListener('keydown', event => {
        if (!target) return;
        if (event.key === 'Escape') { event.preventDefault(); close({ focus: true }); }
        else if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key) && strip.contains(event.target)) {
            event.preventDefault();
            const choices = [...strip.children], at = choices.indexOf(document.activeElement);
            choices[event.key === 'Home' ? 0 : event.key === 'End' ? choices.length - 1 :
                (at + (event.key === 'ArrowRight' ? 1 : -1) + choices.length) % choices.length].focus();
        }
    });
    document.addEventListener('toggle', event => { if (event.target.localName === 'dialog' && event.target.open) close(); }, true);
    document.addEventListener('visibilitychange', () => { if (document.hidden) close({ immediate: true }); });
    window.addEventListener('resize', () => close({ immediate: true }));
    window.addEventListener('blur', () => close());
    window.addEventListener('scroll', event => { if (!strip.contains(event.target)) close({ immediate: true }); }, true);
    new MutationObserver(() => {
        if (target && (!canPrepare(simulation) || target.getBoundingClientRect().width === 0)) close();
    }).observe(controls, { attributes: true, attributeFilter: ['class', 'data-evolution-page'] });
    new MutationObserver(() => { if (target && !canPrepare(simulation)) close(); })
        .observe(document.documentElement, { attributes: true, attributeFilter: ['data-simulation-running'] });
    return { open, close };
}
