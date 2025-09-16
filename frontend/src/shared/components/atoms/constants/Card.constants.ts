// Card Component Constants

export const CardDefaults = {
  bgColor: 'bg-white',
  borderColor: 'border-gray-200',
} as const;

export const CardClassnames = {
  base: 'rounded-lg border p-4 shadow-sm min-w-0',
} as const;

export const CardBackgrounds = {
  white: 'bg-white',
  gray: 'bg-gray-50',
  blue: 'bg-blue-50',
  green: 'bg-green-50',
  yellow: 'bg-yellow-50',
  red: 'bg-red-50',
  transparent: 'bg-transparent',
} as const;

export const CardBorders = {
  gray: 'border-gray-200',
  blue: 'border-blue-200',
  green: 'border-green-200',
  yellow: 'border-yellow-200',
  red: 'border-red-200',
  transparent: 'border-transparent',
  none: 'border-0',
} as const;

export const CardShadows = {
  none: 'shadow-none',
  sm: 'shadow-sm',
  md: 'shadow-md',
  lg: 'shadow-lg',
  xl: 'shadow-xl',
} as const;

export const CardSizes = {
  sm: 'p-3',
  md: 'p-4',
  lg: 'p-6',
  xl: 'p-8',
} as const;
