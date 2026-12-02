const QUICK_START_KEY = 'colorGridIntroQuickStart';
const SHOW_INTRO_KEY = 'colorGridIntroShow';
const INTRO_BOARD_SIZE = 249;

export function initializeIntroPreferences() {
    const quickStart = document.getElementById('introQuickStartToggle');
    const showIntro = document.getElementById('introShowToggle');
    for (const [input, key] of [[quickStart, QUICK_START_KEY], [showIntro, SHOW_INTRO_KEY]]) {
        try { input.checked = localStorage.getItem(key) === 'true'; } catch {}
        input.addEventListener('change', () => {
            try { localStorage.setItem(key, String(input.checked)); } catch {}
        });
    }
    const sync = () => { showIntro.disabled = !quickStart.checked; };
    quickStart.addEventListener('change', sync);
    sync();
    return { quickStart: quickStart.checked, showIntro: quickStart.checked && showIntro.checked };
}

export function introStartupSettings(settings) {
    return { ...settings, boardSize: INTRO_BOARD_SIZE, fill: 'dark', sortMethod: 'luminance',
        brushColor: 'darkest', brushMode: 'continuous', interfaceMode: 'simulation' };
}

export function showStartupIntro({ board, controls, color, palette, random }) {
    const guide = document.getElementById('startupIntro');
    const skip = document.getElementById('startupIntroSkip');
    const targets = [[color, 'startupIntroColors'], [palette, 'startupIntroPalettes'], [random, 'startupIntroRandom']];
    const buttons = targets.map(([button]) => button);
    const offLimits = [board, ...[...controls.children].filter(element => !buttons.includes(element))]
        .filter(element => !element.inert);
    offLimits.forEach(element => { element.inert = true; });
    board.classList.add('startup-intro-board');
    const descriptions = targets.map(([button, id]) => {
        const previous = button.getAttribute('aria-describedby');
        button.setAttribute('aria-describedby', [previous, id].filter(Boolean).join(' '));
        button.classList.add('startup-intro-target');
        return previous;
    });

    function positionLabels() {
        const viewport = document.documentElement.clientWidth;
        for (const [button, id] of targets) {
            const label = document.getElementById(id);
            const bounds = button.getBoundingClientRect();
            const width = label.offsetWidth;
            const left = Math.max(8, Math.min(viewport - width - 8, bounds.left + (bounds.width - width) / 2));
            label.style.left = left + 'px';
            label.style.top = Math.max(8, bounds.top - label.offsetHeight - 8) + 'px';
        }
    }

    function dismiss() {
        guide.hidden = true;
        board.classList.remove('startup-intro-board');
        window.removeEventListener('resize', positionLabels);
        document.removeEventListener('keydown', handleKeys, true);
        random.removeEventListener('click', dismiss);
        skip.removeEventListener('click', dismiss);
        offLimits.forEach(element => { element.inert = false; });
        targets.forEach(([button], i) => {
            button.classList.remove('startup-intro-target');
            const previous = descriptions[i];
            if (previous === null) button.removeAttribute('aria-describedby');
            else button.setAttribute('aria-describedby', previous);
        });
        if (document.activeElement === skip || document.activeElement === document.body) random.focus({ preventScroll: true });
    }

    function handleKeys(event) {
        if (document.querySelector('dialog[open], .modal-visible')) return;
        if (event.key === 'Escape') {
            event.preventDefault();
            event.stopImmediatePropagation();
            dismiss();
        } else if (event.key === 'Tab') {
            const focusOrder = [...buttons, skip];
            const current = focusOrder.indexOf(document.activeElement);
            const next = current < 0 ? (event.shiftKey ? focusOrder.length - 1 : 0)
                : (current + (event.shiftKey ? -1 : 1) + focusOrder.length) % focusOrder.length;
            event.preventDefault();
            focusOrder[next].focus({ preventScroll: true });
        }
    }

    guide.hidden = false;
    positionLabels();
    random.addEventListener('click', dismiss);
    skip.addEventListener('click', dismiss);
    window.addEventListener('resize', positionLabels);
    document.addEventListener('keydown', handleKeys, true);
    color.focus({ preventScroll: true });
}
