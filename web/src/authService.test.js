import test from "node:test";
import assert from "node:assert/strict";
import { AUTH_SCREEN_ENABLED, validateSignup, verifyRecoveryOtp } from "./authService.js";

test("real account authentication screen is enabled", () => {
  assert.equal(AUTH_SCREEN_ENABLED, true);
});

const signupFields = username => ({
  name: "Pessoa Fortalfy",
  username,
  kind: "cliente",
  birthDate: "1990-01-01",
  acceptedTerms: true,
  goals: ["forca"],
  interests: ["feed"],
});

test("signup accepts usernames with dots and underscores up to 30 characters", () => {
  assert.deepEqual(validateSignup(signupFields("leblon.fit_2030"), new Date(2024, 0, 1)), {});
  assert.deepEqual(validateSignup(signupFields("a".repeat(30)), new Date(2024, 0, 1)), {});
});

test("signup rejects usernames outside the allowed length and character set", () => {
  assert.ok(validateSignup(signupFields("ab"), new Date(2024, 0, 1)).username);
  assert.ok(validateSignup(signupFields("a".repeat(31)), new Date(2024, 0, 1)).username);
  assert.ok(validateSignup(signupFields("name with spaces"), new Date(2024, 0, 1)).username);
});

test("recovery OTP normalizes the email and token and requests a recovery session", async () => {
  let received;
  const expected = { session: { access_token: "session-token" } };
  const client = { auth: { verifyOtp: async input => { received = input; return { data: expected, error: null }; } } };
  const result = await verifyRecoveryOtp(client, " pessoa@example.com ", " 12 34 56 ");
  assert.deepEqual(received, { email: "pessoa@example.com", token: "123456", type: "recovery" });
  assert.equal(result, expected);
});

test("recovery OTP rejects missing email or token before calling Supabase", async () => {
  let called = false;
  const client = { auth: { verifyOtp: async () => { called = true; return {}; } } };
  await assert.rejects(verifyRecoveryOtp(client, "", "123456"), /e-mail e o c/);
  await assert.rejects(verifyRecoveryOtp(client, "pessoa@example.com", ""), /e-mail e o c/);
  assert.equal(called, false);
});
