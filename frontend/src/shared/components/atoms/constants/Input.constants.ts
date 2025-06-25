// Input Component Constants

export const InputTypes = {
  text: 'text',
  email: 'email',
  password: 'password',
  number: 'number',
  tel: 'tel',
  url: 'url',
  search: 'search',
  date: 'date',
  time: 'time',
  datetime: 'datetime-local',
  file: 'file',
  hidden: 'hidden',
  checkbox: 'checkbox',
  radio: 'radio',
} as const;

export const InputClassnames = {
  base: 'flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50',
  error: 'border-destructive focus-visible:ring-destructive',
  success: 'border-green-500 focus-visible:ring-green-500',
  sizes: {
    sm: 'h-8 px-2 text-xs',
    md: 'h-10 px-3 text-sm',
    lg: 'h-12 px-4 text-base',
  },
} as const;

export const InputPlaceholders = {
  email: 'Enter your email',
  password: 'Enter your password',
  confirmPassword: 'Confirm your password',
  firstName: 'First name',
  lastName: 'Last name',
  username: 'Username',
  phone: 'Phone number',
  search: 'Search...',
  url: 'https://example.com',
  date: 'Select date',
  time: 'Select time',
} as const;

export const InputPatterns = {
  email: '^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$',
  phone: '^[+]?[0-9\\s\\-\\(\\)]+$',
  alphanumeric: '^[a-zA-Z0-9]+$',
  numeric: '^[0-9]+$',
  alpha: '^[a-zA-Z]+$',
} as const;

export const InputTitles = {
  email: 'Please enter a valid email address',
  password: 'Password must be at least 8 characters long',
  phone: 'Please enter a valid phone number',
  required: 'This field is required',
} as const;
