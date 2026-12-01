import {cities, selectionSources} from './cities/catalog.js';

const regions = {
  华北: {provinces: [11, 12, 13, 14, 15], cities: ['tianjin', 'hohhot']},
  东北: {provinces: [21, 22, 23], cities: ['shenyang', 'dalian', 'harbin']},
  华东: {provinces: [31, 32, 33, 34, 35, 36, 37, 71], cities: [
    'nanjing', 'shanghai', 'hangzhou', 'suzhou', 'xiamen', 'qingdao', 'quanzhou', 'fuzhou',
    'jinan', 'jingdezhen', 'yangzhou', 'shaoxing', 'ningbo', 'nanchang', 'hefei', 'huangshan',
  ]},
  华中: {provinces: [41, 42, 43], cities: ['luoyang', 'wuhan', 'changsha', 'zhangjiajie']},
  华南: {provinces: [44, 45, 46, 81, 82], cities: ['guangzhou', 'shenzhen', 'sanya', 'guilin', 'shantou', 'nanning']},
  西南: {provinces: [50, 51, 52, 53, 54], cities: ['chengdu', 'chongqing', 'kunming', 'dali', 'lijiang', 'guiyang']},
  西北: {provinces: [61, 62, 63, 64, 65], cities: ['xian', 'lanzhou', 'dunhuang']},
};
const regionByCity = new Map(Object.entries(regions).flatMap(([region, data]) => data.cities.map(id => [id, region])));
const waypointNames = new Set(['harbin', 'hohhot', 'dunhuang', 'lanzhou', 'xian', 'chengdu', 'kunming', 'sanya', 'shanghai', 'qingdao', 'guangzhou']);
const byId = id => document.getElementById(`city-explorer-${id}`);
const section = document.getElementById('city-atlases');
const viewport = byId('viewport');
const plane = byId('plane');
const pinsLayer = byId('pins');
const search = byId('search');
const regionPicker = byId('region');
const cityPicker = byId('picker');
const compass = byId('north').querySelector('.city-explorer-needle');
const summary = byId('summary');
const photo = byId('photo');
const viewButtons = [...section.querySelectorAll('[data-city-view]')];
const cameraButtons = [...section.querySelectorAll('[data-city-camera]')];
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const projectionCenter = [380, 262.5];
const distance = 1050;
const radians = Math.PI / 180;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const svgNS = 'http://www.w3.org/2000/svg';

const parallels = [25 * radians, 47 * radians];
const albersN = (Math.sin(parallels[0]) + Math.sin(parallels[1])) / 2;
const albersC = Math.cos(parallels[0]) ** 2 + 2 * albersN * Math.sin(parallels[0]);
const albersOrigin = Math.sqrt(albersC - 2 * albersN * Math.sin(35 * radians)) / albersN;
function projectAlbers([longitude, latitude]) {
  // Match the existing national DataV map projection in scripts/project-map.py.
  const radius = Math.sqrt(albersC - 2 * albersN * Math.sin(latitude * radians)) / albersN;
  const angle = albersN * (longitude - 105) * radians;
  return [389 + 739 * radius * Math.sin(angle), 288 + 739 * (radius * Math.cos(angle) - albersOrigin)];
}

const sites = cities.map(city => ({
  ...city, region: regionByCity.get(city.id), point: projectAlbers(city.center),
}));
const selectedDefault = sites.find(city => city.id === 'chongqing') || sites[0];
const pins = new Map();
const guideCache = new Map();
const pointers = new Map();
let selected = selectedDefault;
let matches = sites;
let covers = {};
let shapesReady = false;
let flat = reducedMotion.matches;
let zoom = 1;
let bearing = flat ? 0 : -8;
let pitch = flat ? 0 : 34;
let x = 0;
let y = 0;
let width = 0;
let height = 0;
let drawQueued = false;
let pinchUntil = 0;

function svg(name, attributes) {
  const element = document.createElementNS(svgNS, name);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
  return element;
}

