export const PlayerFormText = {
  title: 'Add New Player',
  label: 'Player Alias',
  placeholder: 'Enter player alias (3-20 characters)',
  button: 'Add Player',
  validationTitle: 'Alias must be 3-20 characters and contain only letters, numbers, underscores and hyphens',
  errorDefault: 'Failed to create player. Please try again.',
};

export const PlayerFormClassnames = {
  form: 'space-y-4',
  title: 'text-xl font-semibold mb-4',
  formGroup: 'flex flex-col md:flex-row gap-4',
  inputWrapper: 'grow',
  label: 'block text-sm font-medium text-gray-700 mb-1',
  input: 'w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 px-4 py-2 border',
  error: 'text-red-500 text-sm mt-1 hidden',
  submitButton: 'bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-md transition duration-200 self-end md:self-auto',
};

export const PlayerFormConfig = {
  inputType: 'text' as const,
  inputId: 'playerAlias',
  inputName: 'alias',
  errorId: 'aliasError',
  validationPattern: '[a-zA-Z0-9_-]{3,20}',
};
