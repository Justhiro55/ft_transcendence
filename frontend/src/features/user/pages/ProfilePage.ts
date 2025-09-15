import { BasePage } from '@app/pages/BasePage.js';
import { Router } from '@app/router.js';
import { UserStore } from '../store/UserStore.js';
import type { UserProfile, UserState } from '../types/index.js';
import { NotificationStore } from '@shared/store/NotificationStore.js';
import { ToastContainer } from '@shared/components/feedback/ToastContainer.js';
import { Page } from '@shared/components/layout/Page.js';
import { Section } from '@shared/components/layout/Section.js';
import { Container } from '@shared/components/layout/Container.js';
import {
  Text,
  Input,
  Button,
  Checkbox,
  LoadingSpinner,
  FormGroup,
  ErrorMessage,
  Modal,
  Form,
} from '@shared/components/index.js';
import {
  ProfilePageText,
  ProfilePageClassnames,
  ProfilePageConfig,
} from '../constants/ProfilePage.constants.js';
import { toCanvas } from 'qrcode'

export class ProfilePage extends BasePage {
  private toastContainer: ToastContainer;
  private notificationStore: NotificationStore;
  private router: Router;
  private userUnsubscribe: (() => void) | null = null;
  private profileContainer: HTMLElement | null = null;
  private userId?: string; // 相手ユーザーのID（未指定の場合は自分のプロフィール）

  constructor(params?: Record<string, string>) {
    super();
    this.userId = params?.id;
    this.toastContainer = new ToastContainer();
    this.notificationStore = NotificationStore.getInstance();
    this.router = Router.getInstance();
    this.element = this.createPageElement();
  }

  private createPageElement(): HTMLElement {
    this.profileContainer = Container({
      className: ProfilePageClassnames.profileContainer,
      children: [this.renderLoadingIndicator()],
    });

    const main = Section({
      className: ProfilePageClassnames.mainSection,
      children: [this.profileContainer],
    });

    return Page({
      className: ProfilePageClassnames.pageContainer,
      children: [main],
      onDestroy: () => this.unmount(),
    });
  }

  mount(target: HTMLElement): void {
    if (!UserStore.isAuthenticated()) {
      this.notificationStore.error('You must be logged in to view this page.');
      this.router.navigate('/auth/login');
      return;
    }

    if (!this.element) {
      this.element = this.createPageElement();
    }
    target.appendChild(this.element);
    this.toastContainer.mount();

    this.userUnsubscribe = UserStore.subscribe(state => this.update(state));

    // 相手ユーザーのIDが指定されている場合は相手のプロフィールを読み込み、そうでなければ自分のプロフィールを読み込み
    if (this.userId) {
      void UserStore.loadOtherUserProfile(this.userId);
    } else {
      void UserStore.loadUserProfile();
    }
  }

  update(state: UserState): void {
    if (!this.profileContainer) return;

    while (this.profileContainer.firstChild) {
      this.profileContainer.removeChild(this.profileContainer.firstChild);
    }

    // 相手ユーザーのプロフィールを表示する場合はタイトルを変更
    const titleText = this.userId ? 'ユーザープロフィール' : ProfilePageText.profileTitle;
    const title = Text({
      as: 'h1',
      className: ProfilePageClassnames.title,
      children: titleText,
    });
    this.profileContainer.appendChild(title);

    // 相手ユーザーのプロフィールの場合は otherUserProfile を使用
    const profile = this.userId ? state.otherUserProfile : state.profile;
    const isLoading = this.userId ? state.isLoadingOtherProfile : state.isLoadingProfile;
    const error = this.userId ? state.otherProfileError : state.profileError;

    if (isLoading) {
      this.profileContainer.appendChild(this.renderLoadingIndicator());
    } else if (error) {
      this.profileContainer.appendChild(this.renderErrorSection(error));
    } else if (profile) {
      // 相手ユーザーのプロフィールの場合は読み取り専用で表示
      if (this.userId) {
        this.profileContainer.appendChild(this.renderReadOnlyProfile(profile));
      } else {
        this.profileContainer.appendChild(this.renderProfileForm(profile));
      }
    } else {
      this.profileContainer.appendChild(this.renderErrorSection(ProfilePageText.defaultError));
    }
  }

