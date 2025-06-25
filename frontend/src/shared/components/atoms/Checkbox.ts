import { CheckboxDefaults } from './constants/Checkbox.constants.js';

interface CheckboxProps {
  id?: string;
  name?: string;
  className?: string;
  checked?: boolean;
  required?: boolean;
  onChange?: (e: Event) => void;
  ariaLabel?: string;
}

export function Checkbox({ id, name, className, checked = CheckboxDefaults.checked, required = CheckboxDefaults.required, onChange, ariaLabel }: CheckboxProps): HTMLInputElement {
  const input = document.createElement('input');
  input.type = 'checkbox';
  if (id) input.id = id;
  if (name) input.name = name;
  if (className) input.className = className;
  if (checked !== undefined) input.checked = checked;
  if (required) input.required = required;
  if (onChange) input.addEventListener('change', onChange);
  if (ariaLabel) input.setAttribute('aria-label', ariaLabel);
  return input;
}
