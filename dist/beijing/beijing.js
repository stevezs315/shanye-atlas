import {categories, placeList, rating, scoreParts} from './places.js';
import {mapCamera} from './map-camera.js';

const icons = {
  palace: '<path d="m2 11 10-6 10 6m-17 4 7-4 7 4M7 17v4m10-4v4m-5-4v4M4 21h16m-8-18v2"/>',
  lantern: '<rect x="5" y="5" width="14" height="13" rx="5"/><path d="M12 2v3m0 13v4M9 7v9m6-9v9"/>',
  museum: '<path d="m3 8 9-5 9 5H3zm2 12h14M7 11v6m5-6v6m5-6v6"/>',
  mountain: '<path d="m2 20 6-11 4 6 4-10 6 15M2 21h20m-8-11 2 2 2-2"/>',
  map: '<path d="m3 6 6-3 6 3 6-3v14l-6 3-6-3-6 3zM9 3v14m6-11v14"/>',
  pin: '<path d="M19 10c0 5-7 10-7 10s-7-5-7-10a7 7 0 1 1 14 0z"/><circle cx="12" cy="10" r="2.2"/>',
  star: '<path d="m12 3 2.75 5.6 6.2.9-4.5 4.37 1.06 6.15-5.51-2.91-5.51 2.91 1.06-6.15-4.5-4.37 6.2-.9z"/>',
  grid: '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/>',
  north: '<path d="m12 3 6 15-6-3-6 3z"/>',
  layers: '<path d="m3 8 9-4 9 4-9 4zm0 4 9 4 9-4m-18 4 9 4 9-4"/>',
  cube: '<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3zm0 9 8-4.5M12 12 4 7.5m8 4.5v9"/>',
  touch: '<path d="M4 9V4h5M4 4l5 5m11 6v5h-5m5 0-5-5M10 14l4-4"/>',
  search: '<circle cx="10.7" cy="10.7" r="6.1"/><path d="m15.2 15.2 4.7 4.7"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  reset: '<path d="M6 8h4V4M6 8a7 7 0 1 1-1 9"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  prev: '<path d="m14 6-6 6 6 6"/>',
  next: '<path d="m10 6 6 6-6 6"/>',
  expand: '<path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/>',
  shrink: '<path d="M4 9h5V4m6 0v5h5m0 6h-5v5m-6 0v-5H4"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v6l3 2"/>',
  bowl: '<path d="M3 10h18a9 9 0 0 1-18 0zm5 10h8M9 3l-1 4m6-4-1 4"/>',
  book: '<path d="M12 6c-2.5-2-5.5-2.5-9-1v14c3.5-1.5 6.5-1 9 1 2.5-2 5.5-2.5 9-1V5c-3.5-1.5-6.5-1-9 1zm0 0v14"/>',
  download: '<path d="M12 3v12m-4-4 4 4 4-4M4 15v5h16v-5"/>',
  link: '<path d="m10 14 4-4m-6 5-2 2a3 3 0 0 1-4-4l4-4a3 3 0 0 1 4 0m4 0 2-2a3 3 0 0 1 4 4l-4 4a3 3 0 0 1-4 0"/>',
};
const $ = (s, node = document) => node.querySelector(s);
const $$ = (s, node = document) => [...node.querySelectorAll(s)];
const icon = (name) => `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name] || ''}</svg>`;
const clean = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const out = (link, label, css = 'text-link') => `<a class="${css}" href="${clean(link)}" target="_blank" rel="noopener noreferrer">${clean(label)}</a>`;
const placeById = Object.fromEntries(placeList.map((p) => [p.id,p]));
const dialog = $('#dialog');
const content = $('#dialog-body');
const guideExpand = $('#guide-expand');
const guideJumps = $('#guide-jumps');
const photoViewer = $('#photo-viewer');
const photoImage = $('#photo-viewer-image');
const vp = $('#map-viewport');
const map = $('#basemap');
const buildingsLayer = $('#building-layer');
const markers = $('#markers');
const atlasGrid = $('#atlas-grid');
const compass = $('#north-compass');
const zoomBounds = [1, 5];
const defaultPitch = 45;
const wrapAngle = (angle) => ((angle % 360 + 540) % 360) - 180;
const viewportDefs = {
  old: {bounds:[116.347,39.866,116.439,39.963], base:'city'},
  city: {bounds:[116.226,39.852,116.532,40.037], base:'city'},
  regional: {bounds:[115.86,39.81,116.71,40.51], base:'regional'},
};
const mapZones = {
  city: [
    [116.247,40.010,'海淀'], [116.516,39.947,'朝阳'], [116.345,39.897,'西城'],
    [116.440,39.889,'东城'], [116.310,39.861,'丰台'],
  ],
  old: [[116.355,39.898,'西城'],[116.430,39.910,'东城']],
  regional: [[115.98,40.42,'延庆'], [116.622,40.484,'怀柔'],[116.212,40.245,'昌平'],[116.450,39.859,'北京城区']],
};
const state = {
  category:'all', scope:'city', query:'', selected:'forbidden-city', kind:'',
  geometry:{}, buildings:[], photos:{}, gallery:{}, histories:{}, details:{}, notes:{}, zoom:1, pan:[0,0], mapBase:'', tilted:true, bearing:0, pitch:defaultPitch,
  lastTrigger:null, returnHash:'', pending:false, preview:'',
};
let guidePhotos = [];
let photoIndex = 0;

const project = ([lng, lat]) => [(lng-115.7)*7700, (40.65-lat)*10000];
const inBounds = (place, scope) => {
  const [lng,lat] = place.coords;
  const [w,s,e,n] = viewportDefs[scope].bounds;
  return lng >= w && lng <= e && lat >= s && lat <= n;
};
const googleSearch = (name) => 'https://www.google.com/maps/search/?' + new URLSearchParams({api:'1',query:'北京 ' + name});
const amapSearch = (name) => 'https://uri.amap.com/search?' + new URLSearchParams({keyword:'北京 ' + name,callnative:'0'});
const matches = (place, q) => [place.name, place.short, place.district, categories[place.category].label, place.summary, ...place.route.map(([title])=>title)]
  .some((s) => s.toLocaleLowerCase().includes(q));

