import { Header } from '@shared/components/layout/Header.js';
import { Footer } from '@shared/components/layout/Footer.js';
import { Text } from '@shared/components/atoms/Text.js';
import { Button } from '@shared/components/atoms/Button.js';
import { Container } from '@shared/components/layout/Container.js';
import { Section } from '@shared/components/layout/Section.js';
import { TournamentList } from '../components/TournamentList.js';
import { CreateTournamentModal } from '../components/CreateTournamentModal.js';
import { DeleteTournamentModal } from '../components/DeleteTournamentModal.js';
import { tournamentStore } from '../store/TournamentStore.js';
import type { TournamentState } from '../types/index.js';
import {
  TournamentListPageText,
  TournamentListPageClassnames,
} from '../constants/TournamentListPage.constants.js';
import { BasePage } from '@app/pages/BasePage.js';

export class TournamentListPage extends BasePage {
  private header: Header;
  private footer: Footer;
  private tournamentList: TournamentList;
  private tournamentListContainer: HTMLElement;
  private unsubscribe: (() => void) | null = null;

  constructor() {
    super();
    this.header = new Header();
    this.footer = new Footer();
    this.tournamentList = new TournamentList();
    this.tournamentListContainer = Container({
      children: [],
    });
  }

  mount(target: HTMLElement): void {
    if (!this.element) {
      this.element = this.createPageElement();
    }
    target.appendChild(this.element);

    this.unsubscribe = tournamentStore.subscribe((state: TournamentState) =>
      this.update(state)
    );
    void tournamentStore.loadTournaments();
    this.setupEventListeners();
  }

  update(state: TournamentState): void {
    this.tournamentList.tournaments = state.tournaments;
    this.tournamentListContainer.innerHTML = '';
    const renderedList = this.tournamentList.render();
    this.tournamentListContainer.appendChild(renderedList);
  }

  unmount(): void {
    this.tournamentList.destroy();

    if (this.unsubscribe) {
      this.unsubscribe();
      this.unsubscribe = null;
    }

    tournamentStore.resetListState();
    this.element?.remove();
    this.element = null;
  }

  private createPageElement(): HTMLElement {
    const pageContainer = Container({
      className: TournamentListPageClassnames.pageContainer,
      children: [],
    });

    pageContainer.appendChild(this.header.render());

    const main = Section({
      className: TournamentListPageClassnames.main,
      children: [],
    });

    const headerSection = Container({
      className: TournamentListPageClassnames.headerSection,
      children: [],
    });

    const pageTitle = Text({
      as: 'h1',
      className: TournamentListPageClassnames.pageTitle,
      children: TournamentListPageText.pageTitle,
    });

    const addButton = Button({
      text: TournamentListPageText.createButton,
      className: TournamentListPageClassnames.createButton,
      onClick: () => this.showCreateTournamentModal(),
    });

    headerSection.appendChild(pageTitle);
    headerSection.appendChild(addButton);
    main.appendChild(headerSection);
    main.appendChild(this.renderTournamentListOrganism());
    pageContainer.appendChild(main);
    pageContainer.appendChild(this.footer.render());

    return pageContainer;
  }

  private setupEventListeners(): void {
    this.tournamentList.setContainer(this.tournamentListContainer);
    this.tournamentList.setDeleteHandler(
      (tournamentId: number, tournamentName: string) => {
        this.showDeleteTournamentModal(tournamentId, tournamentName);
      }
    );
    this.tournamentList.setupEventListeners();
  }

  private renderTournamentListOrganism(): HTMLElement {
    this.tournamentListContainer.innerHTML = '';
    const renderedList = this.tournamentList.render();
    this.tournamentListContainer.appendChild(renderedList);

    return this.tournamentListContainer;
  }

  private showCreateTournamentModal(): void {
    const modal: CreateTournamentModal = new CreateTournamentModal({
      onClose: () => {},
      onCreate: (name: string) => {
        void tournamentStore.createTournament(name);
      },
    });
    modal.render();
  }

  showDeleteTournamentModal(
    tournamentId: number,
    tournamentName: string
  ): void {
    const modal: DeleteTournamentModal = new DeleteTournamentModal({
      tournamentName,
      onClose: () => {},
      onConfirm: () => {
        void this.deleteTournament(tournamentId);
      },
    });
    modal.render();
  }

  private async deleteTournament(tournamentId: number): Promise<void> {
    await tournamentStore.deleteTournament(tournamentId);
  }
}
