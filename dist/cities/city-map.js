import {mapCamera} from '../beijing/map-camera.js';
import {cityProjection} from './projection.js';

const clamp = (n,min,max) => Math.min(Math.max(n,min),max);
const rad = 180 / Math.PI;
const wrap = n => ((n % 360 + 540) % 360) - 180;
const baseLayers = ['urban','green','water','river','street','main'];
const detailLayers = ['rail','local','path'];
const zoomLimits = [.8,11];
const labelScale = {area:.0015,water:.0015,station:.032,road:.064,place:.087,trail:.135};
const annotationLimit = 32;
const pinOffsets=[[0,0],...[18,29,41].flatMap(distance=>
  [[1,0],[-1,0],[0,1],[0,-1],[.71,.71],[-.71,.71],[.71,-.71],[-.71,-.71]]
    .map(([x,y])=>[x*distance,y*distance]))];

function boundsFor(points, minPadding=1200) {
  const xs = points.map(p=>p[0]);
  const ys = points.map(p=>p[1]);
  const left = Math.min(...xs), right = Math.max(...xs);
  const top = Math.min(...ys), bottom = Math.max(...ys);
  const padding = Math.max(minPadding, Math.max(right-left,bottom-top)*.16);
  return [left-padding,top-padding,right+padding,bottom+padding];
}

function overlaps(a,b) {
  return a[0]<b[2] && a[2]>b[0] && a[1]<b[3] && a[3]>b[1];
}

function screenBounds(model,width,height) {
  const corners=[[0,0],[0,height],[width,0],[width,height]].map(model.fromScreen);
  const xs=corners.map(p=>p[0]), ys=corners.map(p=>p[1]);
  return [Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)];
}

function svgPaths(svg,layers,data,prefix) {
  svg.replaceChildren(...layers.filter(layer=>data[layer]).map(layer=>{
    const path=document.createElementNS('http://www.w3.org/2000/svg','path');
    path.setAttribute('class',prefix+layer);
    path.setAttribute('d',data[layer]);
    return path;
  }));
}

function paintBuildings(canvas, model, geometry, tilted, width, height) {
  const scale=model.scale;
  const show=geometry.length>0 && (tilted ? scale>=.023 : scale>=.13);
  canvas.hidden=!show;
  if (!show) return false;
  const context=canvas.getContext('2d');
  if (!context) return false;
  const ratio=Math.min(window.devicePixelRatio||1,2);
  const scaledWidth=Math.round(width*ratio), scaledHeight=Math.round(height*ratio);
  if (canvas.width!==scaledWidth || canvas.height!==scaledHeight) {
    canvas.width=scaledWidth;
    canvas.height=scaledHeight;
  }
  context.setTransform(ratio,0,0,ratio,0,0);
  context.clearRect(0,0,width,height);
  const skyline=[];
  const weight=Math.min(1,scale/.1);
  for (const [tall,ring,min=0] of geometry) {
    const bottom=ring.map(point=>model.toScreen(point,tilted?min:0));
    if (!bottom.every(point=>point.every(Number.isFinite))) continue;
    const x=bottom.reduce((sum,p)=>sum+p[0],0)/ring.length;
    const y=bottom.reduce((sum,p)=>sum+p[1],0)/ring.length;
    if (x < -90 || x > width+90 || y < -90 || y > height+150) continue;
    if (!tilted || tall*scale*1.3>1 || scale>.075) {
      skyline.push({tall,ring,bottom,y,distance:Math.hypot(x-width/2,y-height/2)});
    }
  }
  skyline.sort((a,b)=>a.distance-b.distance);
  skyline.length=Math.min(skyline.length,370);
  skyline.sort((a,b)=>a.y-b.y);
  const styles=getComputedStyle(canvas);
  const roof=styles.getPropertyValue('--building-roof').trim() || '#dfe2d8';
  const side=styles.getPropertyValue('--building-side').trim() || '#9ba99e';
  const line=styles.getPropertyValue('--building-line').trim() || '#707d74';

  function polygon(points,fill,outline=false) {
    context.beginPath();
    context.moveTo(points[0][0],points[0][1]);
    for (const [x,y] of points.slice(1)) context.lineTo(x,y);
    context.closePath();
    context.fillStyle=fill;
    context.fill();
    if (outline) context.stroke();
  }

  context.strokeStyle=line;
  context.lineWidth=.52;
  for (const shape of skyline) {
    const {tall,ring,bottom}=shape;
    if (!tilted) {
      context.globalAlpha=.63;
      polygon(bottom,roof,true);
      continue;
    }
    const lift=Math.min(tall,450)*1.22;
    const top=ring.map(point=>model.toScreen(point,lift));
    if (!top.every(point=>point.every(Number.isFinite))) continue;
    context.globalAlpha=.10*weight;
    polygon(bottom.map(([x,y])=>[x+lift*scale*.23,y+lift*scale*.16]),line);
    context.globalAlpha=.80;
    for (let i=0;i<bottom.length;i++) {
      const j=(i+1)%bottom.length;
      const area=(bottom[j][0]-bottom[i][0])*(top[i][1]-bottom[i][1])-
        (bottom[j][1]-bottom[i][1])*(top[i][0]-bottom[i][0]);
      if (area>0) polygon([bottom[i],bottom[j],top[j],top[i]],side);
    }
    context.globalAlpha=.94;
    polygon(top,roof,true);
  }
  context.globalAlpha=1;
  return skyline.length>0;
}

