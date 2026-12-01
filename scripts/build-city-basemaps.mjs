/** Build local, simplified OpenMapTiles layers. Requires @mapbox/vector-tile and pbf. */
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {cities} from '../dist/cities/catalog.js';
import {cityProjection} from '../dist/cities/projection.js';

const require = createRequire(import.meta.url);
const {VectorTile} = require('@mapbox/vector-tile');
const {PbfReader} = require('pbf');
const cache = join(tmpdir(), 'shanye-openfreemap');
const destination = new URL('../dist/cities/maps/',import.meta.url);
const headers = {'User-Agent':'ShanyeAtlas/1.0 (city atlas; github.com/stevezs315/shanye-atlas)'};
const requested = process.argv.slice(2);
const selected = cities.filter(city => !requested.length || requested.includes(city.id));
await mkdir(cache,{recursive:true});
await mkdir(destination,{recursive:true});

const tileInfo = await fetch('https://tiles.openfreemap.org/planet',{headers, signal:AbortSignal.timeout(12000)});
if (!tileInfo.ok) throw new Error(`OpenFreeMap: ${tileInfo.status}`);
const [template] = (await tileInfo.json()).tiles;
const version = template.split('/').at(-4);

function tileXY(lon,lat,z) {
  const n = 2 ** z;
  const phi = lat * Math.PI / 180;
  return [Math.floor((lon + 180) / 360 * n), Math.floor((1 - Math.asinh(Math.tan(phi)) / Math.PI) / 2 * n)];
}

function tileBox([lon,lat],radiusX,radiusY,z) {
  const [left,top] = tileXY(lon-radiusX,lat+radiusY,z);
  const [right,bottom] = tileXY(lon+radiusX,lat-radiusY,z);
  const result = [];
  for (let x=left; x<=right; x++) for (let y=top; y<=bottom; y++) result.push([z,x,y]);
  return result;
}

async function readTile([z,x,y]) {
  const file = join(cache,`${version}-${z}-${x}-${y}.pbf`);
  let bytes = await readFile(file).catch(()=>null);
  if (!bytes) {
    const url = template.replace('{z}',z).replace('{x}',x).replace('{y}',y);
    const response = await fetch(url,{headers,signal:AbortSignal.timeout(12000)});
    if (!response.ok) throw new Error(`Tile ${z}/${x}/${y}: ${response.status}`);
    bytes = Buffer.from(await response.arrayBuffer());
    await writeFile(file,bytes);
  }
  return new VectorTile(new PbfReader(bytes));
}

function layerName(name,feature,zoom) {
  const kind = feature.properties.class;
  if (name==='water') return 'water';
  if (name==='waterway' && ['river','canal'].includes(kind)) return 'river';
  if (name==='park' || (name==='landcover' && ['wood','grass','scrub'].includes(kind))) return 'green';
  if (name==='landuse' && ['residential','commercial','industrial'].includes(kind)) return 'urban';
  if (name==='transportation') {
    if (['motorway','trunk','primary'].includes(kind)) return 'main';
    if (zoom>=12 && ['secondary','tertiary'].includes(kind)) return 'street';
  }
}

function rings(feature,[z,x,y],project,minDistance) {
  const world = feature.extent * 2 ** z;
  return feature.loadGeometry().map(ring=>{
    const points = [];
    for (const p of ring) {
      const lon = (p.x + x*feature.extent)/world*360-180;
      const lat = Math.atan(Math.sinh(Math.PI*(1-2*(p.y+y*feature.extent)/world)))*180/Math.PI;
      const next = project([lon,lat]).map(Math.round);
      const prev = points.at(-1);
      if (!prev || Math.hypot(next[0]-prev[0],next[1]-prev[1])>=minDistance) points.push(next);
    }
    return points;
  }).filter(points=>points.length >= (feature.type===3 ? 3 : 2));
}

function mapPaths(tile,key,project,target) {
  const [zoom] = key;
  for (const name of ['landuse','landcover','park','water','waterway','transportation']) {
    const layer = tile.layers[name];
    if (!layer) continue;
    for (let i=0;i<layer.length;i++) {
      const feature = layer.feature(i);
      const category = layerName(name,feature,zoom);
      if (!category) continue;
      const shapes = rings(feature,key,project,zoom>=12?27:87);
      for (const points of shapes) {
        const [x0,y0]=points[0];
        let minX=x0,maxX=x0,minY=y0,maxY=y0;
        for (const [x,y] of points) {
          minX=Math.min(minX,x); maxX=Math.max(maxX,x);
          minY=Math.min(minY,y); maxY=Math.max(maxY,y);
        }
        const width=maxX-minX,height=maxY-minY;
        if (feature.type===3) {
          const minArea=zoom>=12 ? (category==='water'?6500:32000) : (category==='water'?44000:260000);
          if (width*height<minArea) continue;
        } else if (Math.hypot(width,height)<(zoom>=12?185:560)) continue;
        const path = 'M'+points.map(p=>p.join(',')).join('L')+(feature.type===3?'Z':'');
        (target[category] ??= new Set()).add(path);
      }
    }
  }
}

function buildingsFrom(tile,key,project,target,minHeight) {
  const layer = tile.layers.building;
  if (!layer) return;
  for (let i=0;i<layer.length;i++) {
    const feature = layer.feature(i);
    const height = Number(feature.properties.render_height);
    if (!Number.isFinite(height) || height<minHeight) continue;
    for (const ring of rings(feature,key,project,4).slice(0,1)) {
      if (ring.length>75) continue;
      const cx = ring.reduce((a,p)=>a+p[0],0)/ring.length;
      const cy = ring.reduce((a,p)=>a+p[1],0)/ring.length;
      target.push({weight:height-Math.hypot(cx,cy)/100,height:Math.round(height),ring});
    }
  }
}

// Four downloads in flight at most across the batch.
async function processTiles(keys,collect) {
  let i=0;
  await Promise.all(Array.from({length:4},async ()=>{
    for (let key; (key=keys[i++]);) {
      try { collect(await readTile(key),key); }
      catch (error) { console.warn(key.join('/'),error.message); }
    }
  }));
}

function serialize(layers) {
  return Object.fromEntries(Object.entries(layers).map(([name,paths])=>[name,[...paths].sort().join(' ')]));
}

for (const city of selected) {
  const project = cityProjection(city.center);
  const wide = {};
  const urban = {};
  const buildings = [];
  const [wideLongitude,wideLatitude] = city.wideRadius ?? [.60,.49];
  await processTiles(tileBox(city.center,wideLongitude,wideLatitude,10),(tile,key)=>mapPaths(tile,key,project,wide));
  await processTiles(tileBox(city.center,.20,.15,12),(tile,key)=>mapPaths(tile,key,project,urban));
  await processTiles(tileBox(city.center,.032,.025,14),(tile,key)=>buildingsFrom(tile,key,project,buildings,city.minBuildingHeight ?? 17));
  if (!wide.main || !urban.main) throw new Error(`Incomplete basemap: ${city.id}`);
  const footprintKeys = new Set();
  const footprints=[];
  for (const {height,ring} of buildings.sort((a,b)=>b.weight-a.weight)) {
    const key=ring.map(point=>point.join(',')).sort().join(';');
    if (footprintKeys.has(key)) continue;
    footprintKeys.add(key);
    footprints.push([height,ring]);
    if (footprints.length>=85) break;
  }
  await writeFile(new URL(`${city.id}.json`,destination),JSON.stringify({wide:serialize(wide),urban:serialize(urban),buildings:footprints})+'\n');
  console.log(city.id, footprints.length, 'buildings');
}
