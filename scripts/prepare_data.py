"""Build the anonymized visualization data from private CSV exports (Python 3, no dependencies).
Run from project root; see README. No direct listing or seller identifiers are exported.
"""
import argparse, csv, json, re, random, statistics
from collections import Counter, defaultdict
from pathlib import Path


def read(path):
    with open(path, encoding='utf-8-sig', newline='') as f:
        return list(csv.DictReader(f))


def clean(value):
    return ' '.join((value or '').split())


def name_key(value):
    return clean(value).casefold()


def score(value):
    try:
        n = float(value)
        return int(n) if n.is_integer() and 1 <= n <= 10 else None
    except (ValueError, TypeError):
        return None


def vote(n):
    return 'No' if n == 1 else 'Maybe' if n < 7 else 'Yes'


def price(value):
    value = clean(value)
    return int(value[2:].replace('.', '')) if re.fullmatch(r'Rp\d+(?:\.\d{3})*', value) else None


def sold(value):
    value = clean(value)
    return int(value.rstrip('+')) if re.fullmatch(r'\d+\+?', value) else None


def appendix(value):
    value = clean(value).upper()
    if value == 'NOT LISTED': return 'Not listed (manual)'
    if value.startswith('I/II'): return 'I/II'
    m = re.match(r'^(III|II|I|[123])(?:$|\s*\()', value)
    return {'1':'I','2':'II','3':'III'}.get(m[1], m[1]) if m else 'Unknown'


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--listings', required=True)
    parser.add_argument('--cites', required=True)
    parser.add_argument('--sellers', help='Optional seller export')
    parser.add_argument('--output', default='data/listings.json')
    args = parser.parse_args()
    records = read(args.listings)
    reference = defaultdict(list)
    reference_counts = Counter()
    for r in read(args.cites):
        if r['Kingdom'] != 'Animalia': continue
        reference[name_key(r['Scientific Name'])].append(r)
        reference_counts[r['Listing']] += 1
    seller_data = {clean(r['seller_url']): r for r in read(args.sellers)} if args.sellers else {}
    seller_counts = Counter(clean(r['Seller URL']) for r in records if clean(r['Seller URL']))
    urls = Counter(clean(r['URL']) for r in records if clean(r['URL']))
    url_votes = defaultdict(set)
    output = []
    for r in records:
        raw_vote = clean(r['Tertiary Vote']).title()
        label = raw_vote if raw_vote in ('Yes','Maybe','No') else 'Unknown'
        if clean(r['URL']): url_votes[clean(r['URL'])].add(label)
        scores = [score(r[k]) for k in ('Confidence','Review 2','Review 3')]
        complete = all(n is not None for n in scores)
        categories = [vote(n) for n in scores] if complete else []
        agreement = {1:'All agree',2:'Two agree',3:'All differ'}[len(set(categories))] if complete else 'Incomplete'
        original = clean(r['Scientific Name'])
        correction = clean(r['Species Change '])
        # Treat structurally valid corrections as proposed, not verified. Never use filenames.
        correction_valid = bool(re.fullmatch(r'[A-Z][a-z-]+ (?:[a-z-]+|sp\.)(?: [a-z-]+)?', correction))
        name = correction if correction_valid else original
        matches = reference.get(name_key(name), [])
        original_matches = reference.get(name_key(original), [])
        def status(rows, text):
            if rows:
                listings = {x['Listing'] for x in rows}
                return next(iter(listings)) if len(listings) == 1 and next(iter(listings)) in ('I','II','III','I/II') else 'Mixed reference'
            if not text: return 'Missing name'
            if re.search(r'\b(?:sp\.?|spp\.?|unknown|unidentified)\b', text, re.I) or len(text.split()) == 1: return 'Unresolved name'
            return 'No exact match'
        ref_status = status(matches, name)
        # Avoid picking an arbitrary taxonomic value if duplicate reference rows conflict.
        def tax(k):
            values = {clean(x[k]) for x in matches if clean(x[k])}
            return next(iter(values)) if len(values) == 1 else 'Unresolved'
        corrected_app = appendix(r['Appendix Change '])
        original_app = appendix(r['CITES Appendix'])
        seller = seller_data.get(clean(r['Seller URL']), {})
        try:
            rating = float(seller.get('rating', ''))
            if not 0 <= rating <= 5: rating = None
        except (ValueError, TypeError): rating = None
        live = clean(r['Live Animal (Y/N)']).upper()
        output.append({'vote':label,'scores':scores,'agreement':agreement,
            'average':round(statistics.mean(scores),3) if complete else None,
            'ref':ref_status,'originalRef':status(original_matches, original),
            'manual':corrected_app if corrected_app != 'Unknown' else original_app,
            'corrected':correction_valid,'note':any(clean(x['Full note']) or clean(x['# Full note']) for x in matches),
            'class':tax('Class'),'order':tax('Order'),'family':tax('Family'),'genus':tax('Genus'),
            'price':price(r['Price']), 'sales':sold(r['Number Sold']), 'salesLowerBound':clean(r['Number Sold']).endswith('+'),
            'titleLength':len(r['Title']) if clean(r['Title']) else None,
            'descriptionLength':len(r['Description']) if clean(r['Description']) else None,
            'category':clean(r['Category']) or 'Unknown', 'productType':clean(r['Type']) or 'Unknown',
            'live':'Live' if live in ('Y','TRUE','1') else 'Not live' if live in ('N','FALSE','0') else 'Unknown',
            'sellerRating':rating,'sellerRecords':seller_counts.get(clean(r['Seller URL'])) or None})
    random.Random(4804).shuffle(output)
    meta = {'records':len(output),'distinctUrls':len(urls),'sellers':len(seller_counts),'duplicateVoteConflicts':sum(len(v)>1 for v in url_votes.values()),
            'referenceCounts':dict(reference_counts),'votes':dict(Counter(r['vote'] for r in output)),
            'agreement':dict(Counter(r['agreement'] for r in output)), 'referenceMatches':dict(Counter(r['ref'] for r in output)),
            'correctionsUsed':sum(r['corrected'] for r in output),'completeReviews':sum(r['average'] is not None for r in output),
            'source':'Data FIXED Tokopedia export; CITES export dated 2026-12-06 (06_49); optional seller export',
            'unit':'listing record; duplicate URLs retained'}
    dest = Path(args.output); dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_text(json.dumps({'meta':meta,'records':output},ensure_ascii=False,allow_nan=False,separators=(',',':')), encoding='utf-8')
    dest.with_suffix('.js').write_text('window.WILDLIFE_DATA = '+dest.read_text(encoding='utf-8')+';\n', encoding='utf-8')
    print(json.dumps(meta,indent=2))

if __name__ == '__main__': main()
