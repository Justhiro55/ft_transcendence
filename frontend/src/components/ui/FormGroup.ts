interface FormGroupProps {
  label: HTMLElement;
  input: HTMLElement;
  className?: string;
}

export function FormGroup({ label, input, className }: FormGroupProps): HTMLElement {
  const div = document.createElement('div');
  if (className) div.className = className;
  div.appendChild(label);
  div.appendChild(input);
  return div;
}
