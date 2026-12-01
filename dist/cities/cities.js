import {cities,kinds} from './catalog.js';
import {mountCityMap} from './city-map.js?v=3';
import {itineraries} from './itineraries.js';

const $ = selector => document.querySelector(selector);
const html = value => String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const external = (url,title,css='') => `<a class="${css}" href="${html(url)}" target="_blank" rel="noopener noreferrer">${html(title)}</a>`;
const cityPicker = $('#cities');
const feedback = $('#load-feedback');
const guide = $('#guide');
const viewer = $('#viewer');
const toolbox = $('#tools');
const slug = new URLSearchParams(location.search).get('city');
const theme = cities.find(city=>city.id===slug) || cities[0];
const evidenceLabels = {body:'正文摘要',preview:'公开预览整理',repost:'公开引述整理'};
const controls = [
  ['history','景点名片'], ['visit','怎么玩'], ['arrival','位置与参观'],
  ['food','附近吃什么'], ['photos','实景相册'], ['travel-notes','小红书笔记'], ['sources','资料来源'],
];
const state = {kind:'all',selected:'',guideOrigin:'',images:[],imageIndex:0,routeIndex:0,mapRoute:[],focusAfterGuide:''};
let city;
let map;
let guideTrigger;

function guideUrl(id='') {
  const url=new URL(location.href);
  url.search='';
  url.searchParams.set('city',theme.id);
  url.hash=id ? `#${id}` : '';
  return url.href;
}

function readJson(path) {
  return fetch(path).then(response=>{
    if (!response.ok) throw new Error(path);
    return response.json();
  });
}

cityPicker.innerHTML=cities.map(option=>`<option value="${option.id}">${option.name}</option>`).join('');
cityPicker.value=theme.id;
cityPicker.addEventListener('change',()=>{location.href=`?city=${cityPicker.value}`;});
['ink','accent','paper','hero','park','water'].forEach((token,index)=>{
  document.documentElement.style.setProperty(`--${token}`,theme.colors[index]);
});
document.querySelector('meta[name="theme-color"]').content=theme.colors[3];
document.title=`${theme.name}旅行地图 · 山野中国`;
$('#map-caption').textContent=`${theme.name}地图`;
$('#motif').textContent=theme.motif;
$('#city-name').innerHTML=`${theme.name}<span>旅行地图</span>`;

function photoTile(photo, eager=false) {
  return `<img src="${html(photo.src)}" alt="${html(photo.caption)}" ${eager?'fetchpriority="high"':'loading="lazy"'} decoding="async">`;
}

function photoCredit(photo) {
  const creator=photo.author || 'Wikimedia Commons';
  const license=photo.licenseUrl ? external(photo.licenseUrl,photo.license) : html(photo.license);
  return `${external(photo.credit,creator)} · ${license}`;
}

function renderItinerary() {
  const routes=itineraries[city.id];
  if (!routes?.length) return;
  const route=routes[state.routeIndex];
  const stops=route.stops.map(id=>city.places.find(place=>place.id===id)).filter(Boolean);
  const cover=stops.find(place=>place.photos?.length)?.photos[0];
  for (const button of $('#route-picker').children) {
    button.setAttribute('aria-pressed',String(Number(button.dataset.route)===state.routeIndex));
  }
  $('#route-content').innerHTML=`<article class="itinerary">${cover?'<figure class="itinerary-cover">'+photoTile(cover)+
    '<figcaption>'+html(cover.caption)+' · '+photoCredit(cover)+'</figcaption></figure>':''}
    <div class="itinerary-body"><h3>${html(route.title)}</h3><p>${html(route.description)}</p>
    <ol>${stops.map(place=>`<li><button type="button" data-open="${place.id}">${html(place.name)}</button></li>`).join('')}</ol>
    <button type="button" class="text-button itinerary-map" data-route-map>在地图上查看景点</button></div>
  </article>`;
  $('#itineraries').hidden=false;
}

