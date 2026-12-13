import axios from 'axios';

export interface AuthUser {
  user_id: string;
  full_name: string;
  username: string;
  created_at: string;
  preferences: {
    preferred_language: 'en' | 'kn' | 'hi';
    preferred_commodity: 'Tomato' | 'Onion';
    preferred_market: string;
  };
}

export interface SessionResponse {
  authenticated: boolean;
  user: AuthUser | null;
  recovery_code?: string;
}

export interface ResetPasswordResponse {
  ok: boolean;
  new_recovery_code?: string;
  message: string;
}

const authHttp = axios.create({
  withCredentials: true,
  timeout: 12000,
});

function extractError(err: unknown, fallback: string): string {
  if (axios.isAxiosError(err)) {
    const detail = (err.response?.data as { detail?: string } | undefined)?.detail;
    if (detail) return detail;
  }
  return fallback;
}

export async function getAuthSession(): Promise<SessionResponse> {
  try {
    const { data } = await authHttp.get<SessionResponse>('/api/auth/session');
    return data;
  } catch {
    return { authenticated: false, user: null };
  }
}

export async function registerAccount(payload: {
  full_name: string;
  username: string;
  password: string;
}): Promise<{ user: AuthUser; recovery_code: string }> {
  try {
    const { data } = await authHttp.post<SessionResponse>('/api/auth/register', payload);
    if (!data.user) throw new Error('Registration failed.');
    return { user: data.user, recovery_code: data.recovery_code ?? '' };
  } catch (err) {
    throw new Error(extractError(err, 'Unable to create account.'));
  }
}

export async function loginAccount(payload: {
  username: string;
  password: string;
  remember_me?: boolean;
}): Promise<AuthUser> {
  try {
    const { data } = await authHttp.post<SessionResponse>('/api/auth/login', payload);
    if (!data.user) throw new Error('Login failed.');
    return data.user;
  } catch (err) {
    throw new Error(extractError(err, 'Invalid username or password.'));
  }
}

export async function logoutAccount(): Promise<void> {
  await authHttp.post('/api/auth/logout');
}

export async function confirmPasswordReset(
  username: string,
  recovery_code: string,
  new_password: string
): Promise<ResetPasswordResponse> {
  try {
    const { data } = await authHttp.post<ResetPasswordResponse>('/api/auth/reset-password', {
      username,
      recovery_code,
      new_password,
    });
    return data;
  } catch (err) {
    throw new Error(extractError(err, 'Could not reset password.'));
  }
}

export async function updateUserProfile(payload: {
  full_name?: string;
  preferred_market?: string;
  preferred_language?: 'en' | 'kn' | 'hi';
  preferred_commodity?: 'Tomato' | 'Onion';
}): Promise<AuthUser> {
  try {
    const { data } = await authHttp.put<{ user: AuthUser }>('/api/auth/profile', payload);
    return data.user;
  } catch (err) {
    throw new Error(extractError(err, 'Could not update profile.'));
  }
}
