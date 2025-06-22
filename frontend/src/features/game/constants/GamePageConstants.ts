export const GamePageClassnames = {
  pageContainer: 'flex flex-col min-h-screen bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-900',
  mainSection: 'grow container mx-auto px-4 py-8',
  title: 'text-3xl font-bold mb-6 text-white'
} as const;

export const GamePageText = {
  title: 'Practice Mode'
} as const;

export const GamePageConfig = {
  player1Name: 'Player 1',
  player2Name: 'Player 2',
  player1Color: 'white',
  player2Color: 'white',
  winningScore: 99,
  showControls: true,
  showResetButton: true
} as const;
