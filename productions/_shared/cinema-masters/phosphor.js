// From Cinema's Canvas 2D browser port of Oscilloscope Math; not the original Python engine.
export function createPhosphor(ctx) {
function drawPhosphorPath(points, color, glowColor, width) {
  if (points.length < 2) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // Wide phosphor halo
  ctx.strokeStyle = glowColor;
  ctx.lineWidth = width * 4.5;
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
  ctx.stroke();

  // Mid glow
  ctx.strokeStyle = color;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = width * 2.1;
  ctx.stroke();

  // Hot white-tinted beam core
  ctx.strokeStyle = '#eafff5';
  ctx.globalAlpha = 0.92;
  ctx.lineWidth = Math.max(1.2, width * 0.75);
  ctx.stroke();
  ctx.restore();
}

return drawPhosphorPath;
}
