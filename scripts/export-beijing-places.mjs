import {writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {categories, placeList, rating} from '../dist/beijing/places.js';

const [baseUrl, outputDirectory = fileURLToPath(new URL('../dist/beijing/', import.meta.url))] = process.argv.slice(2);
const siteBase = new URL(baseUrl || 'http://127.0.0.1:8046/');
if (!siteBase.pathname.endsWith('/')) siteBase.pathname += '/';
const sitePage = new URL('beijing/', siteBase);
const encodeXml = (s) => String(s).replace(/[<>&"']/g,(c)=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&apos;'})[c]);
const features=placeList.map((place) => ({
  type:'Feature',
  id:place.id,
  geometry:{type:'Point',coordinates:place.coords},
  properties:{
    name:place.name,
    district:place.district,
    category:categories[place.category].label,
    editorial_rating:Number(rating(place)),
    max_rating:5,
    summary:place.summary,
    guide_url:new URL('#'+place.id,sitePage).href,
  },
}));
const put = (name,data)=>writeFileSync(join(outputDirectory,name),data+'\n');
put('beijing.geojson',JSON.stringify({type:'FeatureCollection',name:'北京旅行景点 · 山野中国',features},null,2));
const placemarks=features.map(({id,geometry,properties:p})=>`<Placemark id="${id}">
  <name>${encodeXml(p.name)}</name>
  <description>${encodeXml(`<p>${p.district} · ${p.category}</p><p>编辑评分 ${p.editorial_rating.toFixed(1)} / 5</p><p>${p.summary}</p><p><a href="${p.guide_url}">查看完整旅行攻略与维基百科出处</a></p>`)}</description>
  <ExtendedData><Data name="编辑评分"><value>${p.editorial_rating.toFixed(1)} / 5</value></Data><Data name="攻略链接"><value>${encodeXml(p.guide_url)}</value></Data></ExtendedData>
  <Point><coordinates>${geometry.coordinates.join(',')},0</coordinates></Point>
</Placemark>`);
put('beijing.kml',`<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2"><Document>
<name>北京旅行景点 · 山野中国</name>
${placemarks.join('\n')}
</Document></kml>`);
