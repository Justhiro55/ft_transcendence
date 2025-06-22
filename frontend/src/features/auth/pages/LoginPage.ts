import {
  Header,
  Footer,
  Text,
  Input,
  Button,
  Form,
  LoadingSpinner,
  FormGroup,
  ErrorMessage,
  Section,
  Container,
  LinkSection
} from '@shared/components/index.js';
import { UserStore } from '@features/user/store/UserStore.js';
import { api } from '@shared/utils/api.js';
import { Router } from '@app/router.js';
import {
  LoginPageText,
  LoginPageClassnames,
  LoginPageConfig
} from '../constants/LoginPageConstants.js';

export class LoginPage {
  private element: HTMLElement;
  private header: Header;
  private footer: Footer;
  private api: typeof api;
  private router: Router;

  constructor() {
    this.element = document.createElement('div');
    this.element.className = LoginPageClassnames.pageContainer;
    this.header = new Header();
    this.footer = new Footer();
    this.api = api;
    this.router = Router.getInstance();
  }

  render(): HTMLElement {
    if (UserStore.isAuthenticated()) {
      this.router.navigate('/');
      return this.element;
    }
    this.element.innerHTML = '';
    this.element.appendChild(this.header.render());
    const main = Section({
      className: LoginPageClassnames.mainSection,
      children: [
        Container({
          className: '',
          children: [this.renderLoginContainer()]
        })
      ]
    });
    this.element.appendChild(main);
    this.element.appendChild(this.footer.render());
    return this.element;
  }

  private renderLoginContainer(): HTMLElement {
    return Section({
      className: LoginPageClassnames.loginContainer,
      children: [
        this.renderTitleSection(),
        this.renderLoginForm(),
        this.renderLinkSection()
      ]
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
    const errorMessage = ErrorMessage({ id: LoginPageConfig.errorMessageId });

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
        errorMessage,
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
    const submitButton = form.querySelector('button[type="submit"]') as HTMLButtonElement;
    const loadingSpinner = document.getElementById(LoginPageConfig.loadingSpinnerId) as HTMLElement;
    const errorMessage = document.getElementById(LoginPageConfig.errorMessageId) as HTMLElement;

    if (!email || !password) {
      this.showError(LoginPageText.requiredFieldsError);
      return;
    }

    submitButton.style.display = 'none';
    loadingSpinner.classList.remove('hidden');
    errorMessage.classList.add('hidden');

    try {
      const loginResult = await this.api.login(email, password);
      if (loginResult) {
        const successMessage = document.createElement('div');
        successMessage.className = LoginPageClassnames.successMessage;
        successMessage.textContent = LoginPageText.successMessage;
        form.insertBefore(successMessage, form.firstChild);
        setTimeout(() => {
          this.router.navigate('/');
        }, LoginPageConfig.redirectDelay);
      } else {
        this.showError(LoginPageText.loginFailedError);
      }
    } catch (error) {
      console.error('Login error:', error);
      this.showError(LoginPageText.networkError);
    } finally {
      submitButton.style.display = 'block';
      loadingSpinner.classList.add('hidden');
    }
  }

  private showError(message: string): void {
    const errorMessage = document.getElementById(LoginPageConfig.errorMessageId) as HTMLElement;
    errorMessage.textContent = `❌ ${message}`;
    errorMessage.classList.remove('hidden');
    if (!message.includes('Network error') && !message.includes('required')) {
      setTimeout(() => {
        errorMessage.classList.add('hidden');
      }, LoginPageConfig.errorHideDelay);
    }
  }

  destroy(): void {}
}
