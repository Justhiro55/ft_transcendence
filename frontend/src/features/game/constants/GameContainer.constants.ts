export const GameContainerText = {
  exitButton: '← Exit Game',
  resetButton: '🔄 Reset Game',
  endButton: '🏁 End Game',
  resetNotification: 'Game reset to 0-0!',
  tieErrorNotification: 'Cannot end game with a tie score! Continue playing to determine a winner.',
  endButtonTitle: 'End game with current scores',
  endButtonDisabledTitle: 'Cannot end game with a tie score'
};

export const GameContainerClassnames = {
  container: 'flex-1 flex flex-col items-center justify-center p-4',
  exitButton: 'bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded-md font-bold transition duration-200',
  resetButton: 'bg-yellow-500 hover:bg-yellow-600 text-white px-4 py-2 rounded-md font-bold transition duration-200',
  endButton: 'bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-md font-bold transition duration-200',
  endButtonDisabled: 'bg-gray-400 text-gray-600 px-4 py-2 rounded-md font-bold cursor-not-allowed',
  controlsContainer: 'flex gap-2',
  topButtonContainer: 'w-full max-w-4xl flex justify-between items-center mb-4',
  gameCard: 'w-full max-w-4xl'
};

export const GameContainerConfig = {
  updateInterval: 1000,
};
