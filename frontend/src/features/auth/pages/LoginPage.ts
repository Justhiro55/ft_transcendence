import {
  Text,
  Input,
  Button,
  Form,
  LoadingSpinner,
  FormGroup,
  Section,
  Container,
  LinkSection,
  ActionCard,
  ToastContainer
} from '@shared/components/index.js';
import { Page } from '@shared/components/layout/Page.js';
import { UserStore } from '@features/user/store/UserStore.js';
import { api } from '@shared/utils/api.js';
import { FormValidator } from '@shared/utils/validation.js';
import { Router } from '@app/router.js';
import { NotificationStore } from '@shared/store/NotificationStore.js';
import {
  LoginPageText,
  LoginPageClassnames,
  LoginPageConfig
} from '../constants/LoginPageConstants.js';

export class LoginPage {
  private element: HTMLElement;
  private toastContainer: ToastContainer;
  private notificationStore: NotificationStore;
  private api: typeof api;
  private router: Router;

  constructor() {
    this.toastContainer = new ToastContainer();
    this.notificationStore = NotificationStore.getInstance();
    this.api = api;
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
      onDestroy: () => this.destroy()
    });
  }

  render(): HTMLElement {
    if (UserStore.isAuthenticated()) {
      this.router.navigate('/');
      return this.element;
    }

    this.toastContainer.mount();
    return this.element;
  }

  private renderLoginContainer(): HTMLElement {
    const formContent = Section({
      className: 'space-y-6',
      children: [
        this.renderTitleSection(),
        this.renderLoginForm(),
        this.renderLinkSection()
      ]
    });

    return ActionCard({
      title: '',
      description: '',
      className: `${LoginPageClassnames.loginContainer} max-w-md mx-auto`,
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
      onSubmit: e => { void this.handleLogin(e); },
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

    this.setLoadingState(true);

    try {
      const loginResult = await this.api.login(email, password);
      if (loginResult) {
        this.notificationStore.success(LoginPageText.successMessage);
        setTimeout(() => {
          this.router.navigate('/');
        }, LoginPageConfig.redirectDelay);
      } else {
        this.notificationStore.error(LoginPageText.loginFailedError);
      }
    } catch (error) {
      console.error('Login error:', error);
      this.notificationStore.error(LoginPageText.networkError);
    } finally {
      this.setLoadingState(false);
    }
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

  private setLoadingState(isLoading: boolean): void {
    const submitButton = this.element.querySelector('button[type="submit"]') as HTMLButtonElement;
    const loadingSpinner = document.getElementById(LoginPageConfig.loadingSpinnerId) as HTMLElement;

    if (isLoading) {
      submitButton.style.display = 'none';
      loadingSpinner.classList.remove('hidden');
    } else {
      submitButton.style.display = 'block';
      loadingSpinner.classList.add('hidden');
    }
  }

  destroy(): void {
    this.toastContainer.destroy();
  }
}