async function readJSON(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

function drawShapes({shapes, inset}) {
  const paths = Object.entries(shapes).map(([code, shape]) =>
    svg('path', {d: shape.path, 'data-province': code.slice(0, 2)}));
  byId('shapes').replaceChildren(...paths);

  const insetLayer = byId('inset');
  const mask = svg('clipPath', {id: 'city-explorer-inset-clip'});
  mask.append(svg('rect', {x: 598, y: 360, width: 108, height: 108}));
  const clipped = svg('g', {'clip-path': 'url(#city-explorer-inset-clip)'});
  clipped.append(svg('path', {d: inset.land}), svg('path', {d: inset.dashes}));
  const caption = svg('text', {x: 652, y: 479, 'text-anchor': 'middle', fill: '#e1ebd6', 'font-size': 10});
  caption.textContent = '南海诸岛';
  insetLayer.setAttribute('transform', 'translate(608 374) scale(.61) translate(-597 -359)');
  insetLayer.append(mask, svg('rect', {x: 597, y: 359, width: 110, height: 127, rx: 3}), clipped, caption);
  shapesReady = true;
  updateProvinces();
}

function makePin(city) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'city-explorer-pin';
  button.dataset.cityPin = city.id;
  button.setAttribute('aria-label', `预览${city.name}地图`);
  button.setAttribute('aria-pressed', 'false');
  button.tabIndex = -1;
  const label = document.createElement('span');
  label.textContent = city.name;
  label.setAttribute('aria-hidden', 'true');
  button.append(label);
  button.addEventListener('click', event => {
    if (event.detail && performance.now() < pinchUntil) return;
    selectCity(city);
  });
  return button;
}

function cameraScale() {
  return Math.min(width / 760, height / (flat ? 505 : 438)) * 1.02 * zoom;
}

function screenPoint([pointX, pointY], scale) {
  const dx = (pointX - projectionCenter[0]) * scale;
  const dy = (pointY - projectionCenter[1]) * scale;
  const angle = bearing * radians;
  const tilt = pitch * radians;
  const ax = dx * Math.cos(angle) - dy * Math.sin(angle);
  const ay = dx * Math.sin(angle) + dy * Math.cos(angle);
  const depth = distance - ay * Math.sin(tilt);
  const perspective = distance / Math.max(depth, 1);
  return [width / 2 + x + ax * perspective, height / 2 + y + ay * Math.cos(tilt) * perspective, depth > 1];
}

function renderCamera() {
  drawQueued = false;
  if (!width || !height) return;
  const scale = cameraScale();
  plane.style.translate = `${x}px ${y}px`;
  plane.style.transform = `perspective(${distance}px) rotateX(${pitch}deg) rotateZ(${bearing}deg) scale(${scale})`;
  compass.style.transform = `rotate(${bearing}deg)`;
  viewport.toggleAttribute('data-flat', flat);
  viewport.toggleAttribute('data-zoomed', zoom > 1.05);
  cameraButtons[0].disabled = zoom >= 4.5;
  cameraButtons[1].disabled = zoom <= .8;
  const visible = new Set(matches);
  const labelBoxes = [];

  const renderOrder = [selected, ...sites.filter(city => city !== selected)];
  for (const city of renderOrder) {
    const pin = pins.get(city.id);
    const [left, top, inFront] = screenPoint(city.point, scale);
    const show = inFront && visible.has(city) && left >= 8 && left <= width - 8 && top >= 8 && top <= height - 8;
    pin.hidden = !show;
    pin.tabIndex = show && city === selected ? 0 : -1;
    pin.style.left = `${left}px`;
    pin.style.top = `${top}px`;

    const labelWidth = city.name.length * 13 + 9;
    const side = left + labelWidth + 12 > width - 5 ? 'left' : 'right';
    pin.dataset.labelSide = side;
    const minX = side === 'left' ? left - labelWidth - 8 : left + 8;
    const box = [minX, top - 21, minX + labelWidth, top];
    const clear = labelBoxes.every(other => box[0] > other[2] || box[2] < other[0] || box[1] > other[3] || box[3] < other[1]);
    const label = show && clear && (matches.length < 10 || waypointNames.has(city.id)) && top > 24 &&
      (width > 450 || ['harbin', 'dunhuang', 'chengdu', 'guangzhou', 'shanghai'].includes(city.id));
    pin.toggleAttribute('data-label', label);
    if (show && (label || city === selected)) labelBoxes.push(box);
  }
}

function queueCamera() {
  if (drawQueued) return;
  drawQueued = true;
  requestAnimationFrame(renderCamera);
}

function resetCamera() {
  zoom = 1;
  bearing = flat ? 0 : -8;
  pitch = flat ? 0 : 34;
  x = 0;
  y = 0;
  queueCamera();
}

function keepPointVisible(city) {
  const [left, top, inFront] = screenPoint(city.point, cameraScale());
  if (!inFront) {
    resetCamera();
    return;
  }
  const targetLeft = clamp(left, width * .17, width * .77);
  const targetTop = clamp(top, height * .19, height * .80);
  x += targetLeft - left;
  y += targetTop - top;
  queueCamera();
}

