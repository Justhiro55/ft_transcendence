import { Header } from '@shared/components/Header.js';
import { Footer } from '@shared/components/Footer.js';
import { UserStore } from '@features/user/store/UserStore.js';
import { Text } from '@shared/components/Text.js';
import { Icon } from '@shared/components/Icon.js';
import { LinkButton } from '@shared/components/LinkButton.js';
import { FeatureCard } from '@shared/components/FeatureCard.js';
import { ActionCard } from '@shared/components/ActionCard.js';
import { Section } from '@shared/components/Section.js';
import { Container } from '@shared/components/Container.js';

export class HomePage {
  private element: HTMLElement;
  private header: Header;
  private footer: Footer;

  constructor() {
    this.element = document.createElement('div');
    this.element.className = 'flex flex-col min-h-screen';
    this.header = new Header();
    this.footer = new Footer();
  }

  render(): HTMLElement {
    this.element.innerHTML = '';
    this.element.appendChild(this.header.render());
    const main = document.createElement('main');
    main.className = 'flex-1 min-h-0';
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
    container.className = 'bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-900 min-h-screen';
    container.appendChild(heroSection);
    container.appendChild(featuresSection);
    return container;
  }

  private renderHeroSection(): HTMLElement {
    const gameIcon = Icon({ icon: '🏓', className: 'text-8xl mb-8 animate-bounce' });
    const title = Text({ as: 'h1', className: 'text-6xl font-bold mb-6 bg-linear-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent inline-block', children: 'Pong Championship' });
    const subtitle = Text({ as: 'p', className: 'text-2xl mb-8 text-gray-300', children: 'The ultimate online Pong experience awaits you' });
    const description = Text({ as: 'p', className: 'text-lg mb-12 text-gray-400 max-w-2xl mx-auto leading-relaxed', children: 'Challenge players from around the world, climb the leaderboards, and become the Pong champion. Experience the classic game with modern features and real-time multiplayer action.' });
    const registerButton = LinkButton({ href: '/auth/register', className: 'block w-full text-center bg-white/10 hover:bg-white/20 text-white font-medium py-3 px-6 rounded-lg border border-white/10 transition duration-200', children: '🚀 Start Playing Now' });
    const loginButton = LinkButton({ href: '/auth/login', className: 'block w-full text-center bg-white/10 hover:bg-white/20 text-white font-medium py-3 px-6 rounded-lg border border-white/10 transition duration-200', children: '🔑 Already have an account?' });
    const ctaContainer = Container({ className: 'flex flex-col sm:flex-row gap-4 justify-center items-center', children: [registerButton, loginButton] });
    const heroContent = Container({ className: 'container mx-auto max-w-4xl', children: [gameIcon, title, subtitle, description, ctaContainer] });
    return Section({ className: 'text-white text-center py-20 px-4', children: [heroContent] });
  }

  private renderFeaturesSection(): HTMLElement {
    const features = [
      { icon: '🏆', title: 'Tournaments', description: 'Compete in tournaments and climb the global leaderboards' },
      { icon: '🎮', title: 'Practice Mode', description: 'Perfect your skills in practice sessions and training modes' }
    ];
    const featuresTitle = Text({ as: 'h2', className: 'text-4xl font-bold text-center text-white mb-16', children: 'Game Features' });
    const featuresGrid = Container({
      className: 'grid grid-cols-1 md:grid-cols-2 gap-8',
      children: features.map(f => FeatureCard(f))
    });
    const featuresContainer = Container({ className: 'container mx-auto max-w-6xl', children: [featuresTitle, featuresGrid] });
    return Section({ className: 'py-20 px-4', children: [featuresContainer] });
  }

  private renderAuthenticatedHome(): HTMLElement {
    const welcomeSection = this.renderWelcomeSection();
    const actionsSection = this.renderActionsSection();
    const container = document.createElement('div');
    container.className = 'bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-900 min-h-screen';
    container.appendChild(welcomeSection);
    container.appendChild(actionsSection);
    return container;
  }

  private renderWelcomeSection(): HTMLElement {
    const userInfo = this.getUserInfo();
    const userDisplayName = userInfo?.email || 'Player';
    const welcomeTitle = Text({ as: 'h1', className: 'text-5xl font-bold mb-4 text-center text-white', children: `Welcome back, ${userDisplayName}! 🎮` });
    const welcomeSubtitle = Text({ as: 'p', className: 'text-xl text-center text-gray-300 mb-12', children: 'Ready to dominate the Pong arena?' });
    const welcomeContainer = Container({ className: 'container mx-auto max-w-6xl', children: [welcomeTitle, welcomeSubtitle] });
    return Section({ className: 'text-white py-16 px-4', children: [welcomeContainer] });
  }

  private renderActionsSection(): HTMLElement {
    const actions = [
      { title: 'Practice', description: 'Hone your skills in practice mode', icon: '🎯', href: '/game' },
      { title: 'Tournaments', description: 'Join competitive tournaments', icon: '🏆', href: '/tournaments' }
    ];
    const actionsGrid = Container({
      className: 'grid grid-cols-1 md:grid-cols-2 gap-8 mb-16 max-w-4xl mx-auto',
      children: actions.map(a => ActionCard(a))
    });
    return Section({ className: '', children: [actionsGrid] });
  }

  private getUserInfo(): { id?: string; email?: string; name?: string; avatarUrl?: string } | null {
    return UserStore.getState().user;
  }

  destroy(): void {}
}
