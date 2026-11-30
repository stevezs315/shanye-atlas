import {cities,selectionSources} from '../cities/catalog.js';

const links=document.querySelector('#city-atlas-links');
const sourceList=document.querySelector('#city-selection ul');
for (const {label,url} of selectionSources) {
  const link=document.createElement('a');
  link.href=url;
  link.textContent=label;
  link.target='_blank';
  link.rel='noopener noreferrer';
  const item=document.createElement('li');
  item.append(link);
  sourceList.append(item);
}
const cards=new Map(cities.map(city=>{
  const link=document.createElement('a');
  const title=document.createElement('strong');
  const subtitle=document.createElement('small');
  const text=document.createElement('span');
  link.className='city-atlas-link';
  link.href=`../cities/?city=${city.id}`;
  link.style.setProperty('--city-ink',city.colors[0]);
  title.textContent=city.name;
  subtitle.textContent=city.motif;
  text.append(title,subtitle);
  link.append(text);
  links.append(link);
  return [city.id,link];
}));

fetch('../cities/data/covers.json').then(response=>response.ok?response.json():{}).then(covers=>{
  for (const [id,src] of Object.entries(covers)) {
    const card=cards.get(id);
    if (!card) continue;
    const photo=document.createElement('img');
    photo.src=new URL(src,new URL('../cities/',location.href)).href;
    photo.alt='';
    photo.loading='lazy';
    photo.decoding='async';
    card.prepend(photo);
  }
}).catch(()=>{});
