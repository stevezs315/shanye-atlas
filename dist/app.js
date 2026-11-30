import {cities as cityAtlases} from './cities/catalog.js';

const icons = {
  bookmark: '<path d="M6 4h12v16l-6-4-6 4z"/>',
  search: '<circle cx="10.6" cy="10.6" r="6.1"/><path d="m15.1 15.1 4.6 4.6"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
  map: '<path d="m3 6 6-3 6 3 6-3v14l-6 3-6-3-6 3zM9 3v14m6-11v14"/>',
  pin: '<path d="M19 10c0 5-7 10-7 10s-7-5-7-10a7 7 0 1 1 14 0z"/><circle cx="12" cy="10" r="2.25"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  reset: '<path d="M6 8h4V4M6 8a7 7 0 1 1-1 9"/>',
  calendar: '<rect x="4" y="6" width="16" height="14" rx="2"/><path d="M8 3v5m8-5v5M4 10h16"/>',
  'chevron-right': '<path d="m9 6 6 6-6 6"/>',
  'chevron-down': '<path d="m6 9 6 6 6-6"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  mountain: '<path d="m2 19 6-10 4 6 4-10 6 14M2 21h20"/>',
  bowl: '<path d="M3 10h18a9 9 0 0 1-18 0zm5 10h8M9 3l-1 4m6-4-1 4"/>',
  book: '<path d="M12 6c-2.5-2-5.5-2.5-9-1v14c3.5-1.5 6.5-1 9 1 2.5-2 5.5-2.5 9-1V5c-3.5-1.5-6.5-1-9 1zm0 0v14"/>',
  link: '<path d="m10 14 4-4m-6 5-2 2a3 3 0 0 1-4-4l4-4a3 3 0 0 1 4 0m4 0 2-2a3 3 0 0 1 4 4l-4 4a3 3 0 0 1-4 0"/>',
};

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const icon = (name) => `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name] || ''}</svg>`;
const html = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[c]);
const external = (url, label, cls = 'source-link') => `<a class="${cls}" href="${html(url)}" target="_blank" rel="noopener noreferrer">${html(label)}</a>`;
const amap = (terms) => 'https://uri.amap.com/search?' + new URLSearchParams({keyword: terms, callnative: '0'}).toString();

