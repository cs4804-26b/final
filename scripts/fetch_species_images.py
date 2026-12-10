import argparse
import html
import json
import re
import shutil
import tempfile
import time
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from io import BytesIO
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode, urlparse
from urllib.request import Request, urlopen

from PIL import Image, ImageOps


ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / 'data' / 'species-images.js'
PREFIX = 'window.SPECIES_IMAGES = '
AGENT = 'TokopediaWildlifeDashboard/1.0 (WPI CS4804 research dashboard)'
PHOTO_DIR = ROOT / 'assets/species'


def fetch(url, image=False):
    for attempt in range(3):
        try:
            with urlopen(Request(url, headers={'User-Agent': AGENT}), timeout=10 if image else 18) as response:
                if not image:
                    return json.load(response)
                supported = ('image/jpeg', 'image/png', 'image/webp')
                content = response.read(3_000_001)
                return content if response.headers.get_content_type() in supported and 0 < len(content) <= 3_000_000 else None
        except HTTPError as error:
            if image and error.code in (403, 404):
                return None
            if image and error.code == 429:
                raise
            if error.code not in (429, 500, 502, 503, 504) or attempt == 2:
                raise
            retry = error.headers.get('Retry-After', '')
            time.sleep(min(int(retry), 60) if retry.isdigit() else 2 ** attempt)
        except (URLError, TimeoutError):
            if image or attempt == 2:
                raise
            time.sleep(2 ** attempt)


def api(host, **params):
    result = fetch(f'https://{host}/w/api.php?' + urlencode({'format': 'json', **params}))
    if 'error' in result:
        raise ValueError(result['error'])
    return result


def claim_values(entity, property_id):
    for claim in entity.get('claims', {}).get(property_id, []):
        if claim.get('rank') == 'deprecated':
            continue
        value = claim['mainsnak'].get('datavalue', {}).get('value')
        if isinstance(value, str):
            yield value


def find_files(names):
    query = api('en.wikipedia.org', action='query', titles='|'.join(names), redirects=1,
                prop='pageprops', ppprop='wikibase_item', formatversion=2)['query']
    redirects = {entry['from']: entry['to'] for group in ('normalized', 'redirects')
                 for entry in query.get(group, [])}
    page_ids = {page['title']: page.get('pageprops', {}).get('wikibase_item') for page in query['pages']}
    targets = {}
    for name in names:
        title = name
        visited = set()
        while title in redirects and title not in visited:
            visited.add(title)
            title = redirects[title]
        if page_ids.get(title):
            targets[name] = page_ids[title]
    if not targets:
        return {}
    entities = api('www.wikidata.org', action='wbgetentities', props='claims',
                   ids='|'.join(dict.fromkeys(targets.values())))['entities']
    return {
        name: filename for name, entity_id in targets.items()
        if name.casefold() in {value.casefold() for value in claim_values(entities[entity_id], 'P225')}
        and (filename := next(claim_values(entities[entity_id], 'P18'), None))
    }


def plain(value):
    return ' '.join(html.unescape(re.sub(r'<[^>]+>', ' ', value)).split())


def commons_files(name):
    result = api('commons.wikimedia.org', action='query', list='search', srnamespace=6, srlimit=8,
                 srsearch=f'intitle:"{name}" filetype:bitmap')
    exact = re.compile(r'(?<![a-z])' + re.escape(name) + r'(?![a-z])', re.I)
    non_photo = re.compile(r'\b(?:map|range|distribution|illustration|drawing|logo|icon|diagram|dead|skeleton|bones)\b', re.I)
    return name, [title[5:] for match in result['query']['search']
                  if (title := match['title']).startswith('File:')
                  and exact.search(title.replace('_', ' '))
                  and not non_photo.search(title.replace('_', ' '))
                  and title.lower().endswith(('.jpg', '.jpeg', '.png', '.webp'))][:3]


def image_metadata(files):
    query = api('commons.wikimedia.org', action='query', formatversion=2, redirects=1,
                titles='|'.join('File:' + name for name in dict.fromkeys(files.values())),
                prop='imageinfo', iiprop='url|mime|extmetadata', iiurlwidth=250,
                iiextmetadatafilter='Artist|Attribution|LicenseShortName|LicenseUrl|Restrictions')['query']
    redirects = {entry['from']: entry['to'] for group in ('normalized', 'redirects')
                 for entry in query.get(group, [])}
    pages = {page['title']: page for page in query['pages']}
    for name, filename in files.items():
        title = 'File:' + filename
        visited = set()
        while title in redirects and title not in visited:
            visited.add(title)
            title = redirects[title]
        for info in pages.get(title, {}).get('imageinfo', [])[:1]:
            metadata = info.get('extmetadata', {})
            field = lambda key: metadata.get(key, {}).get('value', '')
            license_name = plain(field('LicenseShortName'))
            license_url = field('LicenseUrl')
            credit = plain(field('Attribution') or field('Artist'))
            image_url = info.get('thumburl') or info.get('url', '')
            source = info.get('descriptionurl', '')
            if (re.fullmatch(r'CC BY(?:-SA)? [\d.]+|CC0(?: 1\.0)?|Public domain', license_name, re.I)
                    and (credit or license_name.lower().startswith(('public domain', 'cc0')))
                    and plain(field('Restrictions')).lower() in ('', 'none', 'false')
                    and urlparse(image_url).hostname in ('upload.wikimedia.org', 'thumb.wikimedia.org')
                    and urlparse(source).hostname == 'commons.wikimedia.org'):
                yield name, image_url, {'credit': credit, 'license': license_name,
                                        'licenseUrl': license_url if license_url.startswith('https://') else '',
                                        'source': source}


