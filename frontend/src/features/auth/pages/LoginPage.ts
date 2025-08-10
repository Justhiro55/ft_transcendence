import { Text } from '@shared/components/atoms/Text.js';
import { Input } from '@shared/components/atoms/Input.js';
import { Button } from '@shared/components/atoms/Button.js';
import { Form } from '@shared/components/form/Form.js';
import { LoadingSpinner } from '@shared/components/feedback/LoadingSpinner.js';
import { FormGroup } from '@shared/components/form/FormGroup.js';
import { Section } from '@shared/components/layout/Section.js';
import { Container } from '@shared/components/layout/Container.js';
import { LinkSection } from '@shared/components/navigation/LinkSection.js';
import { ActionCard } from '@shared/components/cards/ActionCard.js';
import { ToastContainer } from '@shared/components/feedback/ToastContainer.js';
import { Page } from '@shared/components/layout/Page.js';
import { UserStore } from '@features/user/store/UserStore.js';
import { FormValidator } from '@shared/utils/validation.js';
import { Router } from '@app/router.js';
import { NotificationStore } from '@shared/store/NotificationStore.js';
import { BasePage } from '@app/pages/BasePage.js';
import {
  LoginPageText,
  LoginPageClassnames,
  LoginPageConfig
} from '../constants/LoginPage.constants.js';
import { authStore } from '../store/AuthStore.js';
import type { AuthState } from '../types/index.js';

export class LoginPage extends BasePage {
  private toastContainer: ToastContainer;
  private notificationStore: NotificationStore;
  private router: Router;
  private unsubscribe: (() => void) | null = null;

  constructor() {
    super();
    this.toastContainer = new ToastContainer();
    this.notificationStore = NotificationStore.getInstance();
    this.router = Router.getInstance();
    this.element = this.createPageElement();
  }

  private createPageElement(): HTMLElement {
    const main = Section({
      className: LoginPageClassnames.mainSection,
      children: [
        Container({
          className: '',
          children: [this.renderLoginContainer()]
        })
      ]
    });

    return Page({
      className: LoginPageClassnames.pageContainer,
      children: [main],
      onDestroy: () => this.unmount()
    });
  }

  mount(target: HTMLElement): void {
    if (UserStore.isAuthenticated()) {
      this.router.navigate('/');
      return;
    }

    if (!this.element) {
      this.element = this.createPageElement();
    }
    target.appendChild(this.element);

    this.toastContainer.mount();
    this.unsubscribe = authStore.subscribe(state => this.update(state));
    this.update(authStore.getState()); // Initial render based on current state
  }

  private renderLoginContainer(): HTMLElement {
    const formContent = Section({
      className: LoginPageClassnames.formContent,
      children: [
        this.renderTitleSection(),
        this.renderLoginForm(),
        this.renderLinkSection()
      ]
    });

    return ActionCard({
      title: '',
      description: '',
      className: LoginPageClassnames.loginContainer,
      children: [formContent]
    });
  }

  private renderTitleSection(): HTMLElement {
    const title = Text({
      as: 'h1',
      className: LoginPageClassnames.title,
      children: LoginPageText.title
    });
    return title;
  }

  private renderLoginForm(): HTMLElement {
    const emailLabel = Text({
      as: 'label',
      className: LoginPageClassnames.emailLabel,
      children: LoginPageText.emailLabel
    });
    const emailInput = Input({
      type: 'email',
      name: LoginPageConfig.formInputs.email,
      required: true,
      placeholder: LoginPageText.emailPlaceholder,
      className: LoginPageClassnames.emailInput
    });
    const emailGroup = FormGroup({ label: emailLabel, input: emailInput });

    const passwordLabel = Text({
      as: 'label',
      className: LoginPageClassnames.passwordLabel,
      children: LoginPageText.passwordLabel
    });
    const passwordInput = Input({
      type: 'password',
      name: LoginPageConfig.formInputs.password,
      required: true,
      placeholder: LoginPageText.passwordPlaceholder,
      className: LoginPageClassnames.passwordInput
    });
    const passwordGroup = FormGroup({ label: passwordLabel, input: passwordInput });

    const submitButton = Button({
      text: LoginPageText.signInButton,
      type: 'submit',
      className: LoginPageClassnames.submitButton
    });

    const loadingSpinner = LoadingSpinner({
      id: LoginPageConfig.loadingSpinnerId,
      text: LoginPageText.signingInStatus,
      className: LoginPageClassnames.loadingSpinner,
      textClassName: LoginPageClassnames.loadingText
    });

    const form = Form({
      className: LoginPageClassnames.form,
      onSubmit: e => {
        void this.handleLogin(e);
      },
      children: [
        emailGroup,
        passwordGroup,
        submitButton,
        loadingSpinner
      ]
    });

    return form;
  }

  private renderLinkSection(): HTMLElement {
    return LinkSection({
      text: LoginPageText.newToText,
      linkText: LoginPageText.createAccountLink,
      linkHref: '/auth/register',
      className: LoginPageClassnames.linkSection,
      textClassName: LoginPageClassnames.linkText,
      linkClassName: LoginPageClassnames.registerLink
    });
  }

  private async handleLogin(event: Event): Promise<void> {
    event.preventDefault();
    const form = event.target as HTMLFormElement;
    const formData = new FormData(form);
    const email = formData.get(LoginPageConfig.formInputs.email) as string;
    const password = formData.get(LoginPageConfig.formInputs.password) as string;

    const validationErrors = this.validateForm({ email, password });

    if (validationErrors.length > 0) {
      validationErrors.forEach(error => {
        this.notificationStore.error(error);
      });
      return;
    }

    await authStore.loginWithPassword(email, password);
  }

  private validateForm(data: { email: string; password: string }): string[] {
    const errors: string[] = [];

    const emailValidation = FormValidator.validateEmail(data.email);
    if (!emailValidation.isValid) {
      errors.push(emailValidation.message!);
    }

    const passwordValidation = FormValidator.validateRequired(data.password, 'Password');
    if (!passwordValidation.isValid) {
      errors.push(passwordValidation.message!);
    }

    return errors;
  }

  update(state: AuthState): void {
    const submitButton = this.element?.querySelector('button[type="submit"]') as HTMLButtonElement;
    const loadingSpinner = this.element?.querySelector(`#${LoginPageConfig.loadingSpinnerId}`);

    if (submitButton && loadingSpinner) {
      if (state.isLoading) {
        submitButton.style.display = 'none';
        loadingSpinner.classList.remove('hidden');
      } else {
        submitButton.style.display = 'block';
        loadingSpinner.classList.add('hidden');
      }
    }

    if (state.success) {
      setTimeout(() => {
        this.router.navigate('/');
      }, LoginPageConfig.redirectDelay);
    }
  }

  unmount(): void {
    this.toastContainer.destroy();
    if (this.unsubscribe) {
      this.unsubscribe();
    }
    authStore.resetState();
    this.element?.remove();
    this.element = null;
  }
}

