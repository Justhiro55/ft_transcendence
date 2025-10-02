import {
  Tournament,
  TournamentEntity,
  TournamentStatus,
  MatchStatus,
} from "../../domain/entities/Tournament.js";
import { TournamentRepository } from "../ports/TournamentRepository.js";
import { MessageRepository } from "../ports/MessageRepository.js";
import { GameService } from "./GameService.js";
import { PlayerService } from "./PlayerService.js";
import { v4 as uuidv4 } from "uuid";
import { getHttpMessageRepository } from "../../infrastructure/repositories/HttpMessageRepository.js";

interface MatchResponse {
  id: string;
  round: number;
  status: string;
  winnerId?: number;
  nextMatchId?: string;
  gameId?: string;
  players: number[];
}

interface GameResponse {
  id: string;
  status: string;
  players: number[];
  winner?: number;
  state: {
    players: Array<{ id: number; score: number }>;
    ball: {
      x: number;
      y: number;
      velocityX: number;
      velocityY: number;
    };
    lastUpdate: Date;
  };
  metadata?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

export class TournamentService {
  private httpMessageRepository = getHttpMessageRepository();

  constructor(
    private tournamentRepository: TournamentRepository,
    private gameService: GameService,
    private playerService: PlayerService,
    private messageRepository: MessageRepository,
    private fastify?: any
  ) {}

  async createTournament(name: string, ownerId: number, ownerAlias?: string): Promise<Tournament> {
    const tournament = new TournamentEntity({
      name,
      ownerId,
    });

    const createdTournament = await this.tournamentRepository.create(tournament);

    try {
      // Use provided alias or fallback to Owner-{id}
      const alias = (ownerAlias ?? `Owner-${ownerId}`).trim();
      const ownerPlayer = await this.playerService.createPlayerForTournament(alias, createdTournament.id, ownerId);
      if (ownerPlayer.id && !createdTournament.players.includes(ownerPlayer.id)) {
        createdTournament.players.push(ownerPlayer.id);
      }
    } catch (error) {
      this.fastify?.log?.error('Failed to auto-register tournament owner as player:', error);
    }

    const reloadedTournament = await this.tournamentRepository.findById(createdTournament.id);
    return reloadedTournament ?? createdTournament;
  }

  async getTournament(id: number): Promise<any | null> {
    const tournament = await this.tournamentRepository.findById(id);
    if (!tournament) {
      return null;
    }

    const players = await Promise.all(
      tournament.players.map(async (playerId: number) => {
        try {
          const player = await this.playerService.getPlayerById(playerId);
          return {
            id: player.id,
            alias: player.alias.getValue(),
            userId: player.userId,
          };
        } catch (error) {
          return {
            id: playerId,
            alias: `Player ${playerId}`,
            userId: null,
          };
        }
      })
    );

    const matches = await Promise.all(
      tournament.matches.map(async (match) => {
        const matchPlayers = await Promise.all(
          match.playerIds.map(async (playerId: number) => {
            try {
              const player = await this.playerService.getPlayerById(playerId);
              return {
                id: player.id,
                alias: player.alias.getValue(),
                userId: player.userId,
              };
            } catch (error) {
              return {
                id: playerId,
                alias: `Player ${playerId}`,
                userId: null,
              };
            }
          })
        );

        let game = null;
        if (match.gameId) {
          try {
            game = await this.gameService.getGame(match.gameId);
          } catch (error) {
            console.warn(`Failed to load game ${match.gameId}:`, error);
          }
        }

        return {
          id: match.id,
          round: match.round,
          players: matchPlayers,
          status: match.status,
          winnerId: match.winnerId,
          nextMatchId: match.nextMatchId,
          game,
        };
      })
    );

    let nextMatch = null;
    if (tournament.status === "ongoing") {
      const nextMatchData = tournament.getNextMatch();
      if (nextMatchData) {
        const nextMatchPlayers = await Promise.all(
          nextMatchData.playerIds.map(async (playerId: number) => {
            try {
              const player = await this.playerService.getPlayerById(playerId);
              return {
                id: player.id,
                alias: player.alias.getValue(),
                userId: player.userId,
              };
            } catch (error) {
              return {
                id: playerId,
                alias: `Player ${playerId}`,
                userId: null,
              };
            }
          })
        );

        nextMatch = {
          id: nextMatchData.id,
          round: nextMatchData.round,
          players: nextMatchPlayers,
          status: nextMatchData.status,
          winnerId: nextMatchData.winnerId,
          nextMatchId: nextMatchData.nextMatchId,
        };
      }
    }

    return {
      id: tournament.id,
      name: tournament.name,
      status: tournament.status,
      ownerId: tournament.ownerId,
      players,
      matches,
      currentRound: tournament.currentRound,
      winnerId: tournament.winnerId,
      createdAt: tournament.createdAt,
      updatedAt: tournament.updatedAt,
      nextMatch,
    };
  }