const dialog = $('#overlay');
const dialogContent = $('#dialog-content');
const map = $('#province-map');
const selection = $('#province-select');
const state = {
  provinces: [], cities: [], photos: {}, notes: {}, coverage: new Set(), code: '530000',
  dialog: '', saved: new Set(), zoom: 1, x: 0, y: 0, returnFocus: null,
};
const featuredSlugs = ['chengdu', 'hangzhou', 'xian', 'guilin'];
const searchAliases = {
  xian: '兵马俑 大雁塔',
  'beijing-yanqing': '长城 八达岭',
  guilin: '阳朔 相公山 十里画廊',
  'chongqing-yuzhong': '山城步道 洪崖洞夜景',
  'shanghai-xuhui': '武康大楼 安福路',
  'shanghai-pudong': '东方明珠 迪士尼乐园',
  shangrao: '婺源 篁岭 晒秋',
};
const travelIdeas = {
  dali: '想轻松看湖，选海西廊道和一处白族村落。想看开阔的湖面与远山，在海东挑一个停留点。遇上阴雨，可以把时间留给古城书店、喜洲民居或周城扎染体验。',
  lijiang: '重在逛街看建筑，可以把大研古城和白沙分开慢逛。专程看雪山则先确认索道与能见度，再决定当天的海拔和步行量。夜里想早点休息，住宿避开古城中心的酒吧街。',
  shangrila: '想了解当地文化，从独克宗与松赞林寺开始。想看湖泊草甸，可以把普达措留给天气稳定的时候。刚到高原若感到不适，先减少活动，症状明显时及时寻求当地医疗帮助。',
  chengdu: '想感受成都的日常，优先选人民公园喝茶和街边小馆。更喜欢历史或户外，就安排都江堰看水利工程，给市区与近郊分别留出交通时间。遇雨时可加一个博物馆或室内演出。',
  hangzhou: '第一次到杭州，可以先从西湖挑一段岸线，再选灵隐或龙井。想避开游客最密的湖滨，选择清晨的杨公堤。雨天跳过湿滑山径，改逛博物馆、茶馆或运河街区。',
  xian: '重在看历史，可把兵马俑与陕西历史博物馆分别留给精力好的时段。喜欢街头风味和城市轮廓，就从城墙走到老城找一碗面。热门馆的预约优先确认，再搭配其他景点。',
  guilin: '想看山形的层次，选漓江一处开放的江岸或观景点。想慢一点，就在遇龙河沿田野骑一段。桂林市区适合吃米粉和顺江散步。水上活动受水位影响，留一条岸上的备选路线。',
};
const officialSpots = {
  '丽江古城': ['联合国教科文组织 · 丽江古城', 'https://whc.unesco.org/en/list/811/'],
  '秦始皇帝陵博物院': ['秦始皇帝陵博物院', 'https://www.bmy.com.cn/'],
  '西湖': ['联合国教科文组织 · 杭州西湖文化景观', 'https://whc.unesco.org/en/list/1334/'],
  '云冈石窟': ['联合国教科文组织 · 云冈石窟', 'https://whc.unesco.org/en/list/1039/'],
  '平遥古城墙': ['联合国教科文组织 · 平遥古城', 'https://whc.unesco.org/en/list/812/'],
  '避暑山庄': ['联合国教科文组织 · 承德避暑山庄及周围寺庙', 'https://whc.unesco.org/en/list/703/'],
  '拙政园': ['联合国教科文组织 · 苏州古典园林', 'https://whc.unesco.org/en/list/813/'],
  '黄山风景区': ['联合国教科文组织 · 黄山', 'https://whc.unesco.org/en/list/547/'],
  '宏村': ['联合国教科文组织 · 皖南古村落', 'https://whc.unesco.org/en/list/1002/'],
  '鼓浪屿': ['联合国教科文组织 · 鼓浪屿', 'https://whc.unesco.org/en/list/1541/'],
  '洛阳桥': ['联合国教科文组织 · 泉州', 'https://whc.unesco.org/en/list/1561/'],
  '龙门石窟': ['联合国教科文组织 · 龙门石窟', 'https://whc.unesco.org/en/list/1003/'],
  '武陵源森林公园': ['联合国教科文组织 · 武陵源', 'https://whc.unesco.org/en/list/640/'],
  '布达拉宫': ['联合国教科文组织 · 布达拉宫历史建筑群', 'https://whc.unesco.org/en/list/707/'],
  '莫高窟': ['敦煌研究院 · 莫高窟', 'https://www.dha.ac.cn/'],
  '大三巴牌坊': ['联合国教科文组织 · 澳门历史城区', 'https://whc.unesco.org/en/list/1110/'],
};
const beijingArticles = {
  '故宫博物院': 'Palace_Museum',
  '天坛公园': 'Temple_of_Heaven',
  '孔庙与国子监': 'Beijing_Temple_of_Confucius',
  '什刹海': 'Shichahai',
  '景山公园': 'Jingshan_Park',
  '北京动物园': 'Beijing_Zoo',
  '八达岭长城': 'Badaling',
  '龙庆峡': '龙庆峡水库',
  '野鸭湖': '野鸭湖国家湿地公园',
};

function parseDestinations(source) {
  const provinces = [];
  for (const line of source.trim().split(/\r?\n/)) {
    if (!line || line.startsWith('#')) continue;
    if (line.startsWith('@')) {
      const [code, name, region] = line.slice(1).split('|');
      provinces.push({code, name, region, cities: []});
      continue;
    }
    const [name, slug, english, topic, months, when, spots, food, stay, transport, subject] = line.split('|');
    const province = provinces.at(-1);
    province.cities.push({
      name, slug, english, topic, months, when, food, stay, transport, subject, province,
      spots: spots.split('；').map((spot) => {
        const [name, tip] = spot.split('~');
        return {name, tip};
      }),
    });
  }
  return provinces;
}