  private renderLoadingIndicator(): HTMLElement {
    return LoadingSpinner({
      text: ProfilePageText.loading,
      className: ProfilePageClassnames.loadingContainer,
      textClassName: ProfilePageClassnames.loadingText,
      spinnerClassName: ProfilePageClassnames.loadingSpinner,
    });
  }

  private renderErrorSection(message: string): HTMLElement {
    const errorContainer = ErrorMessage({ className: ProfilePageClassnames.errorContainer });
    errorContainer.textContent = message;

    const retryButton = Button({
      text: ProfilePageText.retry,
      className: ProfilePageClassnames.retryButton,
      onClick: () => {
        if (this.userId) {
          void UserStore.loadOtherUserProfile(this.userId);
        } else {
          void UserStore.loadUserProfile();
        }
      },
    });
    errorContainer.appendChild(retryButton);
    return errorContainer;
  }

  private renderProfileForm(profile: UserProfile): HTMLElement {
    const emailLabel = Text({
      as: 'label',
      className: ProfilePageClassnames.emailLabel,
      children: ProfilePageText.emailLabel,
    });
    const emailInput = Input({
      type: 'email',
      name: ProfilePageConfig.formInputs.email,
      className: ProfilePageClassnames.emailInput,
      value: profile.email,
    });
    if ('htmlFor' in emailLabel)
      (emailLabel as HTMLLabelElement).htmlFor = ProfilePageConfig.formInputs.email;
    const emailGroup = FormGroup({ label: emailLabel, input: emailInput });

    // displayName input
    const displayNameLabel = Text({
      as: 'label',
      className: ProfilePageClassnames.displayNameLabel ?? '',
      children: 'Display Name',
    });
    const displayNameInput = Input({
      type: 'text',
      name: 'displayName',
      className: ProfilePageClassnames.displayNameInput ?? '',
      value: profile.displayName ?? '',
    });
    if ('htmlFor' in displayNameLabel)
      (displayNameLabel as HTMLLabelElement).htmlFor = 'displayName';
    const displayNameGroup = FormGroup({ label: displayNameLabel, input: displayNameInput });

    // avatar input
    const avatarLabel = Text({
      as: 'label',
      className: ProfilePageClassnames.avatarLabel ?? '',
      children: 'Avatar (URL or Base64)',
    });
    const avatarInput = Input({
      type: 'hidden',
      name: 'avatar',
      className: ProfilePageClassnames.avatarInput ?? '',
      value: profile.avatar ?? '',
    });
    if ('htmlFor' in avatarLabel)
      (avatarLabel as HTMLLabelElement).htmlFor = 'avatar';
    const avatarGroup = FormGroup({ label: avatarLabel, input: avatarInput });

    // ファイル選択欄
    const avatarFileInput = document.createElement('input');
    avatarFileInput.type = 'file';
    avatarFileInput.accept = 'image/*';
    avatarFileInput.className = ProfilePageClassnames.avatarInput ?? '';
    avatarFileInput.addEventListener('change', async () => {
      const file = avatarFileInput.files?.[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === 'string') {
            avatarInput.value = reader.result;
            if (avatarImg) avatarImg.src = reader.result;
          }
        };
        reader.readAsDataURL(file);
      }
    });

    const twoFactorCheckbox = Checkbox({
      name: ProfilePageConfig.formInputs.twoFactor,
      className: ProfilePageClassnames.twoFactorCheckbox,
    });
    twoFactorCheckbox.checked = profile.isTwoFactorEnabled;
    const twoFactorLabel = Text({
      as: 'label',
      className: ProfilePageClassnames.twoFactorLabel,
      children: ProfilePageText.twoFactorLabel,
    });
    if ('htmlFor' in twoFactorLabel)
      (twoFactorLabel as HTMLLabelElement).htmlFor = ProfilePageConfig.formInputs.twoFactor;

    const twoFactorGroup = Container({
      className: ProfilePageClassnames.twoFactorGroup,
      children: [twoFactorCheckbox, twoFactorLabel],
    });

    const updateButton = Button({
      text: ProfilePageText.updateButton,
      type: 'submit',
      className: ProfilePageClassnames.updateButton,
    });
    const cancelButton = Button({
      text: ProfilePageText.cancelButton,
      type: 'button',
      className: ProfilePageClassnames.cancelButton,
      onClick: () => this.router.navigate('/'),
    });

    // 統計ページへのリンクボタンを追加
    const statsButton = Button({
      text: '📊 ゲーム統計',
      type: 'button',
      className: 'px-4 py-2 bg-primary-500 text-white rounded hover:bg-primary-600 transition-colors font-medium',
      onClick: () => this.router.navigate('/stats'),
    });

    const buttonGroup = Container({
      className: ProfilePageClassnames.buttonGroup,
      children: [updateButton, cancelButton, statsButton],
    });

    const form = Form({
      className: ProfilePageClassnames.form,
      children: [emailGroup, displayNameGroup, avatarGroup, twoFactorGroup, buttonGroup],
      onSubmit: e => {
        e.preventDefault();

        const newProfileData = {
          email: emailInput.value,
          displayName: displayNameInput.value,
          avatar: avatarInput.value,
          isTwoFactorEnabled: twoFactorCheckbox.checked,
        };

        this.showConfirmationModal(newProfileData);
      },
    });

    // 画像プレビュー
    const avatarImg = document.createElement('img');
    avatarImg.src = profile.avatar ?? '';
    avatarImg.alt = 'Avatar Preview';
    avatarImg.style.maxWidth = '128px';
    avatarImg.style.maxHeight = '128px';
    avatarImg.style.borderRadius = '50%';
    avatarImg.style.marginBottom = '8px';

    const avatarPreview = Container({
      className: ProfilePageClassnames.avatarPreview,
      children: [avatarImg],
    });

    // フォーム本体（重複宣言なし）
    const formElement = Form({
      className: ProfilePageClassnames.form,
      children: [emailGroup, displayNameGroup, avatarGroup, avatarFileInput, avatarPreview, twoFactorGroup, buttonGroup],
      onSubmit: e => {
        e.preventDefault();

        const newProfileData = {
          email: emailInput.value,
          displayName: displayNameInput.value,
          avatar: avatarInput.value,
          isTwoFactorEnabled: twoFactorCheckbox.checked,
        };

        this.showConfirmationModal(newProfileData);
      },
    });

    return formElement;
  }

  private renderReadOnlyProfile(profile: UserProfile): HTMLElement {
    const emailLabel = Text({
      as: 'label',
      className: ProfilePageClassnames.emailLabel,
      children: ProfilePageText.emailLabel,
    });
    const emailValue = Text({
      as: 'div',
      className: 'px-3 py-2 border border-gray-300 rounded-md bg-gray-50 text-gray-700',
      children: profile.email,
    });
    const emailGroup = FormGroup({ label: emailLabel, input: emailValue });

    const displayNameLabel = Text({
      as: 'label',
      className: ProfilePageClassnames.displayNameLabel ?? '',
      children: 'Display Name',
    });
    const displayNameValue = Text({
      as: 'div',
      className: 'px-3 py-2 border border-gray-300 rounded-md bg-gray-50 text-gray-700',
      children: profile.displayName || '未設定',
    });
    const displayNameGroup = FormGroup({ label: displayNameLabel, input: displayNameValue });

    const twoFactorLabel = Text({
      as: 'label',
      className: ProfilePageClassnames.twoFactorLabel,
      children: ProfilePageText.twoFactorLabel,
    });
    const twoFactorValue = Text({
      as: 'div',
      className: 'px-3 py-2 border border-gray-300 rounded-md bg-gray-50 text-gray-700',
      children: profile.isTwoFactorEnabled ? '有効' : '無効',
    });
    const twoFactorGroup = FormGroup({ label: twoFactorLabel, input: twoFactorValue });

    // 画像プレビュー
    const avatarImg = document.createElement('img');
    avatarImg.src = profile.avatar ?? '';
    avatarImg.alt = 'User Avatar';
    avatarImg.style.maxWidth = '128px';
    avatarImg.style.maxHeight = '128px';
    avatarImg.style.borderRadius = '50%';
    avatarImg.style.marginBottom = '16px';
    avatarImg.style.display = profile.avatar ? 'block' : 'none';

    const avatarPreview = Container({
      className: ProfilePageClassnames.avatarPreview,
      children: [avatarImg],
    });

    const backButton = Button({
      text: '戻る',
      type: 'button',
      className: ProfilePageClassnames.cancelButton,
      onClick: () => this.router.back(),
    });

    const buttonGroup = Container({
      className: ProfilePageClassnames.buttonGroup,
      children: [backButton],
    });

    const profileContainer = Container({
      className: ProfilePageClassnames.form,
      children: [avatarPreview, emailGroup, displayNameGroup, twoFactorGroup, buttonGroup],
    });

    return profileContainer;
  }

  private validateDisplayName(displayName: string): boolean {
    if (!displayName || displayName.trim() === '') {
      this.notificationStore.error('Display name cannot be empty');
      return false;
    }

    if (displayName.length < 3 || displayName.length > 20) {
      this.notificationStore.error('Display name must be between 3 and 20 characters');
      return false;
    }

    const validNameRegex = /^[A-Za-z0-9_-]+$/;
    if (!validNameRegex.test(displayName)) {
      this.notificationStore.error('Display name can only contain letters, numbers, underscores, and hyphens');
      return false;
    }

    return true;
  }

  private showConfirmationModal(newProfileData: UserProfile): void {
    if (!this.validateDisplayName(newProfileData.displayName || '')) {
      return;
    }

    let confirmationModal: HTMLElement | null = null;

    const closeModal = () => {
      if (confirmationModal) {
        confirmationModal.remove();
        confirmationModal = null;
      }
    };

    const confirmButton = Button({
      text: ProfilePageText.modalConfirmButton,
      className: ProfilePageClassnames.modalConfirmButton,
      onClick: () => {
        void (async () => {
          try {
            const response = await UserStore.updateUserProfile(newProfileData);
            await UserStore.loadUserProfile();
            if (response?.secret) {
              this.render2faQrCode(response);
              navigator.clipboard.writeText(response.secret);
            }
            this.notificationStore.success(ProfilePageText.updateSuccess);
          } finally {
            closeModal();
          }
        })();
      },
    });

    const modalCancelBtn = Button({
      text: ProfilePageText.modalCancelButton,
      className: ProfilePageClassnames.modalCancelButton,
      onClick: closeModal,
    });

    const modalButtonGroup = Container({
      className: ProfilePageClassnames.modalButtonGroup,
      children: [modalCancelBtn, confirmButton],
    });

    confirmationModal = Modal({
      title: ProfilePageText.modalTitle,
      children: [
        Text({ as: 'p', children: ProfilePageText.modalContent }),
        modalButtonGroup,
      ],
      onBackdropClick: closeModal,
    });

    document.body.appendChild(confirmationModal);
  }

  private get2faURI(user: UserProfile): string {
    if (!user.secret) {
      return '';
    }
    let url = 'otpauth://totp/Championship:' + user.email + '?secret=' + user.secret;
    return url;
  }

  private render2faQrCode(user: UserProfile): void {
    let qrcodeModal: HTMLElement | null = null;


    const close = () => {
      if (qrcodeModal) {
        qrcodeModal.remove();
        qrcodeModal = null;
      }
    }

    const confirmButton = Button({
      text: 'OK',
      // TODO
      className: ProfilePageClassnames.modalConfirmButton,
      onClick: close,
    });

    const canvas = document.createElement('canvas');
    // TODO
    canvas.className = 'mx-auto';
    toCanvas(canvas, this.get2faURI(user));

    qrcodeModal = Modal({
      title: '2FA One Time Password (TOTP)',
      children: [
        canvas,
        Text({ as: 'p', children: 'if you cannot read QR code, enter "' + user.secret + '" to your auth app' }),
        confirmButton,
      ],
    });

    document.body.appendChild(qrcodeModal);
  }

  unmount(): void {
    this.toastContainer.destroy();
    if (this.userUnsubscribe) {
      this.userUnsubscribe();
    }
    this.element?.remove();
    this.element = null;
  }
}
