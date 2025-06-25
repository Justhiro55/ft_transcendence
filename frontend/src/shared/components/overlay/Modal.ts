import { Text } from '../atoms/Text.js';
import { ModalClassnames } from '../constants/Modal.constants.js';

interface ModalProps {
  title?: string;
  children?: HTMLElement[];
  className?: string;
  contentClassName?: string;
  headerClassName?: string;
  titleClassName?: string;
  id?: string;
  onBackdropClick?: () => void;
}

export function Modal({
  title,
  children = [],
  className = ModalClassnames.overlay,
  contentClassName = ModalClassnames.content,
  headerClassName = ModalClassnames.header,
  titleClassName = ModalClassnames.title,
  id,
  onBackdropClick
}: ModalProps): HTMLElement {
  const modal = document.createElement('div');
  modal.className = className;

  if (id) {
    modal.id = id;
  }

  const modalContent = document.createElement('div');
  modalContent.className = contentClassName;

  if (title) {
    const modalHeader = document.createElement('div');
    modalHeader.className = headerClassName;

    const modalTitle = Text({
      as: 'h3',
      className: titleClassName,
      children: title
    });

    modalHeader.appendChild(modalTitle);
    modalContent.appendChild(modalHeader);
  }

  children.forEach(child => modalContent.appendChild(child));
  modal.appendChild(modalContent);

  if (onBackdropClick) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        onBackdropClick();
      }
    });
  }

  return modal;
}