  async getAllTournaments(): Promise<Tournament[]> {
    return this.tournamentRepository.findAll();
  }

  async getTournamentsByStatus(status: string): Promise<Tournament[]> {
    return this.tournamentRepository.findByStatus(status);
  }

  async getTournamentsByPlayerId(playerId: number): Promise<Tournament[]> {
    return this.tournamentRepository.findByPlayerId(playerId);
  }

  async registerPlayerForTournament(
    tournamentId: number,
    alias: string,
    userId?: number
  ): Promise<any> {
    const tournament = await this.tournamentRepository.findById(tournamentId);
    if (!tournament) {
      throw new Error(`Tournament with id ${tournamentId} not found`);
    }

    if (tournament.status !== TournamentStatus.REGISTRATION) {
      throw new Error(`Tournament is not in registration phase`);
    }

    const isAliasAvailable =
      await this.playerService.isAliasAvailableInTournament(
        alias,
        tournamentId
      );
    if (!isAliasAvailable) {
      throw new Error(`Alias "${alias}" is already taken in this tournament`);
    }

    const player = await this.playerService.createPlayerForTournament(
      alias,
      tournamentId,
      userId
    );

    if (player.id) {
      tournament.players.push(player.id);
    }
    tournament.updatedAt = new Date();
    await this.tournamentRepository.update(tournament);

    return {
      id: player.id,
      alias: player.alias.getValue(),
      tournamentId: player.tournamentId,
      userId: player.userId,
    };
  }

  async getTournamentPlayers(tournamentId: number): Promise<any[]> {
    const players = await this.playerService.getPlayersByTournament(
      tournamentId
    );
    return players.map((player: any) => ({
      id: player.id,
      alias: player.alias.getValue(),
      tournamentId: player.tournamentId,
      userId: player.userId,
    }));
  }

  async removePlayerFromTournament(
    tournamentId: number,
    playerId: number
  ): Promise<Tournament> {
    const tournament = await this.tournamentRepository.findById(tournamentId);
    if (!tournament) {
      throw new Error(`Tournament with id ${tournamentId} not found`);
    }

    if (tournament.status !== TournamentStatus.REGISTRATION) {
      throw new Error(`Tournament is not in registration phase`);
    }

    const player = await this.playerService.getPlayerById(playerId);
    if (!player) {
      throw new Error(`Player with id ${playerId} not found`);
    }

    if (player.tournamentId !== tournamentId) {
      throw new Error(
        `Player with id ${playerId} is not registered for this tournament`
      );
    }

    if (tournament.ownerId && player.userId === tournament.ownerId) {
      throw new Error('Tournament owner cannot be removed from the player list');
    }

    await this.playerService.deletePlayerFromTournament(playerId);

    tournament.updatedAt = new Date();

    const updatedTournament = await this.tournamentRepository.findById(
      tournamentId
    );
    if (!updatedTournament) {
      throw new Error(
        `Failed to retrieve updated tournament with id ${tournamentId}`
      );
    }

    return updatedTournament;
  }