function visiblePlaces() {
  return placeList.filter((place) => inBounds(place,state.scope) &&
    (state.category === 'all' || place.category === state.category) && matches(place,state.query));
}

function getLayout(w,h) {
  const [west,south,east,north] = viewportDefs[state.scope].bounds;
  const [x1,y1] = project([west,north]);
  const [x2,y2] = project([east,south]);
  return mapCamera(w,h,[x1,y1,x2,y2],state.zoom,state.pan,{bearing:state.bearing,pitch:state.tilted?state.pitch:0});
}

function setupMapLayer(base) {
  if (state.mapBase === base) return;
  const data = state.geometry[base];
  const [x1,y1] = project([116.3907,39.946]);
  const [x2,y2] = project([116.3913,39.871]);
  map.innerHTML = Object.entries(data || {}).sort(([a],[b]) => {
    const order = ['urban','greens','lakes','rivers','roads','main'];
    return order.indexOf(a)-order.indexOf(b);
  }).map(([kind,path]) => `<path class="map-feature map-${kind}" d="${path}"/>`).join('') +
    `<path class="map-feature map-axis" d="M${x1},${y1}L${x2},${y2}"/>`;
  state.mapBase = base;
}

const cross = (a,b) => a.x < b.x+b.w && a.x+a.w > b.x && a.y < b.y+b.h && a.y+a.h > b.y;

function paintPreview() {
  for (const node of $$('.is-previewed',atlasGrid)) node.classList.remove('is-previewed');
  if (!state.preview) return;
  for (const node of $$(
    `[data-place="${state.preview}"],[data-pin="${state.preview}"],[data-leader="${state.preview}"]`,atlasGrid,
  )) node.classList.add('is-previewed');
}

function previewTarget(node) {
  const row = node instanceof Element && node.closest('[data-place],[data-pin]');
  return row ? row.dataset.place || row.dataset.pin : '';
}

function syncPreview(id) {
  if (state.preview === id) return;
  state.preview = id;
  paintPreview();
}

function labelLayout(points,w,h) {
  const labelBoxes = [
    {x:w-57,y:4,w:57,h:57}, {x:w-57,y:h-128,w:57,h:124}, {x:0,y:h-53,w:108,h:53},
  ];
  const locations = points.map(({x,y,id}) => ({x:x-13,y:y-13,w:26,h:26,id}));
  return points.map(({place,x,y,id}) => {
    const labelW = Math.round([...place.short].reduce((sum,c)=>sum+(/[\u3400-\u9fff]/.test(c)?13:7),0)) + 54;
    const labelH = 30;
    const preference = x > w*.64 ? [-1,1] : [1,-1];
    for (const gap of [11,22,40,60]) {
      for (const offset of [0,-29,29,-51,51,-72,72]) {
        for (const side of preference) {
          const left = side < 0 ? x-gap-labelW : x+gap;
          const top = y-labelH/2+offset;
          const rect = {x:left-3,y:top-3,w:labelW+6,h:labelH+6};
          if (left < 5 || left+labelW > w-5 || top < 6 || top+labelH > h-5) continue;
          if (labelBoxes.some((box)=>cross(rect,box)) || locations.some((loc)=>loc.id!==id && cross(rect,loc))) continue;
          labelBoxes.push(rect);
          return {left,top,w:labelW,h:labelH,joinX:side < 0 ? left+labelW : left,joinY:top+labelH/2};
        }
      }
    }
    return null;
  });
}

function drawBuildings(camera, w, h) {
  const hideBuildings = !state.tilted || state.scope === 'regional' || !state.buildings.length;
  buildingsLayer.toggleAttribute('hidden',hideBuildings);
  if (hideBuildings) return;
  buildingsLayer.setAttribute('viewBox', `0 0 ${w} ${h}`);
  const shadows = [];
  const walls = [];
  const roofs = [];
  const point = ([x,y]) => `${x.toFixed(1)},${y.toFixed(1)}`;
  const path = (ring) => 'M' + ring.map(point).join('L') + 'Z';
  for (const {ring, center, rise} of state.buildings) {
    const [x,y] = camera.toScreen(center);
    if (!(x >= -45 && x <= w+45 && y >= -45 && y <= h+45)) continue;
    const ground = ring.map((p) => camera.toScreen(p));
    const roof = ring.map((p) => camera.toScreen(p,rise));
    if (!ground.concat(roof).every(([x,y]) => Number.isFinite(x) && Number.isFinite(y))) continue;
    shadows.push(path(ground.map(([x,y]) => [x + rise*camera.scale*.46,y + rise*camera.scale*.21])));
    roofs.push(path(roof));
    for (let i=0; i<ground.length; i++) {
      const next = (i+1)%ground.length;
      walls.push(path([ground[i],ground[next],roof[next],roof[i]]));
    }
  }
  $('.building-shadow',buildingsLayer).setAttribute('d',shadows.join(''));
  $('.building-wall',buildingsLayer).setAttribute('d',walls.join(''));
  $('.building-roof',buildingsLayer).setAttribute('d',roofs.join(''));
}