export function mountCityMap(viewport, city, base, onSelect, onItineraryChange) {
  const plane=viewport.querySelector('#map-plane');
  const detailPlane=viewport.querySelector('#map-detail-plane');
  const buildings=viewport.querySelector('#map-buildings');
  const labels=viewport.querySelector('#map-labels');
  const leaders=viewport.querySelector('#map-leaders');
  const pins=viewport.querySelector('#pins');
  const north=viewport.querySelector('#north span');
  const scaleText=viewport.querySelector('#map-scale');
  const selection=viewport.querySelector('#map-selection');
  const selectionText=selection.querySelector('span');
  const guideButton=selection.querySelector('button');
  const detailKey=document.querySelector('#map-detail-key');
  const stationKey=document.querySelector('#map-station-key');
  const extentKey=viewport.querySelector('#map-overview-button');
  const zoomIn=viewport.querySelector('[data-zoom="in"]');
  const zoomOut=viewport.querySelector('[data-zoom="out"]');
  const placeById=new Map(city.places.map(place=>[place.id,place]));
  const project=cityProjection(city.center);
  const points=new Map(city.places.map(place=>[place.id,project(place.coords)]));
  const allPoints=[...points.values()];
  const innerPoints=allPoints.filter(point=>Math.hypot(...point)<14500);
  const extents={all:boundsFor(allPoints),urban:boundsFor(innerPoints.length>=2?innerPoints:allPoints)};
  const identical=extents.all.every((value,i)=>value===extents.urban[i]);
  const scopeButtons=[...document.querySelectorAll('[data-scope]')];
  const viewButtons=[...document.querySelectorAll('[data-mode]')];
  scopeButtons[0].closest('.segmented').hidden=identical;
  const state={bearing:0,pitch:44,zoom:1,pan:[0,0],scope:'all',tilted:true,bounds:null};
  const touches=new Map();
  let detail, detailRequest, gesture, safariGesture;
  let selected='', focused='', activeMap='', activeDetails='';
  let itineraryOrder=new Map();
  let markers=[], frame=0;

  function camera() {
    const width=viewport.clientWidth;
    const margin=!focused&&width<620 ? clamp((width-78)/width*1.08,.77,1) : 1;
    return mapCamera(width,viewport.clientHeight,state.bounds||extents[state.scope],state.zoom*margin,state.pan,{
      bearing:state.bearing,pitch:state.tilted?state.pitch:0,
    });
  }

  function setPlane(svg,model) {
    svg.setAttribute('viewBox',model.viewBox);
    Object.assign(svg.style,{width:`${model.planeWidth}px`,height:`${model.planeHeight}px`,
      left:`${-model.padX}px`,top:`${-model.padY}px`,transform:model.transform});
  }

  function drawAnnotations(model, tiles, reserved, width, height) {
    const rendered=new Set();
    const candidateLabels=[...(detail?.overview||[]),...tiles.flatMap(tile=>tile.labels)];
    candidateLabels.sort((a,b)=>a[4]-b[4]);
    const fragment=document.createDocumentFragment();
    let count=0;
    let hasStations=false;
    for (const [worldX,worldY,kind,name] of candidateLabels) {
      if (model.scale<labelScale[kind] || rendered.has(name) || name===city.name) continue;
      if (city.places.some(place=>place.name===name)) continue;
      const [x,y]=model.toScreen([worldX,worldY]);
      if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
      const w=Math.min(162,Math.max(21,Array.from(name).length*(kind==='area'?11:10)+10));
      const box=[x-w/2,y-10,x+w/2,y+10];
      if (box[0]<7 || box[1]<7 || box[2]>width-7 || box[3]>height-7 || reserved.some(other=>overlaps(box,other))) continue;
      const node=document.createElement('span');
      node.className='map-label map-label-'+kind;
      node.style.left=`${x}px`;
      node.style.top=`${y}px`;
      node.textContent=name;
      fragment.append(node);
      if (kind==='station') hasStations=true;
      rendered.add(name);
      reserved.push(box);
      if (++count>=annotationLimit) break;
    }
    labels.replaceChildren(fragment);
    stationKey.hidden=!hasStations;
  }

  function drawMarkers(model,reserved,width,height) {
    const visible=[];
    const blockers=[];
    const connectors=[];
    const priority=id=>id===selected ? 0 : itineraryOrder.get(id) || 9;
    const ordered=[...markers].sort((a,b)=>priority(a.id)-priority(b.id));
    for (const mark of ordered) {
      const {id,el}=mark;
      const [groundX,groundY]=model.toScreen(points.get(id));
      const inside=Number.isFinite(groundX)&&Number.isFinite(groundY)&&groundX>=8&&groundY>=9&&groundX<=width-8&&groundY<=height-8;
      el.hidden=!inside;
      if (!inside) continue;
      const position=pinOffsets.map(([dx,dy])=>[groundX+dx,groundY+dy]).find(([x,y])=>{
        const box=[x-12,y-12,x+12,y+12];
        return box[0]>=0 && box[1]>=0 && box[2]<=width && box[3]<=height &&
          !reserved.some(other=>overlaps(box,other)) && !blockers.some(other=>overlaps(box,other));
      });
      const [x,y]=position||[groundX,groundY];
      if (x!==groundX || y!==groundY) connectors.push(`M${groundX},${groundY}L${x},${y}`);
      blockers.push([x-12,y-12,x+12,y+12]);
      el.style.left=`${x}px`;
      el.style.top=`${y}px`;
      visible.push({...mark,x,y});
    }
    leaders.querySelector('path').setAttribute('d',connectors.join(' '));
    visible.forEach(({id,el,label,x,y},i)=>{
      const w=Math.min(155,Math.max(65,label.length*13+30));
      const slots={
        east:[x+14,y-13,x+14+w,y+13],
        west:[x-14-w,y-13,x-14,y+13],
        north:[x-w/2,y-39,x+w/2,y-14],
        south:[x-w/2,y+14,x+w/2,y+39],
      };
      const preferred=x<width*.58?['east','west','north','south']:['west','east','north','south'];
      const direction=preferred.find(slot=>{
        const box=slots[slot];
        return box[0]>=5 && box[1]>=5 && box[2]<=width-5 && box[3]<=height-5 &&
          !reserved.some(other=>overlaps(box,other)) &&
          !blockers.some((other,j)=>j!==i&&overlaps(box,other));
      });
      el.classList.toggle('compact',!direction&&id!==selected);
      el.dataset.label=direction||preferred[0];
      if (direction) reserved.push(slots[direction]);
    });
    reserved.push(...blockers);
  }

  function draw() {
    frame=0;
    const width=viewport.clientWidth, height=viewport.clientHeight;
    if (!width || !height) return;
    const extent=state.bounds||extents[state.scope];
    const center=state.pan.map((n,i)=>n+(extent[i]+extent[i+2])/2);
    const model=camera();
    const inCity=Math.hypot(...center)<14000;
    const useUrban=inCity && (state.scope==='urban' || model.scale>=.022);
    const map=base?.wide ? useUrban?'urban':'wide' : '';
    if (activeMap!==map) {
      activeMap=map;
      svgPaths(plane,baseLayers,base?.[map]||{},'land-');
    }
    setPlane(plane,model);
    const box=screenBounds(model,width,height);
    const localTiles=(detail?.tiles||[]).filter(tile=>overlaps(box,tile.bounds));
    const close=model.scale>=.055;
    const active=close?localTiles.map(tile=>detail.tiles.indexOf(tile)).join(','):'';
    if (activeDetails!==active) {
      const pathSet=Object.fromEntries(detailLayers.map(layer=>[layer,active?localTiles.map(tile=>tile.paths[layer]||'').join(' '):'']));
      svgPaths(detailPlane,detailLayers,pathSet,'detail-');
      activeDetails=active;
    }
    detailPlane.hidden=!active;
    detailPlane.classList.toggle('paths-visible',model.scale>=.105);
    setPlane(detailPlane,model);

    const footprints=localTiles.flatMap(tile=>tile.buildings);
    const elevated=state.tilted&&state.pitch>0;
    const painted=paintBuildings(buildings,model,footprints.length?footprints:base?.buildings||[],elevated,width,height);
    detailKey.hidden=!painted || !elevated;
    viewport.classList.toggle('is-tilted',elevated);
    viewport.classList.toggle('is-zoomed',state.zoom>1.02 || Boolean(state.bounds));

    north.style.transform=`rotate(${state.bearing}deg)`;
    zoomIn.disabled=state.zoom>=zoomLimits[1];
    zoomOut.disabled=state.zoom<=zoomLimits[0];
    const estimate=80/model.scale;
    const magnitude=10**Math.floor(Math.log10(estimate));
    const metres=Math.max(1,[1,2,5].filter(step=>step*magnitude<=estimate).at(-1)*magnitude);
    scaleText.style.setProperty('--scale-width',`${metres*model.scale}px`);
    scaleText.textContent=metres>=1000?`${metres/1000} 公里`:`${metres} 米`;

    const reserved=[[width-56,height-205,width,height],[0,height-43,112,height]];
    if (!selection.hidden) reserved.push([0,0,Math.min(width-52,selection.offsetWidth+23),47]);
    drawMarkers(model,reserved,width,height);
    drawAnnotations(model,localTiles,reserved,width,height);
  }

  function requestDraw() {
    if (!frame) frame=requestAnimationFrame(draw);
  }

  function loadDetails() {
    if (!detailRequest) {
      detailRequest=fetch(new URL(`./maps/detail/${city.id}.json`,import.meta.url))
        .then(response=>response.ok?response.json():null)
        .then(data=>{
          if (Array.isArray(data?.tiles) && Array.isArray(data?.overview)) detail=data;
          requestDraw();
        }).catch(()=>{});
    }
  }

  function anchor(point,world) {
    const moved=camera().fromScreen(point);
    if (!moved.every(Number.isFinite)||!world.every(Number.isFinite)) return;
    state.pan=state.pan.map((n,i)=>clamp(n+world[i]-moved[i],-110000,110000));
  }

  function zoomAt(multiplier,point=[viewport.clientWidth/2,viewport.clientHeight/2]) {
    const world=camera().fromScreen(point);
    state.zoom=clamp(state.zoom*multiplier,...zoomLimits);
    anchor(point,world);
    requestDraw();
  }

  function pointFor(event) {
    const {left,top}=viewport.getBoundingClientRect();
    return [event.clientX-left,event.clientY-top];
  }

  function transformGesture(points) {
    const [first,second]=points;
    if (!second) return {middle:first,length:1,angle:0};
    const dx=second[0]-first[0],dy=second[1]-first[1];
    return {middle:[first[0]+dx/2,first[1]+dy/2],length:Math.max(1,Math.hypot(dx,dy)),angle:Math.atan2(dy,dx)*rad};
  }

  function setGesture() {
    gesture=touches.size ? transformGesture([...touches.values()]) : null;
    viewport.classList.toggle('dragging',Boolean(gesture));
  }

  viewport.addEventListener('pointerdown',event=>{
    const button=event.target.closest('button');
    if (event.button!==0 || (button && !(event.pointerType==='touch' && button.matches('.map-pin')))) return;
    if (touches.size>=2) return;
    if (!button) viewport.setPointerCapture(event.pointerId);
    touches.set(event.pointerId,pointFor(event));
    setGesture();
  });
  viewport.addEventListener('pointermove',event=>{
    if (!touches.has(event.pointerId)) return;
    touches.set(event.pointerId,pointFor(event));
    const next=transformGesture([...touches.values()]);
    const world=camera().fromScreen(gesture.middle);
    if (touches.size>=2) {
      state.zoom=clamp(state.zoom*next.length/gesture.length,...zoomLimits);
      state.bearing=wrap(state.bearing+wrap(next.angle-gesture.angle));
    } else if (event.shiftKey) {
      state.bearing=wrap(state.bearing+(next.middle[0]-gesture.middle[0])*.52);
      state.pitch=clamp(state.pitch-(next.middle[1]-gesture.middle[1])*.34,0,58);
    } else {
      anchor(next.middle,world);
      gesture=next;
      requestDraw();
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
    const dx=clamp(event.deltaX*units,-110,110),dy=clamp(event.deltaY*units,-110,110);
    const zooming=event.ctrlKey||event.metaKey;
    const pitching=!zooming&&event.shiftKey&&state.tilted;
    const turning=Math.abs(dx)>Math.max(2,Math.abs(dy)*1.15);
    if (!zooming&&!pitching&&!turning) return;
    event.preventDefault();
    if (safariGesture||touches.size>=2) return;
    if (zooming) zoomAt(Math.exp(-dy*.009),pointFor(event));
    else if (pitching) state.pitch=clamp(state.pitch-(dy||dx)*.15,0,58);
    else state.bearing=wrap(state.bearing-dx*.35);
    requestDraw();
  },{passive:false});

  viewport.addEventListener('gesturestart',event=>{
    event.preventDefault();
    if (touches.size>=2) return;
    const point=Number.isFinite(event.clientX)&&Number.isFinite(event.clientY)?pointFor(event):[viewport.clientWidth/2,viewport.clientHeight/2];
    safariGesture={point,world:camera().fromScreen(point),zoom:state.zoom,bearing:state.bearing};
  },{passive:false});
  viewport.addEventListener('gesturechange',event=>{
    event.preventDefault();
    if (!safariGesture||touches.size>=2) return;
    const scale=Number.isFinite(event.scale)&&event.scale>0?event.scale:1;
    const rotation=Number.isFinite(event.rotation)?event.rotation:0;
    state.zoom=clamp(safariGesture.zoom*scale,...zoomLimits);
    state.bearing=wrap(safariGesture.bearing+rotation);
    anchor(safariGesture.point,safariGesture.world);
    requestDraw();
  },{passive:false});
  viewport.addEventListener('gestureend',event=>{event.preventDefault();safariGesture=null;},{passive:false});

  function markItinerary(el, place) {
    const stop=itineraryOrder.get(place.id);
    if (stop) el.dataset.itineraryStop=stop;
    else delete el.dataset.itineraryStop;
    el.setAttribute('aria-label',`${stop?`第 ${stop} 站，`:''}${place.name}，编辑评分 ${place.score}`);
  }

  function setItinerary(ids) {
    itineraryOrder=new Map(ids.map((id,index)=>[id,index+1]));
    viewport.classList.toggle('has-itinerary',ids.length>0);
    for (const {id,el} of markers) markItinerary(el,placeById.get(id));
    onItineraryChange(ids);
  }

  function setSelection(id) {
    selected=id;
    for (const {id:markerId,el} of markers) el.classList.toggle('is-selected',markerId===id);
  }

  function updateScope() {
    for (const button of scopeButtons) button.setAttribute('aria-pressed',String(!state.bounds&&state.scope===button.dataset.scope));
    selection.hidden=!state.bounds;
    extentKey.hidden=!state.bounds;
    guideButton.hidden=!focused;
  }

  function reset() {
    Object.assign(state,{bearing:0,pitch:44,zoom:1,pan:[0,0],bounds:null});
    focused='';
    setSelection('');
    setItinerary([]);
    updateScope();
    requestDraw();
  }

  function fit(ids, focus='', routeName='') {
    const matching=[...new Set(ids)].filter(id=>points.has(id));
    if (!matching.length) return false;
    state.bounds=boundsFor(matching.map(id=>points.get(id)),1050);
    Object.assign(state,{bearing:0,pitch:44,pan:[0,0],zoom:1});
    focused=focus;
    setSelection(focus);
    setItinerary(focus ? [] : matching);
    selectionText.textContent=focus?`${placeById.get(focus).name}周边`:`行程景点 · ${routeName}`;
    updateScope();
    loadDetails();
    requestDraw();
    return true;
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
    if (button===guideButton && focused) onSelect(focused);
    if (button===extentKey) {state.scope='all';reset();}
    if (button.id==='north') {state.bearing=0;requestDraw();}
  });

  for (const button of scopeButtons) button.addEventListener('click',()=>{
    state.scope=button.dataset.scope;
    reset();
  });
  for (const button of viewButtons) button.addEventListener('click',()=>{
    state.tilted=button.dataset.mode==='tilted';
    if (state.tilted && state.pitch===0) state.pitch=44;
    for (const other of viewButtons) other.setAttribute('aria-pressed',String(other===button));
    requestDraw();
  });

  if ('IntersectionObserver' in window) {
    const observer=new IntersectionObserver(entries=>{
      if (!entries.some(entry=>entry.isIntersecting)) return;
      observer.disconnect();
      loadDetails();
    },{rootMargin:'300px'});
    observer.observe(viewport);
  } else loadDetails();

  new ResizeObserver(requestDraw).observe(viewport);
  requestDraw();

  return {
    setBasemap(next) {
      base=next;
      activeMap='';
      requestDraw();
    },
    show(places) {
      pins.replaceChildren();
      markers=places.map(place=>{
        const el=document.createElement('button');
        el.type='button';
        el.className='map-pin';
        el.dataset.point=place.id;
        el.dataset.kind=place.kind;
        markItinerary(el,place);
        el.title=place.name;
        el.classList.toggle('is-selected',place.id===selected);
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
      setSelection(id||focused);
      requestDraw();
    },
    focus(id) {
      return fit([id],id);
    },
    fit(ids,routeName) {
      return fit(ids,'',routeName);
    },
  };
}
