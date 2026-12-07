export interface LoginRequest {
  email: string;
  password: string;
}

export interface UserRegister {
  email: string;
  password: string;
}

export interface TokenResponse {
  access_token: string;
  token_type?: 'bearer';
  expires_in: number;
}

export interface LogoutResponse {
  message?: string;
}