function persistSaved() {
  try { localStorage.setItem('shanye-saved-v1', JSON.stringify([...state.saved])); }
  catch { /* Browsing can continue without local storage. */ }
}

function updateBookmarks() {
  for (const button of $$('[data-save]')) {
    const saved = state.saved.has(button.dataset.save);
    const city = state.cities.find(({slug}) => slug === button.dataset.save);
    const label = `${saved ? '取消收藏' : '收藏'} ${city.name}`;
    button.setAttribute('aria-pressed', saved);
    button.setAttribute('aria-label', label);
    button.title = label;
  }
  const count = $('#saved-count');
  count.textContent = state.saved.size;
  count.hidden = !state.saved.size;
}

function photoFor(city) {
  return state.photos[city.slug]?.[0];
}

function cityMedia(city, eager = false) {
  const photo = photoFor(city);
  return photo
    ? `<img src="./${html(photo.src)}" alt="${html(photo.alt || city.name)}" loading="${eager ? 'eager' : 'lazy'}" decoding="async">`
    : `<span class="empty-media" aria-hidden="true">${icon('mountain')}</span>`;
}

function bookmark(city) {
  return `<button class="bookmark-btn" type="button" data-save="${city.slug}" aria-label="收藏 ${html(city.name)}" aria-pressed="false">${icon('bookmark')}</button>`;
}

function cityRow(city, eager = false) {
  return `<article class="city-row">
    <span class="row-media">${cityMedia(city, eager)}</span>
    <a class="row-main" href="#city=${city.slug}">
      <strong class="city-name">${html(city.name)}</strong>
      <span class="city-topic">${html(city.topic)}</span>
      <span class="city-season">${icon('calendar')} ${html(city.months)}</span>
    </a>
    ${bookmark(city)}
  </article>`;
}

function renderMap({shapes, inset}) {
  selection.innerHTML = state.provinces.map(({code, name}) => `<option value="${code}">${html(name)}</option>`).join('');
  const regions = state.provinces.map(({code, name, region}) => `<g class="province-target" role="button" aria-pressed="false" tabindex="0" data-code="${code}" data-region="${html(region)}" aria-label="${html(name)}"><path class="province-shape" d="${shapes[code].path}"/></g>`).join('');
  const labels = state.provinces.map(({code, name}) => {
    const shape = shapes[code];
    const [x, y] = shape.label;
    const callout = shape.callout ? `<line class="callout-line" x1="${x}" y1="${y}" x2="${shape.callout[0]}" y2="${shape.callout[1]}"/><circle class="callout-dot" cx="${shape.callout[0]}" cy="${shape.callout[1]}" r="2.6"/>` : '';
    const width = name.length * 13 + 6;
    return `<g class="province-label ${callout ? 'external-label' : ''}" data-code="${code}" aria-hidden="true">
      ${callout}
      <rect class="label-hit" x="${x - width / 2}" y="${y - 8}" width="${width}" height="16"/>
      <text class="map-label" x="${x}" y="${y}">${html(name)}</text>
    </g>`;
  }).join('');
  map.innerHTML = `<defs><clipPath id="inset-clip"><rect x="598" y="360" width="108" height="108" rx="3"/></clipPath></defs>
    <g class="map-shapes">${regions}${labels}</g>
    <g class="map-inset" aria-hidden="true" transform="translate(25 25)">
      <rect x="597" y="359" width="110" height="127"/>
      <g clip-path="url(#inset-clip)"><path class="inset-land" d="${inset.land}"/><path class="inset-dashes" d="${inset.dashes}"/></g>
      <text x="652" y="479">南海诸岛</text>
    </g>`;
  updateZoom();
}

