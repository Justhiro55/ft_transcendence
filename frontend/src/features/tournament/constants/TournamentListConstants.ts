export const TournamentListText = {
  noTournamentsMessage: 'No tournaments found',
  view: 'View',
  delete: '🗑️',
  round: 'Round:',
  players: 'Players:',
  created: 'Created:',
  deleteTooltip: 'Cannot delete active or completed tournaments',
};

export const TournamentListClassnames = {
  container: 'space-y-4',
  grid: 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6',
  emptyState: 'text-center py-12',
  emptyMessage: 'text-gray-200 text-lg mb-4',
  header: 'flex justify-between items-start mb-4',
  title: 'text-xl font-semibold text-gray-800',
  statusBadge: 'px-2 py-1 text-xs font-semibold rounded-full',
  details: 'text-sm text-gray-600 mb-4 space-y-1',
  actions: 'flex gap-2',
  viewButton: 'view-tournament-btn flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-lg transition-colors',
  deleteButton: 'delete-tournament-btn flex-1 bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-4 rounded-lg transition-colors',
  deleteButtonDisabled: 'delete-tournament-btn flex-1 bg-gray-400 text-gray-600 font-bold py-2 px-4 rounded-lg cursor-not-allowed',
};

export const TournamentStatusBadgeClasses = {
  pending: 'bg-yellow-100 text-yellow-800',
  active: 'bg-green-100 text-green-800',
  completed: 'bg-blue-100 text-blue-800',
  cancelled: 'bg-red-100 text-red-800',
  default: 'bg-gray-100 text-gray-800',
};

export const TournamentListConfig = {
  selectors: {
    viewButton: '.view-tournament-btn',
    deleteButton: '.delete-tournament-btn',
  },
  attributes: {
    tournamentId: 'data-tournament-id',
    disabled: 'disabled',
    title: 'title',
  },
};

// TournamentListPage specific constants
export const TournamentListPageText = {
  pageTitle: 'All Tournaments',
  createButton: '+ Create Tournament',
  createModalTitle: 'Create New Tournament',
  createModalPlaceholder: 'Tournament name',
  createModalCreate: 'Create',
  createModalCancel: 'Cancel',
  deleteModalTitle: 'Delete Tournament',
  deleteModalMessage: 'Are you sure you want to delete',
  deleteModalConfirm: 'Delete',
  deleteModalCancel: 'Cancel',
  createSuccessMessage: 'created successfully!',
  createErrorMessage: 'Failed to create tournament',
  deleteSuccessMessage: 'deleted successfully!',
  deleteErrorMessage: 'Failed to delete tournament',
};

export const TournamentListPageClassnames = {
  pageContainer: 'flex flex-col min-h-screen bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-900',
  main: 'grow container mx-auto px-4 py-8',
  headerSection: 'flex justify-between items-center mb-6',
  pageTitle: 'text-3xl font-bold text-white',
  createButton: 'bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded-lg transition-colors',
  modal: {
    overlay: 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50',
    content: 'bg-white rounded-lg p-6 max-w-md mx-4 shadow-md border border-gray-200 text-gray-800',
    title: 'text-xl font-bold mb-4 text-gray-800',
    input: 'w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 mb-4',
    buttonContainer: 'flex gap-4 justify-end',
    cancelButton: 'bg-gray-400 hover:bg-gray-500 text-white font-bold py-2 px-4 rounded-md transition-colors',
    confirmButton: 'bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded-md transition-colors',
    deleteButton: 'bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-4 rounded-md transition-colors',
  },
};

export const TournamentListPageConfig = {
  keys: {
    escape: 'Escape',
    enter: 'Enter',
  },
  inputTypes: {
    text: 'text',
  },
};
