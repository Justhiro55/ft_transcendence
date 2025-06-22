import {
  Header,
  Footer,
  Text,
  Icon,
  LinkButton,
  FeatureCard,
  ActionCard,
  Section,
  Container
} from '@shared/components/index.js';
import { UserStore } from '@features/user/store/UserStore.js';
import { HomePageText, HomePageClassnames, HomePageConfig } from '../constants/HomePageConstants.js';

export class HomePage {
  private element: HTMLElement;
  private header: Header;
  private footer: Footer;

  constructor() {
    this.element = document.createElement('div');
    this.element.className = HomePageClassnames.pageContainer;
    this.header = new Header();
    this.footer = new Footer();
  }

  render(): HTMLElement {
    this.element.innerHTML = '';
    this.element.appendChild(this.header.render());
    const main = document.createElement('main');
    main.className = HomePageClassnames.mainContainer;
    const isAuthenticated = UserStore.isAuthenticated();
    if (isAuthenticated) {
      main.appendChild(this.renderAuthenticatedHome());
    } else {
      main.appendChild(this.renderUnauthenticatedHome());
    }
    this.element.appendChild(main);
    this.element.appendChild(this.footer.render());
    return this.element;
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
    const gameIcon = Icon({ icon: '🏓', className: HomePageClassnames.hero.icon });
    const title = Text({ as: 'h1', className: HomePageClassnames.hero.title, children: HomePageText.hero.title });
    const subtitle = Text({ as: 'p', className: HomePageClassnames.hero.subtitle, children: HomePageText.hero.subtitle });
    const description = Text({ as: 'p', className: HomePageClassnames.hero.description, children: HomePageText.hero.description });
    const registerButton = LinkButton({ href: HomePageConfig.routes.register, className: HomePageClassnames.hero.registerButton, children: HomePageText.hero.registerButton });
    const loginButton = LinkButton({ href: HomePageConfig.routes.login, className: HomePageClassnames.hero.loginButton, children: HomePageText.hero.loginButton });
    const ctaContainer = Container({ className: HomePageClassnames.hero.ctaContainer, children: [registerButton, loginButton] });
    const heroContent = Container({ className: HomePageClassnames.hero.container, children: [gameIcon, title, subtitle, description, ctaContainer] });
    return Section({ className: HomePageClassnames.hero.section, children: [heroContent] });
  }

  private renderFeaturesSection(): HTMLElement {
    const features = [
      { icon: HomePageText.features.tournament.icon, title: HomePageText.features.tournament.title, description: HomePageText.features.tournament.description },
      { icon: HomePageText.features.practice.icon, title: HomePageText.features.practice.title, description: HomePageText.features.practice.description }
    ];
    const featuresTitle = Text({ as: 'h2', className: HomePageClassnames.features.title, children: HomePageText.features.title });
    const featuresGrid = Container({
      className: HomePageClassnames.features.grid,
      children: features.map(f => FeatureCard(f))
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
    const welcomeTitle = Text({ as: 'h1', className: HomePageClassnames.authenticated.welcomeTitle, children: HomePageText.authenticated.welcomeTitle(userDisplayName) });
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
      children: actions.map(a => ActionCard(a))
    });
    return Section({ className: HomePageClassnames.authenticated.actionsSection, children: [actionsGrid] });
  }

  private getUserInfo(): { id?: string; email?: string; name?: string; avatarUrl?: string } | null {
    return UserStore.getState().user;
  }

  destroy(): void {}
}
