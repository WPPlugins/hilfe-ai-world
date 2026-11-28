// Shared policy: no DOM, camera, game runtime, account or backend dependencies.
export function difficultyDecision({
  enabled = false,
  successes = 0,
  observations = 0,
  minimum = 8,
  thresholds = { harder: 0.9, maintain: 0.7, widen: 0.5 }
} = {}) {
  if (
    !enabled ||
    !Number.isInteger(observations) ||
    observations < minimum ||
    !Number.isInteger(successes) ||
    successes < 0 ||
    successes > observations
  )
    return null;
  const valid =
    Number.isFinite(thresholds.harder) &&
    Number.isFinite(thresholds.maintain) &&
    Number.isFinite(thresholds.widen) &&
    thresholds.harder <= 1 &&
    thresholds.harder > thresholds.maintain &&
    thresholds.maintain > thresholds.widen &&
    thresholds.widen >= 0;
  const t = valid ? thresholds : { harder: 0.9, maintain: 0.7, widen: 0.5 },
    rate = successes / observations;
  const kind =
    rate >= t.harder
      ? 'harder'
      : rate >= t.maintain
        ? 'keep'
        : rate >= t.widen
          ? 'wider'
          : 'easier';
  return {
    kind,
    rate,
    rangeFactor: kind === 'harder' ? 0.95 : kind === 'keep' ? 1 : 1.1,
    densityFactor: kind === 'easier' ? 0.67 : 1,
    extraLead: kind === 'easier' ? 0.6 : 0,
    changeLevel: false
  };
}
