export const GamePageClassnames = {
  pageContainer: 'flex flex-col min-h-screen bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-900',
  mainSection: 'grow container mx-auto px-4 py-8',
  headerSection: 'flex justify-between items-center mb-6',
  title: 'text-3xl font-bold text-white',
  subtitle: 'text-xl text-gray-300 mb-4',
  gameContainer: 'flex justify-center items-center'
} as const;

export const GamePageText = {
  title: 'Practice Mode',
  subtitle: 'Practice your Pong skills'
} as const;

export const GamePageConfig = {
  gameContainerId: 'game-container',
  defaultPongConfig: {
    canvasWidth: 800,
    canvasHeight: 400,
    paddleSpeed: 400,
    ballSpeed: 250,
    player1Name: 'AI',
    player2Name: 'Player',
    player1Color: 'white',
    player2Color: 'white',
    winningScore: 99,
    showControls: true,
    showResetButton: true,
    player1Id: 1,
    player2Id: 2,
    aiEnabled: true,
    isPracticeMode: true,
  }
} as const;
