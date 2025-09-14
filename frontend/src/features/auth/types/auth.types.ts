export interface AuthState {
  isLoading: boolean;
  error: string | null;
  success: string | null;
  isRequire2fa?: boolean;
  session?: string;
}