  async startTournament(
    tournamentId: number,
    userId: number
  ): Promise<Tournament> {
    const tournament = await this.tournamentRepository.findById(tournamentId);
    if (!tournament) {
      throw new Error(`Tournament with id ${tournamentId} not found`);
    }

    // Check if user is the tournament owner
    if (tournament.ownerId !== userId) {
      throw new Error(`Only the tournament owner can start the tournament`);
    }

    if (tournament.status !== TournamentStatus.REGISTRATION) {
      throw new Error(`Tournament is not in registration phase`);
    }

    if (tournament.players.length < 2) {
      throw new Error(`Tournament needs at least 2 players to start`);
    }

    if (!tournament.startTournament()) {
      throw new Error(`Failed to start tournament`);
    }

    const updatedTournament = await this.tournamentRepository.update(
      tournament
    );

    // Notify tournament participants about tournament start and first match
    const firstMatch = tournament.getNextMatch();
    if (firstMatch) {
      const firstMatchPlayers = await Promise.all(
        firstMatch.playerIds.map(async (playerId: number) => {
          try {
            const player = await this.playerService.getPlayerById(playerId);
            return player.alias.getValue();
          } catch (error) {
            return `Player ${playerId}`;
          }
        })
      );

      // HTTP notification to livechat-service - synchronous execution for debugging
      try {
        console.log(`[DEBUG] Sending tournament start notification for tournament: ${tournament.name}`);
        const players = await this.getTournamentPlayers(tournamentId);
        const recipientIds = players
          .map((player) => player.userId)
          .filter((userId) => userId !== null);

        console.log(`[DEBUG] Tournament players:`, players);
        console.log(`[DEBUG] Recipient IDs:`, recipientIds);

        if (recipientIds.length > 0) {
          const notificationResult = await this.httpMessageRepository.sendTournamentNotification({
            recipientIds,
            content: `🏆 トーナメント「${
              tournament.name
            }」が開始されました！\n\n🥇 最初の試合:\n${firstMatchPlayers.join(
              " vs "
            )}\n\n皆さん、頑張ってください！`,
          });
          console.log(`[DEBUG] Notification sent successfully:`, notificationResult);
        } else {
          console.log(`[DEBUG] No recipients with user IDs found for notification`);
        }
      } catch (error) {
        console.error(
          "[ERROR] Failed to send HTTP notification for tournament start:",
          error
        );
        // Re-throw error to make it visible in the response
        throw new Error(`Tournament started but notification failed: ${error instanceof Error ? error.message : String(error)}`);
      }
    }

    return updatedTournament;
  }

  async getCurrentRoundMatches(tournamentId: number): Promise<{
    matches: any[];
    round: number;
    totalRounds: number;
    tournamentStatus: string;
  }> {
    const tournament = await this.tournamentRepository.findById(tournamentId);
    if (!tournament) {
      throw new Error(`Tournament with id ${tournamentId} not found`);
    }

    const currentRoundMatches = tournament.getCurrentRoundMatches();
    const totalRounds = Math.max(...tournament.matches.map((m) => m.round));

    const enrichedMatches = await Promise.all(
      currentRoundMatches.map(async (match) => {
        const players = await Promise.all(
          match.playerIds.map(async (playerId: number) => {
            try {
              const player = await this.playerService.getPlayerById(playerId);
              return {
                id: player.id,
                alias: player.alias.getValue(),
                userId: player.userId,
              };
            } catch (error) {
              return {
                id: playerId,
                alias: `Player ${playerId}`,
                userId: null,
              };
            }
          })
        );

        let game = null;
        if (match.gameId) {
          try {
            game = await this.gameService.getGame(match.gameId);
          } catch (error) {
            console.warn(`Failed to load game ${match.gameId}:`, error);
          }
        }

        return {
          id: match.id,
          round: match.round,
          players,
          status: match.status,
          winnerId: match.winnerId,
          nextMatchId: match.nextMatchId,
          game,
        };
      })
    );

    return {
      matches: enrichedMatches,
      round: tournament.currentRound,
      totalRounds,
      tournamentStatus: tournament.status,
    };
  }

