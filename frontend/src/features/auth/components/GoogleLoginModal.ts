import { ConnectGoogleModalConstants } from '../constants/GoogleLogin.constants'

export class ConnectGoogleAccountModel {
  private base: HTMLElement;
  constructor() {
    this.base = document.createElement('div');
    this.base.className = ConnectGoogleModalConstants.base.className;
  }

  close(): void {
    while (this.base.firstChild) {
      this.base.removeChild(this.base.firstChild);
    }
    if (this.base.parentNode) {
      document.body.removeChild(this.base);
    }
  }

  private async renderConfirm(): Promise<string> {
    const property = ConnectGoogleModalConstants.confirm;
    const confirm = document.createElement('div');
    confirm.className = property.cssClasses.overlay;

    const title = document.createElement('h3');
    title.className = property.cssClasses.title;
    title.textContent = property.text.title;

    const buttonContainer = document.createElement('div');
    buttonContainer.className = property.cssClasses.button_container;

    const cancelButton = document.createElement('button');
    cancelButton.className = property.cssClasses.cancel_button;
    cancelButton.textContent = property.text.cancel;

    const confirmButton = document.createElement('button');
    confirmButton.className = property.cssClasses.confirm_button;
    confirmButton.textContent = property.text.confirm;

    const promise = new Promise<string>((resolve, reject) => {
      confirmButton.onclick = () => {
        this.close();
        resolve('ok');
      }

      cancelButton.onclick = () => {
        this.close();
        reject();
      }
    })

    buttonContainer.appendChild(cancelButton);
    buttonContainer.appendChild(confirmButton);
    confirm.appendChild(title);
    confirm.appendChild(buttonContainer);
    this.base.appendChild(confirm);
    document.body.appendChild(this.base);
    return promise;
  }

  private async renderPrompt(): Promise<string> {
    const property = ConnectGoogleModalConstants.prompt;
    const prompt = document.createElement('div');
    prompt.className = property.cssClasses.overlay;

    const title = document.createElement('h3');
    title.className = property.cssClasses.title;
    title.textContent = property.text.title;

    const buttonContainer = document.createElement('div');
    buttonContainer.className = property.cssClasses.button_container;

    const input = document.createElement('input');
    input.className = property.cssClasses.input;
    input.type = 'password';
    
    const cancelButton = document.createElement('button');
    cancelButton.className = property.cssClasses.cancel_button;
    cancelButton.textContent = property.text.cancel;

    const confirmButton = document.createElement('button');
    confirmButton.className = property.cssClasses.confirm_button;
    confirmButton.textContent = property.text.confirm;
    
    const promise = new Promise<string>((resolve, reject) => {
      confirmButton.onclick = () => {
        const password = input.value;
        this.close();
        resolve(password);
      }

      cancelButton.onclick = () => {
        this.close();
        reject();
      }
    })

    input.onkeydown = (event) => {
      if (event.key === 'Enter') {
        confirmButton.click();        
      }
    }


    buttonContainer.appendChild(cancelButton);
    buttonContainer.appendChild(confirmButton);
    prompt.appendChild(title);
    prompt.appendChild(input);
    prompt.appendChild(buttonContainer);
    this.base.appendChild(prompt);
    document.body.appendChild(this.base);
    return promise;
  }

  
  async ConfirmToConnect(): Promise<string> {
    return new Promise<string>((resolve, reject) => {
      this.renderConfirm().then(() => {
        this.renderPrompt().then((email: string) => {
          resolve(email);
        }).catch(() => {
          reject(undefined);
        });
      }).catch(() => {
        reject(undefined);
      })
    });
  }
}