function populateCity() {
  $('#subtitle').textContent=city.subtitle;
  $('#intro').textContent=city.intro;
  const cover=city.places.flatMap(place=>place.photos||[])[0];
  if (cover) {
    const figure=$('#city-cover');
    figure.innerHTML=`${photoTile(cover,true)}<figcaption>${html(cover.caption)} · ${photoCredit(cover)}</figcaption>`;
    figure.hidden=false;
  }
  const filterKinds=Object.entries(kinds).filter(([kind])=>city.places.some(place=>place.kind===kind));
  $('#filters').innerHTML=[['all','全部景点'],...filterKinds].map(([value,label])=>
    `<button type="button" data-kind="${value}" aria-pressed="${value==='all'}">${label}</button>`).join('');
  $('#route-picker').innerHTML=(itineraries[city.id]||[]).map((route,index)=>`<button type="button" data-route="${index}">${html(route.title)}</button>`).join('');
  renderItinerary();
  renderPlaces();
}

function renderPlaces() {
  const query=$('#search').value.trim().toLocaleLowerCase('zh-CN');
  const places=city.places.filter(place => (state.kind==='all'||place.kind===state.kind) &&
    (!query||[place.name,place.district,place.summary,kinds[place.kind]].join(' ').toLocaleLowerCase('zh-CN').includes(query)));
  $('#count').textContent=`${places.length} 个景点`;
  $('#places').innerHTML=places.map(place=>`<button class="place-row${state.mapRoute.includes(place.id)?' itinerary-stop':''}" type="button" data-open="${place.id}">
    ${place.photos?.length?photoTile(place.photos[0]):'<span class="photo-empty" aria-hidden="true"></span>'}
    <span class="row-body"><strong>${html(place.name)}</strong><span>${html(place.district)} · ${kinds[place.kind]}</span></span>
    <span class="score" aria-label="编辑评分 ${place.score} 分">${place.score}</span>
  </button>`).join('')||'<p class="empty">没有匹配的景点。</p>';
  map.show(places);
}

function chooseKind(kind) {
  state.kind=kind;
  for (const control of $('#filters').children) control.setAttribute('aria-pressed',String(control.dataset.kind===kind));
}

function goToMap() {
  history.replaceState(null,'',guideUrl()+'#explore');
  $('#explore').scrollIntoView({block:'start'});
  $('#map').focus({preventScroll:true});
}

function section(id,title,body) {
  return `<section id="${id}" class="guide-section" aria-labelledby="heading-${id}"><h3 id="heading-${id}">${title}</h3>${body}</section>`;
}

function blocks(items,cls) {
  return `<div class="${cls}">${items.map(({heading,text,source})=>`<article>
    <h4>${html(heading)}</h4><p>${html(text)}</p>${source?external(source,'资料出处','guide-ref'):''}</article>`).join('')}</div>`;
}

function travelNotes(notes) {
  if (!notes?.length) return '<p class="source-note">这处景点暂无可核实的小红书笔记。</p>';
  const likeCount=note=>note.likes??note.likesApprox??-1;
  const ordered=[...notes].sort((a,b)=>likeCount(b)-likeCount(a));
  const credit=ordered.some(note=>likeCount(note)>=0)?'<p class="source-note">点赞数为采集时的记录。</p>':'';
  const cards=ordered.map(note=>{
    const count=likeCount(note);
    const prefix=Number.isInteger(note.likesApprox)&&note.likes==null?'约 ':'';
    const likes=count>=0?`${prefix}${count.toLocaleString('zh-CN')} 赞`:'点赞数未核实';
    return `<article class="note">
      <p class="note-credit"><span>${html(note.author)}</span><span>${likes}</span></p>
      <h4>${html(note.title)}</h4><p>${html(note.takeaway)}</p>
      <p class="source-note">${evidenceLabels[note.evidence] || evidenceLabels.preview}</p>
    </article>`;
  });
  return `${credit}<div class="note-grid">${cards.join('')}</div>`;
}