function setView(mode) {
  flat = mode === 'flat';
  pitch = flat ? 0 : 34;
  if (flat) bearing = 0;
  for (const button of viewButtons) button.setAttribute('aria-pressed', String(button.dataset.cityView === mode));
  queueCamera();
}

function updateZoom(next, anchor = [width / 2, height / 2]) {
  const proposed = clamp(next, .8, 4.5);
  const factor = proposed / zoom;
  x = (x - anchor[0] + width / 2) * factor + anchor[0] - width / 2;
  y = (y - anchor[1] + height / 2) * factor + anchor[1] - height / 2;
  zoom = proposed;
  queueCamera();
}

function updateProvinces() {
  const enabled = regions[regionPicker.value]?.provinces;
  for (const path of byId('shapes').children) {
    const active = enabled?.includes(Number(path.dataset.province));
    path.toggleAttribute('data-active', !!active);
    path.toggleAttribute('data-muted', !!enabled && !active);
  }
}

function renderMapStatus() {
  const mapStatus = byId('map-status');
  let message = '';
  if (!matches.length) message = '没有符合条件的城市';
  else if (!shapesReady && loadedMapError) message = '底图暂未加载，可通过城市选择器浏览。';
  mapStatus.hidden = !message;
  mapStatus.textContent = message;
}

let loadedMapError = false;
const normalized = text => text.toLowerCase().replace(/[\s’'\-]/g, '');

function refreshMatches() {
  const region = regionPicker.value;
  const term = normalized(search.value);
  matches = sites.filter(city => (!region || city.region === region) &&
    (!term || [city.name, city.english, city.id].some(text => normalized(text).includes(term))));
  const options = matches.map(city => new Option(city.name, city.id));
  cityPicker.replaceChildren(...(options.length ? options : [new Option('没有匹配城市', '')]));
  cityPicker.disabled = !options.length;
  byId('count').textContent = `${matches.length} 座城市`;
  if (matches.length && !matches.includes(selected)) selectCity(matches[0]);
  else cityPicker.value = matches.length ? selected.id : '';
  updateProvinces();
  renderMapStatus();
  queueCamera();
}

function updatePreviewImage() {
  const cover = covers[selected.id];
  if (cover) {
    const url = new URL(cover, new URL('./cities/', location.href)).href;
    if (photo.src !== url) photo.src = url;
    photo.hidden = false;
  } else {
    photo.hidden = selected !== selectedDefault;
  }
}

function selectCity(city) {
  selected = city;
  cityPicker.value = city.id;
  for (const [id, pin] of pins) pin.setAttribute('aria-pressed', String(id === city.id));
  byId('preview').hidden = false;
  byId('place').textContent = `${city.region || '中国'} · ${city.english}`;
  byId('selected').textContent = city.name;
  byId('open').href = `./cities/?city=${encodeURIComponent(city.id)}`;
  byId('open').firstElementChild.textContent = `打开${city.name}地图`;
  summary.textContent = city.motif;
  updatePreviewImage();
  if (!guideCache.has(city.id)) {
    guideCache.set(city.id, readJSON(`./cities/data/${city.id}.json`).catch(() => null));
  }
  guideCache.get(city.id).then(guide => {
    if (selected === city && guide?.intro) summary.textContent = guide.intro;
  });
  if (width) keepPointVisible(city);
  queueCamera();
}

function pointerPosition(event) {
  const bounds = viewport.getBoundingClientRect();
  return {x: event.clientX - bounds.left, y: event.clientY - bounds.top};
}

function pointerDown(event) {
  const button = event.target.closest('button');
  const touchPin = button?.matches('[data-city-pin]') && event.pointerType === 'touch';
  if (event.button !== 0 || (button && !touchPin)) return;
  pointers.set(event.pointerId, pointerPosition(event));
  if (!touchPin) viewport.setPointerCapture(event.pointerId);
  viewport.setAttribute('data-dragging', '');
}

function pointerMove(event) {
  const previous = pointers.get(event.pointerId);
  if (!previous) return;
  const next = pointerPosition(event);
  const dx = next.x - previous.x;
  const dy = next.y - previous.y;
  const other = [...pointers.entries()].find(([id]) => id !== event.pointerId)?.[1];
  if (other) {
    pinchUntil = performance.now() + 240;
    const start = [previous.x - other.x, previous.y - other.y];
    const end = [next.x - other.x, next.y - other.y];
    const before = Math.hypot(...start);
    if (before > 5) {
      const angle = (Math.atan2(end[1], end[0]) - Math.atan2(start[1], start[0])) / radians;
      bearing += ((angle + 540) % 360) - 180;
      updateZoom(zoom * Math.hypot(...end) / before, [(next.x + other.x) / 2, (next.y + other.y) / 2]);
    }
  } else if (event.shiftKey) {
    bearing += dx * .38;
    if (!flat) pitch = clamp(pitch - dy * .29, 9, 55);
  } else {
    x = clamp(x + dx, -width * zoom, width * zoom);
    if (event.pointerType !== 'touch' || zoom > 1.05) y = clamp(y + dy, -height * zoom, height * zoom);
  }
  pointers.set(event.pointerId, next);
  queueCamera();
}

function pointerEnd(event) {
  pointers.delete(event.pointerId);
  viewport.toggleAttribute('data-dragging', pointers.size > 0);
}

function cameraKeys(event) {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.target !== viewport && !event.target.matches('[data-city-pin]')) return;
  const directions = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]};
  const direction = directions[event.key];
  if (direction && event.target.matches('[data-city-pin]') && !event.shiftKey) {
    const index = matches.indexOf(selected);
    const city = matches[(index + direction[0] + direction[1] + matches.length) % matches.length];
    selectCity(city);
    renderCamera();
    pins.get(city.id).focus({preventScroll: true});
  } else if (direction) {
    const [dx, dy] = direction;
    if (event.shiftKey) {
      bearing += dx * 8;
      if (!flat) pitch = clamp(pitch - dy * 4, 9, 55);
    } else {
      x -= dx * 28;
      y -= dy * 28;
    }
    queueCamera();
  } else if (event.key === '+' || event.key === '=') updateZoom(zoom * 1.25);
  else if (event.key === '-') updateZoom(zoom / 1.25);
  else if (event.key === 'Home') resetCamera();
  else return;
  event.preventDefault();
}