  async createGameForMatch(
    tournamentId: number,
    matchId: string,
    userId: number
  ): Promise<{ match: MatchResponse; game: GameResponse }> {
    const tournament = await this.tournamentRepository.findById(tournamentId);
    if (!tournament) {
      console.error(
        `[createGameForMatch] Tournament not found: ${tournamentId}`
      );
      throw new Error(`Tournament with id ${tournamentId} not found`);
    }

    // Check if user is the tournament owner
    if (tournament.ownerId !== userId) {
      throw new Error(`Only the tournament owner can start games`);
    }

    if (tournament.status !== TournamentStatus.ONGOING) {
      console.error(
        `[createGameForMatch] Tournament not ongoing: ${tournament.status}`
      );
      throw new Error(`Tournament is not ongoing`);
    }

    const currentInProgressMatches = tournament.matches.filter(
      (m) =>
        m.status === MatchStatus.IN_PROGRESS &&
        m.round === tournament.currentRound
    );
    if (currentInProgressMatches.length > 0) {
      throw new Error(
        `Another match is already in progress. Please wait for it to complete.`
      );
    }

    const match = tournament.matches.find((m) => m.id === matchId);
    if (!match) {
      console.error(`[createGameForMatch] Match not found: ${matchId}`);
      console.error(
        `[createGameForMatch] Available matches:`,
        tournament.matches.map((m) => ({
          id: m.id,
          status: m.status,
          round: m.round,
        }))
      );
      throw new Error(`Match with id ${matchId} not found in tournament`);
    }

    if (match.gameId) {
      console.error(
        `[createGameForMatch] Match already has game: ${match.gameId}`
      );
      throw new Error(`Match already has a game assigned`);
    }

    if (match.playerIds.length < 2) {
      console.error(
        `[createGameForMatch] Not enough players: ${match.playerIds.length}`
      );
      throw new Error(`Match does not have enough players to create a game`);
    }

    if (match.status !== MatchStatus.READY) {
      console.error(`[createGameForMatch] Match not ready: ${match.status}`);
      throw new Error(`Match is not ready to start`);
    }

    const nextMatch = tournament.getNextMatch();

    if (!nextMatch || nextMatch.id !== matchId) {
      console.error(
        `[createGameForMatch] Not next match. Expected: ${nextMatch?.id}, Requested: ${matchId}`
      );
      throw new Error(`This match is not the next match to be played`);
    }

    const game = await this.gameService.createGame({
      id: uuidv4(),
      players: match.playerIds,
      type: "tournament",
      status: "waiting",
      matchId: matchId,
    });

    match.gameId = game.id;
    match.status = MatchStatus.IN_PROGRESS;
    tournament.updatedAt = new Date();

    const updatedTournament = await this.tournamentRepository.update(
      tournament
    );

    // Notify tournament participants about match starting
    const players = await Promise.all(
      match.playerIds.map(async (playerId: number) => {
        try {
          const player = await this.playerService.getPlayerById(playerId);
          return player.alias.getValue();
        } catch (error) {
          return `Player ${playerId}`;
        }
      })
    );

    return {
      match: {
        id: match.id,
        round: match.round,
        status: match.status,
        winnerId: match.winnerId,
        nextMatchId: match.nextMatchId,
        gameId: match.gameId,
        players: match.playerIds,
      },
      game: {
        id: game.id,
        status: game.status,
        players: game.players,
        winner: game.winner,
        state: game.state,
        metadata: game.metadata,
        createdAt: game.createdAt,
        updatedAt: game.updatedAt,
      },
    };
  }

