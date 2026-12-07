export interface AdminUserResponse {
  id: string;
  email: string;
  is_active: boolean;
}

export interface AdminStatsResponse {
  total_users: number;
  active_users: number;
  admin_users: number;
}

export interface AdminUsersQuery {
  limit: number;
  offset: number;
}