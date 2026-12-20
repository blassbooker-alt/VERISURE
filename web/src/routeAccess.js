export function getRouteAccessStatus({
  authReady,
  session,
  profile,
  profileError,
  requiredRole,
  allowedKinds = [],
  requireApproved = false,
}) {
  if (!authReady) return "loading-session";
  const user = session?.user;
  if (!user?.id) return "unauthenticated";
  if (requiredRole && user.app_metadata?.role !== requiredRole) return "forbidden";
  if (!allowedKinds.length) return "allowed";
  if (profile?.id !== user.id) return profileError ? "profile-error" : "loading-profile";
  if (!allowedKinds.includes(profile.kind) || (requireApproved && profile.partnerApproved !== true)) {
    return "forbidden";
  }
  return "allowed";
}
