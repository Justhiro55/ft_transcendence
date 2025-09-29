import { UserStore } from '@features/user/store/UserStore.js';
import { api } from '@shared/utils/api.js';
import {
  HeaderText,
  HeaderClassnames,
  HeaderRoutes
} from '../constants/Header.constants.js';
import { HeaderAriaLabels, HeaderFlexClassnames, HeaderIconClassnames } from '../constants/Header.constants.js';
import { Link } from '../atoms/Link.js';
import { Container } from '../layout/Container.js';
import { Icon, IconNames } from '../atoms/Icon.js';
import { Text } from '../atoms/Text.js';
import { GoogleSignInButton } from '../atoms/google.js';
import { authStore } from '@features/auth/store/AuthStore.js';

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
    const icon = Icon({
      icon: IconNames.pong,
      className: HeaderIconClassnames.headerIcon,
      ariaLabel: HeaderAriaLabels.pongLogo,
    });

    const logo = Link({
      href: HeaderRoutes.home,
      children: HeaderText.logo,
      className: HeaderClassnames.logo
    });

    const logoGroup = Container({
      className: HeaderFlexClassnames.logoGroup,
      children: [icon, logo]
    });

    const nav = document.createElement('nav');
    nav.className = HeaderClassnames.nav;

    const isAuthenticated = UserStore.isAuthenticated();

    let links: Array<{ text: string; href: string; onClick?: () => void; className?: string }> = [];

    if (isAuthenticated) {
      links = [
        { text: HeaderText.home, href: HeaderRoutes.home },
        { text: HeaderText.practice, href: HeaderRoutes.practice },
        { text: HeaderText.tournaments, href: HeaderRoutes.tournaments },
        { text: HeaderText.chat, href: HeaderRoutes.chat },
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
      const a = Link({
        href: link.href,
        children: link.text,
        className: link.className || HeaderClassnames.navLink
      });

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
        const icon = Icon({ icon: 'wavingHand', className: HeaderClassnames.userInfoIcon });
        const text = Text({ as: 'span', className: HeaderClassnames.userInfoText, children: user.email || HeaderText.defaultUser });

        const userInfoContainer = Container({
          className: HeaderClassnames.userInfoContainer,
          children: [icon, text]
        });

        nav.appendChild(userInfoContainer);
      }
    }

    if (!isAuthenticated) {
      const GoogleSiginButtonDiv = GoogleSignInButton({
        client_id: import.meta.env.VITE_GOOGLE_CLIENT_ID,
        callback: authStore.loginWithGoogle.bind(authStore),
        scope: 'profile email',
        type: 'standard'
      })
      nav.appendChild(GoogleSiginButtonDiv);
    }

    const container = Container({
      className: HeaderClassnames.container,
      children: [logoGroup, nav]
    });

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
