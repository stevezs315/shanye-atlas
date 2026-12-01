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
const detailDirectory = new URL('./detail/', destination);
const headers = {'User-Agent':'ShanyeAtlas/1.0 (city atlas; github.com/stevezs315/shanye-atlas)'};
const detailOnly = process.argv.includes('--detail-only');
const requested = process.argv.slice(2).filter(arg=>arg!=='--detail-only');
const selected = cities.filter(city => !requested.length || requested.includes(city.id));
await mkdir(cache,{recursive:true});
await mkdir(detailDirectory,{recursive:true});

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

function projectPoint(point,[z,x,y],extent,project) {
  const world = extent * 2 ** z;
  const lon = (point.x+x*extent)/world*360-180;
  const lat = Math.atan(Math.sinh(Math.PI*(1-2*(point.y+y*extent)/world)))*180/Math.PI;
  return project([lon,lat]).map(Math.round);
}

function rings(feature,key,project,minDistance) {
  return feature.loadGeometry().map(ring=>{
    const points = [];
    for (const p of ring) {
      const next = projectPoint(p,key,feature.extent,project);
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
  const failures=[];
  await Promise.all(Array.from({length:4},async ()=>{
    for (let key; (key=keys[i++]);) {
      try { collect(await readTile(key),key); }
      catch (error) { failures.push([key,error]); }
    }
  }));
  return failures;
}

function serialize(layers) {
  return Object.fromEntries(Object.entries(layers).map(([name,paths])=>[name,[...paths].sort().join(' ')]));
}

const labelLayers=['place','water_name','transportation_name','poi'];
const roadRanks=['motorway','trunk','primary','secondary','tertiary','minor','service','track','path'];

function detailPaths(tile,key,project) {
  const paths={};
  const layer=tile.layers.transportation;
  if (!layer) return paths;
  for (let i=0;i<layer.length;i++) {
    const feature=layer.feature(i);
    const {class:kind,brunnel,subclass}=feature.properties;
    if (feature.type!==2 || brunnel==='tunnel') continue;
    let category;
    if (['minor','service','track'].includes(kind)) category='local';
    else if (kind==='path' && subclass!=='steps') category='path';
    else if (['rail','transit'].includes(kind)) category='rail';
    if (!category) continue;
    for (const points of rings(feature,key,project,13)) {
      const line='M'+points.map(point=>point.join(',')).join('L');
      (paths[category]??=new Set()).add(line);
    }
  }
  return serialize(paths);
}

function labelAnchor(geometry) {
  if (geometry.length===1) return geometry[0];
  let center, longest=0;
  for (let i=1;i<geometry.length;i++) {
    const a=geometry[i-1], b=geometry[i];
    const length=Math.hypot(b.x-a.x,b.y-a.y);
    if (length<=longest) continue;
    longest=length;
    center={x:(a.x+b.x)/2,y:(a.y+b.y)/2};
  }
  return center;
}

function detailLabels(tile,key,project,regional=false) {
  const labels=[];
  for (const name of labelLayers) {
    if (regional && !['place','water_name'].includes(name)) continue;
    const layer=tile.layers[name];
    if (!layer) continue;
    for(let i=0;i<layer.length;i++) {
      const feature=layer.feature(i);
      const p=feature.properties;
      const text=p['name:zh-Hans']||p['name:zh']||p.name||p.ref;
      if (typeof text!=='string' || !text.trim() || text.length>25) continue;
      let kind, priority;
      if (name==='place') {
        kind='area';
        priority=10+Math.min(Number(p.rank)||12,30);
        if (regional && !['city','town','suburb','village','borough'].includes(p.class)) continue;
      } else if (name==='water_name') {
        kind='water';
        priority=14;
      } else if (name==='transportation_name') {
        const rank=roadRanks.indexOf(p.class);
        if (rank<0 || feature.type!==2 || p.brunnel==='tunnel') continue;
        kind=rank>=7?'trail':'road';
        priority=35+rank;
      } else {
        if (!['railway','museum','park','attraction','cultural','viewpoint','castle'].includes(p.class)) continue;
        if (p.class==='railway' && !['station','subway','halt','tram_stop'].includes(p.subclass)) continue;
        kind=p.class==='railway'?'station':'place';
        priority=(kind==='station'?24:47)+Math.min(Number(p.rank)||1,10);
      }
      const geometry=feature.loadGeometry().sort((a,b)=>b.length-a.length)[0];
      if (!geometry?.length) continue;
      const anchor=labelAnchor(geometry);
      if (!anchor || anchor.x<0 || anchor.y<0 || anchor.x>=feature.extent || anchor.y>=feature.extent) continue;
      labels.push([...projectPoint(anchor,key,feature.extent,project),kind,text,priority]);
    }
  }
  return labels.sort((a,b)=>a[4]-b[4]).slice(0,110);
}

function detailBuildings(tile,key,project,points) {
  const shapes=[];
  const layer=tile.layers.building;
  if (!layer) return shapes;
  for (let i=0;i<layer.length;i++) {
    const feature=layer.feature(i);
    const height=Number(feature.properties.render_height);
    if (!Number.isFinite(height) || height<=0 || feature.properties.hide_3d) continue;
    const [ring]=rings(feature,key,project,3);
    if (!ring || ring.length>70) continue;
    if (ring[0][0]===ring.at(-1)[0] && ring[0][1]===ring.at(-1)[1]) ring.pop();
    if (ring.length<3) continue;
    const center=ring.reduce(([x,y],point)=>[x+point[0]/ring.length,y+point[1]/ring.length],[0,0]);
    const distance=Math.min(...points.map(point=>Math.hypot(center[0]-point[0],center[1]-point[1])));
    if (distance>3250) continue;
    const baseHeight=Math.min(Math.round(Number(feature.properties.render_min_height)||0),height-1);
    shapes.push({weight:Math.min(80,height)*3-distance/14,building:[Math.round(height),ring,Math.max(0,baseHeight)]});
  }
  return shapes.sort((a,b)=>b.weight-a.weight).slice(0,140).map(({building})=>building);
}

async function buildDetails(city,project,wideLongitude,wideLatitude) {
  const {places}=JSON.parse(await readFile(new URL(`../dist/cities/data/${city.id}.json`,import.meta.url),'utf8'));
  const coords=places.map(place=>place.coords);
  const points=coords.map(project);
  const keys=[...new Map(coords.flatMap(point=>tileBox(point,.012,.009,14)).map(key=>[key.join('/'),key])).values()];
  const tiles=[];
  const overview=[];
  const failures=await processTiles(keys,(tile,key)=>{
    const [x0,y0]=projectPoint({x:0,y:0},key,1,project);
    const [x1,y1]=projectPoint({x:1,y:1},key,1,project);
    tiles.push({
      bounds:[x0,y0,x1,y1],
      paths:detailPaths(tile,key,project),
      labels:detailLabels(tile,key,project),
      buildings:detailBuildings(tile,key,project,points),
    });
  });
  failures.push(...await processTiles(tileBox(city.center,wideLongitude,wideLatitude,10),(tile,key)=>{
    overview.push(...detailLabels(tile,key,project,true));
  }));
  if (failures.length) {
    const sample=failures.slice(0,3).map(([key,error])=>`${key.join('/')} ${error.message}`).join(', ');
    throw new Error(`${city.id}: ${failures.length} tiles unavailable: ${sample}`);
  }
  tiles.sort((a,b)=>a.bounds[0]-b.bounds[0] || a.bounds[1]-b.bounds[1]);
  overview.sort((a,b)=>a[4]-b[4] || a[0]-b[0] || a[1]-b[1]);
  await writeFile(new URL(`${city.id}.json`,detailDirectory),JSON.stringify({overview,tiles})+'\n');
  console.log(city.id, tiles.length, 'detail tiles,', tiles.reduce((total,tile)=>total+tile.buildings.length,0),'local buildings');
}

for (const city of selected) {
  const project = cityProjection(city.center);
  const [wideLongitude,wideLatitude] = city.wideRadius ?? [.60,.49];
  await buildDetails(city,project,wideLongitude,wideLatitude);
  if (detailOnly) continue;
  const wide = {};
  const urban = {};
  const buildings = [];
  const failures=await processTiles(tileBox(city.center,wideLongitude,wideLatitude,10),(tile,key)=>mapPaths(tile,key,project,wide));
  failures.push(...await processTiles(tileBox(city.center,.20,.15,12),(tile,key)=>mapPaths(tile,key,project,urban)));
  failures.push(...await processTiles(tileBox(city.center,.032,.025,14),(tile,key)=>buildingsFrom(tile,key,project,buildings,city.minBuildingHeight ?? 17)));
  for (const [key,error] of failures) console.warn(key.join('/'),error.message);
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
