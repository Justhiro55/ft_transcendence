import { UserStore } from '../store/UserStore.js';
import { api } from '../utils/api.js';

export class Header {
  private element: HTMLElement;
  private unsubscribe?: () => void;
  private api: typeof api;

  constructor() {
    this.element = document.createElement('header');
    this.element.className = 'bg-gray-800 text-white py-4 shadow-lg';
    this.api = api;

    // Subscribe to user state changes to re-render header
    this.unsubscribe = UserStore.subscribe(() => {
      if (this.element.isConnected) {
        const newElement = this.render();
        this.element.replaceWith(newElement);
        this.element = newElement;
      }
    });
  }

  render(): HTMLElement {
    this.element.innerHTML = '';

    const container = document.createElement('div');
    container.className =
      'container mx-auto px-4 flex justify-between items-center';

    const logo = document.createElement('a');
    logo.href = '/';
    logo.className = 'text-2xl font-bold text-blue-400 hover:text-blue-300 transition duration-200';
    logo.textContent = '🏓 Pong Championship';

    const nav = document.createElement('nav');
    nav.className = 'flex gap-6 items-center';

    const isAuthenticated = UserStore.isAuthenticated();

    let links: Array<{ text: string; href: string; onClick?: () => void; className?: string }> = [];

    if (isAuthenticated) {
      links = [
        { text: 'Home', href: '/' },
        { text: 'Practice', href: '/game' },
        { text: 'Tournaments', href: '/tournaments' },
        { text: 'My Profile', href: '/profile' },
        {
          text: 'Logout',
          href: '#',
          onClick: this.handleLogout.bind(this),
          className: 'bg-red-600 hover:bg-red-700 px-3 py-1 rounded transition duration-200'
        },
      ];
    } else {
      links = [
        { text: 'Home', href: '/' },
        {
          text: 'Login',
          href: '/auth/login',
          className: 'bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded transition duration-200'
        },
        {
          text: 'Register',
          href: '/auth/register',
          className: 'bg-green-600 hover:bg-green-700 px-4 py-2 rounded transition duration-200'
        },
      ];
    }

    links.forEach(link => {
      const a = document.createElement('a');
      a.href = link.href;
      a.className = link.className || 'hover:text-blue-300 transition duration-200 font-medium';
      a.textContent = link.text;

      if (link.onClick) {
        a.addEventListener('click', (e) => {
          e.preventDefault();
          link.onClick!();
        });
      }

      nav.appendChild(a);
    });

    if (isAuthenticated) {
      const userState = UserStore.getState();
      const user = userState.user;

      if (user) {
        const userSpan = document.createElement('span');
        userSpan.className = 'text-sm text-gray-300 ml-4 bg-gray-700 px-3 py-1 rounded';
        userSpan.textContent = `👋 ${user.email || 'User'}`;
        nav.appendChild(userSpan);
      }
    }

    container.appendChild(logo);
    container.appendChild(nav);
    this.element.appendChild(container);

    return this.element;
  }

  private handleLogout(): void {
    // Use the API for logout
    this.api.logout();
    // Redirect to home page
    window.location.href = '/';
  }

  destroy(): void {
    if (this.unsubscribe) {
      this.unsubscribe();
    }
  }
}
