import { PrismaClient } from "../../generated/prisma/index.js";
import { GameInvite } from "../../domain/entities/GameInvite.js";
import { GameInviteRepository } from "../../application/ports/GameInviteRepository.js";

export class PrismaGameInviteRepository implements GameInviteRepository {
  constructor(private prisma: PrismaClient) {}

  async save(gameInvite: GameInvite): Promise<GameInvite> {
    const data = {
      inviterId: gameInvite.inviterId,
      inviteeId: gameInvite.inviteeId,
      tournamentId: gameInvite.tournamentId,
      token: gameInvite.token,
      status: gameInvite.status,
      expiresAt: gameInvite.expiresAt,
    };

    const savedGameInvite = gameInvite.id
      ? await this.prisma.gameInvite.update({
          where: { id: gameInvite.id },
          data,
        })
      : await this.prisma.gameInvite.create({ data });

    return new GameInvite({
      id: savedGameInvite.id,
      inviterId: savedGameInvite.inviterId,
      inviteeId: savedGameInvite.inviteeId,
      tournamentId: savedGameInvite.tournamentId,
      token: savedGameInvite.token,
      status: savedGameInvite.status as
        | "pending"
        | "accepted"
        | "declined"
        | "expired",
      expiresAt: savedGameInvite.expiresAt,
      createdAt: savedGameInvite.createdAt,
      updatedAt: savedGameInvite.updatedAt,
    });
  }

  async findById(id: string): Promise<GameInvite | null> {
    const gameInvite = await this.prisma.gameInvite.findUnique({
      where: { id },
    });

    if (!gameInvite) return null;

    return new GameInvite({
      id: gameInvite.id,
      inviterId: gameInvite.inviterId,
      inviteeId: gameInvite.inviteeId,
      tournamentId: gameInvite.tournamentId,
      token: gameInvite.token,
      status: gameInvite.status as
        | "pending"
        | "accepted"
        | "declined"
        | "expired",
      expiresAt: gameInvite.expiresAt,
      createdAt: gameInvite.createdAt,
      updatedAt: gameInvite.updatedAt,
    });
  }

  async findByInviteeId(inviteeId: number): Promise<GameInvite[]> {
    const gameInvites = await this.prisma.gameInvite.findMany({
      where: { inviteeId },
      orderBy: { createdAt: "desc" },
    });

    return gameInvites.map(
      (gameInvite) =>
        new GameInvite({
          id: gameInvite.id,
          inviterId: gameInvite.inviterId,
          inviteeId: gameInvite.inviteeId,
          tournamentId: gameInvite.tournamentId,
          token: gameInvite.token,
          status: gameInvite.status as
            | "pending"
            | "accepted"
            | "declined"
            | "expired",
          expiresAt: gameInvite.expiresAt,
          createdAt: gameInvite.createdAt,
          updatedAt: gameInvite.updatedAt,
        })
    );
  }

  async findByInviterId(inviterId: number): Promise<GameInvite[]> {
    const gameInvites = await this.prisma.gameInvite.findMany({
      where: { inviterId },
      orderBy: { createdAt: "desc" },
    });

    return gameInvites.map(
      (gameInvite) =>
        new GameInvite({
          id: gameInvite.id,
          inviterId: gameInvite.inviterId,
          inviteeId: gameInvite.inviteeId,
          tournamentId: gameInvite.tournamentId,
          token: gameInvite.token,
          status: gameInvite.status as
            | "pending"
            | "accepted"
            | "declined"
            | "expired",
          expiresAt: gameInvite.expiresAt,
          createdAt: gameInvite.createdAt,
          updatedAt: gameInvite.updatedAt,
        })
    );
  }

  async findPendingInvitesBetweenUsers(
    inviterId: number,
    inviteeId: number,
    tournamentId: number
  ): Promise<GameInvite[]> {
    const gameInvites = await this.prisma.gameInvite.findMany({
      where: {
        inviterId,
        inviteeId,
        tournamentId: tournamentId,
        status: "pending",
        expiresAt: {
          gt: new Date(),
        },
      },
    });

    return gameInvites.map(
      (gameInvite) =>
        new GameInvite({
          id: gameInvite.id,
          inviterId: gameInvite.inviterId,
          inviteeId: gameInvite.inviteeId,
          tournamentId: gameInvite.tournamentId,
          token: gameInvite.token,
          status: gameInvite.status as
            | "pending"
            | "accepted"
            | "declined"
            | "expired",
          expiresAt: gameInvite.expiresAt,
          createdAt: gameInvite.createdAt,
          updatedAt: gameInvite.updatedAt,
        })
    );
  }

  async expireOldInvites(): Promise<void> {
    await this.prisma.gameInvite.updateMany({
      where: {
        status: "pending",
        expiresAt: {
          lt: new Date(),
        },
      },
      data: {
        status: "expired",
      },
    });
  }

  async deleteExpiredInvites(): Promise<void> {
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

    await this.prisma.gameInvite.deleteMany({
      where: {
        status: "expired",
        updatedAt: {
          lt: oneWeekAgo,
        },
      },
    });
  }
  async findByToken(token: string): Promise<GameInvite | null> {
    const gameInvite = await this.prisma.gameInvite.findUnique({
      where: { token: token },
    });
    if (!gameInvite) return null;
    return new GameInvite({
      id: gameInvite.id,
      inviterId: gameInvite.inviterId,
      inviteeId: gameInvite.inviteeId,
      tournamentId: gameInvite.tournamentId,
      token: gameInvite.token,
      status: gameInvite.status as
        | "pending"
        | "accepted"
        | "declined"
        | "expired",
      expiresAt: gameInvite.expiresAt,
      createdAt: gameInvite.createdAt,
      updatedAt: gameInvite.updatedAt,
    });
  }

  // 指定したIDのGameInviteレコードのstatusを変更する
  async updateStatusById(id: string | undefined , status: string): Promise<boolean> {
    const updated = await this.prisma.gameInvite.update({
      where: { id },
      data: { status }
    });
    return !!updated;
  }
}
