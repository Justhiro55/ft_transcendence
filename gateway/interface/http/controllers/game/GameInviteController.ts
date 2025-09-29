// ゲーム招待詳細API: repository分割・非同期集約
import { FastifyRequest, FastifyReply } from "fastify";
import { GameInviteRepository } from "../../../../infrastructure/repositories/GameInviteRepository";
import { UserRepository } from "../../../../infrastructure/repositories/UserRepository";
import { TournamentRepository } from "../../../../infrastructure/repositories/TournamentRepository";

export class GameInviteController {
  constructor(
    private gameInviteRepo = new GameInviteRepository(),
    private userRepo = new UserRepository(),
    private tournamentRepo = new TournamentRepository()
  ) {}

  // GET /api/invite/:token
  async getInviteDetail(request: FastifyRequest, reply: FastifyReply) {
    try {
      const jwt =
        (request.headers["authorization"] as string)?.replace(
          /^Bearer\s+/i,
          ""
        ) ?? "";
      const { token } = request.params as { token: string };
      const inviteRes = await this.gameInviteRepo.getByToken(token, jwt);

      if (!inviteRes?.success || !inviteRes.gameInvite) return reply.code(404).send({ error: "Invite not found", debugInviteRes: inviteRes });
      const invite = inviteRes.gameInvite.props;

      // 並列でユーザー・トーナメント情報取得
      const [inviter, tournament] = await Promise.all([
        this.userRepo.getById(invite.inviterId, jwt),
        this.tournamentRepo.getById(invite.tournamentId, jwt),
      ]);

      console.log("inviter: ", inviter);
      console.log("tournament: ", tournament)

      return reply.send({
        inviterName: inviter?.displayName || inviter?.email,
        tournamentName: tournament?.name,
        status: invite.status,
        expiresAt: invite.expiresAt,
        debugInviteRes: inviteRes
      });
    } catch (err: any) {
      return reply.code(500).send({ error: err.message || "Internal error" });
    }
  }
}
