import { Header, Footer, Section, Container, Text } from '@shared/components/index.js';
import { UserStore, type UserState } from '../store/UserStore.js';
import { renderLoadingIndicator, renderErrorSection, renderProfileForm } from '../components/ProfileUI.js';
import { BasePage } from '@app/pages/BasePage.js';

export class ProfilePage extends BasePage {
  private header: Header;
  private footer: Footer;
  private unsubscribe: (() => void) | null = null;

  constructor() {
    super();
    this.header = new Header();
    this.footer = new Footer();
  }

  mount(target: HTMLElement): void {
    if (!this.element) {
      this.element = this.createPageElement(UserStore.getState());
    }
    target.appendChild(this.element);

    this.unsubscribe = UserStore.subscribe(state => this.update(state));

    const state = UserStore.getState();
    if (state.isAuthenticated && !state.profile && !state.isLoadingProfile && !state.profileError) {
      void UserStore.loadUserProfile();
    }
  }

  update(state: UserState): void {
    if (!this.element) return;

    const newContent = this.renderProfileCard(state);
    const oldContent = this.element.querySelector('#profile-card-content');
    if (oldContent) {
      oldContent.replaceWith(newContent);
    }
  }

  unmount(): void {
    if (this.unsubscribe) {
      this.unsubscribe();
      this.unsubscribe = null;
    }
    this.element?.remove();
    this.element = null;
  }

  private createPageElement(state: UserState): HTMLElement {
    const pageContainer = document.createElement('div');
    pageContainer.className = 'flex flex-col min-h-screen';

    pageContainer.appendChild(this.header.render());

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
    pageContainer.appendChild(main);
    pageContainer.appendChild(this.footer.render());
    return pageContainer;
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

    const cardContainer = Section({
      className: 'bg-[#232946] bg-opacity-90 rounded-xl p-8 max-w-2xl mx-auto border border-white/20',
      children: [cardContent()],
    });
    cardContainer.id = 'profile-card-content';
    return cardContainer;
  }
}