function historyCard(place) {
  const timeline=place.timeline.map(({date,text,source})=>`<li><time>${html(date)}</time><p>${html(text)}</p>
    ${source?external(source,'出处','guide-ref'):''}</li>`).join('');
  return `<div class="history-layout"><div class="timeline"><h4>历史时间线</h4><ol>${timeline}</ol></div>
    ${blocks(place.history,'history-body')}</div>`;
}

function photosSection(images) {
  return `<div class="gallery">${images.map((photo,index)=>`<figure><button type="button" data-image="${index}" aria-label="查看${html(photo.caption)}大图">${photoTile(photo)}</button>
    <figcaption><strong>${html(photo.caption)}</strong><span>${photoCredit(photo)}</span></figcaption></figure>`).join('')}</div>`;
}

function visitSection(place) {
  const experience=place.experience;
  const steps=experience?.route || place.visit;
  return `${experience?`<div class="visit-overview"><div><h4>建议留多久</h4><p>${html(experience.pace)}</p></div>
    <div><h4>从哪开始</h4><p>${html(experience.start)}</p></div></div>`:''}
    <ol class="visit-route">${steps.map(({heading,text,source})=>`<li><div><h4>${html(heading)}</h4><p>${html(text)}</p>
      ${source?external(source,'资料出处','guide-ref'):''}</div></li>`).join('')}</ol>
    ${experience?.options?.length?`<div class="visit-options">${blocks(experience.options,'visit-alternatives')}</div>`:''}
    <div class="season"><h4>什么时候去</h4><p>${html(place.season)}</p></div>`;
}

function arrivalSection(place, amap, google) {
  const {practical=[],refs=[]}=place.experience || {};
  return `<div class="arrival-details"><div><h4>位置与入口</h4><p>${html(place.district)} · ${html(place.name)}</p>
    <div class="action-row">${external(amap,'高德地图','text-button')}${external(google,'Google Maps','text-button')}</div></div>
    ${practical.length||refs.length?`<div><h4>出发前核对</h4><ul>${practical.map(item=>`<li>${html(item)}</li>`).join('')}
      ${refs.map(({label,url})=>`<li>${external(url,label,'guide-ref')}</li>`).join('')}</ul></div>`:''}</div>`;
}

function foodSection(place) {
  return `${place.experience?.foodPlan?`<p class="food-plan">${html(place.experience.foodPlan)}</p>`:''}${blocks(place.food,'food-grid')}`;
}

function nearbyPlaces(place) {
  const rad=Math.PI/180;
  const [lng,lat]=place.coords;
  return city.places.filter(other=>other!==place).map(other=>{
    const [east,north]=other.coords;
    const y=Math.sin((north-lat)*rad/2);
    const x=Math.sin((east-lng)*rad/2);
    return {place:other,km:12742*Math.asin(Math.min(1,Math.sqrt(y*y+x*x*Math.cos(lat*rad)*Math.cos(north*rad))))};
  }).sort((a,b)=>a.km-b.km).slice(0,2);
}

function distanceLabel(km) {
  return km<1 ? `${Math.round(km*1000/10)*10} 米` : `${km.toFixed(km<10?1:0)} 公里`;
}

