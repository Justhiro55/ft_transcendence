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
  
  // Function to initialize Google Sign-In
  const initializeGoogleSignIn = () => {
    if (window.google && window.google.accounts) {
      try {
        window.google.accounts.id.initialize({
          client_id: props.client_id,
          callback: props.callback,
          use_fedcm_for_button: true,
        });
        window.google.accounts.id.renderButton(div, {
          'scope': props.scope,
          'type': props.type,
        });
      } catch (error) {
        console.error('Error initializing Google Sign-In:', error);
      }
    } else {
      // If Google script is not loaded yet, try again after a short delay
      setTimeout(initializeGoogleSignIn, 100);
    }
  };
  
  // Start initialization
  initializeGoogleSignIn();
  
  return div;
}