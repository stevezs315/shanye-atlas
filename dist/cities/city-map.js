import {mapCamera} from '../beijing/map-camera.js';
import {cityProjection} from './projection.js';

const clamp = (n,min,max) => Math.min(Math.max(n,min),max);
const rad = 180 / Math.PI;
const wrap = n => ((n % 360 + 540) % 360) - 180;
const landLayers = ['urban','green','water','river','street','main'];

function boundsFor(points) {
  const xs = points.map(p=>p[0]);
  const ys = points.map(p=>p[1]);
  const left = Math.min(...xs), right = Math.max(...xs);
  const top = Math.min(...ys), bottom = Math.max(...ys);
  const padding = Math.max(1200, Math.max(right-left,bottom-top)*.16);
  return [left-padding,top-padding,right+padding,bottom+padding];
}

export function mountCityMap(viewport, city, base, onSelect) {
  const plane = viewport.querySelector('#map-plane');
  const buildings = viewport.querySelector('#map-buildings');
  const roof = buildings.querySelector('.building-roof');
  const side = buildings.querySelector('.building-side');
  const pins = viewport.querySelector('#pins');
  const north = viewport.querySelector('#north span');
  const scaleText = viewport.querySelector('#map-scale');
  const project = cityProjection(city.center);
  const points = new Map(city.places.map(place=>[place.id, project(place.coords)]));
  const allPoints = [...points.values()];
  const innerPoints = allPoints.filter(p=>Math.hypot(...p)<14500);
  const extents = {all:boundsFor(allPoints),urban:boundsFor(innerPoints.length>=2?innerPoints:allPoints)};
  const identical = extents.all.every((value,i)=>value===extents.urban[i]);
  const scopeButtons = [...document.querySelectorAll('[data-scope]')];
  const viewButtons = [...document.querySelectorAll('[data-mode]')];
  scopeButtons[1].hidden=identical;
  scopeButtons[0].closest('.segmented').hidden=identical;
  const cameraState = {bearing:0,pitch:44,zoom:1,pan:[0,0],scope:'all',tilted:true};
  const touches = new Map();
  let gesture;
  let safariGesture;
  let selected='';
  let activeMap='';
  let markers=[];
  let frame=0;

  function camera() {
    return mapCamera(viewport.clientWidth,viewport.clientHeight,extents[cameraState.scope],cameraState.zoom,cameraState.pan,{
      bearing:cameraState.bearing, pitch:cameraState.tilted?cameraState.pitch:0,
    });
  }

  function paintBuildings(model) {
    const show=cameraState.tilted && cameraState.pitch>0;
    buildings.toggleAttribute('hidden',!show);
    if (!show) return;
    const width=viewport.clientWidth, height=viewport.clientHeight;
    buildings.setAttribute('viewBox',`0 0 ${width} ${height}`);
    const shapes=[];
    for (const [tall,ring] of base?.buildings || []) {
      const lift=Math.min(tall,300)*1.65;
      const bottom=ring.map(p=>model.toScreen(p));
      const top=ring.map(p=>model.toScreen(p,lift));
      const footprint=bottom[0];
      if (!bottom.every(p=>p.every(Number.isFinite)) || !top.every(p=>p.every(Number.isFinite))) continue;
      if (footprint[0]<-120 || footprint[0]>width+120 || footprint[1]<-140 || footprint[1]>height+140) continue;
      const path=ps=>'M'+ps.map(p=>p.map(n=>n.toFixed(1)).join(',')).join('L')+'Z';
      const walls=bottom.map((p,i)=>{
        const next=(i+1)%ring.length;
        return path([p,bottom[next],top[next],top[i]]);
      }).join('');
      shapes.push({y:footprint[1],top:path(top),walls});
    }
    shapes.sort((a,b)=>a.y-b.y);
    roof.setAttribute('d',shapes.map(item=>item.top).join(''));
    side.setAttribute('d',shapes.map(item=>item.walls).join(''));
  }

  function draw() {
    frame=0;
    if (!viewport.clientWidth || !viewport.clientHeight) return;
    const model=camera();
    const extent=extents[cameraState.scope];
    const center=cameraState.pan.map((n,i)=>n+(extent[i]+extent[i+2])/2);
    const inCity=Math.hypot(...center)<14000;
    const useUrban=inCity && (cameraState.scope==='urban' || cameraState.zoom>=2.1);
    const map='wide' in (base||{}) ? useUrban?'urban':'wide' : '';
    if (activeMap!==map) {
      activeMap=map;
      plane.innerHTML=landLayers.map(layer=>`<path class="land-${layer}" d="${base?.[map]?.[layer]||''}"/>`).join('');
    }
    plane.setAttribute('viewBox',model.viewBox);
    Object.assign(plane.style,{width:`${model.planeWidth}px`,height:`${model.planeHeight}px`,
      left:`${-model.padX}px`,top:`${-model.padY}px`,transform:model.transform});
    paintBuildings(model);
    north.style.transform=`rotate(${cameraState.bearing}deg)`;
    const estimate=83/model.scale;
    const magnitude=10**Math.floor(Math.log10(estimate));
    const metres=Math.max(1,Math.floor(estimate/magnitude)*magnitude);
    scaleText.style.setProperty('--scale-width',`${metres*model.scale}px`);
    scaleText.textContent=metres>=1000?`${metres/1000} 公里`:`${metres} 米`;

    const used=[];
    const sorted=[...markers].sort((a,b)=>Number(b.id===selected)-Number(a.id===selected));
    for (const {id,el,label} of sorted) {
      const [x,y]=model.toScreen(points.get(id));
      const inside=Number.isFinite(x)&&Number.isFinite(y)&&x>=8&&y>=9&&x<=viewport.clientWidth-8&&y<=viewport.clientHeight-8;
      el.hidden=!inside;
      if (!inside) continue;
      el.style.left=`${x}px`;
      el.style.top=`${y}px`;
      const alignLeft=x>viewport.clientWidth*.62;
      el.classList.toggle('label-left',alignLeft);
      const width=Math.min(140,Math.max(70,label.length*13+31));
      const start=alignLeft?x-width-10:x+10;
      const end=start+width;
      const overlap=used.some(([otherStart,otherEnd,otherY])=>end>otherStart&&start<otherEnd&&Math.abs(y-otherY)<31);
      el.classList.toggle('compact',overlap && id!==selected);
      if (!overlap || id===selected) used.push([start,end,y]);
    }
  }

  function requestDraw() {
    if (!frame) frame=requestAnimationFrame(draw);
  }

  function anchor(point,world) {
    const moved=camera().fromScreen(point);
    cameraState.pan=cameraState.pan.map((n,i)=>clamp(n+world[i]-moved[i],-95000,95000));
  }

  function zoomAt(multiplier,point=[viewport.clientWidth/2,viewport.clientHeight/2]) {
    const world=camera().fromScreen(point);
    cameraState.zoom=clamp(cameraState.zoom*multiplier,.8,11);
    anchor(point,world);
    requestDraw();
  }

  function pointFor(event) {
    const {left,top}=viewport.getBoundingClientRect();
    return [event.clientX-left,event.clientY-top];
  }

  function transformGesture(points) {
    const first=points[0], second=points[1];
    if (!second) return {middle:first,length:1,angle:0};
    const dx=second[0]-first[0], dy=second[1]-first[1];
    return {middle:[first[0]+dx/2,first[1]+dy/2],length:Math.max(1,Math.hypot(dx,dy)),angle:Math.atan2(dy,dx)*rad};
  }

  function setGesture() {
    gesture=touches.size ? transformGesture([...touches.values()]) : null;
    viewport.classList.toggle('dragging', Boolean(gesture));
  }

  viewport.addEventListener('pointerdown',event=>{
    if (event.button!==0 || event.target.closest('button')) return;
    viewport.setPointerCapture(event.pointerId);
    touches.set(event.pointerId,pointFor(event));
    setGesture();
  });
  viewport.addEventListener('pointermove',event=>{
    if (!touches.has(event.pointerId)) return;
    touches.set(event.pointerId,pointFor(event));
    const next=transformGesture([...touches.values()]);
    const world=camera().fromScreen(gesture.middle);
    if (touches.size>=2) {
      cameraState.zoom=clamp(cameraState.zoom*next.length/gesture.length,.8,11);
      cameraState.bearing=wrap(cameraState.bearing+wrap(next.angle-gesture.angle));
    } else if (event.shiftKey) {
      cameraState.bearing=wrap(cameraState.bearing+(next.middle[0]-gesture.middle[0])*.52);
      cameraState.pitch=clamp(cameraState.pitch-(next.middle[1]-gesture.middle[1])*.34,0,58);
      requestDraw();
      gesture=next;
      return;
    }
    anchor(next.middle,world);
    gesture=next;
    requestDraw();
  });
  for (const type of ['pointerup','pointercancel','lostpointercapture']) viewport.addEventListener(type,event=>{
    if (touches.delete(event.pointerId)) setGesture();
  });

  viewport.addEventListener('wheel',event=>{
    const units=event.deltaMode===1?16:event.deltaMode===2?viewport.clientHeight:1;
    const dx=clamp(event.deltaX*units,-110,110), dy=clamp(event.deltaY*units,-110,110);
    const zooming=event.ctrlKey||event.metaKey;
    const pitching=!zooming&&event.shiftKey&&cameraState.tilted;
    const turning=Math.abs(dx)>Math.max(2,Math.abs(dy)*1.15);
    if (!zooming&&!pitching&&!turning) return;
    event.preventDefault();
    if (safariGesture||touches.size>=2) return;
    if (zooming) zoomAt(Math.exp(-dy*.009),pointFor(event));
    else if (pitching) cameraState.pitch=clamp(cameraState.pitch-(dy||dx)*.15,0,58);
    else cameraState.bearing=wrap(cameraState.bearing-dx*.35);
    requestDraw();
  },{passive:false});
  viewport.addEventListener('gesturestart',event=>{
    event.preventDefault();
    if (touches.size>=2) return;
    const point=Number.isFinite(event.clientX)&&Number.isFinite(event.clientY)?pointFor(event):[viewport.clientWidth/2,viewport.clientHeight/2];
    safariGesture={point,world:camera().fromScreen(point),zoom:cameraState.zoom,bearing:cameraState.bearing};
  },{passive:false});
  viewport.addEventListener('gesturechange',event=>{
    event.preventDefault();
    if (!safariGesture||touches.size>=2) return;
    const scale=Number.isFinite(event.scale)&&event.scale>0?event.scale:1;
    const rotation=Number.isFinite(event.rotation)?event.rotation:0;
    cameraState.zoom=clamp(safariGesture.zoom*scale,.8,11);
    cameraState.bearing=wrap(safariGesture.bearing+rotation);
    anchor(safariGesture.point,safariGesture.world);
    requestDraw();
  },{passive:false});
  viewport.addEventListener('gestureend',event=>{event.preventDefault();safariGesture=null;},{passive:false});

  function reset() {
    Object.assign(cameraState,{bearing:0,pitch:44,zoom:1,pan:[0,0]});
    requestDraw();
  }

  viewport.addEventListener('keydown',event=>{
    if (event.target!==viewport) return;
    const directions={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
    const direction=directions[event.key];
    if (direction) {
      const current=camera();
      const center=[viewport.clientWidth/2,viewport.clientHeight/2];
      anchor(center,current.fromScreen(center.map((n,i)=>n+direction[i]*35)));
    } else if (['+','='].includes(event.key)) zoomAt(1.25);
    else if (event.key==='-') zoomAt(.8);
    else if (event.key==='0') reset();
    else return;
    event.preventDefault();
    requestDraw();
  });
  viewport.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if (!button) return;
    const {zoom,point}=button.dataset;
    if (point) onSelect(point);
    if (zoom==='in') zoomAt(1.28);
    if (zoom==='out') zoomAt(1/1.28);
    if (zoom==='reset') reset();
    if (button.id==='north') {cameraState.bearing=0;requestDraw();}
  });
  for (const button of scopeButtons) button.addEventListener('click',()=>{
    const scope=button.dataset.scope;
    if (cameraState.scope===scope) return;
    cameraState.scope=scope;
    cameraState.zoom=1;
    cameraState.pan=[0,0];
    for (const other of scopeButtons) other.setAttribute('aria-pressed',String(other===button));
    requestDraw();
  });
  for (const button of viewButtons) button.addEventListener('click',()=>{
    cameraState.tilted=button.dataset.mode==='tilted';
    for (const other of viewButtons) other.setAttribute('aria-pressed',String(other===button));
    requestDraw();
  });
  new ResizeObserver(requestDraw).observe(viewport);
  requestDraw();

  return {
    setBasemap(next) {
      base=next;
      requestDraw();
    },
    show(places) {
      pins.replaceChildren();
      markers=places.map(place=>{
        const el=document.createElement('button');
        el.type='button';
        el.className='map-pin';
        el.dataset.point=place.id;
        el.setAttribute('aria-label',`${place.name}，编辑评分 ${place.score}`);
        const caption=document.createElement('span');
        const name=document.createElement('span');
        const score=document.createElement('b');
        name.textContent=place.name;
        score.textContent=place.score;
        caption.append(name,score);
        el.append(caption);
        pins.append(el);
        return {id:place.id,el,label:place.name};
      });
      requestDraw();
    },
    select(id) {
      selected=id;
      for (const {id:markerId,el} of markers) el.classList.toggle('is-selected',markerId===id);
      requestDraw();
    },
  };
}
