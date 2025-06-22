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
  LinkSection,
  CheckboxGroup
} from '@shared/components/index.js';
import { api } from '@shared/utils/api.js';
import { Router } from '@app/router.js';
import { UserStore } from '@features/user/store/UserStore.js';
import {
  RegisterPageText,
  RegisterPageClassnames,
  RegisterPageConfig
} from '../constants/RegisterPageConstants.js';

export class RegisterPage {
  private element: HTMLElement;
  private header: Header;
  private footer: Footer;
  private api: typeof api;
  private router: Router;

  constructor() {
    this.element = document.createElement('div');
    this.element.className = RegisterPageClassnames.pageContainer;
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
      className: RegisterPageClassnames.mainSection,
      children: [
        Container({
          className: '',
          children: [this.renderRegisterContainer()]
        })
      ]
    });
    this.element.appendChild(main);
    this.element.appendChild(this.footer.render());
    return this.element;
  }

  private renderRegisterContainer(): HTMLElement {
    return Section({
      className: RegisterPageClassnames.registerContainer,
      children: [
        this.renderTitleSection(),
        this.renderRegisterForm(),
        this.renderLinkSection()
      ]
    });
  }

  private renderTitleSection(): HTMLElement {
    const title = Text({
      as: 'h1',
      className: RegisterPageClassnames.title,
      children: RegisterPageText.title
    });
    return title;
  }

  private renderRegisterForm(): HTMLElement {
    const errorDiv = ErrorMessage({ id: RegisterPageConfig.errorMessageId });

    const emailLabel = Text({
      as: 'label',
      className: RegisterPageClassnames.emailLabel,
      children: RegisterPageText.emailLabel
    });
    const emailInput = Input({
      type: 'email',
      name: RegisterPageConfig.formInputs.email,
      required: true,
      placeholder: RegisterPageText.emailPlaceholder,
      className: RegisterPageClassnames.emailInput
    });
    const emailGroup = FormGroup({ label: emailLabel, input: emailInput });

    const passwordLabel = Text({
      as: 'label',
      className: RegisterPageClassnames.passwordLabel,
      children: RegisterPageText.passwordLabel
    });
    const passwordInput = Input({
      type: 'password',
      name: RegisterPageConfig.formInputs.password,
      required: true,
      placeholder: RegisterPageText.passwordPlaceholder,
      className: RegisterPageClassnames.passwordInput
    });
    const passwordGroup = FormGroup({ label: passwordLabel, input: passwordInput });

    const confirmPasswordLabel = Text({
      as: 'label',
      className: RegisterPageClassnames.confirmPasswordLabel,
      children: RegisterPageText.confirmPasswordLabel
    });
    const confirmPasswordInput = Input({
      type: 'password',
      name: RegisterPageConfig.formInputs.confirmPassword,
      required: true,
      placeholder: RegisterPageText.confirmPasswordPlaceholder,
      className: RegisterPageClassnames.confirmPasswordInput
    });
    const confirmPasswordGroup = FormGroup({ label: confirmPasswordLabel, input: confirmPasswordInput });

    const termsGroup = CheckboxGroup({
      name: RegisterPageConfig.formInputs.terms,
      labelText: RegisterPageText.termsLabel,
      required: true,
      className: RegisterPageClassnames.termsGroup,
      checkboxClassName: RegisterPageClassnames.termsCheckbox,
      labelClassName: RegisterPageClassnames.termsLabel
    });

    const submitButton = Button({
      text: RegisterPageText.submitButton,
      type: 'submit',
      className: RegisterPageClassnames.submitButton
    });

    const loadingSpinner = LoadingSpinner({
      id: RegisterPageConfig.loadingSpinnerId,
      text: RegisterPageText.loadingText,
      className: RegisterPageClassnames.loadingSpinner,
      textClassName: RegisterPageClassnames.loadingText
    });

    const form = Form({
      className: RegisterPageClassnames.form,
      onSubmit: e => { void this.handleSubmit(e); },
      children: [
        errorDiv,
        emailGroup,
        passwordGroup,
        confirmPasswordGroup,
        termsGroup,
        submitButton,
        loadingSpinner
      ]
    });

    return form;
  }

  private renderLinkSection(): HTMLElement {
    return LinkSection({
      text: RegisterPageText.alreadyHaveAccount,
      linkText: RegisterPageText.signInLink,
      linkHref: RegisterPageConfig.loginRoute,
      className: RegisterPageClassnames.linkSection,
      textClassName: RegisterPageClassnames.linkText,
      linkClassName: RegisterPageClassnames.loginLink
    });
  }

  private async handleSubmit(event: Event): Promise<void> {
    event.preventDefault();
    const form = event.target as HTMLFormElement;
    const formData = new FormData(form);
    const email = formData.get(RegisterPageConfig.formInputs.email) as string;
    const password = formData.get(RegisterPageConfig.formInputs.password) as string;
    const confirmPassword = formData.get(RegisterPageConfig.formInputs.confirmPassword) as string;
    const termsAccepted = formData.get(RegisterPageConfig.formInputs.terms) === 'on';

    if (!email || !password || !confirmPassword) {
      this.showError(RegisterPageText.allFieldsRequired);
      return;
    }

    if (!termsAccepted) {
      this.showError(RegisterPageText.termsRequired);
      return;
    }

    if (password !== confirmPassword) {
      this.showError(RegisterPageText.passwordsMismatch);
      return;
    }

    if (password.length < RegisterPageConfig.minPasswordLength) {
      this.showError(RegisterPageText.passwordTooShort);
      return;
    }

    const submitButton = form.querySelector('button[type="submit"]') as HTMLButtonElement;
    const loadingSpinner = document.getElementById(RegisterPageConfig.loadingSpinnerId) as HTMLElement;
    submitButton.style.display = 'none';
    loadingSpinner.classList.remove('hidden');

    try {
      await this.api.register(email, password);
      const successMessage = document.createElement('div');
      successMessage.className = RegisterPageClassnames.successMessage;
      successMessage.textContent = RegisterPageText.successMessage;
      form.insertBefore(successMessage, form.firstChild);

      setTimeout(() => {
        this.router.navigate(RegisterPageConfig.loginRoute);
      }, RegisterPageConfig.redirectDelay);
    } catch {
      this.showError(RegisterPageText.registrationFailed);
    } finally {
      const submitButton = form.querySelector('button[type="submit"]') as HTMLButtonElement;
      const loadingSpinner = document.getElementById(RegisterPageConfig.loadingSpinnerId) as HTMLElement;
      submitButton.style.display = 'block';
      loadingSpinner.classList.add('hidden');
    }
  }

  private showError(message: string): void {
    const errorDiv = document.getElementById(RegisterPageConfig.errorMessageId) as HTMLElement;
    errorDiv.textContent = message;
    errorDiv.classList.remove('hidden');
    setTimeout(() => {
      errorDiv.classList.add('hidden');
    }, RegisterPageConfig.errorHideDelay);
  }

  destroy(): void {}
}
