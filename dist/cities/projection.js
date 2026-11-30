export function cityProjection([longitude, latitude]) {
  const xScale = Math.cos(latitude * Math.PI / 180) * 111320;
  return ([lon,lat]) => [(lon - longitude) * xScale, (latitude - lat) * 111132];
}
