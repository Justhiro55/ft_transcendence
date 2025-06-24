import { Header, Footer, Section, Container, Text } from '@shared/components/index.js';
import { UserStore, type UserState } from '../store/UserStore.js';
import { renderLoadingIndicator, renderErrorSection, renderProfileForm } from '../components/ProfileUI.js';

export class ProfilePage {
  private element: HTMLElement;
  private header: Header;
  private footer: Footer;
  private unsubscribe: () => void;

  constructor() {
    this.element = document.createElement('div');
    this.element.className = 'flex flex-col min-h-screen';
    this.header = new Header();
    this.footer = new Footer();
    this.unsubscribe = UserStore.subscribe(() => this.render());
  }

  render(): HTMLElement {
    const state = UserStore.getState();

    this.element.innerHTML = '';
    this.element.appendChild(this.header.render());
    const main = Section({
      className: 'grow bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-900',
      children: [
        Container({
          className: 'container mx-auto px-4 py-8',
          children: [
            Text({ as: 'h1', className: 'text-4xl font-bold text-white text-center mb-8', children: '👤 My Profile' }),
            this.renderProfileCard(state),
          ],
        }),
      ],
    });
    this.element.appendChild(main);
    this.element.appendChild(this.footer.render());

    if (state.isAuthenticated && !state.profile && !state.isLoadingProfile && !state.profileError) {
      void UserStore.loadUserProfile();
    }

    return this.element;
  }

  private renderProfileCard(state: UserState): HTMLElement {
    const cardContent = () => {
      if (state.isLoadingProfile) {
        return renderLoadingIndicator();
      }
      if (state.profileError) {
        if (typeof state.profileError === 'string') {
          return renderErrorSection(state.profileError);
        }
        return renderErrorSection('An unknown error has occurred.');
      }
      if (state.profile) {
        return renderProfileForm(state.profile);
      }
      return renderErrorSection('You must be logged in to view your profile');
    };

    return Section({
      className: 'bg-[#232946] bg-opacity-90 rounded-xl p-8 max-w-2xl mx-auto border border-white/20',
      children: [cardContent()],
    });
  }

  destroy(): void {
    this.unsubscribe();
  }
}
