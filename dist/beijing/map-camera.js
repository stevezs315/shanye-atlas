/** Project the canvas and interactive overlays through the same camera. */
export function mapCamera(width, height, bounds, zoom, pan, {bearing, pitch}) {
  const [west, north, east, south] = bounds;
  const scale = Math.min(width / (east - west), height / (south - north)) * zoom;
  const cx = (west + east) / 2 + pan[0];
  const cy = (north + south) / 2 + pan[1];
  const halfWidth = width / 2;
  const halfHeight = height / 2;
  const distance = Math.max(430, height * 1.95);
  const cosX = Math.cos(pitch * Math.PI / 180);
  const sinX = Math.sin(pitch * Math.PI / 180);
  const cosZ = Math.cos(bearing * Math.PI / 180);
  const sinZ = Math.sin(bearing * Math.PI / 180);

  function toScreen([x, y], elevation = 0) {
    const dx = (x - cx) * scale;
    const dy = (y - cy) * scale;
    const z = elevation * scale;
    const rotatedX = dx * cosZ - dy * sinZ;
    const rotatedY = dx * sinZ + dy * cosZ;
    const depth = 1 - (rotatedY * sinX + z * cosX) / distance;
    if (depth < .08) return [NaN, NaN];
    return [halfWidth + rotatedX / depth, halfHeight + (rotatedY * cosX - z * sinX) / depth];
  }

  function fromScreen([x, y]) {
    const sy = y - halfHeight;
    const rotatedY = sy / (cosX + sy * sinX / distance);
    const rotatedX = (x - halfWidth) * (1 - rotatedY * sinX / distance);
    return [
      cx + (rotatedX * cosZ + rotatedY * sinZ) / scale,
      cy + (-rotatedX * sinZ + rotatedY * cosZ) / scale,
    ];
  }

  // The rotated plane has to cover the viewport, including its far corners.
  let padX = 0;
  let padY = 0;
  if (pitch || bearing) {
    const corners = [[0,0], [width,0], [0,height], [width,height]];
    for (const corner of corners) {
      const [x,y] = fromScreen(corner);
      padX = Math.max(padX, Math.abs(x-cx)*scale-halfWidth+1);
      padY = Math.max(padY, Math.abs(y-cy)*scale-halfHeight+1);
    }
    padX = Math.ceil(padX);
    padY = Math.ceil(padY);
  }
  const planeWidth = width + padX * 2;
  const planeHeight = height + padY * 2;
  return {
    scale, toScreen, fromScreen, padX, padY, planeWidth, planeHeight,
    viewBox: [cx - planeWidth / (2 * scale), cy - planeHeight / (2 * scale), planeWidth / scale, planeHeight / scale].join(' '),
    transform: pitch ? `perspective(${distance}px) rotateX(${pitch}deg) rotateZ(${bearing}deg)` : bearing ? `rotateZ(${bearing}deg)` : '',
  };
}
