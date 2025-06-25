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
  img.src = SvgIconUrls[icon];
  img.alt = ariaLabel ?? icon;
  img.className = className;
  return img;
}
