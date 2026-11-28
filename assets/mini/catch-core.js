export const PARTS = ['rightWrist', 'leftWrist', 'rightAnkle', 'leftAnkle'];
export const ORDER = [
  'leftShoulder',
  'rightShoulder',
  'leftElbow',
  'rightElbow',
  'leftWrist',
  'rightWrist',
  'leftHip',
  'rightHip',
  'leftKnee',
  'rightKnee',
  'leftAnkle',
  'rightAnkle'
];
export const LEVELS = {
  easy: { lead: 2.4, window: 0.36, radius: 0.55, gap: 1.0, hands: true },
  normal: { lead: 1.8, window: 0.25, radius: 0.4, gap: 0.65 },
  hard: { lead: 1.2, window: 0.16, radius: 0.28, gap: 0.4 }
};
const finite = (p) =>
  p && Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.score);
export function normalize(points, usable = finite, anchor = 'torso') {
  const anchors =
    anchor === 'shoulders'
      ? ['leftShoulder', 'rightShoulder']
      : ['leftShoulder', 'rightShoulder', 'leftHip', 'rightHip'];
  if (
    anchors.some(
      (k) => !finite(points[k]) || !usable(points[k]) || points[k].score < 0.4
    )
  )
    return null;
  const shoulder = {
      x: (points.leftShoulder.x + points.rightShoulder.x) / 2,
      y: (points.leftShoulder.y + points.rightShoulder.y) / 2
    },
    hip =
      anchor === 'shoulders'
        ? shoulder
        : {
            x: (points.leftHip.x + points.rightHip.x) / 2,
            y: (points.leftHip.y + points.rightHip.y) / 2
          },
    scale =
      anchor === 'shoulders'
        ? Math.hypot(
            points.leftShoulder.x - points.rightShoulder.x,
            points.leftShoulder.y - points.rightShoulder.y
          )
        : Math.hypot(shoulder.x - hip.x, shoulder.y - hip.y);
  if (scale < 1e-5) return null;
  const out = {};
  for (const [k, p] of Object.entries(points))
    if (finite(p) && usable(p) && p.score >= 0.4)
      out[k] = {
        x: (p.x - hip.x) / scale,
        y: (hip.y - p.y) / scale,
        score: Math.min(...anchors.map((k) => points[k].score), p.score)
      };
  return { points: out, hip, origin: hip, scale, anchor };
}
export function sourceFrame(source, frame, anchor = 'torso') {
  if (
    source.coordinateSystem !== 'image-pixels' ||
    source.source?.mirrored !== false ||
    !Array.isArray(source.jointOrder)
  )
    throw Error('参照座標・左右の形式を確認できません');
  const estimated = frame.estimated;
  if (typeof estimated === 'string') return null;
  const points = {};
  for (let i = 0; i < source.jointOrder.length; i++) {
    const k = source.jointOrder[i],
      p = frame.pose?.[i];
    if (!p || estimated?.includes(i) || estimated?.includes(k)) continue;
    points[k] = { x: p[0], y: p[1], score: p[2] };
  }
  return normalize(points, finite, anchor);
}
export function generateChart(
  source,
  { level = 'easy', handsOnly = false } = {}
) {
  const cfg = LEVELS[level];
  if (!cfg) throw Error('INVALID_LEVEL');
  const frames = source.frames;
  if (!Array.isArray(frames) || frames.length < 3)
    throw Error('参照関節データが不足しています');
  for (let i = 0; i < frames.length; i++)
    if (
      !Number.isFinite(frames[i].time) ||
      (i && frames[i].time <= frames[i - 1].time)
    )
      throw Error('INVALID_TIMESTAMPS');
  const anchor = cfg.hands || handsOnly ? 'shoulders' : 'torso',
    normalized = frames.map((f) => sourceFrame(source, f, anchor)),
    candidates = [],
    parts = cfg.hands || handsOnly ? PARTS.slice(0, 2) : PARTS;
  for (const part of parts) {
    const points = normalized.map((n, i) =>
      n?.points[part]
        ? { ...n.points[part], time: frames[i].time, index: i }
        : null
    );
    for (let i = 2; i < points.length - 2; i++) {
      const p = points[i],
        a = points[i - 2],
        b = points[i + 2];
      if (
        !p ||
        !a ||
        !b ||
        p.time < cfg.lead + 0.25 ||
        p.score < 0.65 ||
        b.time - a.time > 0.3
      )
        continue;
      const vx = (p.x - a.x) / (p.time - a.time),
        vy = (p.y - a.y) / (p.time - a.time),
        wx = (b.x - p.x) / (b.time - p.time),
        wy = (b.y - p.y) / (b.time - p.time),
        speed = Math.hypot(vx, vy),
        nextSpeed = Math.hypot(wx, wy),
        turn = (vx * wx + vy * wy) / (speed * nextSpeed || 1),
        extent = Math.hypot(p.x, p.y - 0.6);
      if (
        speed < 0.3 ||
        extent < 0.35 ||
        !(turn < 0.35 || (speed > nextSpeed * 1.7 && speed > 0.9))
      )
        continue;
      candidates.push({
        part,
        time: p.time,
        frameIndex: i,
        target: { x: p.x, y: p.y },
        confidence: p.score,
        weight: speed * (1 - turn) + extent * 0.2,
        provenance: 'source-observed-2d'
      });
    }
  }
  const selected = [];
  for (const c of candidates.sort(
    (a, b) => b.weight - a.weight || a.time - b.time
  )) {
    if (
      selected.some(
        (n) =>
          (n.part === c.part && Math.abs(n.time - c.time) < cfg.gap) ||
          (level !== 'hard' && Math.abs(n.time - c.time) < 0.32)
      )
    )
      continue;
    if (
      level === 'hard' &&
      selected.filter((n) => Math.abs(n.time - c.time) < 0.06).length >= 2
    )
      continue;
    selected.push(c);
  }
  const notes = selected
    .sort((a, b) => a.time - b.time || a.part.localeCompare(b.part))
    .map((n, i) => ({
      ...n,
      id: 'note-' + i,
      spawn: n.time - cfg.lead,
      status: 'pending'
    }));
  return {
    schema: 'hilfe-revo-catch-chart-v1',
    sourceId: source.source.id,
    sourceHash: source.source.hash,
    videoHash: source.source.videoHash,
    frameIndexBase: 0,
    duration: source.duration,
    level,
    anchor,
    handsOnly: cfg.hands || handsOnly,
    notes,
    stats: {
      referenceFrames: frames.length,
      normalizedFrames: normalized.filter(Boolean).length,
      targets: notes.length,
      excludedOrMissingFrames: normalized.filter((n) => !n).length
    },
    sourceAccuracyVerified: false
  };
}
export function matchingPoint(note, pose, rules = {}) {
  const point = pose?.points?.[note.part];
  if (finite(point) && point.score >= 0.5)
    return { point: point, target: note.target, assisted: false };
  if (rules.allowElbowAssist && note.assistPart && note.assistTarget) {
    const assistPoint = pose?.points?.[note.assistPart];
    if (finite(assistPoint) && assistPoint.score >= 0.65)
      return { point: assistPoint, target: note.assistTarget, assisted: true };
  }
  return null;
}
// A catch must meet both the time window and the spatial tolerance.
export function grade(note, pose, time, level, rules) {
  const criteria = rules || LEVELS[level],
    matched = matchingPoint(note, pose, criteria),
    timeError = Math.abs(time - note.time);
  if (
    !criteria ||
    !matched ||
    matched.point.score > 1 ||
    !Number.isFinite(time) ||
    !Number.isFinite(note.time) ||
    timeError > criteria.window
  )
    return null;
  const error = Math.hypot(
    matched.point.x - matched.target.x,
    matched.point.y - matched.target.y
  );
  if (error > criteria.radius) return null;
  if (criteria.requireFullPose) {
    const keys = ['leftElbow', 'rightElbow', 'leftKnee', 'rightKnee'];
    if (
      keys.some(
        (joint) =>
          !finite(pose?.points?.[joint]) ||
          pose.points[joint].score < 0.5 ||
          !note.poseTarget?.[joint]
      )
    )
      return null;
    const bodyError =
      keys.reduce(
        (sum, joint) =>
          sum +
          Math.hypot(
            pose.points[joint].x - note.poseTarget[joint].x,
            pose.points[joint].y - note.poseTarget[joint].y
          ),
        0
      ) / keys.length;
    if (bodyError > 0.55) return null;
  }
  return timeError <= 0.055 && error < criteria.radius * 0.42
    ? 'PERFECT'
    : timeError <= criteria.window * 0.5 && error < criteria.radius * 0.72
      ? 'JUST'
      : 'GREAT';
}

