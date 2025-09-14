import { twoFAModalConstants } from "../constants/2faModal.constants";
import { Modal } from "@shared/components";
import { Button } from "@shared/components";

export class twoFAModal {
  private base: HTMLElement;
  constructor() {
    this.base = document.createElement('div');
    this.base.className = twoFAModalConstants.base.className; 
  }

  close(): void {
    console.log('close called');
    while (this.base.firstChild) {
      this.base.removeChild(this.base.firstChild);
    }
    document.body.removeChild(this.base);
  }

  private async renderPrompt(): Promise<string> {
    const confirmButton = Button({
      text: twoFAModalConstants.prompt.text.confirm,
      className: twoFAModalConstants.prompt.cssClasses.confirm_button,
    });
    const cancelButton =  Button({
      text: twoFAModalConstants.prompt.text.cancel,
      className: twoFAModalConstants.prompt.cssClasses.cancel_button,
    });
    const buttonContainer = document.createElement('div');
    buttonContainer.className = twoFAModalConstants.prompt.cssClasses.button_container;
    buttonContainer.appendChild(cancelButton);
    buttonContainer.appendChild(confirmButton);

    const input = document.createElement('input');
    input.className = twoFAModalConstants.prompt.cssClasses.input;
    input.onkeydown = (event) => {
      if (event.key === 'Enter') {
        if (confirmButton.onclick)
        confirmButton.click();
      }
    }
    
    const modal = Modal({
      title: twoFAModalConstants.prompt.text.title,
      className: twoFAModalConstants.prompt.cssClasses.title,
      children: [input, buttonContainer],
    })
    
    const promise = new Promise<string>((resolve, reject) => {
      confirmButton.onclick = () => {
        const totpCode = input.value;
        this.close();
        resolve(totpCode);
      }

      cancelButton.onclick = () => {
        this.close()
        reject();
      }
    });
    this.base.appendChild(modal);
    return promise;
  }

  async TOTPPrompt(): Promise<string> {
    document.body.appendChild(this.base);

    return new Promise<string>((resolve, reject) => {
      this.renderPrompt().then((totpCode: string) => {
        console.log("resolve: ", totpCode);
        resolve(totpCode);
      }).catch(() => {
        console.log('reject');
        reject();
      })
    });
  }
}