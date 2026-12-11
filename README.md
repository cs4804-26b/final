# Wildlife on Tokopedia

## Main Dashboard

The main dashboard uses 2200 listing records collected and reviewed by our MQP group, along with CITES reference data, to explore the challenges of identifying protected wildlife on e-commerce platforms such as Tokopedia.

The dashboard follows a story, beginning with human classifications and reviewer agreement, and then exploring conservation significance and listing features with the goal of extracting information that can later inform our machine learning model creation.

### Main Visualizations

- The introductory/background section mainly takes data from external sources (see Data and External Sources). The Bar Chart on online wildlife ads were reconstructed from a study, exporter rankings were made using data from a study, highlighting Indonesia as the website's focus.
- Unit chart: Each square represents a listing record. Click the reveal button to separate records into their Yes, No, and Maybe classifications. Individual classifications can also be highlighted.
- Reviewer Agreement Heatmap: Select different pairs of reviewers to compare their confidence scores. Click a cell to view additional information about the records represented.
- Majority Vote vs. Average Score: Explore how different methods of combining reviewer scores affects the final classification
- Live Animal Distribution: Displays the proportion of records identified as offering live animals
- Sankey Diagram: Click a ribbon or node to filter the taxonomy explorer below and update the CITES filter in the feature explorer. Use the clear section button to reset the visualization.
- Taxonomic Explorer: Click a bar to explore the next level of the taxonomic hierarchy. Click a previous group in the pathway navigation to return directly to that level.
- Feature Explorer: Select different listing attributes to compare their distributions across classifications. Users can switch between counts and percentages and filter by CITES match status. Numerical attributes use histograms and categorical attributes use bar charts

Hovering over chart elements provides additional information through tooltips. Navigation links and short transitions throughout the dashboard guide the user through the story.

## Species Explorer

The species explorer tab features 271 distinct species that we've identified throughout the data collection period, with images pulled from Wikipedia Commons (if available). Each species is displayed as a "card", and users can click on each card to view details of that species.

Users can search species by scientific or common name, filter them by type (avian, reptile, mammal, aquatic), and sort them by name or number of listings. There is also a button that takes users to a random species within the 271 species pool.

Viewing a specific species will feature that species' overview, its listing details, CITES reference, charts on seller data and reviewers' vote.

## Seller Analysis

The Seller Data page adds geographic and seller-account context to the 2,200 collected listing records. The records are linked to 817 observed sellers and include 2,020 distinct listing URLs.

### Main Visualizations

- Seller Location Map: Districts are shaded by the number of collected listing records linked to a matched seller location. Zoom and pan controls allow closer inspection, and hovering over a district shows its Yes, Maybe, and No record counts. Locations that could not be matched are not shown.
- Price and Reported Sales: A scatterplot compares listing price and seller-reported sales for records with both values, using logarithmic axes to show their wide ranges. Additional views compare reported sales across price bands and listing-price distributions across review labels. These comparisons describe patterns in the sample; they do not show that price causes sales or determines a review label.
- Seller Profile Dot Plot: Users can compare the shares of Yes, Maybe, and No records across seller-data groups. The group size is shown as n.
- Seller Attributes Heatmap: Compares review-label shares across seller-rating, shop-review-count, and reported-sales groups. Color indicates the share in each label category, and n shows the number of associated listing records.

Animal-group, live-status, and CITES-match filters apply across the Seller Data visualizations. Tooltips provide additional chart details.

The map and seller charts describe collected listing records, not necessarily unique listings or sellers. Seller activity counts only the records collected for this project, not a seller’s complete Tokopedia history. The sample is not representative of all Tokopedia listings, and associations in the charts do not establish causation, seller intent, or illegality.

## Project Links

- **Project Website:** <https://vhmnguyen.github.io/final/index.html#online-trade>
- **Screencast:** <https://youtu.be/_O5l_MREIKM?si=ZqgHeVz6u57IK6ny>
- **GitHub Repository:** <https://github.com/vhmnguyen/final>

## Code

- `index.html` – Main dashboard structure, narrative, and visualization layout.
- `script.js` – Main dashboard visualizations, animations, filtering, tooltips, and interactive features.
- `species.html` – Structure and layout of the Species Explorer page.
- `species.js` – Species searching, filtering, sorting, individual species profiles, and species-level visualizations.
- `analysis.html` – Structure and layout of the Seller Data page.
- `analysis.js` – Seller location map, price comparisons, seller activity visualizations, heatmaps, and interactive filters.
- `style.css` – Shared website styling, colors, typography, layouts, and transitions.
- `scripts/prepare_data.py` – Data cleaning, preprocessing, feature extraction, and CITES reference matching.

## Libraries

