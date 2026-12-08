# Project Datasets

The datasets that were used in this project provide historical COVID-19 information such as cases, deaths, population, geographic boundaries, vaccine covereage, and state level health and behavior

All processed datasets keep only the 50 U.S. states and Washington, D.C.

States are stored as FIP codes to keep datasets consistent

## Original Dataset
The original datasets are stored in `rawData/`


| Dataset | File | Source |
|---|---|---|
| Historical COVID-19 cases and deaths | `us-states.csv` | [The New York Times](https://github.com/nytimes/covid-19-data) |
| Population | `NST-EST2025-ALLDATA.csv` | [U.S. Census Bureau](https://www.census.gov/data/datasets/time-series/demo/popest/2020s-state-total.html) |
| Geographic boundaries | `states-10m.json` | [U.S. Atlas (TopoJSON)](https://github.com/topojson/us-atlas) |
| COVID-19 vaccinations | `vaccinations.csv` | [CDC Vaccination Data](https://data.cdc.gov/d/unsk-b7fc) |
| State health characteristics | `brfss.csv` | [CDC BRFSS Prevalence Data](https://data.cdc.gov/d/dttw-5yxu) |
| State behavioral characteristics | `health-behavior.csv` | [COVID States Project](https://github.com/kateto/covidstates) |

**NOTE:**  The geographic boundaries was used to create the actual Map model

## Processed Datasets
All processed datasets are stored in `processed/` and are available in both CSV and JSON formats.

| Dataset | Description |
|---|---|
| `cases` | Historical cumulative and daily cases/deaths, seven-day rolling averages, and population-normalized measurements. |
| `population` | State population estimates using the April 1, 2020 estimates base. |
| `vaccinations` | Daily records of cumulative vaccination counts and coverage. |
| `health` | State-level health characteristics obtained from the 2020 BRFSS survey. |
| `behavior` | State-level behavioral characteristics averaged across 17 pandemic survey waves. |
| `state_factors` | Derived transmission and severity scores calculated using health and behavioral data. |

## Additional Notes
- **Transmission and severity scores** are derived heuristic indices, not actual probabilities of infection or severe illness
- **Interstate connectivity** is calculated separately by the simulation using geographic distances and population data