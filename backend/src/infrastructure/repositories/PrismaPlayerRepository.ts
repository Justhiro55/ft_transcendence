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
      passwordHash: player.passwordHash || undefined,
      isTwoFactorEnabled: player.isTwoFactorEnabled,
      twoFactorSecret: player.twoFactorSecret || undefined
    };

    return new Player(props);
  }

  async findByAlias(alias: Alias): Promise<Player | null> {
    const player = await this.prisma.player.findUnique({
      where: { alias: alias.getValue() }
    });

    if (!player) {
      return null;
    }

    const props: PlayerProps = {
      id: player.id,
      alias: new Alias(player.alias),
      passwordHash: player.passwordHash || undefined,
      isTwoFactorEnabled: player.isTwoFactorEnabled,
      twoFactorSecret: player.twoFactorSecret || undefined
    };

    return new Player(props);
  }

  async findAll(): Promise<Player[]> {
    const players = await this.prisma.player.findMany();

    return players.map(player => {
      const props: PlayerProps = {
        id: player.id,
        alias: new Alias(player.alias),
        passwordHash: player.passwordHash || undefined,
        isTwoFactorEnabled: player.isTwoFactorEnabled,
        twoFactorSecret: player.twoFactorSecret || undefined
      };

      return new Player(props);
    });
  }

  async save(player: Player): Promise<void> {
    if (player.id) {
      await this.prisma.player.update({
        where: { id: player.id },
        data: {
          alias: player.alias.getValue(),
          passwordHash: player.passwordHash,
          isTwoFactorEnabled: player.isTwoFactorEnabled,
          twoFactorSecret: player.twoFactorSecret
        }
      });
    } else {
      const result = await this.prisma.player.create({
        data: {
          alias: player.alias.getValue(),
          passwordHash: player.passwordHash,
          isTwoFactorEnabled: player.isTwoFactorEnabled,
          twoFactorSecret: player.twoFactorSecret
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
