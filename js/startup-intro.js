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
    return { ...settings, boardSize: INTRO_BOARD_SIZE, fill: 'dark', separatorPx: 0, sortMethod: 'luminance',
        brushColor: 'darkest', brushMode: 'continuous', interfaceMode: 'simulation' };
}

export function createStartupIntro({ board, controls, color, palette, random, openColors, openPalettes,
    colorPicker, palettePicker }) {
    const guide = document.getElementById('startupIntro');
    const skip = document.getElementById('startupIntroSkip');
    const stages = [
        { button: color, label: document.getElementById('startupIntroColors'), picker: colorPicker, open: openColors },
        { button: palette, label: document.getElementById('startupIntroPalettes'), picker: palettePicker, open: openPalettes },
        { button: random, label: document.getElementById('startupIntroRandom') }
    ];
    const blocked = new Set();
    let stage = -1;
    let describedBy = null;
    let ready = false;
    const active = () => stage >= 0;
    const current = () => stages[stage];
    const pickerVisible = () => current()?.picker?.classList.contains('modal-visible');
    const pickerObserver = new MutationObserver(() => {
        if (!pickerVisible()) showStage(stage + 1);
    });

    function positionLabel() {
        const { button, label } = current();
        const viewport = document.documentElement.clientWidth;
        const bounds = button.getBoundingClientRect();
        const width = label.offsetWidth;
        label.style.left = Math.max(8, Math.min(viewport - width - 8, bounds.left + (bounds.width - width) / 2)) + 'px';
        label.style.top = Math.max(8, bounds.top - label.offsetHeight - 8) + 'px';
    }

    function focus() {
        if (!active()) return;
        ready = true;
        current().button.focus({ preventScroll: true });
    }

    function restoreStage() {
        if (!active()) return;
        const { button, label } = current();
        label.hidden = true;
        button.classList.remove('startup-intro-target');
        if (describedBy === null) button.removeAttribute('aria-describedby');
        else button.setAttribute('aria-describedby', describedBy);
    }

    function showStage(index) {
        pickerObserver.disconnect();
        restoreStage();
        stage = index;
        const { button, label } = current();
        for (const element of [board, ...controls.children]) {
            if (element === button) {
                if (blocked.delete(element)) element.inert = false;
            } else if (!element.inert) {
                element.inert = true;
                blocked.add(element);
            }
        }
        describedBy = button.getAttribute('aria-describedby');
        button.setAttribute('aria-describedby', [describedBy, label.id].filter(Boolean).join(' '));
        button.classList.add('startup-intro-target');
        guide.dataset.step = button === random ? 'random' : 'swipe';
        guide.removeAttribute('data-picker-open');
        label.hidden = false;
        skip.hidden = false;
        positionLabel();
        if (ready) focus();
    }

    function dismiss() {
        const { button } = current();
        const focusWasInGuide = document.activeElement === skip || document.activeElement === document.body;
        pickerObserver.disconnect();
        restoreStage();
        stage = -1;
        ready = false;
        guide.hidden = true;
        board.classList.remove('startup-intro-board');
        blocked.forEach(element => { element.inert = false; });
        blocked.clear();
        window.removeEventListener('resize', positionLabel);
        document.removeEventListener('keydown', handleKeys, true);
        if (focusWasInGuide) button.focus({ preventScroll: true });
    }

    function openPicker(button, open) {
        if (!active()) { open(); return; }
        if (!ready || current().button !== button || pickerVisible()) return;
        open();
        if (!pickerVisible()) return;
        guide.setAttribute('data-picker-open', '');
        current().label.hidden = true;
        skip.hidden = true;
        pickerObserver.observe(current().picker, { attributes: true, attributeFilter: ['class'] });
    }

    function handleKeys(event) {
        if (!ready || pickerVisible() || document.querySelector('dialog[open], .modal-visible')) return;
        const { button, open } = current();
        if (event.key === 'Escape') {
            event.preventDefault();
            event.stopImmediatePropagation();
            dismiss();
        } else if (event.key === 'ArrowUp' && open && document.activeElement === button) {
            event.preventDefault();
            openPicker(button, open);
        } else if (event.key === 'Tab') {
            event.preventDefault();
            (document.activeElement === button ? skip : button).focus({ preventScroll: true });
        }
    }

    skip.addEventListener('click', () => { if (active()) dismiss(); });
    random.addEventListener('click', () => { if (current()?.button === random) dismiss(); });

    function start({ deferFocus = false } = {}) {
        if (active()) return;
        guide.hidden = false;
        board.classList.add('startup-intro-board');
        showStage(0);
        window.addEventListener('resize', positionLabel);
        document.addEventListener('keydown', handleKeys, true);
        if (!deferFocus) focus();
    }

    return { start, focus, active, openPicker };
}