function renderMap() {
  const w = vp.clientWidth;
  const h = vp.clientHeight;
  if (!w || !h) return;
  const camera = getLayout(w,h);
  const {toScreen,fromScreen} = camera;
  setupMapLayer(viewportDefs[state.scope].base);
  map.setAttribute('viewBox',camera.viewBox);
  Object.assign(map.style,{left:-camera.padX+'px',top:-camera.padY+'px',width:camera.planeWidth+'px',height:camera.planeHeight+'px',transform:camera.transform});
  drawBuildings(camera,w,h);
  const points = visiblePlaces().map((place) => {
    const [x,y] = toScreen(project(place.coords));
    return {place,x,y,id:place.id};
  }).filter(({x,y})=>x>=5 && x<=w-5 && y>=5 && y<=h-5).sort((a,b)=>Number(b.id===state.selected)-Number(a.id===state.selected));
  const labels = labelLayout(points,w,h);
  $('#leader-lines').setAttribute('viewBox',`0 0 ${w} ${h}`);
  $('#leader-lines').innerHTML = points.map(({x,y,id},i) => {
    const label = labels[i];
    return label ? `<line data-leader="${id}" class="${id===state.selected?'active':''}" x1="${x}" y1="${y}" x2="${label.joinX}" y2="${label.joinY}"/>` : '';
  }).join('');
  const zones = mapZones[state.scope].map(([lng,lat,name]) => {
    const [x,y] = toScreen(project([lng,lat]));
    return x>24 && x<w-25 && y>20 && y<h-22 ? `<span class="map-zone" style="left:${x}px;top:${y}px">${name}</span>` : '';
  }).join('');
  const focused = markers.contains(document.activeElement) ? document.activeElement.dataset.pin : null;
  markers.innerHTML = zones + points.map(({place,x,y,id},i) => {
    const label = labels[i];
    const active = id === state.selected ? ' active' : '';
    const score = rating(place);
    const name = clean(`${place.name}，编辑评分 ${score} 分，查看攻略`);
    return `<button class="map-pin${active}${label?'':' pin-only'}" type="button" data-pin="${id}" data-type="${place.category}" style="left:${x}px;top:${y}px" ${label?'tabindex="-1" aria-hidden="true"':`aria-label="${name}"`}>${label?'':score}</button>` +
      (label ? `<button class="map-label${active}" type="button" data-pin="${id}" data-type="${place.category}" style="left:${label.left}px;top:${label.top}px;width:${label.w}px" aria-label="${name}">${icon(categories[place.category].icon)}<span>${clean(place.short)}</span><strong>${score}</strong></button>` : '');
  }).join('');
  if (focused) {
    const target = $$(`[data-pin="${focused}"]`,markers).find((node) => node.tabIndex === 0);
    (target || vp).focus({preventScroll:true});
  }
  paintPreview();
  vp.classList.toggle('is-zoomed',state.zoom>zoomBounds[0]);
  vp.classList.toggle('is-pannable',state.tilted || state.zoom>zoomBounds[0]);
  const [cx,cy] = fromScreen([w/2,h/2]);
  const [nx,ny] = toScreen([cx,cy-45]);
  $('.compass-needle',compass).style.transform = `rotate(${Math.atan2(nx-w/2,h/2-ny)*180/Math.PI}deg)`;
  $('[data-zoom="out"]').disabled = state.zoom<=zoomBounds[0];
  $('[data-zoom="in"]').disabled = state.zoom>=zoomBounds[1];
  const left = fromScreen([20,h-30]);
  const right = fromScreen([120,h-30]);
  const pixelsPerKm = 9000/Math.hypot(right[0]-left[0],right[1]-left[1]);
  const step = [20,10,5,2,1,.5,.2,.1].find((km)=>km*pixelsPerKm<=100) || .05;
  $('#scale-length').style.width = (step*pixelsPerKm)+'px';
  $('#scale-text').textContent = step<1 ? `${step*1000} 米` : `${step} 公里`;
}

function requestMap() {
  if (state.pending) return;
  state.pending = true;
  requestAnimationFrame(() => {state.pending=false;renderMap();});
}

function renderLists() {
  const places = visiblePlaces();
  $('#count').textContent = `${places.length} 个景点`;
  for (const node of $$('[data-category]')) node.setAttribute('aria-pressed',node.dataset.category===state.category);
  for (const node of $$('[data-scope]')) node.setAttribute('aria-pressed',node.dataset.scope===state.scope);
  const list = $('#place-list');
  if (!places.length) {
    list.innerHTML = '<p class="empty-list">当前范围没有匹配的景点。可以切换地图范围或清空搜索。</p>';
    return;
  }
  list.innerHTML = places.map((place) => {
    const photo = state.photos[place.id];
    return `<a class="place-item${state.selected===place.id?' active':''}" href="#${place.id}" data-place="${place.id}" data-type="${place.category}">
      <span class="place-thumb">${photo?`<img src="${clean(photo.src)}" alt="" decoding="async">`:`<span class="photo-fallback">${icon(categories[place.category].icon)}</span>`}</span>
      <span><strong class="place-name">${clean(place.name)}</strong><span class="place-meta">${clean(place.district)} · ${categories[place.category].label}</span></span>
      <span class="place-score" aria-label="编辑评分 ${rating(place)} 分">${icon('star')}${rating(place)}</span>
    </a>`;
  }).join('');
}

function scopeTo(scope) {
  state.scope = scope;
  state.zoom = 1;
  state.pan = [0,0];
}

function setView(view) {
  state.tilted = view === 'tilted';
  vp.classList.toggle('is-tilted',state.tilted);
  $('#map-elevation').hidden = !state.tilted || state.scope === 'regional';
  for (const node of $$('[data-view]')) node.setAttribute('aria-pressed',node.dataset.view===view);
  requestMap();
}

function updateViews() {
  $('#map-elevation').hidden = !state.tilted || state.scope === 'regional';
  renderLists();
  paintPreview();
  requestMap();
}

function slide(dx,dy) {
  const [west,south,east,north] = viewportDefs[state.scope].bounds;
  const spanX = (east-west)*7700*.63;
  const spanY = (north-south)*10000*.63;
  state.pan = [
    Math.max(-spanX,Math.min(spanX,state.pan[0]+dx)),
    Math.max(-spanY,Math.min(spanY,state.pan[1]+dy)),
  ];
}

function moveCamera({zoom=state.zoom,bearing=state.bearing,pitch=state.pitch}, at, anchor) {
  const w = vp.clientWidth;
  const h = vp.clientHeight;
  if (!w || !h) return;
  const before = at && (anchor || getLayout(w,h).fromScreen(at));
  state.zoom = Math.min(zoomBounds[1],Math.max(zoomBounds[0],zoom));
  state.bearing = wrapAngle(bearing);
  state.pitch = Math.min(62,Math.max(15,pitch));
  if (before) {
    const after = getLayout(w,h).fromScreen(at);
    slide(before[0]-after[0],before[1]-after[1]);
  }
  requestMap();
}

function setZoom(action) {
  if (action==='reset') {
    state.zoom=1;
    state.pan=[0,0];
    moveCamera({bearing:0,pitch:defaultPitch});
    return;
  }
  moveCamera({zoom:state.zoom * (action==='in' ? 1.35 : 1/1.35)});
}

