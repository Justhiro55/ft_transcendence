import { IconNames } from './constants/Icon.constant.js';
import { SvgIconUrls } from '../../../app/constants/IconSvgs.constant.js';

export { IconNames };

interface IconProps {
  icon: keyof typeof IconNames;
  className?: string;
  ariaLabel?: string;
}

export function Icon({ icon, className = '', ariaLabel }: IconProps): HTMLElement {
  const img = document.createElement('img');
  const url = SvgIconUrls[icon];

  if (url) {
    img.src = url;
  } else {
    console.warn(`Icon URL for '${icon}' not found.`);
  }

  img.alt = ariaLabel ?? icon;
  img.className = className;
  return img;
}
