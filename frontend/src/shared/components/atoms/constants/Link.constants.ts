// Link Component Constants

export const LinkTargets = {
  self: '_self',
  blank: '_blank',
  parent: '_parent',
  top: '_top',
} as const;

export const LinkClassnames = {
  base: 'text-primary underline-offset-4 hover:underline',
  button: 'inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none ring-offset-background',
  nav: 'text-sm font-medium transition-colors hover:text-primary',
  muted: 'text-sm text-muted-foreground hover:text-foreground',
  destructive: 'text-destructive hover:text-destructive/90',
} as const;

export const LinkVariants = {
  default: 'text-primary underline-offset-4 hover:underline',
  ghost: 'hover:bg-accent hover:text-accent-foreground',
  outline: 'border border-input bg-background hover:bg-accent hover:text-accent-foreground',
  secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/80',
  destructive: 'bg-destructive text-destructive-foreground hover:bg-destructive/90',
} as const;

export const LinkText = {
  // Navigation
  home: 'Home',
  back: 'Back',
  next: 'Next',
  previous: 'Previous',

  // Actions
  viewMore: 'View More',
  readMore: 'Read More',
  learnMore: 'Learn More',
  getStarted: 'Get Started',

  // Auth
  login: 'Login',
  register: 'Register',
  forgotPassword: 'Forgot Password?',

  // External
  visitWebsite: 'Visit Website',
  downloadFile: 'Download File',
  contactUs: 'Contact Us',
} as const;

export const LinkPatterns = {
  external: /^https?:\/\//,
  email: /^mailto:/,
  phone: /^tel:/,
  internal: /^\/|^#/,
} as const;