function setGuideExpanded(expanded) {
  const toolbar = $('.dialog-top');
  const previousBottom = toolbar.getBoundingClientRect().bottom;
  const anchor = dialog.scrollTop>0 && $$(
    '.guide-head,.place-history h4,.history-story h5,.guide-section h3,.walk-step,.meal-card',content,
  ).reverse().find((node)=>node.getBoundingClientRect().top<=previousBottom+8);
  const relativeTop = anchor && anchor.getBoundingClientRect().top - previousBottom;
  dialog.classList.toggle('is-expanded',expanded);
  guideExpand.setAttribute('aria-pressed',String(expanded));
  guideExpand.innerHTML = `${icon(expanded?'shrink':'expand')} ${expanded?'还原窗口':'全屏阅读'}`;
  if (anchor) dialog.scrollTop += anchor.getBoundingClientRect().top - toolbar.getBoundingClientRect().bottom - relativeTop;
}

function showDialog(kind,label,body,jumps='') {
  if (photoViewer.open) photoViewer.close();
  if (!dialog.open) state.lastTrigger=document.activeElement;
  state.kind = kind;
  dialog.classList.toggle('guide',kind==='guide');
  if (!dialog.open || kind!=='guide') setGuideExpanded(false);
  guideExpand.hidden = kind!=='guide';
  guideJumps.innerHTML = jumps;
  guideJumps.hidden = !jumps;
  $('#dialog-label').textContent = label;
  content.innerHTML = body;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop=0;
}

function photoCredit(photo) {
  const credit = `${clean(photo.author || 'Wikimedia Commons')} · ${out(photo.credit,'原图')}`;
  const license = photo.licenseUrl ? out(photo.licenseUrl,photo.license) : clean(photo.license);
  return `${credit} · ${license}`;
}

function photoGroup(section) {
  const photos = guidePhotos.filter((photo)=>photo.section===section);
  if (!photos.length) return '';
  return `<div class="guide-photo-grid">${photos.map((photo)=>`<figure class="guide-figure">
    <button type="button" data-photo-index="${photo.index}" aria-label="查看大图 · ${clean(photo.caption)}">
      <img src="${clean(photo.src)}" alt="${clean(photo.caption)}" loading="lazy" decoding="async">
      <span class="photo-expand">${icon('expand')}</span>
    </button>
    <figcaption>${clean(photo.caption)}</figcaption>
  </figure>`).join('')}</div>`;
}

function displayPhoto(index) {
  photoIndex = (index + guidePhotos.length) % guidePhotos.length;
  const photo = guidePhotos[photoIndex];
  photoImage.src = photo.src;
  photoImage.alt = photo.caption;
  $('#photo-position').textContent = `照片 ${photoIndex + 1} / ${guidePhotos.length}`;
  $('#photo-viewer-caption').textContent = photo.caption;
  $('#photo-viewer-credit').innerHTML = photoCredit(photo) + ' · 已缩放';
  $('.photo-viewer-nav').hidden = guidePhotos.length<2;
}

function historyCitations(indices,sources) {
  return indices.map((index)=>{
    const [label,url] = sources[index];
    return `<a class="history-cite" href="${clean(url)}" target="_blank" rel="noopener noreferrer" aria-label="资料 ${index+1} · ${clean(label)}" title="${clean(label)}">[${index+1}]</a>`;
  }).join('');
}

function placeHistory(history,detail) {
  if (!history) return '';
  const photo = guidePhotos.find((item)=>item.src.split('/').at(-1)===history.photo);
  return `<section class="place-history" id="place-history" aria-labelledby="history-title">
    <header class="history-masthead${photo?' has-photo':''}">
      <div class="history-lead">
        <p class="history-eyebrow">${icon('book')} 景点名片</p>
        <h3 id="history-title">${clean(history.headline)}</h3>
        <p>${clean(history.scene)}</p>
      </div>
      ${photo?`<figure class="history-photo">
        <button type="button" data-photo-index="${photo.index}" aria-label="查看大图 · ${clean(photo.caption)}">
          <img src="${clean(photo.src)}" alt="${clean(photo.caption)}" loading="lazy" decoding="async">
          <span class="photo-expand">${icon('expand')}</span>
        </button>
        <figcaption>${clean(photo.caption)}</figcaption>
      </figure>`:''}
    </header>
    <div class="history-body">
      <section class="history-timeline" aria-labelledby="history-time-title">
        <h4 id="history-time-title">时间线</h4>
        <ol>${history.timeline.map(([date,title,description,...indices])=>`<li>
          <span class="history-year">${clean(date)}</span>
          <strong>${clean(title)}</strong>
          <p>${clean(description)}${historyCitations(indices,history.sources)}</p>
        </li>`).join('')}</ol>
      </section>
      <section class="history-story" aria-labelledby="history-story-title">
        <h4 id="history-story-title">来历与变迁</h4>
        ${history.chapters.map(([title,description,...indices])=>`<section>
          <h5>${clean(title)}</h5><p>${clean(description)}${historyCitations(indices,history.sources)}</p>
        </section>`).join('')}
        ${detail?`<section class="history-detail">
          <h5>${clean(detail.title)}</h5><p>${clean(detail.text)}</p>${out(detail.source[1],detail.source[0])}
        </section>`:''}
      </section>
    </div>
    <section class="history-observations" aria-labelledby="history-observations-title">
      <h4 id="history-observations-title">${icon('pin')} 到了现场，看什么</h4>
      <ul>${history.clues.map(([title,description])=>`<li><strong>${clean(title)}</strong><p>${clean(description)}</p></li>`).join('')}</ul>
    </section>
    <footer class="history-footer">
      <details class="history-sources"><summary>历史资料与出处</summary>
        <ul>${history.sources.map(([label,url],index)=>`<li><span>[${index+1}]</span> ${out(url,label)}</li>`).join('')}</ul>
      </details>
      <button type="button" class="button" data-jump="routes">看游览路线</button>
    </footer>
  </section>`;
}

function walkStep([title,body],index,detail) {
  return `<li class="walk-step"><div class="walk-copy">
    <h4>${clean(title)}</h4>
    ${detail?`<dl class="guide-detail-list">
      <div><dt>怎么走</dt><dd>${clean(detail[0])}</dd></div>
      <div><dt>看什么</dt><dd>${clean(detail[1])}</dd></div>
      <div><dt>怎么取舍</dt><dd>${clean(detail[2])}</dd></div>
    </dl>`:`<p>${clean(body)}</p>`}
  </div>${photoGroup('route-'+index)}</li>`;
}

