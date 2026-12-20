export function getUpcomingCommunityEvents(events, now = Date.now()) {
  if (!Array.isArray(events)) throw new TypeError("A lista de eventos precisa ser um array.");

  const nowTimestamp = now instanceof Date ? now.getTime() : Number(now);
  if (!Number.isFinite(nowTimestamp)) throw new TypeError("A data de referência dos eventos é inválida.");

  return events
    .filter(event => {
      const startsAt = Date.parse(event.starts_at);
      return event.status === "scheduled" && Number.isFinite(startsAt) && startsAt > nowTimestamp;
    })
    .sort((first, second) => Date.parse(first.starts_at) - Date.parse(second.starts_at));
}

export function getActiveCommunityChallenges(challenges, now = Date.now()) {
  if (!Array.isArray(challenges)) throw new TypeError("A lista de desafios precisa ser um array.");

  const nowTimestamp = now instanceof Date ? now.getTime() : Number(now);
  if (!Number.isFinite(nowTimestamp)) throw new TypeError("A data de referência dos desafios é inválida.");

  return challenges.filter(challenge => {
    if (!challenge.active) return false;
    const startsAt = challenge.starts_at ? Date.parse(challenge.starts_at) : null;
    const endsAt = challenge.ends_at ? Date.parse(challenge.ends_at) : null;
    if (startsAt !== null && (!Number.isFinite(startsAt) || startsAt > nowTimestamp)) return false;
    if (endsAt !== null && (!Number.isFinite(endsAt) || endsAt < nowTimestamp)) return false;
    return true;
  });
}