  async setMatchResult(
    tournamentId: number,
    matchId: string,
    winnerId: number
  ): Promise<Tournament> {
    const tournament = await this.tournamentRepository.findById(tournamentId);
    if (!tournament) {
      throw new Error(`Tournament with id ${tournamentId} not found`);
    }

    if (tournament.status !== TournamentStatus.ONGOING) {
      throw new Error(`Tournament is not ongoing`);
    }

    const match = tournament.matches.find((m) => m.id === matchId);
    if (!match) {
      throw new Error(`Match with id ${matchId} not found in tournament`);
    }

    if (!match.playerIds.includes(winnerId)) {
      throw new Error(`Player with id ${winnerId} is not part of this match`);
    }

    if (match.gameId) {
      await this.gameService.endGame(match.gameId, winnerId);
    }

    if (!tournament.setMatchResult(matchId, winnerId)) {
      throw new Error(`Failed to set match result`);
    }

    const updatedTournament = await this.tournamentRepository.update(
      tournament
    );

    const winner = await this.playerService.getPlayerById(winnerId);
    const winnerName = winner.alias.getValue();

    // Check if tournament is completed (status might have changed during setMatchResult)
    if (updatedTournament.status === TournamentStatus.COMPLETED) {
    } else {
      // Announce next match
      const nextMatch = tournament.getNextMatch();
      if (nextMatch) {
        const nextPlayers = await Promise.all(
          nextMatch.playerIds.map(async (playerId: number) => {
            try {
              const player = await this.playerService.getPlayerById(playerId);
              return player.alias.getValue();
            } catch (error) {
              return `Player ${playerId}`;
            }
          })
        );

        // HTTP notification to livechat-service - synchronous execution for debugging
        try {
          console.log(`[DEBUG] Sending next match notification for tournament: ${tournament.name}`);
          const players = await this.getTournamentPlayers(tournamentId);
          const recipientIds = players
            .map((player) => player.userId)
            .filter((userId) => userId !== null);

          console.log(`[DEBUG] Next match players:`, nextPlayers);
          console.log(`[DEBUG] Recipient IDs:`, recipientIds);

          if (recipientIds.length > 0) {
            const notificationResult = await this.httpMessageRepository.sendTournamentNotification({
              recipientIds,
              content: `🏆 トーナメント「${
                tournament.name
              }」\n⏭️ 次の試合が決定しました！\n\n${nextPlayers.join(
                " vs "
              )}\n\n準備を整えてお待ちください。`,
            });
            console.log(`[DEBUG] Next match notification sent successfully:`, notificationResult);
          } else {
            console.log(`[DEBUG] No recipients with user IDs found for next match notification`);
          }
        } catch (error) {
          console.error(
            "[ERROR] Failed to send HTTP notification for next match:",
            error
          );
          // Continue execution even if notification fails
          console.warn(`[WARN] Match result was set but notification failed`);
        }
      }
    }

    return updatedTournament;
  }

  async announceTournamentMatches(tournamentId: number): Promise<{
    currentMatches: any[];
    nextMatches: any[];
    round: number;
    totalRounds: number;
  }> {
    const tournament = await this.tournamentRepository.findById(tournamentId);
    if (!tournament) {
      throw new Error(`Tournament with id ${tournamentId} not found`);
    }

    if (tournament.status !== TournamentStatus.ONGOING) {
      return {
        currentMatches: [],
        nextMatches: [],
        round: tournament.currentRound,
        totalRounds: Math.max(...tournament.matches.map((m) => m.round), 0),
      };
    }

    const announcement = tournament.getMatchmakingAnnouncement();

    const enrichMatches = async (matches: any[]) => {
      return Promise.all(
        matches.map(async (match) => {
          const players = await Promise.all(
            match.playerIds.map(async (playerId: number) => {
              try {
                const player = await this.playerService.getPlayerById(playerId);
                return {
                  id: player.id,
                  alias: player.alias.getValue(),
                  userId: player.userId,
                };
              } catch (error) {
                return {
                  id: playerId,
                  alias: `Player ${playerId}`,
                  userId: null,
                };
              }
            })
          );

          let game = null;
          if (match.gameId) {
            try {
              game = await this.gameService.getGame(match.gameId);
            } catch (error) {
              console.warn(`Failed to load game ${match.gameId}:`, error);
            }
          }

          return {
            id: match.id,
            round: match.round,
            players,
            status: match.status,
            winnerId: match.winnerId,
            nextMatchId: match.nextMatchId,
            gameId: match.gameId,
            game,
          };
        })
      );
    };

    const enrichedCurrentMatches = await enrichMatches(
      announcement.currentMatches
    );
    const enrichedNextMatches = await enrichMatches(announcement.nextMatches);

    return {
      currentMatches: enrichedCurrentMatches,
      nextMatches: enrichedNextMatches,
      round: announcement.round,
      totalRounds: announcement.totalRounds,
    };
  }

  async deleteTournament(id: number): Promise<boolean> {
    return this.tournamentRepository.delete(id);
  }
}
