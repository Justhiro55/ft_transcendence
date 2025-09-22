export const TournamentListPageText = {
  pageTitle: 'Tournaments',
  createButton: 'New Tournament',
  createModal: {
    title: 'Create New Tournament',
    placeholder: 'Tournament name (max 30 characters)',
    cancel: 'Cancel',
    create: 'Create',
  },
  deleteModal: {
    title: 'Delete Tournament',
    message: (name: string) => `Are you sure you want to delete "${name}"?`,
    cancel: 'Cancel',
    confirm: 'OK',
  },
};

export const TournamentListPageClassnames = {
  pageContainer: 'flex flex-col min-h-screen bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-900',
  main: 'flex-grow container mx-auto p-4 sm:p-6 lg:p-8',
  headerSection: 'flex justify-between items-center mb-6',
  pageTitle: 'text-3xl font-bold text-white',
  createButton:
    'bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-md transition-colors',
  modal: {
    overlay:
      'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50',
    content:
      'bg-white rounded-lg p-6 max-w-lg mx-4 shadow-md border border-gray-200 text-gray-800 min-w-0',
    title: 'text-xl font-bold mb-4 text-gray-800',
    input:
      'w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 mb-4 min-w-0 text-sm',
    buttonContainer: 'flex gap-4 justify-end',
    cancelButton:
      'bg-gray-400 hover:bg-gray-500 text-white font-bold py-2 px-4 rounded-md transition-colors',
    createButton:
      'bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded-md transition-colors',
    deleteButton:
      'bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-4 rounded-md transition-colors',
    message: 'text-gray-600 mb-6 break-words overflow-wrap-anywhere word-break-break-all',
  },
};

export type TournamentListTextType = {
  noTournamentsMessage: string;
  view: string;
  delete: string;
  round: string;
  players: string;
  created: string;
  deleteTooltip: string;
};
export const TournamentListText: TournamentListTextType = {
  noTournamentsMessage: 'No tournaments found',
  view: 'View',
  delete: 'Delete',
  round: 'Round:',
  players: 'Players:',
  created: 'Created:',
  deleteTooltip: 'Cannot delete active or completed tournaments',
} as const;

export type TournamentListClassnamesType = {
  container: string;
  grid: string;
  emptyState: string;
  emptyMessage: string;
  header: string;
  title: string;
  statusBadge: string;
  details: string;
  actions: string;
  viewButton: string;
  deleteButton: string;
  deleteButtonDisabled: string;
};
export const TournamentListClassnames: TournamentListClassnamesType = {
  container: 'space-y-4',
  grid: 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6',
  emptyState: 'text-center py-12',
  emptyMessage: 'text-gray-200 text-lg mb-4',
  header: 'flex justify-between items-start mb-4 gap-2 min-w-0',
  title: 'text-xl font-semibold text-gray-800 break-words overflow-wrap-anywhere word-break-break-all flex-1 min-w-0',
  statusBadge: 'px-2 py-1 text-xs font-semibold rounded-full flex-shrink-0',
  details: 'text-sm text-gray-600 mb-4 space-y-1',
  actions: 'flex gap-2',
  viewButton: 'view-tournament-btn flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-lg transition-colors',
  deleteButton: 'delete-tournament-btn flex-1 bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-4 rounded-lg transition-colors',
  deleteButtonDisabled: 'delete-tournament-btn flex-1 bg-gray-400 text-gray-600 font-bold py-2 px-4 rounded-lg cursor-not-allowed',
} as const;

export type TournamentListConfigType = {
  dataTournamentId: string;
  viewBtnSelector: string;
  deleteBtnSelector: string;
};
export const TournamentListConfig: TournamentListConfigType = {
  dataTournamentId: 'data-tournament-id',
  viewBtnSelector: '.view-tournament-btn',
  deleteBtnSelector: '.delete-tournament-btn',
} as const;
