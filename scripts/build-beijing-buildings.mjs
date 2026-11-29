/**
 * Extract selected building footprints from OpenMapTiles z14-x-y.pbf tiles.
 * npm install @mapbox/vector-tile pbf
 * node scripts/build-beijing-buildings.mjs /path/to/tiles
 */
import {readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {VectorTile} from '@mapbox/vector-tile';
import {PbfReader} from 'pbf';
import {placeList} from '../dist/beijing/places.js';

const source = process.argv[2];
if (!source) throw new Error('Pass a directory containing the zoom 14 vector tiles.');
const sites = placeList.filter((place) => place.category !== 'wall');
const bySite = new Map(sites.map(({id}) => [id, []]));
const seen = new Set();

for (const filename of readdirSync(source)) {
  const match = /^14-(\d+)-(\d+)\.pbf$/.exec(filename);
  if (!match) continue;
  const [tileX, tileY] = match.slice(1).map(Number);
  const buildings = new VectorTile(new PbfReader(readFileSync(join(source, filename)))).layers.building;
  if (!buildings) continue;
  for (let i = 0; i < buildings.length; i++) {
    const feature = buildings.feature(i);
    const geometry = feature.toGeoJSON(tileX, tileY, 14).geometry;
    const polygons = geometry.type === 'MultiPolygon' ? geometry.coordinates : [geometry.coordinates];
    for (const [outline] of polygons) {
      if (outline.length < 4) continue;
      const ring = outline.slice(0, -1).map(([lng, lat]) => [
        Math.round((lng - 115.7) * 77000) / 10,
        Math.round((40.65 - lat) * 100000) / 10,
      ]);
      const area = Math.abs(ring.reduce((sum, [x, y], j) => {
        const [nextX, nextY] = ring[(j + 1) % ring.length];
        return sum + x * nextY - y * nextX;
      }, 0)) / 2;
      if (area < .65) continue;
      const mid = ring.reduce(([x, y], point) => [x + point[0] / ring.length, y + point[1] / ring.length], [0, 0]);
      // Buffered vector tile boundaries overlap.
      const key = `${mid.map(Math.round).join(',')}:${Math.round(area)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const nearby = sites.map((place) => {
        const [lng, lat] = place.coords;
        return {id: place.id, distance: Math.hypot(mid[0] - (lng - 115.7) * 7700, mid[1] - (40.65 - lat) * 10000)};
      }).sort((a, b) => a.distance - b.distance)[0];
      if (nearby.distance > 62) continue;
      const height = Number(feature.properties.render_height) || 5;
      bySite.get(nearby.id).push({height, ring, importance: area / (1 + nearby.distance / 60)});
    }
  }
}

const footprints = [...bySite.values()].flatMap((buildings) =>
  buildings.sort((a, b) => b.importance - a.importance).slice(0, 60).map(({height, ring}) => [height, ring]));
if (!footprints.length) throw new Error('No building footprints found in the selected tiles.');
writeFileSync(new URL('../dist/beijing/buildings.json', import.meta.url), JSON.stringify(footprints) + '\n');
console.log(`${footprints.length} building footprints`);