function chooseProvince(code, showPanel = false) {
  const province = state.provinces.find((p) => p.code === code);
  if (!province) return;
  state.code = code;
  selection.value = code;
  for (const node of $$('[data-code]', map)) {
    const selected = node.dataset.code === code;
    node.classList.toggle('selected', selected);
    if (node.classList.contains('province-target')) node.setAttribute('aria-pressed', selected);
  }
  $('#province-region').textContent = province.region;
  $('#province-title').textContent = province.name;
  $('#beijing-map-entry').hidden = code !== '110000';
  const cards = $('#province-cards');
  if (cards.dataset.province !== code) {
    cards.innerHTML = province.cities.map((city) => cityRow(city, true)).join('');
    cards.dataset.province = code;
  }
  updateBookmarks();
  if (showPanel && matchMedia('(max-width: 720px)').matches) {
    $('#province-panel').scrollIntoView({block: 'nearest'});
  }
}

function clampPan() {
  state.x = Math.min(0, Math.max(760 * (1 - state.zoom), state.x));
  state.y = Math.min(0, Math.max(525 * (1 - state.zoom), state.y));
}

function updateZoom() {
  clampPan();
  $('.map-shapes', map)?.setAttribute('transform', `translate(${state.x} ${state.y}) scale(${state.zoom})`);
  $('#map-view').classList.toggle('is-zoomed', state.zoom > 1);
  $('[data-zoom="out"]').disabled = state.zoom <= 1;
  $('[data-zoom="in"]').disabled = state.zoom >= 3.25;
}

function setZoom(action) {
  const previous = state.zoom;
  state.zoom = action === 'reset' ? 1 : Math.max(1, Math.min(3.25, previous * (action === 'in' ? 1.3 : 1 / 1.3)));
  if (state.zoom > 1) {
    const ratio = state.zoom / previous;
    state.x = 380 - (380 - state.x) * ratio;
    state.y = 262.5 - (262.5 - state.y) * ratio;
  }
  updateZoom();
}

function renderFeatured() {
  $('#featured-grid').innerHTML = featuredSlugs.map((slug) => {
    const city = state.cities.find((item) => item.slug === slug);
    return `<article class="feature-card">
      ${cityMedia(city, true)}
      <a href="#city=${slug}" class="feature-link"><strong class="feature-city">${html(city.name)}</strong><span class="feature-topic">${html(city.province.name)} · ${html(city.topic)}</span></a>
      ${bookmark(city)}
    </article>`;
  }).join('');
}

function showDialog(kind, label, body) {
  if (!dialog.open) state.returnFocus = document.activeElement;
  state.dialog = kind;
  dialog.classList.toggle('guide-dialog', kind === 'city');
  $('#dialog-label').textContent = label;
  dialogContent.innerHTML = body;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  updateBookmarks();
}

function attribution(photo) {
  const author = photo.author || 'Wikimedia Commons';
  return `<span class="attribution">${external(photo.credit, author)} · ${photo.licenseUrl ? external(photo.licenseUrl, photo.license) : html(photo.license)}</span>`;
}

function references(city, placement) {
  const notes = (state.notes[city.slug] || [])
    .filter((note) => note.placement === placement && note.takeaway)
    .sort((a, b) => b.likes - a.likes);
  if (!notes.length) return '';
  return `<div class="note-list">${notes.map((note) => `
    <article class="note-card">
      <p class="note-meta">小红书笔记 · ${html(note.author)} · ${note.likes.toLocaleString('zh-CN')} 赞</p>
      <p class="note-title">${html(note.title)}</p>
      <p class="note-takeaway">${html(note.takeaway)}</p>
      <p class="note-evidence">${note.evidence === 'body' ? '正文摘要' : '公开预览整理'}</p>
    </article>`).join('')}</div>`;
}

