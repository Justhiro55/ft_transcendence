export interface TournamentRepository{
	registerPlayerForTournament(tournamentId: number, alias: string, jwt: string): Promise<boolean>;
}