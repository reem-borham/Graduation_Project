import assert from 'node:assert/strict';
import test from 'node:test';

// Provide minimal in-memory Web Storage polyfills for Node verification
function createStorageMock(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };
}

Object.assign(globalThis, {
  localStorage: createStorageMock(),
  sessionStorage: createStorageMock(),
});

const {
  validateEmail,
  validateFullName,
  validateLoginPassword,
  validateNewPassword,
  validateConfirmPassword,
  evaluatePasswordStrength,
} = await import('../src/utils/validation.ts');

const { authService, AuthError, DEMO_OPERATOR_HINT } = await import(
  '../src/services/authService.ts'
);

test('validation helpers enforce field rules accurately', () => {
  assert.equal(validateEmail(''), 'Email address is required.');
  assert.equal(validateEmail('invalid-email'), 'Please enter a valid email address.');
  assert.equal(validateEmail('operator@aethergrid.io'), undefined);

  assert.equal(validateFullName('A'), 'Full name must be at least 2 characters.');
  assert.equal(validateFullName('Elena Vance'), undefined);

  assert.equal(validateLoginPassword('123'), 'Password must be at least 6 characters.');
  assert.equal(validateLoginPassword('123456'), undefined);

  assert.equal(validateNewPassword('short1'), 'Password must be at least 8 characters.');
  assert.equal(
    validateNewPassword('onlyletters'),
    'Include at least one letter and one number.'
  );
  assert.equal(validateNewPassword('GridPass#2026'), undefined);

  assert.equal(
    validateConfirmPassword('GridPass#2026', 'Mismatch#2026'),
    'Passwords do not match.'
  );
  assert.equal(validateConfirmPassword('GridPass#2026', 'GridPass#2026'), undefined);

  assert.equal(evaluatePasswordStrength('TwinGrid#2026').score, 4);
});

test('mock authService supports login, rememberMe storage, register, reset, and logout', async () => {
  localStorage.clear();
  sessionStorage.clear();

  // Invalid credentials rejected
  await assert.rejects(
    () =>
      authService.login({
        email: DEMO_OPERATOR_HINT.email,
        password: 'WrongPassword1',
        rememberMe: false,
      }),
    (err: unknown) => err instanceof AuthError && err.code === 'INVALID_CREDENTIALS'
  );

  // Demo login with rememberMe: false uses sessionStorage
  const sessionNoRemember = await authService.login({
    email: DEMO_OPERATOR_HINT.email,
    password: DEMO_OPERATOR_HINT.password,
    rememberMe: false,
  });
  assert.equal(sessionNoRemember.user.email, DEMO_OPERATOR_HINT.email);
  assert.ok(sessionStorage.getItem('aethergrid_mock_session_v1'));
  assert.equal(localStorage.getItem('aethergrid_mock_session_v1'), null);

  await authService.logout();
  assert.equal(authService.getActiveSession(), null);

  // Register new user
  const regSession = await authService.register({
    fullName: 'Alex Mercer',
    email: 'alex@aethergrid.io',
    password: 'GridPass#2026',
  });
  assert.equal(regSession.user.fullName, 'Alex Mercer');
  assert.ok(localStorage.getItem('aethergrid_mock_session_v1'));

  // Duplicate email rejected
  await assert.rejects(
    () =>
      authService.register({
        fullName: 'Alex Clone',
        email: 'alex@aethergrid.io',
        password: 'GridPass#2026',
      }),
    (err: unknown) => err instanceof AuthError && err.code === 'EMAIL_IN_USE'
  );

  await authService.logout();

  // Forgot + Reset password flow
  const resetInfo = await authService.requestPasswordReset('alex@aethergrid.io');
  assert.equal(resetInfo.email, 'alex@aethergrid.io');
  assert.ok(resetInfo.simulatedResetToken.startsWith('rst_'));

  await authService.resetPassword({
    email: resetInfo.email,
    token: resetInfo.simulatedResetToken,
    newPassword: 'NewGrid#2026',
  });

  // Old password should fail; new password should succeed
  await assert.rejects(() =>
    authService.login({
      email: 'alex@aethergrid.io',
      password: 'GridPass#2026',
      rememberMe: true,
    })
  );

  const reLogin = await authService.login({
    email: 'alex@aethergrid.io',
    password: 'NewGrid#2026',
    rememberMe: true,
  });
  assert.equal(reLogin.user.email, 'alex@aethergrid.io');
  assert.ok(authService.getActiveSession());

  await authService.logout();
  assert.equal(authService.getActiveSession(), null);
});
