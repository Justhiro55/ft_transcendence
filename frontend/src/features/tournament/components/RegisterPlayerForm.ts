import { Text, Card, Button, Container, Input } from '@shared/components/index.js';
import { TournamentSidebarClassnames, TournamentSidebarText } from '../constants/TournamentSidebar.constants.js';

interface RegisterPlayerFormProps {
  onRegister: (alias: string) => void;
}

export function RegisterPlayerForm({ onRegister }: RegisterPlayerFormProps): HTMLElement {
  const aliasInput = Input({
    type: 'text',
    placeholder: TournamentSidebarText.playerAlias,
    className: TournamentSidebarClassnames.aliasInput,
    autofocus: true
  });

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

  setTimeout(() => aliasInput.focus(), 0);

  return section;
}
