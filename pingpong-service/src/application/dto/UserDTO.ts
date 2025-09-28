export interface UserDTO {
  id?: number;
  email: string;
  displayName?: string;
  avatar?: string;
  isOnline?: boolean;
  lastSeen?: Date;
  isTwoFactorEnabled: boolean;
  createdAt?: Date;
  updatedAt?: Date;
  isRegisteredPassword: boolean;
  isConnectedWithGoogle: boolean;
}