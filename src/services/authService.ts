/**
 * MOCK AUTHENTICATION SERVICE (Development Only)
 * ---------------------------------------------------------------------------
 * WARNING: This module simulates authentication entirely in the browser using
 * localStorage/sessionStorage. It is NOT secure, does NOT encrypt credentials,
 * and MUST NOT be treated as production-ready authentication.
 *
 * Architecture Note:
 * All UI hooks and pages depend strictly on the `AuthService` interface below.
 * When connecting a real backend (REST, GraphQL, OAuth, or Supabase), implement
 * `AuthService` in an `apiAuthService.ts` module and export it here without
 * changing any page or component code.
 */

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  role: 'operator' | 'analyst';
  createdAt: string;
}

export interface AuthSession {
  user: AuthUser;
  token: string;
  expiresAt: string;
  rememberMe: boolean;
  isMockSession: true;
}

export interface LoginCredentials {
  email: string;
  password: string;
  rememberMe: boolean;
}

export interface RegisterPayload {
  fullName: string;
  email: string;
  password: string;
}

export interface ForgotPasswordResult {
  email: string;
  sentAt: string;
  /** Included solely so local QA can navigate to /reset-password in mock mode */
  simulatedResetToken: string;
}

export interface ResetPasswordPayload {
  email: string;
  token: string;
  newPassword: string;
}

export interface AuthService {
  login(credentials: LoginCredentials): Promise<AuthSession>;
  register(payload: RegisterPayload): Promise<AuthSession>;
  requestPasswordReset(email: string): Promise<ForgotPasswordResult>;
  resetPassword(payload: ResetPasswordPayload): Promise<void>;
  logout(): Promise<void>;
  getActiveSession(): AuthSession | null;
}

export class AuthError extends Error {
  readonly code:
    | 'INVALID_CREDENTIALS'
    | 'EMAIL_IN_USE'
    | 'USER_NOT_FOUND'
    | 'INVALID_TOKEN'
    | 'VALIDATION_ERROR';

  constructor(
    message: string,
    code: AuthError['code'] = 'VALIDATION_ERROR'
  ) {
    super(message);
    this.name = 'AuthError';
    this.code = code;
  }
}

interface MockStoredUser extends AuthUser {
  password: string;
}

interface MockResetRecord {
  email: string;
  token: string;
  expiresAt: number;
}

const USERS_STORAGE_KEY = 'aethergrid_mock_users_v1';
const SESSION_STORAGE_KEY = 'aethergrid_mock_session_v1';
const RESET_STORAGE_KEY = 'aethergrid_mock_resets_v1';

const SEEDED_DEMO_USER: MockStoredUser = {
  id: 'usr_demo_operator_01',
  fullName: 'Elena Vance',
  email: 'operator@aethergrid.io',
  password: 'TwinGrid#2026',
  role: 'operator',
  createdAt: '2026-01-15T08:00:00.000Z',
};

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function createMockToken(prefix: string): string {
  const randomPart =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID().replace(/-/g, '')
      : Math.random().toString(36).slice(2) + Date.now().toString(36);
  return `${prefix}_${randomPart}`;
}

function readStoredUsers(): MockStoredUser[] {
  try {
    const raw = localStorage.getItem(USERS_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify([SEEDED_DEMO_USER]));
      return [SEEDED_DEMO_USER];
    }
    const parsed = JSON.parse(raw) as MockStoredUser[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify([SEEDED_DEMO_USER]));
      return [SEEDED_DEMO_USER];
    }
    return parsed;
  } catch {
    return [SEEDED_DEMO_USER];
  }
}

function writeStoredUsers(users: MockStoredUser[]): void {
  localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
}

function persistSession(session: AuthSession): void {
  const serialized = JSON.stringify(session);
  if (session.rememberMe) {
    localStorage.setItem(SESSION_STORAGE_KEY, serialized);
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
  } else {
    sessionStorage.setItem(SESSION_STORAGE_KEY, serialized);
    localStorage.removeItem(SESSION_STORAGE_KEY);
  }
}

function clearPersistedSession(): void {
  localStorage.removeItem(SESSION_STORAGE_KEY);
  sessionStorage.removeItem(SESSION_STORAGE_KEY);
}

function toPublicUser(user: MockStoredUser): AuthUser {
  const { password: _omitted, ...publicUser } = user;
  return publicUser;
}

class MockAuthService implements AuthService {
  async login(credentials: LoginCredentials): Promise<AuthSession> {
    await delay(650);

    const email = normalizeEmail(credentials.email);
    const users = readStoredUsers();
    const matched = users.find((u) => normalizeEmail(u.email) === email);

    if (!matched || matched.password !== credentials.password) {
      throw new AuthError(
        'Invalid email or password. Please verify your credentials and try again.',
        'INVALID_CREDENTIALS'
      );
    }

    const session: AuthSession = {
      user: toPublicUser(matched),
      token: createMockToken('mock_jwt'),
      expiresAt: new Date(
        Date.now() + (credentials.rememberMe ? 7 * 86400_000 : 8 * 3600_000)
      ).toISOString(),
      rememberMe: credentials.rememberMe,
      isMockSession: true,
    };

    persistSession(session);
    return session;
  }

