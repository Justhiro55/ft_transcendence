import { InputTypes } from './constants/Input.constants.js';

interface InputProps {
  type: keyof typeof InputTypes;
  id?: string;
  name?: string;
  className?: string;
  placeholder?: string;
  required?: boolean;
  pattern?: string;
  title?: string;
  value?: string;
  onInput?: (e: Event) => void;
  ariaLabel?: string;
  autofocus?: boolean;
}

export function Input({ type, id, name, className, placeholder, required, pattern, title, value, onInput, ariaLabel, autofocus }: InputProps): HTMLInputElement {
  const input = document.createElement('input');
  input.type = InputTypes[type];
  if (id) input.id = id;
  if (name) input.name = name;
  if (className) input.className = className;
  if (placeholder) input.placeholder = placeholder;
  if (required) input.required = true;
  if (pattern) input.pattern = pattern;
  if (title) input.title = title;
  if (value !== undefined) input.value = value;
  if (onInput) input.addEventListener('input', onInput);
  if (ariaLabel) input.setAttribute('aria-label', ariaLabel);
  if (autofocus) input.autofocus = true;
  return input;
}