function showGuide(city) {
  const wikiGuide = city.province.code === '110000';
  const atlas = cityAtlases.find(entry=>city.slug===entry.id || city.slug.startsWith(`${entry.id}-`));
  const photo = photoFor(city);
  const extras = state.photos[city.slug]?.slice(1) || [];
  const gallery = extras.length ? `<div class="guide-gallery">${extras.map((p) => `<figure>
    <img src="./${html(p.src)}" alt="${html(p.alt || city.name)}" loading="lazy" decoding="async" width="600" height="300">
    <figcaption>${attribution(p)}</figcaption>
  </figure>`).join('')}</div>` : '';
  const queryName = city.province.name === city.name ? city.name : `${city.province.name} ${city.name}`;
  const blocks = city.spots.map((spot) => {
    const source = officialSpots[spot.name];
    const article = wikiGuide ? beijingArticles[spot.name] : '';
    const wiki = article ? 'https://' + (/[^\x00-\x7F]/.test(article) ? 'zh' : 'en') + '.wikipedia.org/wiki/' + encodeURIComponent(article) : '';
    return `<article class="spot">
      <h4>${html(spot.name)}</h4><p>${html(spot.tip)}</p>
      <div class="spot-links">
        ${external(amap(queryName + ' ' + spot.name), '查看地图', 'map-link')}
        ${wiki ? external(wiki, '维基百科词条', 'map-link') : source ? external(source[1], '景点资料', 'map-link') : ''}
      </div>
      ${wikiGuide ? '' : references(city, spot.name)}
    </article>`;
  }).join('');
  const source = (wikiGuide ? 'https://en.wikipedia.org/wiki/' : 'https://en.wikivoyage.org/wiki/') + city.subject;
  showDialog('city', `${city.province.name} · 旅行攻略`, `
    <article>
      <header class="guide-hero">
        ${photo ? `<img src="./${html(photo.src)}" alt="${html(photo.alt || city.name)}" decoding="async">` : ''}
        <div class="guide-heading"><p>${html(city.english)}</p><h2 id="dialog-title">${html(city.name)}</h2><p class="guide-topic">${html(city.topic)}</p></div>
        ${photo ? external(photo.credit, '封面照片', 'hero-image-credit') : ''}
      </header>
      <div class="guide-wrap">
        ${wikiGuide ? '<a href="./beijing/" class="city-map-entry">' + icon('map') + ' 打开北京景点地图与维基百科名片</a>' : atlas ? `<a href="./cities/?city=${atlas.id}" class="city-map-entry">${icon('map')} 打开${atlas.name}深度景点地图</a>` : ''}
        <div class="guide-actions">
          <nav class="guide-jumps" aria-label="攻略目录"><button data-jump="guide-season">适合什么时候去</button><button data-jump="guide-spots">必打卡景点</button><button data-jump="guide-tips">食住行</button><button data-jump="guide-sources">来源</button></nav>
          <div class="guide-save">${bookmark(city)}<button class="share-button" id="copy-guide">${icon('link')} 复制链接</button></div>
        </div>
        <div class="guide-body">
          ${travelIdeas[city.slug] ? `<p class="guide-intro">${html(travelIdeas[city.slug])}</p>` : ''}
          <section id="guide-season"><h3>${icon('calendar')} 适合什么时候去</h3><div class="season-line"><strong>${html(city.months)}</strong><p>${html(city.when)}</p></div>${wikiGuide ? '' : references(city, '季节')}</section>
          <section id="guide-spots"><h3>${icon('pin')} 必打卡景点</h3><div class="spot-grid">${blocks}</div>${gallery}</section>
          <section id="guide-tips"><h3>${icon('bowl')} 食住行</h3><dl class="guide-logistics">
            <div><dt>吃什么</dt><dd>${html(city.food)}</dd>${wikiGuide ? '' : references(city, '食物')}</div>
            <div><dt>住哪里</dt><dd>${html(city.stay)}</dd></div>
            <div><dt>怎么走</dt><dd>${html(city.transport)}</dd></div>
          </dl></section>
          <section id="guide-sources" class="guide-sources"><h3>${icon('book')} 来源与延伸阅读</h3>
            ${wikiGuide ? `<p class="source-summary">根据维基百科词条译写与编辑。作者见原词条的修订历史，文本按 ${external('https://creativecommons.org/licenses/by-sa/4.0/','CC BY-SA 4.0')} 提供。</p>
            <ul><li>${external(source,city.name + ' · 维基百科')}</li><li>${external('https://en.wikipedia.org/wiki/Beijing#Climate','北京气候 · 维基百科')}</li><li>${external('https://en.wikipedia.org/wiki/Beijing_cuisine','北京菜 · 维基百科')}</li></ul>` : `<p class="source-summary">出发前查景区公告，确认开放、预约和天气。${state.notes[city.slug]?.some(note => note.takeaway) ? '笔记卡片注明作者和采集时的点赞数。' : ''}</p>
            ${references(city, '延伸')}
            ${state.coverage.has(city.slug) ? `<ul><li>${external(source, 'Wikivoyage · ' + city.english + ' 旅行资料')}</li></ul>` : ''}`}
            ${photo ? `<p>封面照片 ${attribution(photo)}</p>` : ''}
          </section>
        </div>
      </div>
    </article>`);
}