function mealCard([title,body],index,meal) {
  if (!meal) return `<article class="guide-box"><h4>${clean(title)}</h4><p>${clean(body)}</p>${photoGroup('food-'+index)}</article>`;
  return `<article class="guide-box meal-card">
    ${photoGroup('food-'+index)}
    <div class="meal-copy">
      <h4>${clean(meal.title)}</h4>
      <p>${clean(meal.where)}</p>
      <dl class="guide-detail-list">
          <div><dt>风味做法</dt><dd>${clean(meal.order)}</dd></div>
          <div><dt>常见吃法</dt><dd>${clean(meal.plan)}</dd></div>
      </dl>
      <div class="meal-links">${out(amapSearch(meal.map),'高德地图搜索')}${meal.source?out(meal.source[1],meal.source[0]):''}</div>
    </div>
  </article>`;
}

function travelNotes(notes = []) {
  const cards = [...notes].sort((a,b)=>(b.likes ?? -1)-(a.likes ?? -1)).map((note)=>{
    const likes = Number.isInteger(note.likes) ? `${note.likes.toLocaleString('zh-CN')} 赞` : '点赞数未核实';
    const evidence = {body:'正文摘要',preview:'公开预览整理',repost:'公开引述整理'}[note.evidence];
    return `<article class="travel-note">
      <p class="travel-note-credit"><span>${clean(note.author)}</span><span>${likes}</span></p>
      <h4>${clean(note.title)}</h4>
      <p>${clean(note.takeaway)}</p>
      <p class="travel-note-evidence">${evidence}</p>
    </article>`;
  }).join('');
  return `<section class="guide-section" id="travel-notes" aria-labelledby="travel-notes-title">
    <h3 id="travel-notes-title">${icon('book')} 小红书旅行笔记</h3>
    ${notes.some((note)=>Number.isInteger(note.likes))?'<p class="source-small">点赞数为采集时的记录。</p>':''}
    ${cards ? `<div class="travel-note-list">${cards}</div>` : '<p class="source-small">这个景点暂无可核实的公开笔记。</p>'}
  </section>`;
}

function showPlace(place) {
  const photo=state.photos[place.id];
  const cover = photo ? [{...photo, caption:`${place.name} · 封面`}] : [];
  const gallery = state.gallery[place.id] || [];
  guidePhotos = [...cover,...gallery].map((item,index)=>({...item,index}));
  const overview = photoGroup('overview');
  const foodPhotos = photoGroup('food');
  const detail = state.details[place.id];
  const history = placeHistory(state.histories[place.id],detail?.history);
  const navigation = place.navigation || place.name;
  const jumps = `${history?'<button type="button" data-jump="place-history">景点名片</button>':''}
    <button type="button" data-jump="routes">怎么玩</button><button type="button" data-jump="travel-notes">小红书笔记</button><button type="button" data-jump="food">附近吃什么</button>
    ${overview?'<button type="button" data-jump="guide-gallery">实景相册</button>':''}
    <button type="button" data-jump="arrival">位置与参观</button><button type="button" data-jump="guide-sources">维基百科来源</button>`;
  showDialog('guide',place.name,`
    <article>
      <header class="guide-head" data-place-id="${place.id}">
        ${photo?`<img src="${clean(photo.src)}" alt="${clean(photo.title || place.name)}">`:''}
        <div class="guide-heading"><p>${clean(place.district)} · ${categories[place.category].label}</p>
          <h2 id="dialog-title">${clean(place.name)}</h2>
          <p class="guide-summary">${clean(place.summary)}</p>
        </div>
        ${photo?`<button class="guide-photo" type="button" data-photo-index="0" aria-label="查看${clean(place.name)}封面大图">${icon('expand')}</button>`:''}
      </header>
      <div class="guide-inner">
        <div class="guide-facts"><span>${icon('star')} 编辑评分 <strong>${rating(place)} / 5</strong></span><span>${icon('book')} 历史资料 · 维基百科</span></div>
        <div class="guide-links">
          ${out(googleSearch(navigation),'在 Google Maps 打开','button')}
          ${out(amapSearch(navigation),'在高德地图打开','button')}
          <button type="button" class="button" id="copy-place">${icon('link')} 复制攻略链接</button>
        </div>
        ${history}
        ${overview?`<section class="guide-section" id="guide-gallery"><div class="guide-gallery-head">
          <h3>实景相册</h3><button type="button" class="button" data-photo-index="0">查看全部 ${guidePhotos.length} 张</button>
        </div>${overview}</section>`:''}
        <section class="guide-section" id="routes"><h3>${icon('map')} 怎么玩</h3>
          ${detail?`<p class="walk-choice">${clean(detail.choice)}</p>`:''}
          <ol class="walk-steps">${place.route.map((route,index)=>walkStep(route,index,detail?.walk[index])).join('')}</ol>
          ${detail?`<div class="guide-source-list">${out(detail.walkSource[1],detail.walkSource[0])}</div>`:''}
        </section>
        ${travelNotes(state.notes[place.id])}
        <section class="guide-section"><h3>${icon('clock')} 什么时候去</h3><div class="guide-hints"><p>${clean(place.season)}</p></div></section>
        <section class="guide-section" id="food"><h3>${icon('bowl')} 附近吃什么</h3>
          <p class="source-small">照片展示菜式，地图入口按菜名搜索周边。</p>
          <div class="guide-columns meal-cards">${place.food.map((food,index)=>mealCard(food,index,detail?.food[index])).join('')}</div>
          ${foodPhotos?`<div class="guide-food-photos"><p class="source-small">菜品参考</p>${foodPhotos}</div>`:''}
        </section>
        <section class="guide-section" id="arrival"><h3>${icon('pin')} 位置与参观</h3>
          <div class="guide-columns"><div class="guide-box"><h4>地理位置</h4><p>${clean(place.arrival)}</p></div><div class="guide-box"><h4>参观范围</h4><p>${clean(place.visit)}</p></div></div>
        </section>
        <section class="guide-section" id="guide-sources"><h3>${icon('book')} 维基百科来源</h3>
          <p class="source-small">根据维基百科词条译写与编辑。作者见原词条的修订历史，文本按 ${out('https://creativecommons.org/licenses/by-sa/4.0/','CC BY-SA 4.0')} 提供。</p>
          <div class="guide-source-list">${place.links.map(([label,url])=>out(url,label)).join('')}</div>
          ${photo?`<p class="source-small">封面 ${photoCredit(photo)}</p>`:''}
        </section>
        <section class="guide-section"><h3>${icon('pin')} 顺路去哪</h3><div class="related-list">
          ${place.nearby.map((id)=>`<a href="#${id}">${icon('pin')} ${clean(placeById[id].name)}</a>`).join('')}
        </div></section>
      </div>
    </article>`,jumps);
}

