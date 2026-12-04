// A nonmodal, single-row picker. Only the control panel is dimmed; the board
// remains visible and its simulation continues while a next mode is prepared.
export function createEvolutionPrepareStrip({ controls, board, canPrepare, modes, current, icon, label, prepare }) {
    const strip = document.createElement('div');
    strip.id = 'evolutionPrepareStrip';
    strip.className = 'evolution-prepare-strip';
    strip.setAttribute('role', 'group');
    strip.hidden = true;
    const shade = document.createElement('div');
    shade.className = 'evolution-prepare-shade';
    shade.hidden = true;
    shade.setAttribute('aria-hidden', 'true');
    document.body.append(shade, strip);
    let target = null, simulation = null;

    function close({ focus = false } = {}) {
        const previous = target;
        target = simulation = null;
        strip.hidden = shade.hidden = true;
        strip.replaceChildren();
        controls.classList.remove('mode-preparing');
        if (previous) previous.setAttribute('aria-expanded', 'false');
        if (focus && previous?.isConnected) previous.focus({ preventScroll: true });
    }
    function open(button, id) {
        if (!canPrepare(id) || modes(id).length < 2) return false;
        close();
        target = button; simulation = id;
        strip.setAttribute('aria-label', button.getAttribute('aria-label') || button.title);
        button.setAttribute('aria-controls', strip.id);
        button.setAttribute('aria-expanded', 'true');
        const selected = current(id);
        for (const [index, mode] of modes(id).entries()) {
            const choice = document.createElement('button');
            choice.type = 'button';
            choice.dataset.mode = String(mode);
            choice.setAttribute('aria-label', label(id, mode, index));
            choice.title = choice.getAttribute('aria-label');
            choice.setAttribute('aria-pressed', String(mode === selected));
            const symbol = icon(button, id, mode);
            if (symbol) choice.append(symbol);
            else choice.textContent = String(index + 1);
            choice.addEventListener('click', () => {
                if (canPrepare(id) && modes(id).includes(mode)) prepare(id, mode);
                close({ focus: true });
            });
            strip.append(choice);
        }
        controls.classList.add('mode-preparing');
        strip.hidden = shade.hidden = false;
        const panel = controls.getBoundingClientRect(), anchor = button.getBoundingClientRect();
        Object.assign(shade.style, { left: panel.left + 'px', top: panel.top + 'px', width: panel.width + 'px', height: panel.height + 'px' });
        strip.style.maxWidth = Math.max(44, Math.min(panel.width, innerWidth - 16)) + 'px';
        const width = strip.getBoundingClientRect().width;
        const left = Math.max(8, Math.min(innerWidth - width - 8, anchor.left + anchor.width / 2 - width / 2));
        const top = Math.max(board.getBoundingClientRect().bottom + 4, anchor.top - strip.offsetHeight - 5);
        Object.assign(strip.style, { left: left + 'px', top: top + 'px' });
        const selectedChoice = strip.querySelector('[aria-pressed="true"]');
        if (selectedChoice) strip.scrollLeft = Math.max(0, selectedChoice.offsetLeft - width / 2 + selectedChoice.offsetWidth / 2);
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
    document.addEventListener('visibilitychange', () => { if (document.hidden) close(); });
    window.addEventListener('resize', () => close());
    window.addEventListener('blur', () => close());
    window.addEventListener('scroll', event => { if (!strip.contains(event.target)) close(); }, true);
    new MutationObserver(() => {
        if (target && (!canPrepare(simulation) || target.getBoundingClientRect().width === 0)) close();
    }).observe(controls, { attributes: true, attributeFilter: ['class', 'data-evolution-page'] });
    new MutationObserver(() => { if (target && !canPrepare(simulation)) close(); })
        .observe(document.documentElement, { attributes: true, attributeFilter: ['data-simulation-running'] });
    return { open, close };
}
