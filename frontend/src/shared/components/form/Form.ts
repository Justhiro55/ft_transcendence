interface FormProps {
  className?: string;
  onSubmit?: (event: Event) => void;
  children?: HTMLElement[];
}

export function Form({ className, onSubmit, children }: FormProps): HTMLFormElement {
  const form = document.createElement('form');
  if (className) {
    form.className = className;
  }

  if (onSubmit) {
    form.addEventListener('submit', onSubmit);
  }

  if (children) {
    children.forEach(child => form.appendChild(child));
  }

  return form;
}
