# U.S. Vaping Trends by State

Open `index.html` in a browser. No server, installation, or external libraries are required. The default map displays adult prevalence. Switch Map view to Flavor sales to see the 2026 retail data. Click a state to update the chart; click a flavor bar in the sales view to change the map. The selected state stays selected when switching views.

## Data sources

- **Adult vaping prevalence, 2025:** America's Health Rankings analysis of CDC Behavioral Risk Factor Surveillance System, United Health Foundation, https://www.americashealthrankings.org/explore/measures/eciguse (accessed 2026). Uses the previously extracted CSV supplied in the conversation: 47 states and DC have numerical values; CA, MS and NV are missing. The U.S. estimate is 8.1%. Measures adults who report using e-cigarettes or other electronic vaping products daily or some days. Published five-bin ranges are retained.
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

The two views measure different things in different periods. Prevalence does not fill in missing flavor sales and should not be used to estimate them. Prevalence is not the share of e-cigarette sales. The sales view covers 17 states, with 85 latest and 69 earlier observations. Five named categories; unknown flavor is omitted because the summaries do not separately quantify it. Shares are not normalized. Approximately zero cooling values are flagged approximate; Rhode Island baseline menthol share calculated from rounded units (12.1/97.3). Baseline dates differ by state; earlier cooling values are unavailable at the baseline except CA. No monthly chart digitization or extrapolation. The map is a schematic tile map, not exact geographical boundaries. Missing values are not zeros.
