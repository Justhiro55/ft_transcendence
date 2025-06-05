import { Header } from '../components/Header';
import { Footer } from '../components/Footer';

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
    main.className = 'flex-grow';

    const isAuthenticated = this.isAuthenticated();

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
    const container = document.createElement('div');
    container.className = 'bg-gradient-to-br from-blue-900 via-purple-900 to-indigo-900 min-h-full';

    const heroSection = document.createElement('section');
    heroSection.className = 'text-white text-center py-20 px-4';

    const heroContent = document.createElement('div');
    heroContent.className = 'container mx-auto max-w-4xl';

    const gameIcon = document.createElement('div');
    gameIcon.className = 'text-8xl mb-8 animate-bounce';
    gameIcon.textContent = '🏓';

    const title = document.createElement('h1');
    title.className = 'text-6xl font-bold mb-6 bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent';
    title.textContent = 'Pong Championship';

    const subtitle = document.createElement('p');
    subtitle.className = 'text-2xl mb-8 text-gray-300';
    subtitle.textContent = 'The ultimate online Pong experience awaits you';

    const description = document.createElement('p');
    description.className = 'text-lg mb-12 text-gray-400 max-w-2xl mx-auto leading-relaxed';
    description.textContent = 'Challenge players from around the world, climb the leaderboards, and become the Pong champion. Experience the classic game with modern features and real-time multiplayer action.';

    const ctaContainer = document.createElement('div');
    ctaContainer.className = 'flex flex-col sm:flex-row gap-4 justify-center items-center';

    const registerButton = document.createElement('a');
    registerButton.href = '/auth/register';
    registerButton.className = 'bg-gradient-to-r from-green-600 to-teal-600 hover:from-green-700 hover:to-teal-700 text-white font-bold py-4 px-8 rounded-lg transition duration-200 transform hover:scale-105 shadow-lg text-lg';
    registerButton.textContent = '🚀 Start Playing Now';

    const loginButton = document.createElement('a');
    loginButton.href = '/auth/login';
    loginButton.className = 'bg-white/10 hover:bg-white/20 text-white font-medium py-4 px-8 rounded-lg border border-white/20 transition duration-200 text-lg';
    loginButton.textContent = '🔑 Already have an account?';

    ctaContainer.appendChild(registerButton);
    ctaContainer.appendChild(loginButton);

    heroContent.appendChild(gameIcon);
    heroContent.appendChild(title);
    heroContent.appendChild(subtitle);
    heroContent.appendChild(description);
    heroContent.appendChild(ctaContainer);
    heroSection.appendChild(heroContent);

    const featuresSection = document.createElement('section');
    featuresSection.className = 'py-20 px-4 bg-white/5';

    const featuresContainer = document.createElement('div');
    featuresContainer.className = 'container mx-auto max-w-6xl';

    const featuresTitle = document.createElement('h2');
    featuresTitle.className = 'text-4xl font-bold text-center text-white mb-16';
    featuresTitle.textContent = 'Game Features';

    const featuresGrid = document.createElement('div');
    featuresGrid.className = 'grid grid-cols-1 md:grid-cols-3 gap-8';

    const features = [
      {
        icon: '⚡',
        title: 'Real-time Multiplayer',
        description: 'Play against players worldwide with lightning-fast real-time gameplay'
      },
      {
        icon: '🏆',
        title: 'Tournaments',
        description: 'Compete in tournaments and climb the global leaderboards'
      },
      {
        icon: '��',
        title: 'Practice Mode',
        description: 'Perfect your skills in practice sessions and training modes'
      }
    ];

    features.forEach(feature => {
      const featureCard = document.createElement('div');
      featureCard.className = 'bg-white/10 backdrop-blur-lg rounded-xl p-8 text-center border border-white/20 hover:bg-white/20 transition duration-200';

      const featureIcon = document.createElement('div');
      featureIcon.className = 'text-5xl mb-4';
      featureIcon.textContent = feature.icon;

      const featureTitle = document.createElement('h3');
      featureTitle.className = 'text-xl font-bold text-white mb-4';
      featureTitle.textContent = feature.title;

      const featureDesc = document.createElement('p');
      featureDesc.className = 'text-gray-300';
      featureDesc.textContent = feature.description;

      featureCard.appendChild(featureIcon);
      featureCard.appendChild(featureTitle);
      featureCard.appendChild(featureDesc);
      featuresGrid.appendChild(featureCard);
    });

    featuresContainer.appendChild(featuresTitle);
    featuresContainer.appendChild(featuresGrid);
    featuresSection.appendChild(featuresContainer);

    container.appendChild(heroSection);
    container.appendChild(featuresSection);

    return container;
  }

  private renderAuthenticatedHome(): HTMLElement {
    const container = document.createElement('div');
    container.className = 'bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-900 min-h-full';

    const welcomeSection = document.createElement('section');
    welcomeSection.className = 'text-white py-16 px-4';

    const welcomeContainer = document.createElement('div');
    welcomeContainer.className = 'container mx-auto max-w-6xl';

    const userInfo = this.getUserInfo();
    const userDisplayName = userInfo?.email || 'Player';

    const welcomeTitle = document.createElement('h1');
    welcomeTitle.className = 'text-5xl font-bold mb-4 text-center';
    welcomeTitle.textContent = `Welcome back, ${userDisplayName}! 🎮`;

    const welcomeSubtitle = document.createElement('p');
    welcomeSubtitle.className = 'text-xl text-center text-gray-300 mb-12';
    welcomeSubtitle.textContent = 'Ready to dominate the Pong arena?';

    const actionsGrid = document.createElement('div');
    actionsGrid.className = 'grid grid-cols-1 md:grid-cols-3 gap-8 mb-16 max-w-5xl mx-auto';

    const actions = [
      {
        title: 'Practice',
        description: 'Hone your skills in practice mode',
        icon: '🎯',
        href: '/game',
        color: 'from-blue-600 to-blue-700'
      },
      {
        title: 'Tournaments',
        description: 'Join competitive tournaments',
        icon: '🏆',
        href: '/tournaments',
        color: 'from-yellow-600 to-orange-600'
      },
      {
        title: 'Players',
        description: 'Manage your player profiles',
        icon: '👥',
        href: '/players',
        color: 'from-green-600 to-emerald-600'
      }
    ];

    actions.forEach(action => {
      const actionCard = document.createElement('a');
      actionCard.href = action.href;
      actionCard.className = `bg-gradient-to-br ${action.color} hover:shadow-2xl text-white rounded-xl p-6 text-center transition duration-200 transform hover:scale-105 block`;

      const actionIcon = document.createElement('div');
      actionIcon.className = 'text-4xl mb-4';
      actionIcon.textContent = action.icon;

      const actionTitle = document.createElement('h3');
      actionTitle.className = 'text-xl font-bold mb-2';
      actionTitle.textContent = action.title;

      const actionDesc = document.createElement('p');
      actionDesc.className = 'text-sm opacity-90';
      actionDesc.textContent = action.description;

      actionCard.appendChild(actionIcon);
      actionCard.appendChild(actionTitle);
      actionCard.appendChild(actionDesc);
      actionsGrid.appendChild(actionCard);
    });

    welcomeContainer.appendChild(welcomeTitle);
    welcomeContainer.appendChild(welcomeSubtitle);
    welcomeContainer.appendChild(actionsGrid);
    welcomeSection.appendChild(welcomeContainer);
    container.appendChild(welcomeSection);

    return container;
  }

  private isAuthenticated(): boolean {
    const token = localStorage.getItem('token');
    console.log('HomePage - Token exists:', !!token);
    if (!token) return false;

    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      console.log('HomePage - Token payload:', payload);

      if (!payload.exp) {
        console.log('HomePage - No exp field, treating as valid');
        return true;
      }

      const isValid = payload.exp > Date.now() / 1000;
      console.log('HomePage - Token valid:', isValid);
      if (!isValid) {
        localStorage.removeItem('token');
      }
      return isValid;
    } catch {
      console.log('HomePage - Error parsing token, removing');
      localStorage.removeItem('token');
      return false;
    }
  }

  private getUserInfo(): any {
    const token = localStorage.getItem('token');
    if (!token) return null;

    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      return payload;
    } catch {
      return null;
    }
  }

  destroy(): void {}
}
