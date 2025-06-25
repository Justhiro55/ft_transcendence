export interface UserProfile {
  email: string;
  isTwoFactorEnabled: boolean;
}

export interface UserState {
  isAuthenticated: boolean;
  user: {
    id?: string;
    email?: string;
    name?: string;
    avatarUrl?: string;
  } | null;
  token: string | null;
  profile: UserProfile | null;
  isLoadingProfile: boolean;
  profileError: string | null;
}
