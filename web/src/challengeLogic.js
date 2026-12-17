export function calculateChallengeProgress(checkIns, durationDays) {
  const uniqueDays = new Set((checkIns || []).map(item => item.checkin_date)).size;
  const duration = Math.max(1, Number(durationDays) || 1);
  return {
    completedDays: uniqueDays,
    percent: Math.min(100, Math.round((uniqueDays / duration) * 100)),
  };
}

export function isChallengeCheckInToday(checkIns, today) {
  return (checkIns || []).some(item => item.checkin_date === today);
}
