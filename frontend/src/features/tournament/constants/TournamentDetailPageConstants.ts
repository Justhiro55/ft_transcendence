export const TournamentDetailPageConstants = {
  CSS_CLASSES: {
    CONTAINER: 'min-h-screen bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-900 flex flex-col',
    MAIN: 'grow flex',
    LOADING_MAIN: 'grow flex items-center justify-center',
    RIGHT_CONTENT: 'flex-1 flex flex-col px-8 pt-8 min-w-0 max-w-6xl mx-auto border-t border-b border-r border-white/20',
    GAME_LOADING: 'flex-1 flex items-center justify-center',
    GAME_LOADING_CONTENT: 'text-center',
    GAME_LOADING_TITLE: 'text-xl mb-4',
    GAME_LOADING_SUBTITLE: 'text-gray-400'
  },

  MESSAGES: {
    LOADING: 'Loading tournament...',
    TOURNAMENT_NOT_FOUND: 'Tournament not found',
    GAME_STARTING: '🎮 Starting Game...',
    GAME_LOADING_SUBTITLE: 'Please wait while the game loads',
    BUTTON_STARTING: 'Starting...',
    BUTTON_START_GAME: 'Start Game',
    FAILED_CREATE_GAME: 'Failed to create game',
    FAILED_START_GAME: 'Failed to start game',
    GAME_ENDED: 'Game ended! Returning to tournament...',
    CANNOT_END_GAME: 'Cannot end game'
  },

  TIMING: {
    GAME_START_DELAY: 100
  },

  DEFAULT_VALUES: {
    TOURNAMENT_ID: 1
  }
} as const;
