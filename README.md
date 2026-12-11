# U.S. Vaping Trends by State

Emilio Burgos, Randy Gomez, Christopher McGowen

CS4804 - Data Visualization

## Links

- [Website](https://emilioburgos947.github.io/final/)
- [Screencast](https://www.youtube.com/watch?v=PCXBIZMjoDY)
- [Process Book](Data%20Visualization%20Final_%20Proccess%20Book.pdf)

## Overview

Our project was originally focused on how e-cigarette flavor sales differed from state to state. Due to the limited amount of sales data available, we expanded the project to also look at overall vaping prevalence, differences between age groups, and how vaping compares to cigarette use.

## Using the Website

The website can be accessed through the link above or by opening `index.html` in a browser. Nothing needs to be installed.

There are five options in the Map view dropdown:

- Adult vaping prevalence: Displays adult vaping prevalence by state for 2024, 2025, or the latest available year.
- Nicotine vaping by age: Allows users to compare vaping prevalence across different age groups and survey periods.
- Smoking vs. vaping: Compares cigarette use and nicotine vaping through the map, bar charts, and scatterplot.
- Adult vaping prevalence change: Shows how reported prevalence changed between 2024 and 2025.
- Flavor sales: Displays retail sales by flavor, with options to change the time period and switch between sales share and number of units sold.

Clicking on a state updates the bar chart with information for that state. Depending on the view, clicking on a bar will also update what is being displayed on the map. In the smoking vs. vaping view, states can also be selected through the scatterplot.

The selected state stays the same when switching between views. The reset button returns the website to its default view.

## Files

### Code

- `index.html`: Main website.
- `style.css`: Styling and layout of the website and visualizations.
- `script.js`: Handles the visualizations, filters, and interactions.
- `data.js`: Contains the data used to populate the visualizations.

The website was made using HTML, CSS, SVG, and JavaScript.

### Data

- `data.csv`: E-cigarette flavor sales data for 17 states.
- `vaping_prevalence_2024.csv`: Adult vaping prevalence in 2024.
- `vaping_prevalence_2025.csv`: Adult vaping prevalence in 2025.
- `vaping_by_age.csv`: Nicotine vaping prevalence by age group for 2022–2023 and 2023–2024.
- `smoking_by_age.csv`: Cigarette use prevalence for the same age groups and time periods.

The data is also stored in `data.js` so that the website can run without having to retrieve data from an external source.
All data is downloadable from the website.

## Data Limitations

One of the main issues we ran into was the lack of publicly available flavor sales data. The 2026 CDC Foundation report only covers 17 states and does not account for online sales or specialty vape shops.

California, Mississippi, and Nevada are missing data for adult vaping prevalence in 2025, while Tennessee is missing data for 2024. We added a latest-available option that uses data from both years to cover all 50 states. States using 2024 data in this view are marked with an asterisk.

We kept sales and prevalence separate since the number of products sold does not necessarily reflect how many people vape. Missing data is displayed in gray rather than being treated as zero.

The two NSDUH survey periods overlap in 2023, and differences between estimates are not necessarily statistically significant. The 2025 prevalence and 2026 sales figures have not been independently checked against every value in the original sources.

## References

- [America's Health Rankings - E-Cigarette Use](https://www.americashealthrankings.org/explore/measures/eciguse)
- [America's Health Rankings - 2024 State Data](https://www.americashealthrankings.org/explore/measures/eciguse/CA)
- [CDC Foundation - Tobacco Monitoring](https://tobaccomonitoring.org/)
- [SAMHSA NSDUH State Estimates - Tables 17 and 18](https://www.samhsa.gov/data/sites/default/files/reports/rpt56962/2024-nsduh-sae-change-meth-tabs/2024-nsduh-sae-change-tables.htm)
