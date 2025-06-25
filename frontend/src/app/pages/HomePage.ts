import {
  Text,
  LinkButton,
  FeatureCard,
  ActionCard,
  Section,
  Container,
  Icon
} from '@shared/components/index.js';
import { Page } from '@shared/components/layout/Page.js';
import { UserStore } from '@features/user/store/UserStore.js';
import { HomePageText, HomePageClassnames, HomePageConfig } from '../constants/HomePage.constants.js';
import { BasePage } from './BasePage.js';

export class HomePage extends BasePage {
  private unsubscribe: (() => void) | null = null;

  constructor() {
    super();
  }

  private createPageElement(): HTMLElement {
    const isAuthenticated = UserStore.isAuthenticated();
    const main = document.createElement('main');
    main.className = HomePageClassnames.mainContainer;

    if (isAuthenticated) {
      main.appendChild(this.renderAuthenticatedHome());
    } else {
      main.appendChild(this.renderUnauthenticatedHome());
    }

    return Page({
      className: HomePageClassnames.pageContainer,
      children: [main],
      onDestroy: () => this.unmount(),
    });
  }

  mount(target: HTMLElement): void {
    if (!this.element) {
      this.element = this.createPageElement();
    }
    target.appendChild(this.element);

    this.unsubscribe = UserStore.subscribe(() => this.update());
  }

  update(): void {
    const oldElement = this.element;
    this.element = this.createPageElement();
    oldElement?.replaceWith(this.element);
  }

  unmount(): void {
    if (this.unsubscribe) {
      this.unsubscribe();
      this.unsubscribe = null;
    }
    this.element?.remove();
    this.element = null;
  }

  private renderUnauthenticatedHome(): HTMLElement {
    const heroSection = this.renderHeroSection();
    const featuresSection = this.renderFeaturesSection();
    const container = document.createElement('div');
    container.className = HomePageClassnames.backgroundGradient;
    container.appendChild(heroSection);
    container.appendChild(featuresSection);
    return container;
  }

  private renderHeroSection(): HTMLElement {
    const title = Text({ as: 'h1', className: HomePageClassnames.hero.title, children: HomePageText.hero.title });
    const subtitle = Text({ as: 'p', className: HomePageClassnames.hero.subtitle, children: HomePageText.hero.subtitle });
    const description = Text({ as: 'p', className: HomePageClassnames.hero.description, children: HomePageText.hero.description });
    const registerButton = LinkButton({ href: HomePageConfig.routes.register, className: HomePageClassnames.hero.registerButton, children: HomePageText.hero.registerButton });
    const loginButton = LinkButton({ href: HomePageConfig.routes.login, className: HomePageClassnames.hero.loginButton, children: HomePageText.hero.loginButton });
    const ctaContainer = Container({ className: HomePageClassnames.hero.ctaContainer, children: [registerButton, loginButton] });
    const heroContent = Container({ className: HomePageClassnames.hero.container, children: [title, subtitle, description, ctaContainer] });
    return Section({ className: HomePageClassnames.hero.section, children: [heroContent] });
  }

  private renderFeaturesSection(): HTMLElement {
    const features = [
      { icon: HomePageText.features.practice.icon, title: HomePageText.features.practice.title, description: HomePageText.features.practice.description },
      { icon: HomePageText.features.tournament.icon, title: HomePageText.features.tournament.title, description: HomePageText.features.tournament.description }
    ];
    const featuresTitle = Text({ as: 'h2', className: HomePageClassnames.features.title, children: HomePageText.features.title });
    const featuresGrid = Container({
      className: HomePageClassnames.features.grid,
      children: features.map(f => FeatureCard({
        title: f.title,
        description: f.description,
        icon: f.icon,
        className: HomePageClassnames.featureCard
      }))
    });
    const featuresContainer = Container({ className: HomePageClassnames.features.container, children: [featuresTitle, featuresGrid] });
    return Section({ className: HomePageClassnames.features.section, children: [featuresContainer] });
  }

  private renderAuthenticatedHome(): HTMLElement {
    const welcomeSection = this.renderWelcomeSection();
    const actionsSection = this.renderActionsSection();
    const container = document.createElement('div');
    container.className = HomePageClassnames.backgroundGradient;
    container.appendChild(welcomeSection);
    container.appendChild(actionsSection);
    return container;
  }

  private renderWelcomeSection(): HTMLElement {
    const userInfo = this.getUserInfo();
    const userDisplayName = userInfo?.email || HomePageConfig.defaultUserName;
    const welcomeTitle = Container({
      className: 'flex items-center justify-center gap-3',
      children: [
        Text({ as: 'h1', className: HomePageClassnames.authenticated.welcomeTitle, children: HomePageText.authenticated.welcomeTitle(userDisplayName) }),
        Icon({ icon: 'rocket', className: 'w-16 h-16' })
      ]
    });
    const welcomeSubtitle = Text({ as: 'p', className: HomePageClassnames.authenticated.welcomeSubtitle, children: HomePageText.authenticated.welcomeSubtitle });
    const welcomeContainer = Container({ className: HomePageClassnames.authenticated.welcomeContainer, children: [welcomeTitle, welcomeSubtitle] });
    return Section({ className: HomePageClassnames.authenticated.welcomeSection, children: [welcomeContainer] });
  }

  private renderActionsSection(): HTMLElement {
    const actions = [
      { title: HomePageText.authenticated.actions.practice.title, description: HomePageText.authenticated.actions.practice.description, icon: HomePageText.authenticated.actions.practice.icon, href: HomePageConfig.routes.game },
      { title: HomePageText.authenticated.actions.tournaments.title, description: HomePageText.authenticated.actions.tournaments.description, icon: HomePageText.authenticated.actions.tournaments.icon, href: HomePageConfig.routes.tournaments }
    ];
    const actionsGrid = Container({
      className: HomePageClassnames.authenticated.actionsGrid,
      children: actions.map(a => ActionCard({
        title: a.title,
        description: a.description,
        icon: a.icon,
        href: a.href,
        className: HomePageClassnames.actionCard
      }))
    });
    return Section({ className: HomePageClassnames.authenticated.actionsSection, children: [actionsGrid] });
  }

  private getUserInfo(): { id?: string; email?: string; name?: string; avatarUrl?: string } | null {
    return UserStore.getState().user;
  }
}