  async register(payload: RegisterPayload): Promise<AuthSession> {
    await delay(750);

    const email = normalizeEmail(payload.email);
    const users = readStoredUsers();

    if (users.some((u) => normalizeEmail(u.email) === email)) {
      throw new AuthError(
        'An account with this email address already exists.',
        'EMAIL_IN_USE'
      );
    }

    const newUser: MockStoredUser = {
      id: createMockToken('usr'),
      fullName: payload.fullName.trim(),
      email,
      password: payload.password,
      role: 'operator',
      createdAt: new Date().toISOString(),
    };

    writeStoredUsers([...users, newUser]);

    const session: AuthSession = {
      user: toPublicUser(newUser),
      token: createMockToken('mock_jwt'),
      expiresAt: new Date(Date.now() + 8 * 3600_000).toISOString(),
      rememberMe: true,
      isMockSession: true,
    };

    persistSession(session);
    return session;
  }

  async requestPasswordReset(emailInput: string): Promise<ForgotPasswordResult> {
    await delay(600);

    const email = normalizeEmail(emailInput);
    const token = createMockToken('rst');

    // Store reset token even if user is not found so UI avoids leaking account existence,
    // while still supporting simulated reset for registered mock users.
    const existingRaw = localStorage.getItem(RESET_STORAGE_KEY);
    const existing: MockResetRecord[] = existingRaw ? JSON.parse(existingRaw) : [];
    const filtered = existing.filter((r) => normalizeEmail(r.email) !== email);
    filtered.push({
      email,
      token,
      expiresAt: Date.now() + 30 * 60_000,
    });
    localStorage.setItem(RESET_STORAGE_KEY, JSON.stringify(filtered));

    return {
      email,
      sentAt: new Date().toISOString(),
      simulatedResetToken: token,
    };
  }

  async resetPassword(payload: ResetPasswordPayload): Promise<void> {
    await delay(700);

    const email = normalizeEmail(payload.email);
    const users = readStoredUsers();
    const userIndex = users.findIndex((u) => normalizeEmail(u.email) === email);

    if (payload.token.trim().length < 6) {
      throw new AuthError(
        'This password reset link is invalid or has expired. Please request a new one.',
        'INVALID_TOKEN'
      );
    }

    const resetsRaw = localStorage.getItem(RESET_STORAGE_KEY);
    const resets: MockResetRecord[] = resetsRaw ? JSON.parse(resetsRaw) : [];
    const matchingReset = resets.find(
      (r) => normalizeEmail(r.email) === email && r.token === payload.token
    );

    // Allow either a matching issued reset token or explicit demo token format
    const isDemoFallback =
      payload.token === 'demo-reset-token' && userIndex !== -1;

    if (!matchingReset && !isDemoFallback) {
      throw new AuthError(
        'Reset token not recognized or expired. Request a fresh password reset email.',
        'INVALID_TOKEN'
      );
    }

    if (matchingReset && Date.now() > matchingReset.expiresAt) {
      throw new AuthError(
        'This reset token has expired. Please request a new password reset.',
        'INVALID_TOKEN'
      );
    }

    if (userIndex === -1) {
      throw new AuthError(
        'No matching operator account was found for this reset request.',
        'USER_NOT_FOUND'
      );
    }

    const updatedUsers = [...users];
    updatedUsers[userIndex] = {
      ...updatedUsers[userIndex],
      password: payload.newPassword,
    };
    writeStoredUsers(updatedUsers);

    const remainingResets = resets.filter(
      (r) => normalizeEmail(r.email) !== email
    );
    localStorage.setItem(RESET_STORAGE_KEY, JSON.stringify(remainingResets));
  }

  async logout(): Promise<void> {
    await delay(250);
    clearPersistedSession();
  }

  getActiveSession(): AuthSession | null {
    try {
      const raw =
        sessionStorage.getItem(SESSION_STORAGE_KEY) ??
        localStorage.getItem(SESSION_STORAGE_KEY);
      if (!raw) return null;

      const parsed = JSON.parse(raw) as AuthSession;
      if (!parsed?.token || !parsed?.user || !parsed?.expiresAt) {
        clearPersistedSession();
        return null;
      }

      if (new Date(parsed.expiresAt).getTime() <= Date.now()) {
        clearPersistedSession();
        return null;
      }

      return parsed;
    } catch {
      clearPersistedSession();
      return null;
    }
  }
}

export const authService: AuthService = new MockAuthService();

export const DEMO_OPERATOR_HINT = {
  email: SEEDED_DEMO_USER.email,
  password: SEEDED_DEMO_USER.password,
} as const;