function openGuide(id,trigger) {
  const place=city.places.find(item=>item.id===id);
  if (!place) return;
  if (!guide.open) {
    state.guideOrigin=trigger?.closest('#itineraries') ? '#itineraries' :
      ['#explore','#itineraries'].includes(location.hash) ? location.hash : '';
    guideTrigger=trigger;
  }
  state.selected=id;
  state.images=place.photos || [];
  map.select(id);
  const amap='https://uri.amap.com/search?'+new URLSearchParams({keyword:`${city.name} ${place.name}`,callnative:'0'});
  const google='https://www.google.com/maps/search/?'+new URLSearchParams({api:'1',query:`${place.coords[1]},${place.coords[0]}`});
  const [cover]=state.images;
  $('#guide-city').textContent=city.name;
  $('#guide-toc').innerHTML=controls.filter(([name])=>name!=='photos'||cover).map(([target,label])=>
    `<button type="button" data-jump="${target}">${label}</button>`).join('');
  $('#guide-content').innerHTML=`<article>
    <header class="guide-hero ${cover?'with-image':''}">
      ${cover?photoTile(cover,true):''}
      <div><p>${html(place.district)} · ${kinds[place.kind]}</p><h2 id="guide-title">${html(place.name)}</h2><p>${html(place.summary)}</p></div>
      ${cover?`<button class="open-cover" data-image="0" type="button">看大图</button>`:''}
    </header>
    <div class="guide-inner">
      <div class="guide-facts"><span>编辑评分 <strong>${place.score} / 5</strong></span><span>历史资料 · 维基百科</span></div>
      <div class="action-row"><button type="button" data-map-focus="${place.id}">在地图上定位</button><button type="button" id="copy-guide">复制攻略链接</button></div>
      ${section('history','景点名片',historyCard(place))}
      ${section('visit','怎么玩',visitSection(place))}
      ${section('arrival','位置与参观',arrivalSection(place,amap,google))}
      ${section('food','附近吃什么',foodSection(place))}
      ${cover?section('photos','实景相册',photosSection(state.images)):''}
      ${section('travel-notes','小红书笔记参考',travelNotes(place.notes))}
      ${section('sources','维基百科来源',`<p class="source-note">历史名片译写自维基百科。词条作者见修订记录，译写文本采用 ${external('https://creativecommons.org/licenses/by-sa/4.0/','CC BY-SA 4.0')} 授权。</p><ul class="source-links">${place.wiki.map(ref=>`<li>${external(ref.url,ref.label)}</li>`).join('')}</ul>`)}
      ${section('nearby','周边景点',`<div class="nearby-places">${nearbyPlaces(place).map(({place:other,km})=>`<button type="button" data-open="${other.id}">
        <strong>${html(other.name)}</strong><span>直线约 ${distanceLabel(km)}</span></button>`).join('')}</div>`)}
    </div></article>`;
  history.replaceState(null,'',guideUrl(id));
  if (!guide.open) guide.showModal();
  guide.scrollTop=0;
}

function showImage(index) {
  const total=state.images.length;
  if (!total) return;
  state.imageIndex=(index%total+total)%total;
  const photo=state.images[state.imageIndex];
  $('#large-image').src=photo.src;
  $('#large-image').alt=photo.caption;
  $('#image-count').textContent=`${state.imageIndex+1} / ${total}`;
  $('#image-credit').innerHTML=`<strong>${html(photo.caption)}</strong><span>${photoCredit(photo)}</span>`;
  $('.viewer-controls').hidden=total<2;
  if (!viewer.open) viewer.showModal();
}

function exportCity(format) {
  const features=city.places.map(place=>({type:'Feature',id:place.id,geometry:{type:'Point',coordinates:place.coords},
    properties:{name:place.name,district:place.district,category:kinds[place.kind],editorial_rating:Number(place.score),summary:place.summary,guide_url:guideUrl(place.id)}}));
  const title=`${city.name}旅行地图`;
  const placemarks=format==='kml'?features.map(({geometry,properties:place})=>{
    const details=`<p>${html(place.district)} · ${html(place.category)} · ${place.editorial_rating} / 5</p>`+
      `<p>${html(place.summary)}</p><p><a href="${html(place.guide_url)}">打开景点攻略</a></p>`;
    return `<Placemark><name>${html(place.name)}</name><description>${html(details)}</description>`+
      `<Point><coordinates>${geometry.coordinates.join(',')},0</coordinates></Point></Placemark>`;
  }).join(''):'';
  const data=format==='geojson' ? JSON.stringify({type:'FeatureCollection',name:title,features},null,2) : `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>${html(title)}</name>${placemarks}</Document></kml>`;
  const blob=new Blob([data],{type:format==='geojson'?'application/geo+json':'application/vnd.google-earth.kml+xml'});
  const url=URL.createObjectURL(blob);
  const link=document.createElement('a');
  link.href=url;
  link.download=`${theme.id}-travel.${format}`;
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}

