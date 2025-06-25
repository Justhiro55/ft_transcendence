export const GameUIText = {
  title: 'Pong Game',
  vs: 'VS',
  separator: '-',
  initialScore: '0',
  gameComplete: '🎉 Game Complete!',
  winsSuffix: ' Wins!',
  finalScorePrefix: 'Final Score: ',
  returnButton: 'Return to Tournament',
  resetButton: 'Reset Game'
};

export const GameUIClassnames = {
  container: 'bg-white rounded-lg shadow-md p-6',
  title: 'text-2xl font-bold mb-4',
  playersDisplay: 'flex justify-between items-center mb-4 text-lg font-semibold',
  scoreDisplay: 'flex justify-center gap-8 mb-4 text-2xl font-bold',
  controlsInfo: 'mt-4 p-3 bg-gray-100 rounded-md text-center',
  controlsText: 'text-gray-700',
  statusContainer: 'mt-4 text-center text-xl font-bold hidden',
  buttonGroup: 'mt-6 flex justify-center gap-4',
  resetButton: 'bg-yellow-500 hover:bg-yellow-600 text-white font-bold py-2 px-4 rounded-md transition duration-200'
};

export const GameModalClassnames = {
  overlay: 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50',
  content: 'bg-white rounded-lg p-8 max-w-md mx-4 text-center shadow-2xl',
  title: 'text-3xl font-bold mb-4 text-green-600',
  winnerText: 'text-xl mb-2',
  scoreText: 'text-lg text-gray-600 mb-6',
  button: 'bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-lg transition duration-200'
};

export const GameUIConfig = {
  defaultPlayerColor: 'white',
  showControlsDefault: false,
  showResetButtonDefault: false,
  elementIds: {
    leftScore: 'left-score',
    rightScore: 'right-score',
    gameStatus: 'game-status',
    gameEndModal: 'game-end-modal'
  }
};
