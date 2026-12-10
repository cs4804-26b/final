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
		const figure = document.createElement('figure');
		figure.className = 'species-photo';
		const placeholder = document.createElement('span');
		placeholder.className = 'species-image-placeholder';
		placeholder.setAttribute('aria-hidden', 'true');
		const caption = document.createElement('figcaption');
		caption.textContent = 'No image available';
		figure.append(placeholder, caption);
		return figure;
	}

	function speciesImage(name, profile = false) {
		const asset = window.SPECIES_IMAGES?.[name];
		if (!asset) return imagePlaceholder();
		const figure = document.createElement('figure');
		figure.className = 'species-photo';
		const image = document.createElement('img');
		image.src = asset.src;
		image.alt = profile ? name : '';
		image.loading = profile ? 'eager' : 'lazy';
		image.decoding = 'async';
		image.onerror = () => figure.replaceWith(imagePlaceholder());
		const caption = document.createElement('figcaption');
		caption.textContent = [asset.credit, asset.license].filter(Boolean).join(' · ');
		caption.title = caption.textContent;
		if (profile) {
			caption.replaceChildren();
			if (asset.credit) {
				const credit = document.createElement('span');
				credit.className = 'species-photo-credit';
				credit.textContent = asset.credit;
				caption.append(credit, ' · ');
			}
			if (asset.licenseUrl) {
				const license = document.createElement('a');
				license.href = asset.licenseUrl;
				license.textContent = asset.license;
				caption.append(license, ' · ');
			} else {
				caption.append(asset.license, ' · ');
			}
			const source = document.createElement('a');
			source.href = asset.source;
			source.textContent = 'Wikimedia Commons';
			caption.append(source);
		}
		figure.append(image, caption);
		return figure;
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

	function profileChart(parent, title, bars, footnote) {
		const section = document.createElement('section');
		section.className = 'panel profile-chart';
		const heading = document.createElement('h2');
		heading.textContent = title;
		section.append(heading);
		for (const {label, value, total, color, display} of bars) {
			const row = document.createElement('div');
			row.className = 'profile-chart-row';
			const name = document.createElement('span');
			name.textContent = label;
			const number = document.createElement('strong');
			number.textContent = display ?? (total ? `${(100 * value / total).toFixed(1)}% (${fmt(value)})` : 'Unavailable');
			const track = document.createElement('div');
			track.className = 'profile-chart-track';
			track.setAttribute('aria-hidden', 'true');
			const fill = document.createElement('span');
			fill.style.width = (total ? 100 * value / total : 0) + '%';
			fill.style.background = color;
			track.append(fill);
			row.append(name, number, track);
			section.append(row);
		}
		const note = document.createElement('p');
		note.className = 'muted small';
		note.textContent = footnote;
		section.append(note);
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
		header.append(heading);
		if (common.length) {
			const caption = document.createElement('p');
			caption.textContent = common.join(', ');
			caption.className = 'species-common-name';
			caption.title = caption.textContent;
			header.append(caption);
		}
		panel.append(header);
		const columns = document.createElement('div');
		columns.className = 'profile-columns';
		const charts = document.createElement('div');
		const details = document.createElement('div');
		charts.append(speciesImage(name, true));
		columns.append(charts, details);
		panel.append(columns);
		const sellerTotal = data.speciesSellers?.total;
		const sellers = data.speciesSellers?.bySpecies[name] ?? 0;
		profileChart(charts, 'Observed sellers', [{
			label: 'Distinct sellers for this species', value: sellers, total: sellerTotal, color: 'var(--yes)',
			display: sellerTotal ? `${fmt(sellers)} of ${fmt(sellerTotal)}` : 'Unavailable'
		}], 'Compared with all distinct sellers in the dataset. Records without a seller URL are excluded.');
		const voteGroups = [
			['Yes', 'var(--yes)'], ['Maybe', 'var(--maybe)'], ['No', 'var(--no)']
		];
		const voteBars = voteGroups.map(([label, color]) => ({label, color, value: count(rows, 'vote', label), total: rows.length}));
		const unclassified = rows.length - voteBars.reduce((sum, bar) => sum + bar.value, 0);
		if (unclassified) voteBars.push({label: 'Unclassified', color: 'var(--muted)', value: unclassified, total: rows.length});
		profileChart(charts, 'Reviewers Majority Vote', voteBars,
			'Each bar shows the share of this species’ listing records with a final vote of Yes, Maybe, or No. Reviewers judged whether each listing contains a species listed on the CITES appendix.');
		const names = key => unique(rows, key).join(', ') || 'Unavailable';
		const summary = (key, values) => values.map(value => [value, count(rows, key, value)])
			.filter(([, total]) => total > 0).map(([value, total]) => `${key === 'ref' ? refLabel(value) : value} (${fmt(total)})`).join(', ') || 'Unavailable';
		speciesSection(details, 'Overview', [
			['Common names', common.join(', ') || 'Unavailable'],
			['Names in records', names('scientificName')],
			['Class', names('class')], ['Order', names('order')], ['Family', names('family')]
		]);
		const prices = rows.map(row => row.price).filter(Number.isFinite);
		const priceRange = prices.length ? [Math.min(...prices), Math.max(...prices)] : [];
		const priceLabel = priceRange.map(price => 'Rp ' + fmt(price));
		speciesSection(details, 'Listing details', [
			['Listing records', fmt(rows.length)],
			...liveStatuses.map(([value, label]) => [label, fmt(count(rows, 'live', value))]),
			['Recorded prices', [...new Set(priceLabel)].join('–') || 'Unavailable'],
			['Product types', names('productType')]
		]);
		const referenceEntries = entry.scientific
			.map(scientific => scientific.toLowerCase())
			.filter((key, index, keys) => keys.indexOf(key) === index)
			.flatMap(key => data.speciesReference?.[key] || []);
		speciesSection(details, 'CITES reference', [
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
		details.append(note);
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
		const index = species.findIndex(item => item.name === params.get('name'));
		const entry = species[index];
		if (entry) {
			document.title = entry.name + ' | Wildlife on Tokopedia';
			const navigation = $('species-neighbors');
			navigation.hidden = false;
			for (const [direction, neighbor] of [['Previous', species[index - 1]], ['Next', species[index + 1]]]) {
				const item = document.createElement(neighbor ? 'a' : 'span');
				const label = document.createElement('small');
				label.textContent = direction === 'Previous' ? '← Previous species' : 'Next species →';
				item.append(label);
				if (neighbor) {
					const linkParams = new URLSearchParams(catalogParams);
					linkParams.set('name', neighbor.name);
					item.href = 'species.html?' + linkParams;
					item.rel = direction === 'Previous' ? 'prev' : 'next';
					const name = document.createElement('i');
					name.textContent = neighbor.name;
					item.append(name);
				} else {
					item.className = 'species-neighbor-disabled';
					item.setAttribute('role', 'link');
					item.setAttribute('aria-disabled', 'true');
					item.append(direction === 'Previous' ? 'First species' : 'Last species');
				}
				navigation.append(item);
			}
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
	const randomButton = $('random-species');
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
		randomButton.disabled = results.length === 0;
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
			name.title = entry.name;
			caption.append(name);
			const common = document.createElement('span');
			common.textContent = entry.common.join(', ');
			common.className = 'species-common-name';
			if (common.textContent) common.title = common.textContent;
			caption.append(common);
			const recordCount = document.createElement('span');
			recordCount.textContent = `${fmt(entry.rows.length)} listing ${entry.rows.length === 1 ? 'record' : 'records'}`;
			caption.append(recordCount);
			card.append(speciesImage(entry.name), caption);
			item.append(card);
			return item;
		});
		list.replaceChildren(...items);
	}
	search.addEventListener('input', filterSpecies);
	type.addEventListener('change', filterSpecies);
	sort.addEventListener('change', filterSpecies);
	randomButton.addEventListener('click', () => {
		const cards = list.querySelectorAll('.species-card');
		cards[Math.floor(Math.random() * cards.length)]?.click();
	});
	filterSpecies();
})();
