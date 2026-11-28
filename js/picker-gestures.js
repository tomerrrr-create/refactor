// Shared interaction for cycling controls with a picker. Mouse drags and touch
// swipes open the same picker; ordinary desktop clicks retain their action.
export function bindPickerGestures(button, {
    onTap, onOpen, onSwipeDown, onSwipeSide, onHold, onExtendedHold, canInteract, canOpen = () => true, canSwipeSide = () => true, canSwipeDown = () => true,
    onSwipeSideFallback, onHorizontalDrag, canStart = () => true, upwardSwipeDistance,
    beforeStart = () => {}, onEnd = () => {}, holdMs = 600, extendedHoldMs = holdMs * 2
}) {
    const TAP_SLOP = 8, SWIPE_DISTANCE = 24, VERTICAL_RATIO = 1.25;
    let active = null, holdTimer = null, extendedHoldTimer = null, suppressClick = false;

    function clearHoldTimers() {
        clearTimeout(holdTimer);
        clearTimeout(extendedHoldTimer);
    }

    function clearGlow() { button.classList.remove('picker-swipe-glow'); }
    function swipeReady(state, direction = -1, minimum = SWIPE_DISTANCE) {
        const distance = (state.currentY - state.y) * direction;
        return !state.held && distance >= minimum &&
            distance >= Math.abs(state.currentX - state.x) * VERTICAL_RATIO;
    }
    function canOpenOnSwipe(state) {
        return onOpen && swipeReady(state, -1, upwardSwipeDistance?.()) && canOpen();
    }
    function sidewaysReady(state) {
        const dx = Math.abs(state.currentX - state.x), dy = Math.abs(state.currentY - state.y);
        return !state.held && dx >= SWIPE_DISTANCE && dx >= dy * 2;
    }
    function releaseCapture(id) {
        if (button.hasPointerCapture(id)) button.releasePointerCapture(id);
    }
    function cancel() {
        if (!active) return;
        const id = active.id;
        active = null; suppressClick = true;
        clearHoldTimers(); clearGlow(); releaseCapture(id);
        onEnd();
    }
    function updatePosition(event) {
        const state = active;
        state.currentX = event.clientX; state.currentY = event.clientY;
        if (Math.hypot(state.currentX - state.x, state.currentY - state.y) >= TAP_SLOP) {
            state.moved = true; clearHoldTimers();
        }
        button.classList.toggle('picker-swipe-glow', !button.disabled && canInteract() &&
            (canOpenOnSwipe(state) || (onSwipeDown && canSwipeDown() && swipeReady(state, 1)) ||
                (onSwipeSide && canSwipeSide() && sidewaysReady(state))));
    }
    button.addEventListener('pointerdown', event => {
        if (event.isPrimary === false || event.button !== 0 || active || !canStart(event)) return;
        suppressClick = false;
        if (button.disabled || !canInteract()) { suppressClick = true; return; }
        beforeStart();
        active = {
            id: event.pointerId, x: event.clientX, y: event.clientY,
            currentX: event.clientX, currentY: event.clientY,
            touch: event.pointerType === 'touch' || event.pointerType === 'pen',
            moved: false, held: false
        };
        button.setPointerCapture(event.pointerId);
        holdTimer = setTimeout(() => {
            if (!active || active.moved) return;
            if (button.disabled || !canInteract()) { cancel(); return; }
            active.held = true; clearGlow();
            onHold?.();
        }, holdMs);
        if (onExtendedHold) {
            extendedHoldTimer = setTimeout(() => {
                if (!active || active.moved || !active.held) return;
                if (button.disabled || !canInteract()) { cancel(); return; }
                onExtendedHold();
            }, extendedHoldMs);
        }
    });
    button.addEventListener('pointermove', event => {
        if (!active || active.id !== event.pointerId) return;
        updatePosition(event);
        if (onHorizontalDrag) {
            const dx = active.currentX - active.x, dy = active.currentY - active.y;
            const preview = !active.held && Math.abs(dx) >= TAP_SLOP && Math.abs(dx) >= Math.abs(dy) * 2 &&
                !button.disabled && canInteract() && !(onSwipeSide && canSwipeSide());
            onHorizontalDrag(preview ? dx : 0);
        }
    });
    button.addEventListener('pointerup', event => {
        if (!active || active.id !== event.pointerId) return;
        updatePosition(event);
        const state = active, horizontal = sidewaysReady(state);
        const direction = state.currentX > state.x ? 1 : -1;
        const open = canOpenOnSwipe(state);
        const down = onSwipeDown && canSwipeDown() && swipeReady(state, 1);
        const side = onSwipeSide && horizontal && canSwipeSide();
        // CSS zoom geometry differs in older desktop browsers. Ask the browser's
        // hit tester, using the same viewport coordinates as pointer events.
        // Pointer capture alone cannot tell whether release was over the button.
        const hit = document.elementFromPoint(state.currentX, state.currentY);
        const inside = hit === button || (hit !== null && button.contains(hit));
        const tap = !state.moved && !state.held && inside;
        active = null; clearHoldTimers(); clearGlow(); releaseCapture(state.id);
        const allowed = !button.disabled && canInteract();
        onEnd(allowed && horizontal && !open && !down && !side && Boolean(onSwipeSideFallback));
        suppressClick = state.touch || !tap;
        if (!allowed) return;
        if (open) onOpen();
        else if (down) onSwipeDown();
        else if (side) onSwipeSide(direction);
        else if (horizontal && onSwipeSideFallback) onSwipeSideFallback(direction);
        else if (state.touch && tap) onTap?.();
    });
    button.addEventListener('click', event => {
        // Ignore the compatibility click following a handled pointer gesture.
        // Native/programmatic activation without a pointer stays supported.
        if (suppressClick && (event.detail !== 0 || event.pointerType === 'touch' || event.pointerType === 'pen')) {
            suppressClick = false; return;
        }
        if (!button.disabled && canInteract()) onTap?.();
    });
    button.addEventListener('pointercancel', event => { if (active?.id === event.pointerId) cancel(); });
    button.addEventListener('lostpointercapture', event => { if (active?.id === event.pointerId) cancel(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) cancel(); });
    window.addEventListener('blur', cancel);
}
