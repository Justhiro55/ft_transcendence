import { NavigationProgressClassnames } from '../constants/DefaultStyle.constants.js';

export class NavigationProgress {
  private element: HTMLElement;
  private progressBar: HTMLElement;

  constructor() {
    this.element = this.createElement();
    this.progressBar = this.element.querySelector('.progress-bar') as HTMLElement;
  }

  private createElement(): HTMLElement {
    const container = document.createElement('div');
    container.id = 'navigation-progress';
    container.className = NavigationProgressClassnames.container;

    const progressBar = document.createElement('div');
    progressBar.className = NavigationProgressClassnames.progressBar;
    progressBar.style.width = '0%';

    container.appendChild(progressBar);
    return container;
  }

  start(): void {
    this.element.classList.remove('hidden');
    this.progressBar.style.width = '0%';

    setTimeout(() => {
      this.progressBar.style.width = '30%';
    }, 10);

    setTimeout(() => {
      this.progressBar.style.width = '60%';
    }, 100);
  }

  complete(): void {
    this.progressBar.style.width = '100%';

    setTimeout(() => {
      this.element.classList.add('hidden');
      this.progressBar.style.width = '0%';
    }, 200);
  }

  error(): void {
    this.progressBar.classList.remove('bg-gradient-to-r', 'from-blue-500', 'to-purple-500');
    this.progressBar.classList.add('bg-red-500');
    this.progressBar.style.width = '100%';

    setTimeout(() => {
      this.element.classList.add('hidden');
      this.progressBar.style.width = '0%';
      this.progressBar.classList.remove('bg-red-500');
      this.progressBar.classList.add('bg-gradient-to-r', 'from-blue-500', 'to-purple-500');
    }, 500);
  }

  mount(): void {
    if (!document.getElementById('navigation-progress')) {
      document.body.appendChild(this.element);
    }
  }

  destroy(): void {
    if (this.element.parentNode) {
      this.element.parentNode.removeChild(this.element);
    }
  }
}
