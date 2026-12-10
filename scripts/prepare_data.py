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

def seller_key(value):
    return clean(value).rstrip('/').casefold()


def seller_integer(value):
    digits = re.sub(r'\D', '', clean(value))
    return int(digits) if digits else None

def name_key(value):
    return clean(value).casefold()


def species_key(name):
    key = name_key(name)
    if not re.fullmatch(r'[a-z][a-z-]+ [a-z][a-z-]+(?: [a-z][a-z-]+)?', key):
        return None
    words = key.split()
    if (set(words) & {'sp', 'spp', 'cf', 'aff', 'unknown', 'unidentified', 'species', 'indet', 'hybrid', 'genus', 'includes'}
            or key == 'ball python'):
        return None
    # Count named subspecies under their parent species.
    return ' '.join(words[:2]).capitalize()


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
    supabase = bool(records and 'scientific_name' in records[0])
    if supabase:
        columns = {
            'URL': 'url', 'Seller URL': 'seller_url', 'Title': 'title',
            'Description': 'description', 'Price': 'price', 'Number Sold': 'number_sold',
            'Category': 'category', 'Tertiary Vote': 'tertiary_vote', 'Confidence': 'confidence_1',
            'Review 2': 'confidence_2', 'Review 3': 'confidence_3', 'Species Change ': 'species_change',
            'Appendix Change ': 'appendix_change', 'Scientific Name': 'scientific_name',
            'Species (common name)': 'species_common_name', 'CITES Appendix': 'cites_appendix',
            'Live Animal (Y/N)': 'live_animal', 'Type': 'product_type',
        }
        for row in records:
            for target, source in columns.items():
                row[target] = '' if row[source] == 'null' else row[source]
    reference = defaultdict(list)
    reference_counts = Counter()
    for r in read(args.cites):
        if r['Kingdom'] != 'Animalia': continue
        reference[name_key(r['Scientific Name'])].append(r)
        reference_counts[r['Listing']] += 1
    seller_data = {
    seller_key(row['seller_url']): row
    for row in read(args.sellers)
    } if args.sellers else {}
    seller_counts = Counter(clean(r['Seller URL']) for r in records if clean(r['Seller URL']))
    urls = Counter(clean(r['URL']) for r in records if clean(r['URL']))
    url_votes = defaultdict(set)
    output = []
    species_reference = {}
    species_sellers = defaultdict(set)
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
        seller = seller_data.get(seller_key(r.get('Seller URL', '')), {})

        try:
            rating = float(seller.get('rating', ''))
            if not 0 <= rating <= 5:
                rating = None
        except (ValueError, TypeError):
            rating = None

        seller_location = clean(seller.get('location')) or 'Unknown'
        seller_review_count = seller_integer(seller.get('review_count'))
        seller_total_sold = seller_integer(
            seller.get('total_sold_numeric') or seller.get('total_sold')
        )
        seller_observed_listings = seller_integer(
            seller.get('observed_unique_listings')
        )
        live = clean(r['Live Animal (Y/N)']).upper()
        species = species_key(name)
        seller_id = seller_key(r.get('Seller URL'))
        if species and seller_id:
            species_sellers[species].add(seller_id)
        if species and matches and name_key(name) not in species_reference:
            entries = []
            for match in matches:
                entry = {
                    'name': clean(match['Scientific Name']),
                    'appendix': clean(match['Listing']),
                    'listedUnder': clean(match.get('Listed under')),
                    'party': clean(match.get('Party')),
                    'notes': list(dict.fromkeys(note for column in ('Full note', '# Full note')
                                                if (note := clean(match.get(column)).replace('**', '')))),
                }
                if entry not in entries:
                    entries.append(entry)
            species_reference[name_key(name)] = entries
        output.append({'vote':label,'scores':scores,'agreement':agreement,
            'species':species,'scientificName':name if species else None,
            'commonName':clean(r.get('Species (common name)')) if species and not correction_valid else None,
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
            'sellerRating': rating,
            'sellerRecords': seller_counts.get(clean(r.get('Seller URL', ''))) or None,
            'sellerLocation': seller_location,
            'sellerReviewCount': seller_review_count,
            'sellerTotalSold': seller_total_sold,
            'sellerObservedListings': seller_observed_listings})
    random.Random(4804).shuffle(output)
    meta = {'records':len(output),'distinctUrls':len(urls),'sellers':len(seller_counts),'duplicateVoteConflicts':sum(len(v)>1 for v in url_votes.values()),
            'referenceCounts':dict(reference_counts),'votes':dict(Counter(r['vote'] for r in output)),
            'agreement':dict(Counter(r['agreement'] for r in output)), 'referenceMatches':dict(Counter(r['ref'] for r in output)),
            'correctionsUsed':sum(r['corrected'] for r in output),'completeReviews':sum(r['average'] is not None for r in output),
            'source':('Supabase Tokopedia listings export' if supabase else 'Tokopedia Data FIXED export') +
                     '; CITES reference file: ' + Path(args.cites).name,
            'unit':'listing record; duplicate URLs retained'}
    dest = Path(args.output)
    dest.parent.mkdir(parents=True, exist_ok=True)
    seller_summary = {
        'total': len({seller_key(url) for url in seller_counts if seller_key(url)}),
        'bySpecies': {name: len(sellers) for name, sellers in sorted(species_sellers.items())},
    }
    payload = json.dumps({'meta': meta, 'records': output, 'speciesReference': species_reference,
                          'speciesSellers': seller_summary},
                         ensure_ascii=False, allow_nan=False, separators=(',', ':'))
    dest.write_text(payload, encoding='utf-8')
    dest.with_suffix('.js').write_text('window.WILDLIFE_DATA = ' + payload + ';\n', encoding='utf-8')
    print(json.dumps(meta, indent=2))

if __name__ == '__main__': main()