function showScoring() {
  showDialog('score','编辑评分',`<div class="small-body"><h2 id="dialog-title">景点评分怎么来</h2>
    <p>满分 5 分，用于比较北京首访体验。每个景点由本项目按以下三项打分，汇总后保留一位小数。</p>
    <ul>${scoreParts.map(({label,weight})=>`<li>${label} · ${Math.round(weight*100)}%</li>`).join('')}</ul>
    <p>评分为本站编辑数据。景点历史、建筑与饮食资料见各篇攻略的维基百科词条。</p>
  </div>`);
}

function showTools() {
  showDialog('tools','北京地图',`<div class="small-body">
    <h2 id="dialog-title">在 Google Maps 使用</h2>
    <p>景点攻略里的 Google Maps 按钮可直接按地名打开单点。想把全部景点放入自己的地图，在电脑上创建 Google My Maps，并在图层中导入 KML。</p>
    <div class="export-actions">
      <a class="button" href="./beijing.kml" download="beijing-travel.kml">${icon('download')} 下载 KML</a>
      <a class="button" href="./beijing.geojson" download="beijing-travel.geojson">${icon('download')} 下载 GeoJSON</a>
      ${out('https://www.google.com/mymaps','打开 My Maps','button')}
    </div>
    <p>图层包含 14 个景点、位置、编辑评分和攻略链接；定位用于浏览。到达时请在地图 App 里搜索攻略标注的入口或游客中心。</p>
    <p>站内完整交互保留在这张网页地图。Google Maps 的普通客户端可查看导入的地图；需要在自有应用中显示不同图层和自定义界面时，可通过地图 SDK 接入相同的景点数据。</p>
    <p>${out('https://support.google.com/mymaps/answer/3024836','Google My Maps 导入说明')} · ${out('https://developers.google.com/maps/documentation/urls/get-started','Google Maps 打开链接说明')}</p>
  </div>`);
}

function showCredits() {
  const list=Object.values(state.photos);
  showDialog('credits','北京地图',`<div class="small-body"><h2 id="dialog-title">地图与照片来源</h2>
    <p>底图及建筑轮廓采用 OpenFreeMap 的 OpenMapTiles 数据。景点分布使用 WGS84。3D 视角对选取的城区建筑做了高度夸张，便于从地图上识别建筑群。</p>
    <p>${out('https://openfreemap.org/','OpenFreeMap')} · ${out('https://openmaptiles.org/','OpenMapTiles')} · ${out('https://www.openstreetmap.org/copyright','© OpenStreetMap contributors / ODbL')} · <a class="text-link" href="./basemap.json" download>底图数据</a> · <a class="text-link" href="./buildings.json" download>建筑轮廓</a></p>
    <p>实景摄影来自 Wikimedia Commons，已缩放及按版面裁切。下方列出封面来源，攻略里的每张照片都可点开放大并查看署名与许可。</p>
    <ul>${list.map((photo)=>`<li>${out(photo.credit,photo.title)} · ${clean(photo.author)} · ${photo.licenseUrl?out(photo.licenseUrl,photo.license):clean(photo.license)}</li>`).join('')}</ul>
  </div>`);
}

function showPhotoSpots() {
  const featured = ['forbidden-city','temple-of-heaven','summer-palace','shichahai','olympic-park','mutianyu'];
  $('#photo-spots-grid').innerHTML = featured.map((id)=>{
    const photo = state.gallery[id]?.find((item)=>item.section==='overview') || state.photos[id];
    if (!photo) return '';
    return `<a href="#${id}" class="photo-spot" data-place="${id}">
      <img src="${clean(photo.src)}" alt="" loading="lazy" decoding="async">
      <span>${clean(placeById[id].name)} ${icon('next')}</span>
    </a>`;
  }).join('');
  $('#photo-spots').hidden = !$('#photo-spots-grid').childElementCount;
}

function syncHash() {
  if (photoViewer.open) photoViewer.close();
  const place = placeById[location.hash.substring(1)];
  if (!place) {
    if (dialog.open && state.kind==='guide') dialog.close();
    return;
  }
  state.selected=place.id;
  syncPreview('');
  if (!inBounds(place,state.scope)) scopeTo(place.category==='wall'?'regional':'city');
  if (state.category!=='all' && state.category!==place.category) state.category='all';
  if (state.query && !matches(place,state.query)) {
    state.query='';
    $('#find-place').value='';
  }
  updateViews();
  showPlace(place);
}

let hoveredPlace = '';
atlasGrid.addEventListener('pointerover',(event)=>{
  if (event.pointerType!=='mouse') return;
  hoveredPlace = previewTarget(event.target);
  syncPreview(hoveredPlace || previewTarget(document.activeElement));
});
atlasGrid.addEventListener('pointerleave',()=>{
  hoveredPlace = '';
  syncPreview(previewTarget(document.activeElement));
});
atlasGrid.addEventListener('focusin',(event)=>syncPreview(previewTarget(event.target) || hoveredPlace));
atlasGrid.addEventListener('focusout',(event)=>syncPreview(previewTarget(event.relatedTarget) || hoveredPlace));

const touchPoints = new Map();
let drag;
let pinch;
let safariGesture;
let pointerPosition;
let suppressClick = false;

function mapPosition(event) {
  const rect = vp.getBoundingClientRect();
  return [event.clientX-rect.left,event.clientY-rect.top];
}

function worldAt(position) {
  return getLayout(vp.clientWidth,vp.clientHeight).fromScreen(position);
}

