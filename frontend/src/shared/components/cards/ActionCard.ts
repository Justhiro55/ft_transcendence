interface ActionCardProps {
  title: string;
  description: string;
  href?: string;
  icon?: string;
  className?: string;
  children?: HTMLElement[];
}

export function ActionCard({
  title,
  description,
  href,
  icon,
  className,
  children = []
}: ActionCardProps): HTMLElement {
  // If href is provided, create a link element as the container
  const containerElement = href ? document.createElement('a') : document.createElement('div');

  if (href && containerElement instanceof HTMLAnchorElement) {
    containerElement.href = href;
  }

  // Use the original ActionCard styling
  const defaultClasses = 'bg-[#232946] bg-opacity-90 rounded-xl p-6 text-white border border-white/10 shadow-none transition-all duration-300 hover:bg-white/20 hover:scale-105 cursor-pointer block';

  containerElement.className = className || defaultClasses;

  if (icon) {
    const iconElement = document.createElement('div');
    iconElement.className = 'text-4xl mb-4';
    iconElement.textContent = icon;
    containerElement.appendChild(iconElement);
  }

  const titleElement = document.createElement('h3');
  titleElement.className = 'text-xl font-bold mb-2 text-white';
  titleElement.textContent = title;
  containerElement.appendChild(titleElement);

  const descriptionElement = document.createElement('p');
  descriptionElement.className = 'text-indigo-100';
  descriptionElement.textContent = description;
  containerElement.appendChild(descriptionElement);

  children.forEach(child => containerElement.appendChild(child));

  return containerElement;
}
