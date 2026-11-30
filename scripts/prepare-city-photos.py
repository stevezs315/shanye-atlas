"""Prepare licensed Wikimedia travel photos for new city guides.

Run with optional city IDs to refresh selected guides. The input directory can
contain CITY.json or sessions/CITY/city.json. Photo credits go to photos/CITY.json.
Use --proxy if your local Wikimedia connection needs the configured web proxy.
"""

import argparse
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
from html import unescape
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import shutil
import subprocess
from tempfile import TemporaryDirectory
from urllib.parse import quote, unquote, urlencode


MEDIA = Path(__file__).resolve().parents[1] / 'dist/cities/media'
COMMONS = 'https://commons.wikimedia.org'
USER_AGENT = 'ShanyeTravelAtlas/1.0 (Wikimedia photograph attribution)'
RASTER = re.compile(r'\.(?:jpe?g|png|webp)$', re.I)
COMMONS_IMAGE = re.compile(r'/wikipedia/commons/(?:thumb/)?[a-f0-9]/[a-f0-9]{2}/([^/?]+)')
EXCLUDE = re.compile(r'\b(?:map|icon|logo|locator|diagram|coat.of.arms|flag|symbol)\b|\.svg', re.I)
REUSABLE_LICENSE = re.compile(r'^(?:CC BY(?:-SA)?\s+\d|CC0\b|Public domain\b)', re.I)
SAFE_ID = re.compile(r'^[a-z0-9][a-z0-9-]*$')


def fetch(url, proxy, max_bytes):
    command = ['curl', '-fsSL', '--connect-timeout', '6', '--max-time', '20',
               '--max-filesize', str(max_bytes), '-A', USER_AGENT]
    if proxy:
        command.extend(['--proxy', proxy])
    try:
        return subprocess.check_output([*command, url], stderr=subprocess.DEVNULL)
    except subprocess.CalledProcessError:
        return b''


def normalize(filename):
    return unquote(filename or '').removeprefix('File:').replace('_', ' ').strip()


class ArticleImages(HTMLParser):
    def __init__(self):
        super().__init__()
        self.files = []

    def handle_starttag(self, tag, attrs):
        if tag != 'img':
            return
        attrs = dict(attrs)
        image = COMMONS_IMAGE.search(attrs.get('src', ''))
        if image:
            filename = normalize(image[1])
            if RASTER.search(filename) and not EXCLUDE.search(filename) and filename not in self.files:
                self.files.append(filename)


def article_images(article, proxy):
    lang = 'zh' if re.search(r'[\u3400-\u9fff]', article) else 'en'
    url = f'https://{lang}.wikipedia.org/wiki/' + quote(article.replace(' ', '_'), safe='()')
    page = fetch(url, proxy, 4_000_000)
    parser = ArticleImages()
    parser.feed(page.decode('utf-8', errors='replace'))
    return parser.files[:6]


def get_metadata(filenames, proxy):
    if not filenames:
        return {}
    params = urlencode({
        'action': 'query', 'format': 'json', 'formatversion': 2, 'redirects': 1,
        'prop': 'imageinfo', 'iiprop': 'extmetadata|url', 'iiurlwidth': 960,
        'iiextmetadatafilter': 'Artist|LicenseShortName|LicenseUrl',
        'titles': '|'.join('File:' + name for name in filenames),
    })
    raw = fetch(COMMONS + '/w/api.php?' + params, proxy, 2_000_000)
    try:
        query = json.loads(raw)['query']
    except (ValueError, KeyError):
        return {}
    aliases = {normalize(a['from']): normalize(a['to'])
               for key in ('normalized', 'redirects') for a in query.get(key, [])}
    result = {}
    for page in query.get('pages', []):
        if not page.get('imageinfo'):
            continue
        info = page['imageinfo'][0]
        values = info.get('extmetadata', {})
        license_name = values.get('LicenseShortName', {}).get('value', '')
        credit_artist = values.get('Artist', {}).get('value', '')
        author = ' '.join(unescape(re.sub(r'<[^>]*>', '', credit_artist)).split())
        if not REUSABLE_LICENSE.match(license_name):
            continue
        if not author and license_name.startswith('CC BY'):
            continue
        name = normalize(page['title'])
        result[name] = {
            'author': author or 'Wikimedia Commons', 'license': license_name,
            'licenseUrl': values.get('LicenseUrl', {}).get('value', ''),
            'credit': info['descriptionurl'],
            'urls': [url for url in (info.get('thumburl'), info.get('url')) if url],
        }
    return {name: result[aliases.get(name, name)] for name in filenames if aliases.get(name, name) in result}


