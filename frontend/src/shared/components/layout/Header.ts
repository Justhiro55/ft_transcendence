import { UserStore } from '@features/user/store/UserStore.js';
import { api } from '@shared/utils/api.js';
import {
  HeaderText,
  HeaderClassnames,
  HeaderRoutes
} from '../constants/Header.constants.js';

export class Header {
  private element: HTMLElement;
  private unsubscribe?: () => void;
  private api: typeof api;

  constructor() {
    this.element = document.createElement('header');
    this.element.className = HeaderClassnames.header;
    this.api = api;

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
    container.className = HeaderClassnames.container;

    const logo = document.createElement('a');
    logo.href = HeaderRoutes.home;
    logo.className = HeaderClassnames.logo;
    logo.textContent = HeaderText.logo;

    const nav = document.createElement('nav');
    nav.className = HeaderClassnames.nav;

    const isAuthenticated = UserStore.isAuthenticated();

    let links: Array<{ text: string; href: string; onClick?: () => void; className?: string }> = [];

    if (isAuthenticated) {
      links = [
        { text: HeaderText.home, href: HeaderRoutes.home },
        { text: HeaderText.practice, href: HeaderRoutes.practice },
        { text: HeaderText.tournaments, href: HeaderRoutes.tournaments },
        { text: HeaderText.profile, href: HeaderRoutes.profile },
        {
          text: HeaderText.logout,
          href: '#',
          onClick: this.handleLogout.bind(this),
          className: HeaderClassnames.logoutButton
        },
      ];
    } else {
      links = [
        { text: HeaderText.home, href: HeaderRoutes.home },
        {
          text: HeaderText.login,
          href: HeaderRoutes.login,
          className: HeaderClassnames.loginButton
        },
        {
          text: HeaderText.register,
          href: HeaderRoutes.register,
          className: HeaderClassnames.registerButton
        },
      ];
    }

    links.forEach(link => {
      const a = document.createElement('a');
      a.href = link.href;
      a.className = link.className || HeaderClassnames.navLink;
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
        userSpan.className = HeaderClassnames.userInfo;
        userSpan.textContent = `${HeaderText.userGreeting}${user.email || HeaderText.defaultUser}`;
        nav.appendChild(userSpan);
      }
    }

    container.appendChild(logo);
    container.appendChild(nav);
    this.element.appendChild(container);

    return this.element;
  }

  private handleLogout(): void {
    this.api.logout();
    window.location.href = HeaderRoutes.home;
  }

  destroy(): void {
    if (this.unsubscribe) {
      this.unsubscribe();
    }
  }
}
