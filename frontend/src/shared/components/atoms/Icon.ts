import { IconPrefixes, IconNames } from './constants/Icon.constants.js';

interface IconProps {
  icon: keyof typeof IconNames | string;
  className?: string;
  ariaLabel?: string;
  prefix?: keyof typeof IconPrefixes;
}

export function Icon({ icon, className, ariaLabel, prefix = 'default' }: IconProps): HTMLElement {
  const i = document.createElement('i');

  if (icon in IconNames) {
    const iconPrefix = IconPrefixes[prefix];
    const iconName = IconNames[icon as keyof typeof IconNames];

    if (iconName.match(/[\u{1F000}-\u{1F6FF}]|[\u{1F900}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/u)) {
      i.textContent = iconName;
      i.className = className || '';
    } else {
      i.className = `${iconPrefix}${iconName} ${className || ''}`.trim();
    }
  } else {
    i.className = `${IconPrefixes[prefix]}${icon} ${className || ''}`.trim();
  }

  if (ariaLabel) i.setAttribute('aria-label', ariaLabel);
  return i;
}
