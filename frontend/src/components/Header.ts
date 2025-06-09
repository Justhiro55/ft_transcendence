export class Header {
  private element: HTMLElement;

  constructor() {
    this.element = document.createElement('header');
    this.element.className = 'bg-gray-800 text-white py-4 shadow-lg';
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

    const isAuthenticated = this.isAuthenticated();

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
      const userInfo = this.getUserInfo();
      if (userInfo) {
        const userSpan = document.createElement('span');
        userSpan.className = 'text-sm text-gray-300 ml-4 bg-gray-700 px-3 py-1 rounded';
        userSpan.textContent = `👋 ${userInfo.email}`;
        nav.appendChild(userSpan);
      }
    }

    container.appendChild(logo);
    container.appendChild(nav);
    this.element.appendChild(container);

    return this.element;
  }

  private isAuthenticated(): boolean {
    const token = localStorage.getItem('token');
    if (!token) return false;

    try {
      const payload = JSON.parse(atob(token.split('.')[1]));

      if (!payload.exp) {
        return true;
      }

      const isValid = payload.exp > Date.now() / 1000;
      if (!isValid) {
        localStorage.removeItem('token');
      }
      return isValid;
    } catch {
      localStorage.removeItem('token');
      return false;
    }
  }

  private getUserInfo(): { id: string; name: string; avatarUrl?: string } | null {
    const token = localStorage.getItem('token');
    if (!token) return null;

    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      return payload;
    } catch {
      return null;
    }
  }

  private handleLogout(): void {
    localStorage.removeItem('token');
    window.location.href = '/';
  }
}