def write_webp(content, path):
    with Image.open(BytesIO(content)) as original:
        source_format = original.format
        image = ImageOps.exif_transpose(original)
        mode = 'RGBA' if 'A' in image.getbands() or 'transparency' in image.info else 'RGB'
        output = BytesIO()
        image.convert(mode).save(output, format='WEBP', quality=82, method=6,
                                 icc_profile=image.info.get('icc_profile', b''))
    encoded = output.getvalue()
    if source_format == 'WEBP' and len(content) <= len(encoded):
        encoded = content
    path.write_bytes(encoded)


def save_cache(cache):
    temp = OUTPUT.with_suffix('.tmp')
    temp.write_text(PREFIX + json.dumps(cache, ensure_ascii=True, indent=2, sort_keys=True) + ';\n', encoding='utf-8')
    temp.replace(OUTPUT)


def convert_cache(cache):
    originals = []
    before = after = 0
    for entry in cache.values():
        old = (ROOT / entry['src']).resolve()
        if old.parent != PHOTO_DIR.resolve():
            raise ValueError(f'Image outside the species cache: {entry["src"]}')
        if old.suffix.lower() == '.webp':
            continue
        new = old.with_suffix('.webp')
        write_webp(old.read_bytes(), new)
        before += old.stat().st_size
        after += new.stat().st_size
        entry['src'] = new.relative_to(ROOT).as_posix()
        originals.append(old)
    if not originals:
        print('cached photos already use WebP.')
        return
    save_cache(cache)
    backup = Path(tempfile.mkdtemp(prefix='tokopedia-original-photos-'))
    for old in originals:
        shutil.move(old, backup / old.name)
    print(f'Converted {len(originals)} photos: {before:,} to {after:,} bytes.')
    print(f'Original files moved to {backup}')


def download(candidate):
    name, url, metadata = candidate
    try:
        image = fetch(url, image=True)
    except (HTTPError, URLError, TimeoutError) as error:
        print(f'{name}: {error}', flush=True)
        return name, None
    if not image:
        return name, None
    path = Path('assets/species') / (name.lower().replace(' ', '-') + '.webp')
    try:
        write_webp(image, ROOT / path)
    except (OSError, ValueError) as error:
        print(f'{name}: could not encode WebP ({error})', flush=True)
        return name, None
    return name, {'src': path.as_posix(), **metadata}


def download_first(candidates):
    for candidate in candidates:
        name, entry = download(candidate)
        if entry:
            return name, entry
    return candidates[0][0], None


def commons_candidates(pool, names):
    choices = dict(pool.map(commons_files, names))
    # Request metadata for each choice in batches while keeping the search ranking.
    candidates = defaultdict(list)
    for index in range(3):
        files = {name: options[index] for name, options in choices.items() if len(options) > index}
        if files:
            for candidate in image_metadata(files):
                candidates[candidate[0]].append(candidate)
    return list(candidates.values())


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--limit', type=int, help='Limit the number of uncached species checked')
    parser.add_argument('--commons-fallback', action='store_true',
                        help='Also search Commons file titles for names with no usable Wikidata photo')
    parser.add_argument('--convert-cache', action='store_true',
                        help='Convert existing photos to WebP without contacting Wikimedia')
    args = parser.parse_args()
    records = json.loads((ROOT / 'data/listings.json').read_text(encoding='utf-8'))['records']
    names = sorted({row['species'] for row in records if row.get('species')})
    cache = json.loads(OUTPUT.read_text(encoding='utf-8').removeprefix(PREFIX).strip().removesuffix(';')) if OUTPUT.exists() else {}
    if args.convert_cache:
        convert_cache(cache)
        return
    pending = [name for name in names if name not in cache or not (ROOT / cache[name]['src']).is_file()]
    if args.limit is not None:
        pending = pending[:args.limit]
    PHOTO_DIR.mkdir(parents=True, exist_ok=True)
    matched = eligible = 0
    with ThreadPoolExecutor(max_workers=4) as pool:
        for offset in range(0, len(pending), 24):
            batch = pending[offset:offset + 24]
            files = find_files(batch)
            if files:
                candidates = list(image_metadata(files))
                matched += len(files)
                eligible += len(candidates)
                for name, entry in pool.map(download, candidates):
                    if entry:
                        cache[name] = entry
            if args.commons_fallback:
                fallback = commons_candidates(pool, [name for name in batch if name not in cache])
                for name, entry in pool.map(download_first, fallback):
                    if entry:
                        cache[name] = entry
            save_cache(cache)
            print(f'Checked {min(offset + 24, len(pending))}/{len(pending)} uncached names. {len(cache)} photos cached.', flush=True)
    print(f'This run found {matched} exact taxon matches with an image and {eligible} eligible Commons files.')


if __name__ == '__main__':
    main()