function showMethod() {
  showDialog('method', '山野中国', `<div class="small-dialog-body">
    <h2 id="dialog-title">选城与来源</h2>
    <p>每个省级地区精选 3 个具备代表性、适合自由行的目的地。选择时参考公开文旅趋势、旅行资料，并考虑同一地区内体验的多样性。直辖市及港澳以区或片区作为入口。</p>
    <p>首版为编辑精选。小红书公开报告可用于参考整体趋势，公开渠道暂缺可复核的逐省前三榜单。站内笔记卡片按对应的景点、季节和饮食呈现，注明作者、采集时的点赞数和可核对的内容。</p>
    <p>北京景点页和东城、西城、延庆的正文依据维基百科词条译写。</p>
    <div class="dialog-links">
      ${external('https://pdf.dfcfw.com/pdf/H3_AP202502191643272496_1.pdf', '小红书 · 2025 文旅行业灵感出游种草指南')}
      ${external('https://tour.youth.cn/xw/202601/t20260128_16485600.htm', '2026 小红书文旅兴趣出游种草指南 · 发布报道')}
      ${external('https://whc.unesco.org/en/statesparties/cn', '联合国教科文组织 · 中国世界遗产')}
      ${external('https://datav.aliyun.com/portal/school/atlas/area_selector', '地图数据 · DataV GeoAtlas')}
    </div>
  </div>`);
}

function showCredits() {
  const photos = [state.photos.hero?.[0], ...state.cities.flatMap(({slug}) => state.photos[slug] || [])].filter(Boolean);
  const originals = [...new Map(photos.map((photo) => [photo.credit, photo])).values()];
  showDialog('credits', '山野中国', `<div class="small-dialog-body">
    <h2 id="dialog-title">摄影署名</h2>
    <p>照片来自 Wikimedia Commons，站内按版面裁切与缩放。点开文件可查原图与授权详情。</p>
    <ul class="credits-list">${originals.map((p) => `<li>${external(p.credit, p.title)} · ${attribution(p)}</li>`).join('')}</ul>
  </div>`);
}

function showSaved(focusSlug = '') {
  const cities = state.cities.filter(({slug}) => state.saved.has(slug));
  showDialog('saved', '山野中国', `<div class="small-dialog-body">
    <h2 id="dialog-title">我的收藏</h2>
    ${cities.length ? `<div class="province-cards saved-list">${cities.map((city) => cityRow(city)).join('')}</div>` : '<p class="saved-empty">点城市卡片上的收藏图标，把想去的地方放在这里。</p>'}
  </div>`);
  if (focusSlug) ($(`[data-save="${focusSlug}"]`, dialog) || $('.row-main', dialog) || $('#close-dialog')).focus();
}

