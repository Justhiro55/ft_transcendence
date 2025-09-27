import { Container } from '@shared/components/layout/Container.js';
import { Text } from '@shared/components/index.js';
import { UserStore } from '../store/UserStore.js';
import { Router } from '@app/router.js';
import { Page } from '@shared/components/layout/Page.js';
import { Section } from '@shared/components/layout/Section.js';
import { ProfilePageClassnames } from '../constants/ProfilePage.constants.js';

import { BasePage } from '@app/pages/BasePage.js';

export class ProfileViewPage extends BasePage {
  public element: HTMLElement;
  private unsubscribe?: () => void;

  constructor(params?: Record<string, string>) {
    super();
    this.element = this.createPageElement();
    this.userId = params?.id;
    this.loadProfile();
  }

  private userId?: string;

  private async loadProfile() {
    this.unsubscribe = UserStore.subscribe(state => this.update(state));
    
    if (this.userId) {
      void UserStore.loadOtherUserProfile(this.userId);
    } else {
      void UserStore.loadUserProfile();
    }
  }

  private createPageElement(): HTMLElement {
    // Use shared layout and classnames for consistency
    const profileContainer = Container({
      className: [
        'profile-view-container',
        'flex flex-col items-center justify-center',
        'p-8',
        'bg-gradient-to-b from-emerald-700 to-cyan-900',
        'rounded-2xl shadow-2xl ring-4 ring-emerald-400/40',
        'max-w-md mx-auto mt-12 mb-12'
      ].join(' ') + ' ' + ProfilePageClassnames.profileContainer,
      children: [],
    });

    const main = Section({
      className: ProfilePageClassnames.mainSection,
      children: [profileContainer],
    });

    return Page({
      className: ProfilePageClassnames.pageContainer,
      children: [main],
    });
  }

  public update(state: any): void {
    // Find the profile container inside the layout
    const profileContainer = this.element.querySelector('.profile-view-container');
    if (!profileContainer) return;
    profileContainer.innerHTML = '';

    // 相手ユーザーのプロフィールか自分のプロフィールかを判定
    const profile = this.userId ? state.otherUserProfile : state.profile;
    const isLoading = this.userId ? state.isLoadingOtherProfile : state.isLoadingProfile;
    const error = this.userId ? state.otherProfileError : state.profileError;

    if (isLoading) {
      profileContainer.appendChild(Text({ children: 'Loading...' }));
      return;
    }

    if (error) {
      profileContainer.appendChild(Text({ children: `Error: ${error}` }));
      return;
    }

    if (!profile) {
      profileContainer.appendChild(Text({ children: 'Profile not found' }));
      return;
    }
    const { avatar, displayName, email } = profile;
    // avatar or default icon
    const avatarWrap = document.createElement('div');
    avatarWrap.className = 'relative mb-4 flex items-center justify-center';
    if (avatar) {
      const img = document.createElement('img');
      img.src = avatar;
      img.alt = 'Avatar';
      img.className = 'w-36 h-36 rounded-full border-4 border-yellow-400 shadow-xl ring-4 ring-white object-cover bg-gray-900';
      avatarWrap.appendChild(img);
    } else {
      // SVGデフォルトアイコン
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', '0 0 64 64');
      svg.setAttribute('class', 'w-36 h-36 rounded-full border-4 border-yellow-400 shadow-xl ring-4 ring-white bg-gray-900');
      svg.innerHTML = `
        <circle cx="32" cy="32" r="30" fill="#222" />
        <circle cx="32" cy="26" r="12" fill="#444" />
        <ellipse cx="32" cy="48" rx="16" ry="10" fill="#444" />
      `;
      avatarWrap.appendChild(svg);
    }
    // バッジ風装飾
    const badge = document.createElement('div');
    badge.className = 'absolute bottom-2 right-2 bg-gradient-to-tr from-yellow-400 to-pink-500 text-white text-xs font-bold px-3 py-1 rounded-full shadow';
    badge.textContent = 'USER';
    avatarWrap.appendChild(badge);
    profileContainer.appendChild(avatarWrap);
    // 区切り線
    const hr = document.createElement('div');
    hr.className = 'w-2/3 border-t border-cyan-600 my-2';
    profileContainer.appendChild(hr);

    // displayNameラベル
    const nameLabel = document.createElement('div');
    nameLabel.textContent = 'ユーザー名';
    nameLabel.className = 'uppercase text-xs text-cyan-300 tracking-widest mb-1 mt-2';
    profileContainer.appendChild(nameLabel);

    // displayName
    const nameEl = Text({ as: 'h2', children: displayName || 'No display name' });
    nameEl.className = 'text-4xl font-extrabold text-emerald-200 drop-shadow-lg mb-1 tracking-wide text-center';
    profileContainer.appendChild(nameEl);

    // emailラベル
    const emailLabel = document.createElement('div');
    emailLabel.textContent = 'メールアドレス';
    emailLabel.className = 'uppercase text-xs text-cyan-300 tracking-widest mb-1 mt-4';
    profileContainer.appendChild(emailLabel);

    // email
    const emailEl = Text({ as: 'p', children: email });
    emailEl.className = 'bg-black/30 rounded px-4 py-2 text-sm text-cyan-100 tracking-wide mb-4 border border-cyan-700 text-center';
    profileContainer.appendChild(emailEl);

    // 編集ボタンは自分のプロフィールのみ表示
    if (!this.userId) {
      const editBtn = document.createElement('button');
      editBtn.textContent = '編集';
      editBtn.className = 'mt-6 px-6 py-2 bg-gradient-to-r from-blue-500 to-cyan-500 text-white font-bold rounded-full shadow-lg hover:scale-105 transition';
      editBtn.onclick = () => {
        Router.getInstance().navigate('/profile/edit');
      };
      profileContainer.appendChild(editBtn);
    } else {
      // 他ユーザーの統計ボタンと戻るボタンを表示
      const buttonContainer = document.createElement('div');
      buttonContainer.className = 'mt-6 flex gap-4 justify-center';

      const backBtn = document.createElement('button');
      backBtn.textContent = '戻る';
      backBtn.className = 'px-6 py-2 bg-gradient-to-r from-gray-500 to-gray-600 text-white font-bold rounded-full shadow-lg hover:scale-105 transition';
      backBtn.onclick = () => {
        window.history.back();
      };

      const statsBtn = document.createElement('button');
      statsBtn.textContent = '統計を見る';
      statsBtn.className = 'px-6 py-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white font-bold rounded-full shadow-lg hover:scale-105 transition';
      statsBtn.onclick = () => {
        Router.getInstance().navigate(`/stats/${this.userId}`);
      };

      buttonContainer.appendChild(backBtn);
      buttonContainer.appendChild(statsBtn);
      profileContainer.appendChild(buttonContainer);
    }
  }

  mount(target: HTMLElement): void {
    target.appendChild(this.element);
  }

  unmount(): void {
    if (this.unsubscribe) {
      this.unsubscribe();
    }
    this.element.remove();
  }
}