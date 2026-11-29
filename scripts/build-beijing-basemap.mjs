/**
 * Convert the prepared OpenMapTiles vector tiles into simplified SVG geometry.
 * npm install @mapbox/vector-tile pbf; node scripts/build-beijing-basemap.mjs /path/to/tiles
 * Tiles must be named z-x-y.pbf. Only the selected map layers are distributed.
 */
import {readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {VectorTile} from '@mapbox/vector-tile';
import {PbfReader} from 'pbf';

const sourceDirectory = process.argv[2];
if (!sourceDirectory) throw new Error('Pass a directory containing the vector tiles.');
const result = {city: {}, regional: {}};
const visibleLayers = ['landcover', 'landuse', 'water', 'waterway', 'transportation'];

function layerFor(layer, feature, zoom) {
  const kind = feature.properties.class;
  switch (layer) {
    case 'landcover': return ['grass', 'wood'].includes(kind) ? 'greens' : null;
    case 'landuse': return zoom === 10 && ['residential', 'commercial'].includes(kind) ? 'urban' : null;
    case 'water': return ['lake', 'river', 'pond', 'reservoir'].includes(kind) ? 'lakes' : null;
    case 'waterway': return ['river', 'canal'].includes(kind) ? 'rivers' : null;
    case 'transportation':
      if (['motorway', 'trunk', 'primary'].includes(kind)) return 'main';
      if (zoom === 12 && ['secondary', 'tertiary'].includes(kind)) return 'roads';
      return null;
    default: return null;
  }
}

function pathFor(feature, tileX, tileY, zoom) {
  const world = feature.extent * 2 ** zoom;
  return feature.loadGeometry().map((ring) => {
    const points = [];
    for (const p of ring) {
      const lon = (p.x + tileX * feature.extent) / world * 360 - 180;
      const merc = Math.PI * (1 - 2 * (p.y + tileY * feature.extent) / world);
      const lat = Math.atan(Math.sinh(merc)) * 180 / Math.PI;
      const current = [Math.round((lon - 115.7) * 7700), Math.round((40.65 - lat) * 10000)];
      const last = points.at(-1);
      if (!last || Math.hypot(current[0] - last[0], current[1] - last[1]) > (zoom === 10 ? 10 : 2)) points.push(current);
    }
    if (points.length <= (feature.type === 3 ? 3 : 1)) return '';
    return 'M' + points.map((p) => p.join(',')).join('L') + (feature.type === 3 ? 'Z' : '');
  }).join('');
}

for (const filename of readdirSync(sourceDirectory)) {
  const match = /^(10|12)-(\d+)-(\d+)\.pbf$/.exec(filename);
  if (!match) continue;
  const [zoom, x, y] = match.slice(1).map(Number);
  const target = result[zoom === 10 ? 'regional' : 'city'];
  const tile = new VectorTile(new PbfReader(readFileSync(join(sourceDirectory, filename))));
  for (const layer of visibleLayers) {
    const vector = tile.layers[layer];
    if (!vector) continue;
    for (let i = 0; i < vector.length; i++) {
      const feature = vector.feature(i);
      const name = layerFor(layer, feature, zoom);
      if (!name) continue;
      const path = pathFor(feature, x, y, zoom);
      if (path) (target[name] ??= new Set()).add(path);
    }
  }
}

for (const scene of Object.values(result)) {
  for (const [layer, paths] of Object.entries(scene)) scene[layer] = [...paths].join(' ');
}

writeFileSync(new URL('../dist/beijing/basemap.json', import.meta.url), JSON.stringify(result) + '\n');