function searchResults(raw) {
  const query = raw.trim().toLocaleLowerCase();
  const area = query ? state.provinces.filter((p) => p.name.includes(query)).slice(0, 5) : [];
  const cities = query
    ? state.cities.filter((city) => [city.name, city.english, city.province.name, city.topic, searchAliases[city.slug] || '', ...city.spots.map(({name}) => name)]
      .some((value) => value.toLocaleLowerCase().includes(query))).slice(0, 12)
    : featuredSlugs.map((slug) => state.cities.find((city) => city.slug === slug));
  $('#search-results').innerHTML = `
    ${area.map((p) => `<button class="result-item" data-region-pick="${p.code}">${icon('map')} <strong>${html(p.name)}</strong><small>查看本区目的地</small></button>`).join('')}
    ${cities.map((city) => `<a class="result-item" href="#city=${city.slug}">${icon('pin')} <strong>${html(city.name)}</strong><small>${html(city.province.name)} · ${html(city.topic)}</small></a>`).join('')}
    ${!area.length && !cities.length ? '<p>没有找到相关目的地，试试省份名或景点名。</p>' : ''}`;
}

function showSearch() {
  showDialog('search', '山野中国', `<div class="small-dialog-body">
    <h2 id="dialog-title">搜索目的地</h2>
    <label class="search-field">${icon('search')}<span class="sr-only">省份、城市或景点名称</span><input id="search-input" type="search" placeholder="例如：云南、洱海、杭州" autocomplete="off"></label>
    <div class="result-list" id="search-results" aria-live="polite"></div>
  </div>`);
  const input = $('#search-input');
  input.addEventListener('input', () => searchResults(input.value));
  searchResults('');
  input.focus();
}

function syncRoute() {
  if (!location.hash.startsWith('#city=')) {
    if (state.dialog === 'city' && dialog.open) dialog.close();
    return;
  }
  const city = state.cities.find(({slug}) => slug === location.hash.slice(6));
  if (city) {
    chooseProvince(city.province.code);
    showGuide(city);
  }
}

function closeDialog() {
  dialog.close();
}

let drag;
let suppressMapClick = false;
map.addEventListener('pointerdown', (event) => {
  if (state.zoom <= 1 || !event.isPrimary || event.button !== 0 || event.target.closest('.map-inset')) return;
  suppressMapClick = false;
  drag = {id: event.pointerId, startX: event.clientX, startY: event.clientY, x: state.x, y: state.y, moved: false};
});
map.addEventListener('pointermove', (event) => {
  if (!drag || drag.id !== event.pointerId) return;
  const dx = event.clientX - drag.startX;
  const dy = event.clientY - drag.startY;
  if (!drag.moved && Math.hypot(dx, dy) < 5) return;
  if (!drag.moved) map.setPointerCapture(event.pointerId);
  drag.moved = true;
  $('#map-view').classList.add('is-dragging');
  const ratio = Math.min(map.clientWidth / 760, map.clientHeight / 525);
  state.x = drag.x + dx / ratio;
  state.y = drag.y + dy / ratio;
  updateZoom();
});
function endDrag(event) {
  if (!drag || drag.id !== event.pointerId) return;
  suppressMapClick = drag.moved;
  drag = undefined;
  $('#map-view').classList.remove('is-dragging');
  if (suppressMapClick) setTimeout(() => { suppressMapClick = false; }, 0);
}
map.addEventListener('pointerup', endDrag);
map.addEventListener('pointercancel', endDrag);
map.addEventListener('pointerleave', (event) => { if (!drag?.moved) endDrag(event); });
map.addEventListener('click', (event) => {
  const province = event.target.closest('[data-code]');
  if (province && !suppressMapClick) chooseProvince(province.dataset.code, true);
});
map.addEventListener('keydown', (event) => {
  const province = event.target.closest('.province-target');
  if (!province || ![' ', 'Enter'].includes(event.key)) return;
  event.preventDefault();
  chooseProvince(province.dataset.code, true);
});

