import { normalize, screenPoint, ICONS } from './catch-core.js';
import { difficultyDecision } from './difficulty-policy050.js';
export { screenPoint, ICONS };
export const JOINTS = [
  'leftShoulder',
  'rightShoulder',
  'leftElbow',
  'rightElbow',
  'leftWrist',
  'rightWrist'
];
// Only start a round with recent landmarks and enough room to see both wrists.
export function readiness(points, { width, height, ageMs = Infinity } = {}) {
  const isVisible = (joint) => {
    const point = points?.[joint];
    return (
      point &&
      Number.isFinite(point.x) &&
      Number.isFinite(point.y) &&
      Number.isFinite(point.score) &&
      point.score <= 1 &&
      point.score >= 0.5 &&
      point.x >= width * 0.015 &&
      point.x <= width * 0.985 &&
      point.y >= height * 0.015 &&
      point.y <= height * 0.985
    );
  };
  if (!width || !height) return { ready: false, reason: 'video' };
  if (ageMs > 400 || ageMs < 0 || !Number.isFinite(ageMs))
    return { ready: false, reason: 'slow' };
  if (!isVisible('leftShoulder') || !isVisible('rightShoulder'))
    return { ready: false, reason: 'shoulders' };
  const shoulderFraction =
    Math.hypot(
      points.leftShoulder.x - points.rightShoulder.x,
      points.leftShoulder.y - points.rightShoulder.y
    ) / width;
  if (shoulderFraction < 0.16) return { ready: false, reason: 'far' };
  if (shoulderFraction > 0.8) return { ready: false, reason: 'close' };
  const missing = JOINTS.filter((joint) => !isVisible(joint));
  return {
    ready: missing.length === 0,
    reason: missing.length ? 'hands' : 'ready',
    missing,
    shoulderFraction
  };
}
export function bodyPose(points, meta = {}) {
  if (!meta.width || !meta.height || meta.ageMs > 400) return null;
  const usable = (point) =>
    point &&
    point.x >= 0 &&
    point.x <= meta.width &&
    point.y >= 0 &&
    point.y <= meta.height &&
    point.score >= 0.5;
  const pose = normalize(points, usable, 'shoulders');
  if (!pose) return null;
  pose.tilt = pose.points.rightShoulder.y - pose.points.leftShoulder.y;
  return pose;
}
export function gradeError(note, pose) {
  if (!pose) return null;
  const usable = (p) =>
    p &&
    Number.isFinite(p.x) &&
    Number.isFinite(p.y) &&
    p.score >= 0.5 &&
    p.score <= 1;
  const error = (p, t) => Math.hypot(p.x - t.x, p.y - t.y);
  if (note.part === 'both') {
    if (
      !['rightWrist', 'leftWrist'].every(
        (k) => usable(pose.points[k]) && note.targets?.[k]
      )
    )
      return null;
    return Math.max(
      ...['rightWrist', 'leftWrist'].map((k) =>
        error(pose.points[k], note.targets[k])
      )
    );
  }
  if (note.part === 'upper') {
    if (
      !JOINTS.every((k) => usable(pose.points[k])) ||
      !Number.isFinite(pose.tilt)
    )
      return null;
    return Math.abs(pose.tilt - note.tilt) * 2;
  }
  const p = pose.points[note.part];
  return usable(p) ? error(p, note.target) : null;
}
export function judgment(offset, error, rules) {
  if (
    !Number.isFinite(offset) ||
    !Number.isFinite(error) ||
    error < 0 ||
    Math.abs(offset) > rules.window ||
    error > rules.radius
  )
    return null;
  return Math.abs(offset) <= 0.055 && error < rules.radius * 0.42
    ? 'PERFECT'
    : Math.abs(offset) <= rules.window * 0.5 && error < rules.radius * 0.72
      ? 'JUST'
      : 'GREAT';
}
export class MiniRound {
  constructor(chart, { adaptive = false } = {}) {
    this.chart = structuredClone(chart);
    this.notes = this.chart.notes.map((n) => ({
      ...n,
      status: 'pending',
      rules: { ...chart.rules }
    }));
    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.judgments = [];
    this.adaptive = adaptive;
    this.lastAdjustment = 0;
    this.changes = 0;
  }
  submit(pose, time, { ageMs = 0 } = {}) {
    if (
      !Number.isFinite(time) ||
      !Number.isFinite(ageMs) ||
      ageMs > 400 ||
      ageMs < 0
    )
      return [];
    const out = [];
    for (const n of this.notes) {
      if (n.status !== 'pending' || Math.abs(time - n.time) > n.rules.window)
        continue;
      const error = gradeError(n, pose);
      if (error === null) continue;
      n.tracked = true;
      const status = judgment(time - n.time, error, n.rules);
      if (!status) continue;
      Object.assign(n, { status, error, offset: time - n.time });
      this.judgments.push(n);
      this.score += { PERFECT: 1000, JUST: 800, GREAT: 500 }[status];
      this.combo++;
      this.maxCombo = Math.max(this.maxCombo, this.combo);
      out.push(n);
    }
    return out;
  }
  expire(time) {
    const out = [];
    for (const n of this.notes)
      if (n.status === 'pending' && time > n.time + n.rules.window + 0.1) {
        n.status = n.tracked ? 'MISS' : 'UNTRACKED';
        if (n.status === 'MISS') this.combo = 0;
        this.judgments.push(n);
        out.push(n);
      }
    return out;
  }
  adjust(time) {
    if (!this.adaptive || time - this.lastAdjustment < 8) return null;
    const recent = this.judgments
      .filter((n) => n.status !== 'UNTRACKED')
      .slice(-10);
    const decision = difficultyDecision({
      enabled: true,
      observations: recent.length,
      successes: recent.filter((n) => n.status !== 'MISS').length,
      minimum: 3
    });
    if (!decision) return null;
    this.lastAdjustment = time;
    const base = this.chart.rules;
    for (const n of this.notes) {
      if (n.status !== 'pending' || n.spawn < time + 0.5) continue;
      n.rules.radius = Math.max(
        base.radius * 0.85,
        Math.min(base.radius * 1.4, n.rules.radius * decision.rangeFactor)
      );
      if (decision.kind === 'easier') {
        n.spawn = Math.max(time + 0.5, n.spawn - 0.3);
        n.rules.lead = n.time - n.spawn;
      }
    }
    if (decision.kind !== 'keep') this.changes++;
    return decision;
  }
  result() {
    return {
      score: this.score,
      maxCombo: this.maxCombo,
      total: this.notes.length,
      counts: Object.fromEntries(
        ['PERFECT', 'JUST', 'GREAT', 'MISS', 'UNTRACKED'].map((k) => [
          k,
          this.notes.filter((n) => n.status === k).length
        ])
      ),
      evidence: this.notes.map((n) => ({
        id: n.id,
        status: n.status,
        offset: n.offset ?? null,
        error: n.error ?? null
      })),
      adaptive: this.adaptive,
      changes: this.changes
    };
  }
}
export function safeSettings(v = {}) {
  return {
    level: Math.max(1, Math.min(5, Math.round(Number(v.level) || 1))),
    auto: v.auto === true,
    preset: ['BODY', 'FRUITS', 'SWEETS'].includes(v.preset) ? v.preset : 'BODY',
    mirror: v.mirror !== false,
    reduced: v.reduced !== false
  };
}
export function bestKey(chart, auto) {
  return JSON.stringify([
    chart.sourceId,
    chart.level,
    chart.engine,
    auto ? 'adaptive' : 'fixed'
  ]);
}
export function renderTarget(note) {
  if (note.part === 'both')
    return {
      x: (note.targets.leftWrist.x + note.targets.rightWrist.x) / 2,
      y: (note.targets.leftWrist.y + note.targets.rightWrist.y) / 2
    };
  return note.target;
}