export class CatchRound {
  constructor(chart) {
    this.chart = structuredClone(chart);
    this.notes = this.chart.notes;
    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.judgments = [];
    this.lastTime = 0;
  }
  submit(pose, time, { ageMs = 0 } = {}) {
    if (
      !Number.isFinite(time) ||
      !Number.isFinite(ageMs) ||
      ageMs > 400 ||
      ageMs < 0
    )
      return [];
    const hits = [];
    for (const n of this.notes) {
      if (n.status !== 'pending') continue;
      const rules = n.rules || this.chart.rules || LEVELS[this.chart.level];
      if (
        Math.abs(time - n.time) <= rules.window &&
        matchingPoint(n, pose, rules) &&
        (!rules.requireFullPose ||
          ['leftElbow', 'rightElbow', 'leftKnee', 'rightKnee'].every(
            (k) => finite(pose?.points?.[k]) && pose.points[k].score >= 0.5
          ))
      )
        n.trackedInWindow = true;
      const result = grade(
        n,
        pose,
        time,
        this.chart.level,
        n.rules || this.chart.rules
      );
      if (!result) continue;
      n.status = result;
      const match = matchingPoint(n, pose, n.rules || this.chart.rules);
      n.assisted = match.assisted;
      n.error = Math.hypot(
        match.point.x - match.target.x,
        match.point.y - match.target.y
      );
      n.offset = time - n.time;
      this.score += { PERFECT: 1000, JUST: 800, GREAT: 500 }[result];
      this.combo++;
      this.maxCombo = Math.max(this.combo, this.maxCombo);
      const hit = { ...n };
      this.judgments.push(hit);
      hits.push(hit);
    }
    this.recount();
    return hits;
  }
  expire(time, tracking) {
    const out = [];
    for (const n of this.notes)
      if (
        n.status === 'pending' &&
        time >
          n.time +
            (n.rules || this.chart.rules || LEVELS[this.chart.level]).window +
            0.4
      ) {
        const fresh =
          n.trackedInWindow ||
          (!(n.rules || this.chart.rules)?.requireFullPose &&
            tracking &&
            Math.abs(tracking.time - n.time) < 0.6 &&
            tracking.parts.includes(n.part));
        n.status = fresh ? 'MISS' : 'UNTRACKED';
        if (fresh) this.combo = 0;
        this.judgments.push({ ...n });
        out.push({ ...n });
      }
    this.lastTime = time;
    this.recount();
    return out;
  }
  recount() {
    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    for (const n of this.notes) {
      if (n.status === 'MISS') this.combo = 0;
      else if (['PERFECT', 'JUST', 'GREAT'].includes(n.status)) {
        this.score += { PERFECT: 1000, JUST: 800, GREAT: 500 }[n.status];
        this.combo++;
        this.maxCombo = Math.max(this.maxCombo, this.combo);
      }
    }
  }
  result() {
    return {
      score: this.score,
      maxCombo: this.maxCombo,
      total: this.notes.length,
      parts: Object.fromEntries(
        PARTS.map((p) => {
          const notes = this.notes.filter((n) => n.part === p),
            scored = notes.filter(
              (n) => !['pending', 'UNTRACKED', 'SKIPPED'].includes(n.status)
            ),
            hits = scored.filter((n) => n.status !== 'MISS');
          return [
            p,
            {
              total: notes.length,
              scored: scored.length,
              hits: hits.length,
              untracked: notes.filter((n) => n.status === 'UNTRACKED').length,
              rate: scored.length ? hits.length / scored.length : null
            }
          ];
        })
      )
    };
  }
}
export function screenPoint(point, calibration, mirror = true) {
  return {
    x: calibration.x + (mirror ? -1 : 1) * point.x * calibration.scale,
    y: calibration.y - point.y * (calibration.scaleY ?? calibration.scale)
  };
}
export function pathPoint(note, time, calibration, mirror = true, lead = 1.8) {
  const end = screenPoint(note.target, calibration, mirror),
    a = Math.max(0, Math.min(1, (time - note.spawn) / lead));
  const start = note.part.endsWith('Wrist')
    ? { x: end.x, y: -0.12 }
    : { x: note.part.startsWith('right') ? 1.12 : -0.12, y: end.y };
  return {
    x: start.x + (end.x - start.x) * a,
    y: start.y + (end.y - start.y) * a,
    progress: a,
    end
  };
}
export const ICONS = {
  BODY: {
    rightWrist: 'handR',
    leftWrist: 'handL',
    rightAnkle: 'footR',
    leftAnkle: 'footL'
  },
  FRUITS: {
    rightWrist: '🍋',
    leftWrist: '🍓',
    rightAnkle: '🍇',
    leftAnkle: '🍒'
  },
  SWEETS: {
    rightWrist: '🍭',
    leftWrist: '🍩',
    rightAnkle: '🧁',
    leftAnkle: '🍬'
  }
};
export function safePreferences(v = {}) {
  const level = LEVELS[v.level] ? v.level : 'easy',
    preset =
      Object.hasOwn(ICONS, v.preset) || v.preset === 'CUSTOM'
        ? v.preset
        : 'BODY',
    allowed = new Set(Object.values(ICONS).flatMap(Object.values));
  return {
    level,
    preset,
    mirror: v.mirror !== false,
    handsOnly: !!v.handsOnly,
    reduced: !!v.reduced,
    custom: Object.fromEntries(
      PARTS.map((p) => [
        p,
        allowed.has(v.custom?.[p]) ? v.custom[p] : ICONS.BODY[p]
      ])
    )
  };
}