function pinchMetrics() {
  const [[x1,y1],[x2,y2]] = touchPoints.values();
  return {
    center:[(x1+x2)/2,(y1+y2)/2],
    distance:Math.max(1,Math.hypot(x1-x2,y1-y2)),
    angle:Math.atan2(y2-y1,x2-x1)*180/Math.PI,
  };
}

vp.addEventListener('pointerdown',(event)=>{
  if (event.button!==0 || (event.pointerType==='touch' && touchPoints.size===2)) return;
  suppressClick=false;
  if (event.target.closest('.map-zoom,.map-north')) return;
  const at = mapPosition(event);
  if (event.pointerType==='touch') {
    touchPoints.set(event.pointerId,at);
    if (touchPoints.size===2) {
      const {center,distance,angle} = pinchMetrics();
      pinch = {anchor:worldAt(center),distance,angle,zoom:state.zoom,bearing:state.bearing};
      suppressClick=true;
      safariGesture=undefined;
      drag=undefined;
      vp.classList.remove('is-dragging','is-orbiting');
      for (const id of touchPoints.keys()) vp.setPointerCapture(id);
    }
    if (touchPoints.size>1) return;
  }
  const orbit = event.pointerType!=='touch' && (event.shiftKey || event.ctrlKey);
  if (!orbit && (event.target.closest('button') || (!state.tilted && state.zoom<=1))) return;
  if (event.pointerType==='touch' && state.zoom<=1) return;
  drag={id:event.pointerId,at,anchor:worldAt(at),moved:false,orbit,bearing:state.bearing,pitch:state.pitch};
  if (!orbit) vp.setPointerCapture(event.pointerId);
});
vp.addEventListener('pointermove',(event)=>{
  const at = mapPosition(event);
  if (event.pointerType!=='touch') pointerPosition=at;
  if (touchPoints.has(event.pointerId)) touchPoints.set(event.pointerId,at);
  if (pinch && touchPoints.has(event.pointerId)) {
    const {center,distance,angle} = pinchMetrics();
    moveCamera({
      zoom:pinch.zoom*distance/pinch.distance,
      bearing:pinch.bearing+wrapAngle(angle-pinch.angle),
    },center,pinch.anchor);
    return;
  }
  if (!drag || drag.id!==event.pointerId) return;
  const dx = at[0]-drag.at[0];
  const dy = at[1]-drag.at[1];
  if (!drag.moved && Math.hypot(dx,dy)<4) return;
  if (!drag.moved && drag.orbit) vp.setPointerCapture(event.pointerId);
  drag.moved=true;
  suppressClick=true;
  if (drag.orbit) {
    vp.classList.add('is-orbiting');
    moveCamera({bearing:drag.bearing+dx*.65,pitch:state.tilted?drag.pitch-dy*.3:drag.pitch});
    return;
  }
  vp.classList.add('is-dragging');
  const [x,y] = worldAt(at);
  slide(drag.anchor[0]-x,drag.anchor[1]-y);
  requestMap();
});
for (const event of ['pointerup','pointercancel','lostpointercapture']) vp.addEventListener(event,(e)=>{
  if (event==='lostpointercapture' && e.target!==vp) return;
  touchPoints.delete(e.pointerId);
  if (touchPoints.size<2) pinch=undefined;
  if (drag?.id!==e.pointerId) return;
  drag=undefined;
  vp.classList.remove('is-dragging','is-orbiting');
});
vp.addEventListener('click',(event)=>{
  if (!suppressClick || event.detail===0) return;
  suppressClick=false;
  event.preventDefault();
  event.stopPropagation();
},true);

// Horizontal trackpad travel changes the heading. Vertical travel scrolls the page.
vp.addEventListener('wheel',(event)=>{
  const zooming = event.ctrlKey || event.metaKey;
  const units = event.deltaMode===1 ? 16 : event.deltaMode===2 ? vp.clientHeight : 1;
  const dx = Math.min(110,Math.max(-110,event.deltaX*units));
  const dy = Math.min(110,Math.max(-110,event.deltaY*units));
  const pitching = !zooming && event.shiftKey && state.tilted;
  const turning = !zooming && Math.abs(dx)>Math.max(2,Math.abs(dy)*1.15);
  if (!zooming && !pitching && !turning) return;
  event.preventDefault();
  if (safariGesture || pinch) return;
  if (zooming) moveCamera({zoom:state.zoom*Math.exp(-dy*.009)},mapPosition(event));
  else if (pitching) moveCamera({pitch:state.pitch-(dy || dx)*.15});
  else moveCamera({bearing:state.bearing-dx*.28});
},{passive:false});

// WebKit can send an absolute pinch scale and twist angle.
vp.addEventListener('gesturestart',(event)=>{
  event.preventDefault();
  if (pinch) return;
  const at = Number.isFinite(event.clientX) && Number.isFinite(event.clientY)
    ? mapPosition(event) : pointerPosition || [vp.clientWidth/2,vp.clientHeight/2];
  safariGesture={at,anchor:worldAt(at),zoom:state.zoom,bearing:state.bearing};
},{passive:false});
vp.addEventListener('gesturechange',(event)=>{
  event.preventDefault();
  if (!safariGesture || pinch) return;
  const scale = Number.isFinite(event.scale) && event.scale>0 ? event.scale : 1;
  const rotation = Number.isFinite(event.rotation) ? event.rotation : 0;
  moveCamera({zoom:safariGesture.zoom*scale,bearing:safariGesture.bearing+rotation},safariGesture.at,safariGesture.anchor);
},{passive:false});
vp.addEventListener('gestureend',(event)=>{
  event.preventDefault();
  safariGesture=undefined;
},{passive:false});

vp.addEventListener('keydown',(event)=>{
  if (event.target!==vp || event.ctrlKey || event.metaKey || event.altKey) return;
  const action = {'+':'in','=':'in','-':'out','0':'reset'}[event.key];
  if (action) {
    event.preventDefault();
    setZoom(action);
    return;
  }
  const directions = {ArrowLeft:-15,ArrowRight:15};
  const tilt = {ArrowUp:5,ArrowDown:-5};
  if (!(event.key in directions) && !(state.tilted && event.key in tilt)) return;
  event.preventDefault();
  moveCamera({bearing:state.bearing+(directions[event.key] || 0),pitch:state.pitch+(tilt[event.key] || 0)});
});
compass.addEventListener('click',()=>moveCamera({bearing:0}));

