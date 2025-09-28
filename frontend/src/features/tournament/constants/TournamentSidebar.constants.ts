export const TournamentSidebarText = {
  backToTournaments: '← Back to Tournaments',
  playersTitle: 'Players',
  noPlayersMessage: 'No players registered yet.',
  removeButton: 'Remove',
  registerNewPlayer: 'Register New Player',
  playerAlias: 'Player alias',
  registerPlayer: 'Register Player',
  roundPrefix: 'Round: ',
  notStarted: 'Not started',
  joinTournament: 'トーナメントに参加',
  yourName: 'あなたの名前',
  joinButton: '参加する',
  alreadyJoined: '参加済み',
  loginRequired: 'ログインして参加',
  loginButton: 'ログイン'
};

export const TournamentSidebarClassnames = {
  sidebar: 'w-80 bg-[#232946] bg-opacity-90 border-r border-gray-200 p-6 overflow-y-auto text-gray-100',
  backButton: 'mb-4 text-white hover:text-blue-300 flex items-center',
  tournamentCard: 'mb-6 p-4 bg-white rounded-lg border border-gray-200 text-gray-800 shadow-md',
  tournamentTitle: 'text-xl font-bold mb-2 break-words overflow-wrap-anywhere word-break-break-all',
  statusRow: 'flex items-center gap-2 mb-2',
  statusBadge: 'px-2 py-1 rounded-full text-xs font-medium',
  roundText: 'text-gray-600 text-sm',
  playersSection: 'mb-6',
  playersTitle: 'text-lg font-semibold mb-3 text-white',
  emptyMessage: 'text-gray-700 text-sm bg-white rounded-lg p-3 border border-gray-200 shadow-sm',
  playersContainer: 'flex flex-col gap-2',
  playerCard: 'flex justify-between items-center p-2 bg-white rounded-lg border border-gray-200 text-gray-800 shadow-md gap-3 relative',
  playerInfo: 'flex items-center gap-3 min-w-0',
  playerAvatarWrapper: 'relative w-10 h-10 rounded-full overflow-hidden bg-blue-500 text-white flex items-center justify-center uppercase font-bold border border-white/20 shadow-sm',
  playerAvatarImage: 'w-full h-full object-cover',
  playerAvatarFallback: 'w-full h-full flex items-center justify-center text-sm tracking-wide',
  playerCrown: 'absolute top-1 left-1 text-lg drop-shadow-sm z-10',
  playerName: 'font-medium truncate max-w-xs',
  removeButton: 'text-red-600 hover:text-red-800 text-sm',
  registerSection: 'p-4 bg-white rounded-lg border border-gray-200 text-gray-800 shadow-md mt-6 register-section',
  registerTitle: 'text-md font-semibold mb-3',
  inputGroup: 'space-y-3',
  aliasInput: 'w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-800',
  registerButton: 'bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-md transition-colors',
};

export const TournamentSidebarConfig = {
  validTournamentSizes: [2, 4, 8, 16] as const,
  maxPlayers: 16,
};

export const StatusBadgeClasses = {
  registration: 'bg-blue-100 text-blue-800',
  inProgress: 'bg-yellow-100 text-yellow-800',
  completed: 'bg-green-100 text-green-800',
  cancelled: 'bg-red-100 text-red-800',
};

export const StatusTexts = {
  registration: 'Registration',
  inProgress: 'In Progress',
  completed: 'Completed',
  cancelled: 'Cancelled',
};