document.addEventListener('click',async event=>{
  const button=event.target.closest('button');
  if (!button) return;
  const {kind,open,jump,expand,image,imageStep,close,export:format}=button.dataset;
  if (kind && city) {
    chooseKind(kind);
    renderPlaces();
  }
  if (button.dataset.route!==undefined && city) {
    state.routeIndex=Number(button.dataset.route);
    renderItinerary();
  }
  if (button.dataset.routeMap!==undefined && city) {
    const route=itineraries[city.id][state.routeIndex];
    chooseKind('all');
    $('#search').value='';
    renderPlaces();
    map.fit(route.stops,route.title);
    goToMap();
  }
  if (button.dataset.mapFocus && guide.open) {
    state.focusAfterGuide=button.dataset.mapFocus;
    guide.close();
  }
  if (open && city) openGuide(open,button);
  if (jump) document.getElementById(jump)?.scrollIntoView({block:'start'});
  if (expand!==undefined) button.textContent=guide.classList.toggle('expanded')?'退出全屏':'全屏阅读';
  if (image!==undefined) showImage(Number(image));
  if (imageStep) showImage(state.imageIndex+Number(imageStep));
  if (close) document.getElementById(close).close();
  if (button.id==='map-tools' && city) toolbox.showModal();
  if (format && city) exportCity(format);
  if (button.id==='copy-guide') {
    try {
      await navigator.clipboard.writeText(guideUrl(state.selected));
      button.textContent='已复制链接';
    } catch {
      const copy=document.createElement('input');
      copy.value=guideUrl(state.selected);
      copy.readOnly=true;
      copy.setAttribute('aria-label','攻略链接');
      button.replaceWith(copy);
      copy.select();
    }
  }
});

$('#search').addEventListener('input',()=>{if (city) renderPlaces();});
guide.addEventListener('close',()=>{
  const focus=state.focusAfterGuide;
  state.focusAfterGuide='';
  if (location.hash===`#${state.selected}`) history.replaceState(null,'',guideUrl()+state.guideOrigin);
  map.select(focus);
  guide.classList.remove('expanded');
  $('[data-expand]').textContent='全屏阅读';
  if (focus) {
    chooseKind('all');
    $('#search').value='';
    renderPlaces();
    map.focus(focus);
    goToMap();
    return;
  }
  guideTrigger?.focus({preventScroll:true});
});
viewer.addEventListener('keydown',event=>{
  if (event.key==='ArrowLeft') showImage(state.imageIndex-1);
  if (event.key==='ArrowRight') showImage(state.imageIndex+1);
});
addEventListener('hashchange',()=>{
  if (!city) return;
  const id=location.hash.slice(1);
  if (city.places.some(place=>place.id===id)) openGuide(id);
  else if (guide.open) guide.close();
});

const basemapRequest=readJson(`./maps/${theme.id}.json`).catch(()=>null);
const cityData=await readJson(`./data/${theme.id}.json?v=3`).catch(()=>null);
if (cityData?.places?.length) {
  city={...cityData,center:theme.center};
  map=mountCityMap($('#map'),city,null,id=>openGuide(id,document.activeElement),ids=>{
    state.mapRoute=ids;
    for (const row of $('#places').querySelectorAll('.place-row')) row.classList.toggle('itinerary-stop',ids.includes(row.dataset.open));
  });
  populateCity();
  const id=location.hash.slice(1);
  if (id) openGuide(id);
  feedback.textContent='正在加载底图。';
  feedback.hidden=false;
  const basemap=await basemapRequest;
  if (basemap) {
    map.setBasemap(basemap);
    feedback.hidden=true;
  } else {
    feedback.textContent='底图暂时无法加载，景点列表仍可使用。';
  }
} else {
  feedback.textContent='这座城市的攻略暂时无法加载。';
  feedback.hidden=false;
}