document.addEventListener('click',async (event)=>{
  const node=event.target;
  const category=node.closest('[data-category]');
  const scope=node.closest('[data-scope]');
  const view=node.closest('[data-view]');
  const pin=node.closest('[data-pin]');
  const zoom=node.closest('[data-zoom]');
  const jump=node.closest('[data-jump]');
  const guideLink=node.closest('a[href^="#"][data-place]');
  if (category) {
    state.category=category.dataset.category;
    if (state.category==='wall' && state.scope!=='regional') scopeTo('regional');
    if (state.category==='culture' && state.scope==='old') scopeTo('city');
    updateViews();
  }
  if (scope) {
    if (state.category==='wall' && scope.dataset.scope!=='regional') state.category='all';
    scopeTo(scope.dataset.scope);
    updateViews();
  }
  if (view) setView(view.dataset.view);
  if (zoom) setZoom(zoom.dataset.zoom);
  if (jump) {
    const target = document.getElementById(jump.dataset.jump);
    if (target) {
      target.tabIndex = -1;
      target.focus({preventScroll:true});
      target.scrollIntoView({block:'start'});
    }
  }
  if (pin || guideLink) {
    state.returnHash = location.hash==='#places'?'#places':'';
    if (pin) location.hash=pin.dataset.pin;
  }
  const copy = node.closest('#copy-place');
  if (copy) {
    try { await navigator.clipboard.writeText(location.href); copy.textContent='已复制链接'; }
    catch {
      const field=document.createElement('input');
      field.value=location.href;
      field.readOnly=true;
      field.className='copy-fallback';
      field.setAttribute('aria-label','攻略链接');
      copy.replaceWith(field);
      field.select();
    }
  }
});
$('#find-place').addEventListener('input',(e)=>{
  state.query=e.currentTarget.value.trim().toLocaleLowerCase();
  if (state.query) {
    const matchesQuery=placeList.filter((p)=>matches(p,state.query));
    if (matchesQuery.length) {
      if (!matchesQuery.some((p)=>inBounds(p,state.scope))) {
        scopeTo(matchesQuery.some((p)=>p.category==='wall')?'regional':'city');
      }
      if (!matchesQuery.some((p)=>p.category===state.category)) state.category='all';
    }
  }
  updateViews();
});
$('#map-tools').addEventListener('click',showTools);
$('#score-help').addEventListener('click',showScoring);
$('#credits').addEventListener('click',showCredits);
$('#dialog-close').addEventListener('click',()=>dialog.close());
guideExpand.addEventListener('click',()=>setGuideExpanded(!dialog.classList.contains('is-expanded')));
dialog.addEventListener('cancel',(event)=>{
  if (!dialog.classList.contains('is-expanded')) return;
  event.preventDefault();
  setGuideExpanded(false);
});
content.addEventListener('click',(event)=>{
  const trigger = event.target.closest('[data-photo-index]');
  if (!trigger || !guidePhotos[Number(trigger.dataset.photoIndex)]) return;
  displayPhoto(Number(trigger.dataset.photoIndex));
  photoViewer.showModal();
});
$('#photo-close').addEventListener('click',()=>photoViewer.close());
$('#photo-prev').addEventListener('click',()=>displayPhoto(photoIndex-1));
$('#photo-next').addEventListener('click',()=>displayPhoto(photoIndex+1));
photoViewer.addEventListener('click',(event)=>{if (event.target===photoViewer) photoViewer.close();});
photoViewer.addEventListener('keydown',(event)=>{
  if (guidePhotos.length<2 || !['ArrowLeft','ArrowRight'].includes(event.key)) return;
  displayPhoto(photoIndex + (event.key==='ArrowLeft' ? -1 : 1));
  event.preventDefault();
});
dialog.addEventListener('click',(e)=>{if (e.target===dialog) dialog.close();});
dialog.addEventListener('close',()=>{
  if (state.kind==='guide' && placeById[location.hash.substring(1)]) history.replaceState(null,'',location.pathname+location.search+state.returnHash);
  const trigger=state.lastTrigger?.isConnected ? state.lastTrigger : $(
    `.place-item[data-place="${state.selected}"]`);
  state.kind='';
  state.returnHash='';
  trigger?.focus({preventScroll:true});
});
addEventListener('hashchange',syncHash);
new ResizeObserver(requestMap).observe(vp);

async function load(path) {
  const response=await fetch(path);
  if (!response.ok) throw Error(`读取 ${path} 失败`);
  return response.json();
}

async function start() {
  for(const node of $$('[data-icon]')) node.innerHTML=icon(node.dataset.icon);
  const [geometry,photos,buildings,gallery,histories,details,notes]=await Promise.allSettled([
    load('./basemap.json'),load('./photos.json'),load('./buildings.json'),
    load('./gallery.json'),load('./histories.json'),load('./guide-details.json'),load('./travel-notes.json'),
  ]);
  if (geometry.status==='fulfilled') {state.geometry=geometry.value;state.mapBase='';}
  else {
    const message=$('#load-error');
    message.textContent='底图暂时未能加载，仍可从景点列表打开攻略。';
    message.hidden=false;
  }
  if (photos.status==='fulfilled') {
    state.photos=photos.value;
    const hero=state.photos.hero;
    if (hero) {
      if ($('.hero-photo').getAttribute('src')!=='./'+hero.src) $('.hero-photo').src=hero.src;
      $('#hero-credit').href=hero.credit;
    }
  }
  if (gallery.status==='fulfilled') state.gallery=gallery.value;
  if (histories.status==='fulfilled') state.histories=histories.value;
  if (details.status==='fulfilled') state.details=details.value;
  if (notes.status==='fulfilled') state.notes=notes.value;
  if (buildings.status==='fulfilled') {
    state.buildings=buildings.value.map(([height,ring])=>({
      ring,
      center:ring.reduce(([x,y],point)=>[x+point[0]/ring.length,y+point[1]/ring.length],[0,0]),
      rise:5+Math.min(90,Math.max(4,height))*.64,
    }));
  }
  showPhotoSpots();
  updateViews();
  syncHash();
  if (location.hash==='#city-atlases') $('#city-atlases').scrollIntoView({block:'start'});
}

start();
