export interface UserProfile {
  email: string;
  isTwoFactorEnabled: boolean;
  avatar: string | null;
  displayName: string | null;
  secret?: string;
}

export interface UserState {
  isAuthenticated: boolean;
  user: {
    id?: string;
    email?: string;
    name?: string;
    displayName?: string;
    avatarUrl?: string;
  } | null;
  token: string | null;
  profile: UserProfile | null;
  isLoadingProfile: boolean;
  profileError: string | null;
}
