import { Section } from '@shared/components/Section.js';
import { Text } from '@shared/components/Text.js';
import { Button } from '@shared/components/Button.js';
import { Router } from '../router.js';

export class NotFoundPage {
  private router: Router;

  constructor() {
    this.router = Router.getInstance();
  }

  public render(): HTMLElement {
    const title = Text({ as: 'h1', className: 'text-9xl font-bold text-gray-300 mb-4', children: '404' });
    const message = Text({ as: 'p', className: 'text-xl text-gray-600 mb-8', children: 'Oops! The page you are looking for could not be found.' });
    const homeButton = Button({
      text: '🏠 Go Home',
      className: 'bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-lg transition-colors duration-200 mr-4',
      onClick: () => this.router.navigate('/')
    });

    const backButton = Button({
      text: '← Go Back',
      className: 'bg-gray-600 hover:bg-gray-700 text-white font-bold py-3 px-6 rounded-lg transition-colors duration-200',
      onClick: () => this.router.back()
    });
    return Section({
      className: 'min-h-screen bg-gray-100 flex items-center justify-center px-4',
      children: [
        Section({
          className: 'max-w-md w-full text-center',
          children: [title, message, homeButton, backButton]
        })
      ]
    });
  }

  destroy(): void {}
}
