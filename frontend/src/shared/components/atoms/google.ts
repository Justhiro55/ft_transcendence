export interface GoogleSiginButtonProps {
  // for use initalize func;
  client_id: string;
  callback: (response: any) => void

  // for use renderButton func;
  scope: string;
  type: 'standard' | 'icon';
}

declare global {
  interface Window {
    google: {
      accounts: {
        id: {
          initialize: (IdConfiguration: {
            client_id: string;
            use_fedcm_for_button?: boolean;
            callback: (responce: any) => void;
          }) => void;
          renderButton: (pairent: HTMLElement, GsiButtonConfiguration: {}) => void;
        }
      }
    }
  }
}

export function GoogleSignInButton(props: GoogleSiginButtonProps) {
  const div = document.createElement('div');
  
  // If no client_id is provided, return empty div
  if (!props.client_id) {
    console.warn('Google Sign-In: No client_id provided');
    return div;
  }
  
  function renderGoogleSigninButton() {
    try {
      window.google.accounts.id.initialize({
        client_id: props.client_id,
        callback: props.callback,
        use_fedcm_for_button: true,
      });
    } catch (e) {
      console.log(e);
      window.google.accounts.id.initialize({
        client_id: props.client_id,
        callback: props.callback,
        use_fedcm_for_button: false,
      });
    }
    window.google.accounts.id.renderButton(div, {
      'scope': props.scope,
      'type': props.type,
    });
  }

  if (document.readyState === 'complete') {
    renderGoogleSigninButton();
  } else {
    window.addEventListener('load', renderGoogleSigninButton)
    if (document.readyState === 'complete') {
      renderGoogleSigninButton();
    } 
  }
  return div;
}