const levels = {
  easy: { lead: 2.0, window: 0.38, radius: 0.43, gap: 2.0 },
  normal: { lead: 1.65, window: 0.28, radius: 0.32, gap: 1.65 },
  hard: { lead: 1.35, window: 0.19, radius: 0.24, gap: 1.35 }
};
export function makeChart(seconds, level) {
  const rules = levels[level] || levels.normal,
    notes = [];
  const positions = [
    [0.72, 0.1],
    [0.9, 0.55],
    [0.47, 0.8],
    [1.03, -0.27],
    [0.72, -0.52],
    [0.4, 0.17]
  ];
  for (
    let time = rules.lead + 0.45, index = 0;
    time < seconds - rules.window - 0.25;
    time += rules.gap, index++
  ) {
    const sign = index % 2 ? -1 : 1,
      [x, y] = positions[Math.floor(index / 2) % positions.length];
    notes.push({
      id: 'mini-' + index,
      part: sign === 1 ? 'rightWrist' : 'leftWrist',
      target: { x: x * sign, y },
      spawn: time - rules.lead,
      time
    });
  }
  return {
    engine: 'haw-mini-local-v1',
    sourceId: 'local-original',
    level,
    duration: seconds,
    rules,
    notes
  };
}
export const pointInArena = (p, box, width, height, mirror) => ({
  x: box.x + (mirror ? 1 - p.x / width : p.x / width) * box.width,
  y: box.y + (p.y / height) * box.height
});
export function fitCameraTargets(notes, pose, width, height) {
  const direction =
    Math.sign(pose.points.rightShoulder.x - pose.points.leftShoulder.x) || 1;
  const margin = 0.08;
  for (const { target } of notes) {
    target.x = Math.max(
      (width * margin - pose.origin.x) / pose.scale,
      Math.min(
        (width * (1 - margin) - pose.origin.x) / pose.scale,
        target.x * direction
      )
    );
    target.y = Math.max(
      (pose.origin.y - height * (1 - margin)) / pose.scale,
      Math.min((pose.origin.y - height * margin) / pose.scale, target.y)
    );
  }
}
export function contain(w, h, vw, vh) {
  const ratio = Math.min(w / vw, h / vh),
    width = vw * ratio,
    height = vh * ratio;
  return { x: (w - width) / 2, y: (h - height) / 2, width, height };
}
