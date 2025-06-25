// Icon Component Constants

export const IconPrefixes = {
  default: 'icon-',
  fontawesome: 'fa-',
  material: 'material-icons',
  emoji: '',
} as const;

export const IconNames = {
  // Navigation
  home: 'home',
  back: 'back',
  forward: 'forward',
  up: 'up',
  down: 'down',
  left: 'left',
  right: 'right',
  menu: 'menu',
  close: 'close',

  // Actions
  add: 'add',
  edit: 'edit',
  delete: 'delete',
  save: 'save',
  cancel: 'cancel',
  search: 'search',
  filter: 'filter',
  settings: 'settings',

  // Status
  check: 'check',
  warning: 'warning',
  error: 'error',
  info: 'info',
  success: 'success',

  // User
  user: 'user',
  users: 'users',
  profile: 'profile',
  login: 'login',
  logout: 'logout',

  // Game
  play: 'play',
  pause: 'pause',
  stop: 'stop',
  gamepad: 'gamepad',
  trophy: 'trophy',
  pong: 'pong',
  rocket: 'rocket',
  wavingHand: 'waving-hand',

} as const;

export const IconSizes = {
  xs: 'w-3 h-3',
  sm: 'w-4 h-4',
  md: 'w-5 h-5',
  lg: 'w-6 h-6',
  xl: 'w-8 h-8',
  '2xl': 'w-10 h-10',
} as const;

export const IconClassnames = {
  base: 'inline-block',
  interactive: 'cursor-pointer hover:opacity-80 transition-opacity',
} as const;

export const IconAriaLabels = {
  // Navigation
  home: 'Home',
  back: 'Go back',
  menu: 'Open menu',
  close: 'Close',

  // Actions
  add: 'Add item',
  edit: 'Edit',
  delete: 'Delete',
  save: 'Save',
  search: 'Search',
  settings: 'Settings',

  // Status
  success: 'Success',
  warning: 'Warning',
  error: 'Error',
  info: 'Information',

  // User
  profile: 'User profile',
  login: 'Log in',
  logout: 'Log out',
} as const;
