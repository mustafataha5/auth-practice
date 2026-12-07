import { UserResponse } from './user.model';

export type AuthStatus =
  | 'initializing'
  | 'loading'
  | 'anonymous'
  | 'authenticated'
  | 'unauthenticated';

export interface AuthState {
  accessToken: string | null;
  user: UserResponse | null;
  roles: string[];
  status: AuthStatus;
}