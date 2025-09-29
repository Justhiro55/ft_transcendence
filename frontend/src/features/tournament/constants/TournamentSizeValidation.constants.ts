export const TournamentSizeValidationText = {
  validSizes: (sizes: readonly number[]) => `Valid tournament sizes: ${sizes.join(', ')} players`,
  readyToStart: (count: number) => `✓ Ready to start tournament with ${count} players`,
  needsMorePlayers: (remaining: number, nextSize: number | null) =>
    `✗ Needs ${remaining} more player(s) for the next size (${String(
      nextSize,
    )}). Valid sizes: 2, 4, 8, 16.`,
  startButton: (count: number) => `Start Tournament (${count} players)`,
};

export const TournamentSizeValidationClassnames = {
  messageBase: 'text-sm text-center font-medium',
  messageDefault: 'text-gray-700',
  messageValid: 'text-green-800 bg-green-100 px-2 py-1 rounded-md inline-block',
  messageInvalid: 'text-yellow-800 bg-yellow-100 px-2 py-1 rounded-md',
  infoSection: 'p-3 rounded-lg mt-4 bg-white border border-gray-200 shadow-sm',
  startButton:
    'start-tournament-btn mt-3 w-full bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded-md transition duration-200 disabled:bg-gray-400 disabled:cursor-not-allowed disabled:opacity-50',
};