selection.addEventListener('change', () => chooseProvince(selection.value));
$$('[data-zoom]').forEach((node) => node.addEventListener('click', () => setZoom(node.dataset.zoom)));
$('#panel-method').addEventListener('click', showMethod);
$('#open-method').addEventListener('click', showMethod);
$('#open-credits').addEventListener('click', showCredits);
$('#open-search').addEventListener('click', showSearch);
$('#open-saved').addEventListener('click', () => showSaved());
$('#close-dialog').addEventListener('click', closeDialog);
dialog.addEventListener('click', (event) => { if (event.target === dialog) closeDialog(); });
dialog.addEventListener('close', () => {
  if (state.dialog === 'city' && location.hash.startsWith('#city=')) {
    history.replaceState(null, '', '#explore');
  }
  state.dialog = '';
  state.returnFocus?.focus({preventScroll: true});
  state.returnFocus = null;
});
window.addEventListener('hashchange', syncRoute);

document.addEventListener('click', async (event) => {
  const save = event.target.closest('[data-save]');
  if (save) {
    const slug = save.dataset.save;
    if (state.saved.has(slug)) state.saved.delete(slug);
    else state.saved.add(slug);
    persistSaved();
    if (state.dialog === 'saved') showSaved(slug);
    updateBookmarks();
    return;
  }
  const region = event.target.closest('[data-region-pick]');
  if (region) {
    closeDialog();
    history.replaceState(null, '', '#explore');
    chooseProvince(region.dataset.regionPick);
    $('#explore').scrollIntoView();
    return;
  }
  const jump = event.target.closest('[data-jump]');
  if (jump) {
    document.getElementById(jump.dataset.jump)?.scrollIntoView({block: 'start'});
    return;
  }
  const copy = event.target.closest('#copy-guide');
  if (copy) {
    try {
      await navigator.clipboard.writeText(location.href);
      copy.textContent = '已复制链接';
    } catch {
      const field = document.createElement('input');
      field.className = 'copy-fallback';
      field.value = location.href;
      field.readOnly = true;
      field.setAttribute('aria-label', '攻略链接');
      copy.replaceWith(field);
      field.select();
    }
  }
});

document.addEventListener('keydown', (event) => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k' && state.cities.length && !dialog.open) {
    event.preventDefault();
    showSearch();
  }
});

async function loadResource(path, method = 'json') {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`读取 ${path} 失败`);
  return response[method]();
}

async function init() {
  for (const element of $$('[data-icon]')) element.innerHTML = icon(element.dataset.icon);
  try {
    const stored = JSON.parse(localStorage.getItem('shanye-saved-v1') || '[]');
    if (Array.isArray(stored)) state.saved = new Set(stored);
  } catch { /* A malformed cache is equivalent to an empty collection. */ }
  const [data, geometry, assets, notes] = await Promise.all([
    loadResource('./destinations.txt', 'text'),
    loadResource('./assets/map.json'),
    loadResource('./assets/photos.json').catch(() => ({})),
    loadResource('./assets/notes.json').catch(() => ({})),
  ]);
  state.photos = assets.photos || assets;
  state.coverage = new Set(assets.coverage || []);
  state.notes = notes;
  state.provinces = parseDestinations(data);
  state.cities = state.provinces.flatMap(({cities}) => cities);
  state.saved = new Set([...state.saved].filter((slug) => state.cities.some((city) => city.slug === slug)));
  renderMap(geometry);
  renderFeatured();
  chooseProvince(state.code);
  syncRoute();
}

init().catch((error) => {
  const notice = $('#loading-error');
  notice.textContent = '地图暂时无法加载，请刷新页面重试。';
  notice.hidden = false;
  console.error(error);
});
