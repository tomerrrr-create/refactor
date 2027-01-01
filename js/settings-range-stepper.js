// Mirror Earth Pulse's compact numeric control while using the original
// range input to enforce the same min, max and step.
export function createSettingsRangeStepper(input, label, getText) {
    const group = document.createElement('div');
    group.className = 'pulse-range-value settings-range-stepper';
    group.dir = 'ltr';
    group.setAttribute('role', 'group');
    group.setAttribute('aria-labelledby', label.id);
    group.innerHTML = '<button type="button" data-step="-1">−</button><button type="button" data-step="1">+</button>';
    const [minus, plus] = group.children;
    const output = document.createElement('output');
    output.htmlFor = input.id;
    minus.after(output);

    for (const button of [minus, plus]) {
        button.addEventListener('click', () => {
            const before = input.value;
            input.stepUp(Number(button.dataset.step));
            if (input.value !== before) input.dispatchEvent(new Event('input', { bubbles: true }));
        });
    }

    return {
        group,
        render(active, value) {
            group.hidden = !active;
            input.hidden = active;
            if (!active) return;
            output.value = value;
            minus.disabled = input.disabled || input.valueAsNumber <= Number(input.min);
            plus.disabled = input.disabled || input.valueAsNumber >= Number(input.max);
            minus.setAttribute('aria-label', getText('pulse_step_decrease') + ' · ' + label.textContent);
            plus.setAttribute('aria-label', getText('pulse_step_increase') + ' · ' + label.textContent);
        }
    };
}