def download(city_id, place_id, filename, caption, credit, proxy):
    file_hash = sha256(credit['credit'].encode()).hexdigest()[:12]
    output = MEDIA / f'{city_id}-{place_id}-{file_hash}.webp'
    if not output.exists():
        with TemporaryDirectory() as temporary:
            source_path = Path(temporary) / ('original' + Path(filename).suffix)
            temp_output = Path(temporary) / 'photo.webp'
            for url in credit['urls']:
                body = fetch(url, proxy, 42_000_000)
                if not body:
                    continue
                source_path.write_bytes(body)
                command = ['cwebp', '-quiet', '-q', '78', '-resize', '960', '0',
                           str(source_path), '-o', str(temp_output)]
                if subprocess.run(command, capture_output=True).returncode == 0:
                    shutil.move(temp_output, output)
                    break
    if output.exists():
        return {'src': './media/' + output.name, 'caption': caption,
                **{key: credit[key] for key in ('author', 'license', 'licenseUrl', 'credit')}}
    return None


def prepare(city, destination, proxy, pool):
    city_id = city['id']
    places = city['places']
    if not SAFE_ID.fullmatch(city_id) or any(not SAFE_ID.fullmatch(p['id']) for p in places):
        raise ValueError(f'Invalid city or place ID: {city_id}')
    filenames = list(dict.fromkeys(normalize(image['file']) for place in places
                     for image in place.get('images', ()) if image.get('file') and RASTER.search(image['file'])))
    credits = {}
    for i in range(0, len(filenames), 32):
        credits.update(get_metadata(filenames[i:i+32], proxy))

    def collect(place):
        output = []
        used = set()
        hints = place.get('images', ())
        for image in hints:
            filename = normalize(image.get('file', ''))
            if filename in credits and credits[filename]['credit'] not in used:
                photo = download(city_id, place['id'], filename, image['caption'], credits[filename], proxy)
                if photo:
                    used.add(photo['credit'])
                    output.append(photo)
            if len(output) == 2:
                break
        if len(output) < 2:
            articles = dict.fromkeys(image['article'] for image in hints if image.get('article'))
            for article in articles:
                candidates = article_images(article, proxy)
                fallback = get_metadata(candidates, proxy)
                for filename, credit in fallback.items():
                    if credit['credit'] in used:
                        continue
                    caption = f'{place["name"]} · {Path(filename).stem}'
                    photo = download(city_id, place['id'], filename, caption, credit, proxy)
                    if photo:
                        used.add(photo['credit'])
                        output.append(photo)
                    if len(output) == 2:
                        return place['id'], output
        return place['id'], output

    photos = dict(pool.map(collect, places))
    path = destination / f'{city_id}.json'
    temporary = path.with_suffix('.tmp')
    temporary.write_text(json.dumps(photos, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    temporary.replace(path)
    missing = [place for place, entries in photos.items() if len(entries) < 2]
    print(f'{city_id}: {sum(map(len, photos.values()))} photos; incomplete: {", ".join(missing) or "none"}', flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('cities', nargs='*')
    parser.add_argument('--inputs', type=Path, default=Path('/tmp/shanye-ten'))
    parser.add_argument('--proxy')
    parser.add_argument('--jobs', type=int, default=5, choices=range(1, 9))
    args = parser.parse_args()
    sources = {path.parent.name: path for path in args.inputs.glob('sessions/*/city.json')}
    sources.update({path.stem: path for path in args.inputs.glob('*.json')})
    destination = args.inputs / 'photos'
    destination.mkdir(parents=True, exist_ok=True)
    MEDIA.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(max_workers=args.jobs) as pool:
        for city in args.cities or sorted(sources):
            if city not in sources:
                parser.error(f'No source file found for {city}')
            prepare(json.loads(sources[city].read_text(encoding='utf-8')), destination, args.proxy, pool)


if __name__ == '__main__':
    main()
