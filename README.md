# U.S. Vaping Trends by State

Open `index.html` in a browser. No server, installation, or external libraries are required. The default map displays the latest available adult prevalence (2024–2025). Switch Map view to Flavor sales to see the 2026 retail data. Click a state to update the chart; click a flavor bar in the sales view to change the map. The selected state stays selected when switching views.

## Data sources

- **Adult vaping prevalence, 2025:** America's Health Rankings analysis of CDC Behavioral Risk Factor Surveillance System, United Health Foundation, https://www.americashealthrankings.org/explore/measures/eciguse (accessed 2026). Uses the previously extracted CSV supplied in the conversation: 47 states and DC have numerical values; CA, MS and NV are missing. The U.S. estimate is 8.1%. Measures adults who report using e-cigarettes or other electronic vaping products daily or some days. The expanded view uses fixed bins across years.
- **Retail flavor sales, June 2026:** CDC Foundation, Monitoring E-Cigarette Sales: State Trends, Issue #34 (June 2026; produced October 2026), PDF pages 3, 6, 9, …, 51. Four-week standardized retail unit sales and published unit shares, excluding vape shops and online sellers. Standardized unit = five prefilled cartridges, one disposable, or one e-liquid bottle.

## Files

- index.html: page and filter layout.
- style.css: responsive state tile map and chart styling.
- script.js: linked map and chart logic; view switching and comparison to the national prevalence estimate.
- data.js: embedded sales and prevalence values used by the offline website.
- data.csv: original 2026 sales endpoints, unchanged.
- vaping_prevalence_2025.csv: state and DC prevalence dataset, unchanged.
- README.md: this documentation.

## Limitations

The three views measure different things in different periods. Prevalence does not fill in missing flavor sales and should not be used to estimate them. Prevalence is not the share of e-cigarette sales. The sales view covers 17 states, with 85 latest and 69 earlier observations. Five named categories; unknown flavor is omitted because the summaries do not separately quantify it. Shares are not normalized. Approximately zero cooling values are flagged approximate; Rhode Island baseline menthol share calculated from rounded units (12.1/97.3). Baseline dates differ by state; earlier cooling values are unavailable at the baseline except CA. No monthly chart digitization or extrapolation. The map is a schematic tile map, not exact geographical boundaries. Missing values are not zeros.

## Expanded version

- Adult prevalence now includes 2024 and 2025 plus a latest-available map. Asterisks indicate 2024 fallback values. California, Mississippi and Nevada use 2024 in the latest map; Tennessee has 2025 only. All 50 states and DC have a value in the latest-available view. The 2024 source is the all-state table at https://www.americashealthrankings.org/explore/measures/eciguse/CA. The 2025 values are inherited from the supplied files, not independently audited.
- Age-group view: 510 estimates for all 50 states and DC, plus 10 national estimates, extracted from SAMHSA NSDUH Table 18: https://www.samhsa.gov/data/sites/default/files/reports/rpt56962/2024-nsduh-sae-change-meth-tabs/2024-nsduh-sae-change-tables.htm. Includes age groups 12+, 12–17, 18–25, 26+, and 18+, for 2022–2023 and 2023–2024. The two periods overlap and the measures differ from BRFSS. No inference of significance from the point estimates.
- New files: `vaping_prevalence_2024.csv`, `vaping_by_age.csv`. The corresponding values are embedded in `data.js` for offline access. The original sales data and 2025 prevalence data are retained.
- Fixed map color bins support comparison within a view. The sales view is unchanged; the age and adult-prevalence charts use fixed scales.

## Final project additions

- `smoking_by_age.csv`: 520 published past-month cigarette-use estimates (510 state/DC and 10 national), transcribed from SAMHSA NSDUH Table 17. The same survey periods and age categories as the existing nicotine-vaping estimates permit matched descriptive comparisons. Values are embedded in `data.js`.
- Smoking vs. vaping: select age, period and map measure (vaping, cigarette use, or percentage-point difference). The scatterplot and tile map share the same selected state; clicking a bar changes the age group. The equal-prevalence diagonal is a reference, not a fitted trend.
- Adult prevalence change: compare 2025 minus 2024 using a diverging color scale centered at zero. States lacking either year remain missing.
- The website includes a short results narrative and direct links to all five CSV datasets. No libraries are required; the charts use HTML, CSS, SVG and vanilla JavaScript.

### Before submitting

- Add the public GitHub Pages URL and two-minute screencast URL to this README.
- Add your actual process book PDF and link it from index.html; embed the published narrated screencast in index.html. Do not claim these deliverables are finished until the team has created them.
- Document actual design decisions and screenshots, including the original 14-state sales map, expanded prevalence coverage, and linked comparison views. Include evaluation and limitations.
- Publish the fork using GitHub Pages, submit a pull request to the original repository, and post the site/video links in the class team sheet by December 11, 2026, 2:00 p.m.

## References

- [SAMHSA NSDUH state estimates, Tables 17 and 18](https://www.samhsa.gov/data/sites/default/files/reports/rpt56962/2024-nsduh-sae-change-meth-tabs/2024-nsduh-sae-change-tables.htm)
- [America's Health Rankings, e-cigarette use](https://www.americashealthrankings.org/explore/measures/eciguse)
- [America's Health Rankings, 2024 state table](https://www.americashealthrankings.org/explore/measures/eciguse/CA)
- [CDC Foundation Tobacco Monitoring](https://tobaccomonitoring.org/)

The inherited 2025 prevalence and 2026 retail figures have not been independently audited against the original publications. Survey estimates are descriptive, not individual-level evidence or proof of causation. The two NSDUH periods overlap, and these data reflect the published state tables rather than any future revisions.
