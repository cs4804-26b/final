(() => {
  const $ = id => document.getElementById(id);
  const text = (id, value) => { $(id).textContent = value; };
  const fmt = number => number.toLocaleString('en-US');
  const count = (rows, key, value) => rows.filter(row => row[key] === value).length;
  const refs = ['I', 'II', 'III', 'I/II', 'Mixed reference', 'Unresolved name', 'No exact match', 'Missing name'];
  const refLabels = {
    'Unresolved name': 'Incomplete or unclear name',
    'No exact match': 'No exact CITES match',
    'Missing name': 'No scientific name provided'
  };
  const refLabel = value => refLabels[value] || value;
  const liveStatuses = [['Live', 'Marked live'], ['Not live', 'Marked not live'], ['Unknown', 'Live status unknown']];
  const unique = (rows, key) => [...new Set(rows.map(row => row[key])
    .filter(value => value && !['Unknown', 'Unresolved'].includes(value)))].sort();
  const classTypes = {
    Mammalia: 'mammal', Aves: 'avian', Reptilia: 'reptile',
    Actinopteri: 'aquatic', Elasmobranchii: 'aquatic', Cephalopoda: 'aquatic'
  };

  function animalTypes(name, rows) {
    const classes = new Set(rows.map(row => classTypes[row.class]).filter(Boolean));
    if (classes.size) return classes;
    const types = new Set();
    for (const {productType} of rows) {
      if (/\bmammal\b/i.test(productType)) types.add('mammal');
      if (/\bbird\b/i.test(productType)) types.add('avian');
      if (/\b(reptile|turtle|snake|lizard)\b/i.test(productType)) types.add('reptile');
      if (/\b(fish|crustacean)\b/i.test(productType) ||
          (productType === 'Mollusk' && name !== 'Asperitas bimaensis')) types.add('aquatic');
    }
    return types.size ? types : new Set(['other']);
  }

  function imagePlaceholder() {
    const placeholder = document.createElement('span');
    placeholder.className = 'species-image-placeholder';
    placeholder.setAttribute('aria-hidden', 'true');
    return placeholder;
  }

  function speciesSection(parent, heading, fields) {
    const title = document.createElement('h2');
    title.textContent = heading;
    const list = document.createElement('dl');
    for (const [name, value] of fields) {
      const term = document.createElement('dt');
      const detail = document.createElement('dd');
      term.textContent = name;
      detail.textContent = value;
      list.append(term, detail);
    }
    const section = document.createElement('section');
    section.className = 'panel profile-section';
    section.append(title, list);
    parent.append(section);
  }


  function showDetails(entry) {
    const panel = $('species-detail');
    panel.replaceChildren();

    const {name, rows, common} = entry;
    const heading = document.createElement('h1');
    heading.textContent = name;
    const header = document.createElement('header');
    header.className = 'profile-heading';
    header.append(imagePlaceholder(), heading);
    if (common.length) {
      const caption = document.createElement('p');
      caption.textContent = common.join(', ');
      header.append(caption);
    }
    panel.append(header);
    const names = key => unique(rows, key).join(', ') || 'Unavailable';
    const summary = (key, values) => values.map(value => [value, count(rows, key, value)])
      .filter(([, total]) => total > 0).map(([value, total]) => `${key === 'ref' ? refLabel(value) : value} (${fmt(total)})`).join(', ') || 'Unavailable';
    speciesSection(panel, 'Overview', [
      ['Common names', common.join(', ') || 'Unavailable'],
      ['Names in records', names('scientificName')],
      ['Class', names('class')], ['Order', names('order')], ['Family', names('family')]
    ]);
    const prices = rows.map(row => row.price).filter(Number.isFinite);
    const priceRange = prices.length ? [Math.min(...prices), Math.max(...prices)] : [];
    const priceLabel = priceRange.map(price => 'Rp ' + fmt(price));
    speciesSection(panel, 'Listing details', [
      ['Listing records', fmt(rows.length)],
      ...liveStatuses.map(([value, label]) => [label, fmt(count(rows, 'live', value))]),
      ['Recorded prices', [...new Set(priceLabel)].join('–') || 'Unavailable'],
      ['Product types', names('productType')]
    ]);
    const referenceEntries = entry.scientific
      .map(scientific => scientific.toLowerCase())
      .filter((key, index, keys) => keys.indexOf(key) === index)
      .flatMap(key => data.speciesReference?.[key] || []);
    speciesSection(panel, 'CITES reference', [
      ['Exact-name matches by record', summary('ref', refs)],
      ['Appendices recorded during review', names('manual')],
      ...referenceEntries.map(reference => [
        reference.name,
        [
          reference.appendix && 'Appendix ' + reference.appendix,
          reference.listedUnder && reference.listedUnder !== reference.name && 'Listed under ' + reference.listedUnder,
          reference.party && 'Party: ' + reference.party,
          ...reference.notes
        ].filter(Boolean).join(' · ')
      ])
    ]);
    const note = document.createElement('p');
    note.className = 'muted small';
    note.textContent = 'Matches use the project’s CITES export. Unmatched names may require further review.';
    panel.append(note);
  }

  const data = window.WILDLIFE_DATA;
  if (!data) {
    $('error').hidden = false;
    return;
  }

  const groups = new Map();
  for (const row of data.records) {
    if (!row.species) continue;
    if (!groups.has(row.species)) groups.set(row.species, []);
    groups.get(row.species).push(row);
  }
  const species = [...groups].sort(([a], [b]) => a.localeCompare(b)).map(([name, rows]) => ({
    name, rows, common: unique(rows, 'commonName'), scientific: unique(rows, 'scientificName'),
    types: animalTypes(name, rows)
  }));

  const params = new URLSearchParams(window.location.search);
  const query = params.get('q') || '';
  const catalogParams = new URLSearchParams();
  for (const key of ['q', 'type', 'sort']) {
    if (params.get(key)) catalogParams.set(key, params.get(key));
  }
  if (params.has('name')) {
    $('species-profile').hidden = false;
    $('species-back').href = catalogParams.size ? 'species.html?' + catalogParams : 'species.html';
    const entry = species.find(item => item.name === params.get('name'));
    if (entry) {
      document.title = entry.name + ' | Wildlife on Tokopedia';
      showDetails(entry);
    } else {
      const heading = document.createElement('h1');
      heading.textContent = 'Species not found';
      $('species-detail').append(heading);
    }
    return;
  }

  const search = $('species-search');
  const type = $('species-type');
  const sort = $('species-sort');
  const list = $('species-list');
  $('species-catalog').hidden = false;
  search.value = query;
  for (const [control, key] of [[type, 'type'], [sort, 'sort']]) {
    if ([...control.options].some(option => option.value === params.get(key))) control.value = params.get(key);
  }
  function filterSpecies() {
    const term = search.value.trim();
    const lower = term.toLowerCase();
    const results = species.filter(entry => (!type.value || entry.types.has(type.value)) &&
      [entry.name, ...entry.common, ...entry.scientific].some(name => name.toLowerCase().includes(lower)));
    if (sort.value === 'name-desc') results.reverse();
    if (sort.value === 'most') results.sort((a, b) => b.rows.length - a.rows.length);
    if (sort.value === 'fewest') results.sort((a, b) => a.rows.length - b.rows.length);
    text('species-results', results.length ? `${fmt(results.length)} species` : 'No matching species');
    const items = results.map(entry => {
      const item = document.createElement('li');
      const card = document.createElement('a');
      card.className = 'species-card';
      const linkParams = new URLSearchParams({name: entry.name});
      if (term) linkParams.set('q', term);
      if (type.value) linkParams.set('type', type.value);
      if (sort.value) linkParams.set('sort', sort.value);
      card.href = 'species.html?' + linkParams;
      const caption = document.createElement('span');
      caption.className = 'species-card-caption';
      const name = document.createElement('i');
      name.textContent = entry.name;
      caption.append(name);
      if (entry.common.length) {
        const common = document.createElement('span');
        common.textContent = entry.common.join(', ');
        caption.append(common);
      }
      const recordCount = document.createElement('span');
      recordCount.textContent = `${fmt(entry.rows.length)} listing ${entry.rows.length === 1 ? 'record' : 'records'}`;
      caption.append(recordCount);
      card.append(imagePlaceholder(), caption);
      item.append(card);
      return item;
    });
    list.replaceChildren(...items);
  }
  search.addEventListener('input', filterSpecies);
  type.addEventListener('change', filterSpecies);
  sort.addEventListener('change', filterSpecies);
  filterSpecies();
})();