- [D3.js v3.5.6](https://github.com/d3/d3/tree/v3.5.6) – Used to create interactive charts, geographic visualizations, scales, animations, and event handlers. The library is included in the `vendor/` folder.
- [Python Standard Library](https://docs.python.org/3/library/) – Used for data preprocessing, including reading CSV files, generating JSON files, processing scientific names, and calculating summary statistics.

The website was developed using HTML, CSS, Javascript, and Python. AI tools were used to assist with code generation. All design decisions and visualization decisions were made by one or more member of our group without the use of AI.

## Data and External Resources

- `data/listings.json` – Processed listing, seller, and CITES reference data.
- `data/listings.js` – JavaScript version of the processed dataset used by the website.
- `data/species-images.js` – Species image paths, sources, credits, and licensing information.
- `data/indonesia_districts.geojson` – Geographic boundary data used in the Seller Data map.
- Indonesia district boundaries: Dimas Maulana Ichsan’s Indonesia Administrative Boundaries dataset, derived from Badan Informasi Geospasial’s (BIG) BATAS_KABKOTA_AR_2026 dataset. https://github.com/dmxsan/indonesia-admin-boundaries
- `assets/` – Images and other visual resources used throughout the website.
- Species+ – Source of the CITES reference data used to determine scientific-name matches and taxonomic classifications.
- Wikimedia Commons – Source of animal photographs used in the Species Explorer. Individual image credits and licensing information are displayed on the website.
- CITES – Reference for the descriptions of the CITES appendices.
- Data for dashboard introductory/background section:
  - [Queen Mary University of London](https://www.qmul.ac.uk/news/latest-news/2026/science-and-engineering/se/global-wildlife-trade-involves-more-than-100000-species-new-study-reveals.html)
  - [Global Initiative](https://globalinitiative.net/wp-content/uploads/2026/04/Russell-J-Gray-Simone-Haysom-Wildlife-has-a-Facebook-problem-GI-TOC-April-2026.pdf)
  - [Mongobay](https://news.mongabay.com/2021/12/indonesia-ranks-high-on-legal-wildlife-trade-but-experts-warn-it-masks-illegal-trade/)
  - [Cambridge University Press](https://www.cambridge.org/core/journals/oryx/article/online-illegal-wildlife-trade-in-indonesia-strengthening-the-regulatory-framework-and-law-enforcement/213ED485CDB87B4DF9B0A9037A7666D6)

## Data Limitations

The listing data was collected and manually reviewed by our MQP team. Our species identifications and classifications have not been verified by wildlife field experts. CITES reference matches do not establish that a listing is illegal. Model development is still in progress; we have a blurb about our future plans on the website, but our model or any resulting statistics have not been included as of now.

## References

### Background and online wildlife trade

Queen Mary University of London. (2026). Global wildlife trade involves more than 100,000 species, new study reveals. [https://www.qmul.ac.uk/news/latest-news/2026/science-and-engineering/se/global-wildlife-trade-involves-more-than-100000-species-new-study-reveals.html](https://www.qmul.ac.uk/news/latest-news/2026/science-and-engineering/se/global-wildlife-trade-involves-more-than-100000-species-new-study-reveals.html?utm_source=chatgpt.com)

Gray, R. J., & Haysom, S. (2026, April). Wildlife has a Facebook problem. Global Initiative Against Transnational Organized Crime. <https://globalinitiative.net/wp-content/uploads/2026/04/Russell-J-Gray-Simone-Haysom-Wildlife-has-a-Facebook-problem-GI-TOC-April-2026.pdf>

Gokkon, B. (2021, December 3). Indonesia ranks high on legal wildlife trade, but experts warn it masks illegal trade. Mongabay. <https://news.mongabay.com/2021/12/indonesia-ranks-high-on-legal-wildlife-trade-but-experts-warn-it-masks-illegal-trade/>

Online illegal wildlife trade in Indonesia: Strengthening the regulatory framework and law enforcement. (2025). Oryx, 59(2), 210–220. [https://www.cambridge.org/core/journals/oryx/article/online-illegal-wildlife-trade-in-indonesia-strengthening-the-regulatory-framework-and-law-enforcement/213ED485CDB87B4DF9B0A9037A7666D6](https://www.cambridge.org/core/journals/oryx/article/online-illegal-wildlife-trade-in-indonesia-strengthening-the-regulatory-framework-and-law-enforcement/213ED485CDB87B4DF9B0A9037A7666D6?utm_source=chatgpt.com)

Bank Mandiri. (2025, November 12). Momentum positif transaksi e-commerce di Indonesia. <https://www.bankmandiri.co.id/documents/20143/0/20251112%2B-%2BMomentum%2BPositif%2BTransaksi%2BE-commerce%2Bdi%2BIndonesia.pdf/3a217c09-e42a-784d-fa68-66acf016caaa?t=1763452290065#page=1>

Mongabay and Bellingcat. (2026, March). Facebook shuts Indonesia groups after Mongabay and Bellingcat report illegal wildlife trade. <https://news.mongabay.com/2026/03/facebook-shuts-indonesia-groups-after-mongabay-and-bellingcat-report-illegal-wildlife-trade/amp/>

### Conservation and species data

Convention on International Trade in Endangered Species of Wild Fauna and Flora. The CITES Appendices. <https://cites.org/eng/app/appendices.php>

Species+. CITES-listed species database. Reference export accessed December 6, 2026. <https://www.speciesplus.net/>

Wikimedia Commons. Media repository. Individual image credits and licenses are displayed in the Species Explorer. <https://commons.wikimedia.org/>

### Map boundaries and visualization library

Ichsan, D. M. (2026). Indonesia Administrative Boundaries (BIG June 2026), version 2026.06. Simplified district GeoJSON dataset. [https://github.com/dmxsan/indonesia-admin-boundaries](https://github.com/dmxsan/indonesia-admin-boundaries?utm_source=chatgpt.com)

Badan Informasi Geospasial. (2026, June 12). BATAS_KABKOTA_AR_2026 (Edisi Tahun 2026 Semester 1). <https://tanahair.indonesia.go.id/>

D3.js. D3 documentation. Version 3.5.6 is included in the `vendor/` folder. <https://d3js.org/>

### Project data

Wildlife on Tokopedia project team. Tokopedia listing and seller exports, manually reviewed and processed for this project. Processed data files: `data/listings.json` and `data/listings.js`.
