import { Section } from '../components/ui/Section.js';
import { Text } from '../components/ui/Text.js';
import { Button } from '../components/ui/Button.js';

export class NotFoundPage {
  constructor() {}

  public render(): HTMLElement {
    const title = Text({ as: 'h1', className: 'text-9xl font-bold text-gray-300 mb-4', children: '404' });
    const message = Text({ as: 'p', className: 'text-xl text-gray-600 mb-8', children: 'Oops! The page you are looking for could not be found.' });
    const button = Button({
      text: '🏠 Go Home',
      className: 'bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-lg transition-colors duration-200',
      onClick: () => {
        interface CustomWindow extends Window {
          router?: { navigate: (path: string) => void };
        }
        const customWindow = window as CustomWindow;
        if (customWindow.router) {
          customWindow.router.navigate('/');
        } else {
          window.location.href = '/';
        }
      }
    });
    return Section({
      className: 'min-h-screen bg-gray-100 flex items-center justify-center px-4',
      children: [
        Section({
          className: 'max-w-md w-full text-center',
          children: [title, message, button]
        })
      ]
    });
  }

  destroy(): void {}
}
