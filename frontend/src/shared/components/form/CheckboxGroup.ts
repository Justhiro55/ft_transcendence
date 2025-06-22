import { Checkbox } from './Checkbox.js';
import { Text } from '../ui/Text.js';

interface CheckboxGroupProps {
  name: string;
  labelText: string;
  required?: boolean;
  className?: string;
  checkboxClassName?: string;
  labelClassName?: string;
}

export function CheckboxGroup({
  name,
  labelText,
  required,
  className,
  checkboxClassName,
  labelClassName
}: CheckboxGroupProps): HTMLElement {
  const container = document.createElement('div');
  if (className) {
    container.className = className;
  }

  const checkbox = Checkbox({
    name,
    required,
    className: checkboxClassName
  });

  const label = Text({
    as: 'label',
    className: labelClassName,
    children: labelText
  });

  container.appendChild(checkbox);
  container.appendChild(label);

  return container;
}
