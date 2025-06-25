import { Text } from '@shared/components/atoms/Text.js';
import { Input } from '@shared/components/atoms/Input.js';
import { Button } from '@shared/components/atoms/Button.js';
import { Form } from '@shared/components/form/Form.js';
import { LoadingSpinner } from '@shared/components/feedback/LoadingSpinner.js';
import { FormGroup } from '@shared/components/form/FormGroup.js';
import { Section } from '@shared/components/layout/Section.js';
import { Container } from '@shared/components/layout/Container.js';
import { LinkSection } from '@shared/components/navigation/LinkSection.js';
import { CheckboxGroup } from '@shared/components/form/CheckboxGroup.js';
import { ActionCard } from '@shared/components/cards/ActionCard.js';
import { ToastContainer } from '@shared/components/feedback/ToastContainer.js';
import { Page } from '@shared/components/layout/Page.js';
import { FormValidator } from '@shared/utils/validation.js';
import { Router } from '@app/router.js';
import { UserStore } from '@features/user/store/UserStore.js';
import { NotificationStore } from '@shared/store/NotificationStore.js';
import { BasePage } from '@app/pages/BasePage.js';
import {
  RegisterPageText,
  RegisterPageClassnames,
  RegisterPageConfig
} from '../constants/RegisterPage.constants.js';
import { authStore } from '../store/AuthStore.js';
import type { AuthState } from '../types/index.js';

export class RegisterPage extends BasePage {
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
      className: RegisterPageClassnames.mainSection,
      children: [
        Container({
          className: '',
          children: [this.renderRegisterContainer()]
        })
      ]
    });

    return Page({
      className: RegisterPageClassnames.pageContainer,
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
    this.update(authStore.getState());
  }

  private renderRegisterContainer(): HTMLElement {
    const formContent = Section({
      className: RegisterPageClassnames.formContent,
      children: [
        this.renderTitleSection(),
        this.renderRegisterForm(),
        this.renderLinkSection()
      ]
    });

    return ActionCard({
      title: '',
      description: '',
      className: RegisterPageClassnames.registerContainer,
      children: [formContent]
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
      onSubmit: e => {
        void this.handleSubmit(e);
      },
      children: [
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

    const validationErrors = this.validateForm({
      email,
      password,
      confirmPassword,
      termsAccepted
    });

    if (validationErrors.length > 0) {
      validationErrors.forEach(error => {
        this.notificationStore.error(error);
      });
      return;
    }

    await authStore.register(email, password);
  }

  private validateForm(data: {
    email: string;
    password: string;
    confirmPassword: string;
    termsAccepted: boolean;
  }): string[] {
    const errors: string[] = [];

    const emailValidation = FormValidator.validateEmail(data.email);
    if (!emailValidation.isValid) {
      errors.push(emailValidation.message!);
    }

    const passwordValidation = FormValidator.validatePassword(
      data.password,
      RegisterPageConfig.minPasswordLength
    );
    if (!passwordValidation.isValid) {
      errors.push(passwordValidation.message!);
    }

    const passwordMatchValidation = FormValidator.validatePasswordMatch(
      data.password,
      data.confirmPassword
    );
    if (!passwordMatchValidation.isValid) {
      errors.push(passwordMatchValidation.message!);
    }

    const termsValidation = FormValidator.validateTermsAcceptance(data.termsAccepted);
    if (!termsValidation.isValid) {
      errors.push(termsValidation.message!);
    }

    return errors;
  }

  update(state: AuthState): void {
    const submitButton = this.element?.querySelector('button[type="submit"]') as HTMLButtonElement;
    const loadingSpinner = this.element?.querySelector(
      `#${RegisterPageConfig.loadingSpinnerId}`
    ) as HTMLElement;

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
        this.router.navigate(RegisterPageConfig.loginRoute);
      }, RegisterPageConfig.redirectDelay);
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
