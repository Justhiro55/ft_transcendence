import { Text, Card, Button, Container } from '@shared/components/index.js';
import { TournamentSidebarClassnames, TournamentSidebarText } from '../constants/TournamentSidebarConstants.js';

interface RegisterPlayerFormProps {
  onRegister: (alias: string) => void;
}

export function RegisterPlayerForm({ onRegister }: RegisterPlayerFormProps): HTMLElement {
  const aliasInput = document.createElement('input');
  aliasInput.type = 'text';
  aliasInput.placeholder = TournamentSidebarText.playerAlias;
  aliasInput.className = TournamentSidebarClassnames.aliasInput;

  const handleRegister = () => {
    const alias = aliasInput.value.trim();
    if (alias) {
      onRegister(alias);
      aliasInput.value = '';
    }
  };

  const registerButton = Button({
    text: TournamentSidebarText.registerPlayer,
    className: TournamentSidebarClassnames.registerButton,
    onClick: handleRegister
  });

  aliasInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      handleRegister();
    }
  });

  const inputGroup = Container({
    className: TournamentSidebarClassnames.inputGroup,
    children: [aliasInput, registerButton]
  });

  const section = Card({
    className: TournamentSidebarClassnames.registerSection,
    content: Container({
      children: [
        Text({
          as: 'h4',
          className: TournamentSidebarClassnames.registerTitle,
          children: TournamentSidebarText.registerNewPlayer
        }),
        inputGroup
      ]
    })
  });
  return section;
}
