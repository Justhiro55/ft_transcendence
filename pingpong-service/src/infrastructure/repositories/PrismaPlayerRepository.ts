import { PlayerRepository } from '../../application/ports/PlayerRepository.js';
import { Player, PlayerProps } from '../../domain/entities/Player.js';
import { Alias } from '../../domain/value-objects/Alias.js';
import { PrismaClient } from '../../generated/prisma/index.js';

export class PrismaPlayerRepository implements PlayerRepository {
  constructor(private prisma: PrismaClient) {}

  async findById(id: number): Promise<Player | null> {
    const player = await this.prisma.player.findUnique({
      where: { id }
    });

    if (!player) {
      return null;
    }

    const props: PlayerProps = {
      id: player.id,
      alias: new Alias(player.alias),
      tournamentId: player.tournamentId,
      userId: player.userId || undefined,
      createdAt: player.createdAt,
      updatedAt: player.updatedAt
    };

    return new Player(props);
  }

  async findByAliasAndTournament(alias: Alias, tournamentId: number): Promise<Player | null> {
    const player = await this.prisma.player.findFirst({
      where: {
        alias: alias.getValue(),
        tournamentId: tournamentId
      }
    });

    if (!player) {
      return null;
    }

    const props: PlayerProps = {
      id: player.id,
      alias: new Alias(player.alias),
      tournamentId: player.tournamentId,
      userId: player.userId || undefined,
      createdAt: player.createdAt,
      updatedAt: player.updatedAt
    };

    return new Player(props);
  }

  async findByTournamentId(tournamentId: number): Promise<Player[]> {
    const players = await this.prisma.player.findMany({
      where: { tournamentId }
    });

    return players.map(player => {
      const props: PlayerProps = {
        id: player.id,
        alias: new Alias(player.alias),
        tournamentId: player.tournamentId,
        userId: player.userId || undefined,
        createdAt: player.createdAt,
        updatedAt: player.updatedAt
      };

      return new Player(props);
    });
  }

  async findByUserId(userId: number): Promise<Player[]> {
    const players = await this.prisma.player.findMany({
      where: { userId }
    });

    return players.map(player => {
      const props: PlayerProps = {
        id: player.id,
        alias: new Alias(player.alias),
        tournamentId: player.tournamentId,
        userId: player.userId || undefined,
        createdAt: player.createdAt,
        updatedAt: player.updatedAt
      };

      return new Player(props);
    });
  }

  async findAll(): Promise<Player[]> {
    const players = await this.prisma.player.findMany();

    return players.map(player => {
      const props: PlayerProps = {
        id: player.id,
        alias: new Alias(player.alias),
        tournamentId: player.tournamentId,
        userId: player.userId || undefined,
        createdAt: player.createdAt,
        updatedAt: player.updatedAt
      };

      return new Player(props);
    });
  }

  async isAliasAvailableInTournament(alias: string, tournamentId: number): Promise<boolean> {
    const existingPlayer = await this.prisma.player.findFirst({
      where: {
        alias,
        tournamentId
      }
    });

    return !existingPlayer;
  }

  async save(player: Player): Promise<void> {
    if (player.id) {
      await this.prisma.player.update({
        where: { id: player.id },
        data: {
          alias: player.alias.getValue(),
          tournamentId: player.tournamentId,
          userId: player.userId
        }
      });
    } else {
      const result = await this.prisma.player.create({
        data: {
          alias: player.alias.getValue(),
          tournamentId: player.tournamentId,
          userId: player.userId
        }
      });

      (player as any).props.id = result.id;
    }
  }

  async delete(id: number): Promise<void> {
    await this.prisma.player.delete({
      where: { id }
    });
  }
}
