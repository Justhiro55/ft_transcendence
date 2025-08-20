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

  constructor() {
    super();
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
    void UserStore.loadUserProfile();
  }

  update(state: UserState): void {
    if (!this.profileContainer) return;

    while (this.profileContainer.firstChild) {
      this.profileContainer.removeChild(this.profileContainer.firstChild);
    }

    const title = Text({
      as: 'h1',
      className: ProfilePageClassnames.title,
      children: ProfilePageText.profileTitle,
    });
    this.profileContainer.appendChild(title);

    if (state.isLoadingProfile) {
      this.profileContainer.appendChild(this.renderLoadingIndicator());
    } else if (state.profileError) {
      this.profileContainer.appendChild(this.renderErrorSection(state.profileError));
    } else if (state.profile) {
      this.profileContainer.appendChild(this.renderProfileForm(state.profile));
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
        void UserStore.loadUserProfile();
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

    const buttonGroup = Container({
      className: ProfilePageClassnames.buttonGroup,
      children: [updateButton, cancelButton],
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

  private showConfirmationModal(newProfileData: UserProfile): void {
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
