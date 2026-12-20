import assert from "node:assert/strict";
import test from "node:test";
import { getRouteAccessStatus } from "../src/routeAccess.js";

const session = {
  user: {
    id: "user-1",
    app_metadata: {},
  },
};

test("route access waits for session validation and redirects signed-out users", () => {
  assert.equal(getRouteAccessStatus({ authReady: false }), "loading-session");
  assert.equal(getRouteAccessStatus({ authReady: true }), "unauthenticated");
});

test("admin routes require the trusted app metadata role", () => {
  assert.equal(getRouteAccessStatus({
    authReady: true,
    session,
    requiredRole: "admin",
  }), "forbidden");
  assert.equal(getRouteAccessStatus({
    authReady: true,
    session: { user: { ...session.user, app_metadata: { role: "admin" } } },
    requiredRole: "admin",
  }), "allowed");
});

test("partner routes wait for the signed-in user's profile and approval", () => {
  assert.equal(getRouteAccessStatus({
    authReady: true,
    session,
    allowedKinds: ["personal"],
    requireApproved: true,
  }), "loading-profile");
  assert.equal(getRouteAccessStatus({
    authReady: true,
    session,
    profile: { id: "user-2", kind: "personal", partnerApproved: true },
    allowedKinds: ["personal"],
    requireApproved: true,
  }), "loading-profile");
  assert.equal(getRouteAccessStatus({
    authReady: true,
    session,
    profile: { id: "user-1", kind: "personal", partnerApproved: false },
    allowedKinds: ["personal"],
    requireApproved: true,
  }), "forbidden");
  assert.equal(getRouteAccessStatus({
    authReady: true,
    session,
    profile: { id: "user-1", kind: "personal", partnerApproved: true },
    allowedKinds: ["personal"],
    requireApproved: true,
  }), "allowed");
});

test("a failed profile lookup stays blocked and is distinguishable from loading", () => {
  assert.equal(getRouteAccessStatus({
    authReady: true,
    session,
    profileError: "Falha ao carregar o perfil.",
    allowedKinds: ["academia"],
  }), "profile-error");
});
