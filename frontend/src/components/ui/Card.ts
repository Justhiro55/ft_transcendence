interface CardProps {
  content: string | HTMLElement;
  className?: string;
}

export function Card({ content, className }: CardProps): HTMLDivElement {
  const div = document.createElement('div');
  div.className = className || 'bg-white rounded-lg shadow-md p-6 border border-gray-200';
  if (typeof content === 'string') {
    div.innerHTML = content;
  } else {
    div.appendChild(content);
  }
  return div;
}
