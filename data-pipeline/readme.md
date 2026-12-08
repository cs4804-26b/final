# COVID-19 Data Pipeline
*NOTE - THIS WILL PROBABLY ALL BE MOVED TO THE PROCESS BOOK AFTERWARDS*

This data pipeline was developed in Rust to clean, standardize, and process the datasets used for our interactive data visual simulation model

The pipeline also calculates additional measurements and state specific factors before exporting results into processed datasets in CSV and JSON formats.

Rust was chosen for its speed, saftey, and as well as an oppurtunity to gain more experience with the language. Sorry you have to read my messy Rust code!

### Running the Pipeline
Running the pipeline requires Rust and Cargo to be installed.
From the root of the repository, run:
```bash
cd data-pipeline
cargo run
```
The processed datasets are exported to the **data/processed/** directory.

Rust and Cargo are only required to regenerate the processed datasets.
They are not required to use the already exported CSV and JSON files.

For team: So do not worry about having to read Rust or download rust, just use the already provided csv/json files


## Data Processing: Decisions and Methods

### Historical COVID-19 Data
- Group observations by FIPS code and sort them chronologically
- Remove U.S. territories and standardize regional timelines
- Calculate daily cases and deaths from cumulative observations
- Preserve and flag negative reporting corrections
- Calculate seven-day trailing averages
- Calculate cases and deaths per 100,000 residents using population data

Records preceding a state's first reported observation are initialized with zero reported cases and deaths and flagged as inferred records.


### Population Data
- Extract state-level population estimates using `ESTIMATESBASE2020`. In other words, the 2020 population was used as the base.
- Retain the 50 states and Washington, D.C. Removed Puerto Rico.
- Standardize and validate geographic identifiers.

Population values remain constant throughout the simulation timeline.


### Vaccination Data

- Standardize dates and convert state abbreviations into FIPS codes.
- Extract vaccination counts and coverage measurements.
- Standardize timelines and identify reporting corrections.
- Initialize dates preceding the selected vaccination rollout period with zero coverage.
- Convert vaccination percentages into decimals between 0 and 1.


### BRFSS Health Data

- Retain overall crude prevalence measurements from 2020.
- Extract nine relevant health and demographic indicators.
- Group measurements by state and convert percentages into fractions.
- Generate one static health profile per state.

When extracting the original dataset, we purposely excluded some data indicators due to their irrelevance to our calculations.

### Health Behavior Data

- Exclude national aggregates and survey waves outside the simulation timeline.
- Handle missing values represented by `NA`.
- Calculate the arithmetic mean of 15 behavioral indicators across 17 selected survey waves.
- Generate one static behavior profile per state.


## State Factor Calculations

State specific severity and transmission scores are calculated using the processed health and behavioral datasets.

Selected indicators are normalized across states using min-max normalization. Protective behavioral indicators are reversed so that higher scores consistently represent greater potential risk, for example mask usage.

State factors are derived heuristic indices, not actual probabilities of infection or severe illness.


### Severity Score

The severity score was calculated using the following factors:

| Factor | Weight |
|---|---:|
| Adults aged 65 and older | 50% |
| Obesity | 10% |
| Diabetes | 10% |
| COPD | 10% |
| Kidney disease | 10% |
| Heart disease | 10% |

The weights are experimental and up for change. They represent how much these factors are taken into account when representing the overall health of a country.

### Transmission Score

The transmission score was calculated using the following factors:

| Factor | Weight |
|---|---:|
| Non-household contact | 30% |
| Medium gatherings | 10% |
| Large gatherings | 10% |
| Lack of mask usage | 25% |
| Lack of crowd avoidance | 20% |
| Lack of frequent handwashing | 5% |

The weights are experimental and up for change. They represent how much these factors are taken into account when representing how high the transmission for each state will be.

#### Further information on scores
Both scores range from 0 to 100. The weights are experimental design decisions and can be modified in `src/state_factors.rs`. As mentioned, they are up for change at any moment.

These scores represent relative state characteristics rather than scientifically calibrated probabilities or epidemiological coefficients.

## Source Files

| File | Purpose |
|---|---|
| `main.rs` | Executes the data pipeline |
| `config.rs` | Defines dataset file paths |
| `types.rs` | Defines raw and processed data structures |
| `cases.rs` | Processes historical COVID-19 data |
| `population.rs` | Processes population data |
| `vaccinations.rs` | Processes vaccination data |
| `health.rs` | Processes BRFSS health data |
| `behavior.rs` | Processes health behavior data |
| `state_factors.rs` | Calculates severity and transmission scores |
| `geography_to_fips.rs` | Maps state abbreviations to FIPS codes |
| `model_data.rs` | Prepares model compatible datasets |
| `export.rs` | Exports datasets in CSV and JSON formats |


### Rust libraries used:

| Library | Documentation | Purpose |
|---|---|---|
| `csv` | [csv](https://github.com/BurntSushi/rust-csv) | Reading and writing CSV files |
| `serde` | [serde](https://serde.rs/) | Serialization and deserialization |
| `serde_json` | [serde_json](https://docs.rs/serde_json/) | Exporting JSON files |
| `chrono` | [chrono](https://docs.rs/chrono/) | Date parsing and manipulation |
| `anyhow` | [anyhow](https://docs.rs/anyhow/) | Error handling |

The Rust CSV repository was used as a starting reference for loading and deserializing CSV datasets.