interface IconProps {
  icon: string;
  className?: string;
  ariaLabel?: string;
}

export function Icon({ icon, className, ariaLabel }: IconProps): HTMLElement {
  const i = document.createElement('i');
  i.className = `icon-${icon} ${className || ''}`.trim();
  if (ariaLabel) i.setAttribute('aria-label', ariaLabel);
  return i;
}
