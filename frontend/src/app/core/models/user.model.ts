export interface UserResponse {
  id: string;
  email: string;
  is_active: boolean;
  created_at: string;
}

export interface UserRolesResponse {
  user_id: string;
  roles: string[];
}