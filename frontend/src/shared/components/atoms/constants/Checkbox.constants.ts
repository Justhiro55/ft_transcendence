// Checkbox Component Constants

export const CheckboxDefaults = {
  checked: false,
  required: false,
} as const;

export const CheckboxStates = {
  checked: true,
  unchecked: false,
  indeterminate: 'indeterminate',
} as const;

export const CheckboxClassnames = {
  base: 'peer h-4 w-4 shrink-0 rounded-sm border border-primary ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground',
  wrapper: 'flex items-center space-x-2',
  label: 'text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70',
  sizes: {
    sm: 'h-3 w-3',
    md: 'h-4 w-4',
    lg: 'h-5 w-5',
  },
  variants: {
    default: 'border-primary data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground',
    destructive: 'border-destructive data-[state=checked]:bg-destructive data-[state=checked]:text-destructive-foreground',
    success: 'border-green-500 data-[state=checked]:bg-green-500 data-[state=checked]:text-white',
  },
} as const;

export const CheckboxAriaLabels = {
  // Common labels
  agree: 'I agree to the terms and conditions',
  subscribe: 'Subscribe to newsletter',
  remember: 'Remember me',
  accept: 'Accept all cookies',

  // Selection
  selectAll: 'Select all items',
  selectItem: 'Select this item',

  // Settings
  enableNotifications: 'Enable notifications',
  enableDarkMode: 'Enable dark mode',
  allowTracking: 'Allow tracking',

  // Required
  required: 'This field is required',
} as const;

export const CheckboxText = {
  // Common text
  agree: 'I agree to the terms and conditions',
  agreePrivacy: 'I agree to the privacy policy',
  subscribe: 'Subscribe to our newsletter',
  rememberMe: 'Remember me',
  acceptCookies: 'Accept all cookies',

  // Permissions
  allowNotifications: 'Allow notifications',
  allowLocation: 'Allow location access',
  allowTracking: 'Allow analytics tracking',
} as const;