for (const [region, data] of Object.entries(regions)) {
  if (data.cities.some(id => sites.some(city => city.id === id))) regionPicker.add(new Option(region, region));
}
for (const city of sites) pins.set(city.id, makePin(city));
pinsLayer.append(...pins.values());

const sources = byId('sources');
for (const {label, url} of selectionSources) {
  const item = document.createElement('li');
  const link = document.createElement('a');
  link.href = url;
  link.textContent = label;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  item.append(link);
  sources.append(item);
}

search.addEventListener('input', refreshMatches);
search.addEventListener('keydown', event => {
  if (event.key === 'Enter' && matches.length) byId('open').focus();
});
regionPicker.addEventListener('change', refreshMatches);
cityPicker.addEventListener('change', () => {
  const city = matches.find(candidate => candidate.id === cityPicker.value);
  if (city) selectCity(city);
});
for (const button of viewButtons) button.addEventListener('click', () => setView(button.dataset.cityView));
cameraButtons[0].addEventListener('click', () => updateZoom(zoom * 1.25));
cameraButtons[1].addEventListener('click', () => updateZoom(zoom / 1.25));
cameraButtons[2].addEventListener('click', resetCamera);
byId('north').addEventListener('click', () => {
  bearing = 0;
  queueCamera();
});
viewport.addEventListener('pointerdown', pointerDown);
viewport.addEventListener('pointermove', pointerMove);
viewport.addEventListener('pointerup', pointerEnd);
viewport.addEventListener('pointercancel', pointerEnd);
viewport.addEventListener('lostpointercapture', pointerEnd);
viewport.addEventListener('keydown', cameraKeys);
viewport.addEventListener('wheel', event => {
  if (!event.ctrlKey) return;
  event.preventDefault();
  const point = pointerPosition(event);
  updateZoom(zoom * Math.exp(-event.deltaY * .012), [point.x, point.y]);
}, {passive: false});

new ResizeObserver(([entry]) => {
  width = entry.contentRect.width;
  height = entry.contentRect.height;
  queueCamera();
}).observe(viewport);
reducedMotion.addEventListener('change', ({matches}) => {
  if (matches) setView('flat');
});

if (flat) setView('flat');
refreshMatches();
selectCity(selectedDefault);
readJSON('./assets/map.json').then(drawShapes).catch(() => {
  loadedMapError = true;
  renderMapStatus();
});
readJSON('./cities/data/covers.json').then(data => {
  covers = data;
  updatePreviewImage();
}).catch(() => {});
