# COVID-19 Data Pipeline
*NOTE - THIS WILL PROBABLY ALL BE MOVED TO THE PROCESS BOOK AFTERWARDS*

This data pipeline was developed in Rust to process historical
COVID-19 data and U.S. population data for our interactive data visual simulation model

The pipeline takes raw datasets, cleans and standardizes their
contents, calculates additional measurements, normalizes
historical cases and deaths based on population, and exports the
processed data in CSV and JSON formats.

Rust was chosen for its speed and saftey as well as just an oppurtunity to practice/gain more experience with the language. Sorry you have to read my messy Rust code!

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

### Data Processing
The following steps were performed

#### COVID-19 Data
1. Load and deserialize the original CSV dataset
2. Group observations by their FIPS code
3. Sort each regions observations by chronological order
4. Remove the 5 U.S. territories included in the dataset
5. Standardize all regional timelines to begin on 2020-01-21
6. Calculate daily changes in cumulative cases and deaths (Done by subtractice)
7. Identify and flag negative reporting corrections
8. Calculate seven-day averages for cases and deaths

#### Population Data

1. Load and deserialize the original U.S. Census CSV dataset
2. Extract the relevant population and geographic fields
3. Filter the dataset to retain state-level records
4. Remove Puerto Rico to match the COVID dataset
5. Validate population values and geographic identifiers
6. Sort the population records by their FIPS codes

#### Data Integration and Export

1. Match historical COVID-19 records with population records using their FIPS codes
2. Calculate cumulative, daily, and seven-day average cases and deaths per 100,000 residents
3. Export both datasets in CSV and JSON formats

### Data Processing Decisions

- **Daily cases and deaths calculations:** Calculated by subtracting the previous day's cumulative count from the current day's cumulative count.

- **FIPS codes:** Geographic identifiers are stored as strings to preserve leading zeros.

- **Reporting corrections:** Negative daily changes are preserved and flagged rather than removed or replaced with zero/interpreted.

- **Rolling averages:** Seven-day trailing averages were calculated to reduce daily reporting fluctuations. Averages include inferred records and reporting corrections.

Note: The first six days of each region's timeline do not have sufficient observations to calculate an average.

- **Inferred records:** Records preceding a region's first reported observation are initialized with zero reported cases/deaths. These records are flagged as inferred and do not necessarily indicate an absence of infections!

- **Missing dates:** Unexpected gaps within a region's historical timeline are rejected/skipped during processing

- **Population baseline:** Population values are taken from the April 1, 2020 population estimates base (ESTIMATESBASE2020) provided by the U.S. Census Bureau in its 2025 dataset.

- **Fixed population:** Population values remain constant throughout the historical timeline. Population changes resulting from births, deaths, and migration are not accounted for.

- **Population normalization:** Cases/deaths per 100,000 residents are calculated by dividing the corresponding measurement by the state's population and multiplying by 100,000.
  
### Rust libraries used:

| Library | Purpose |
|---|---|
| `csv` | Reading and writing CSV files |
| `serde` | Serialization and deserialization |
| `serde_json` | Exporting JSON files |
| `chrono` | Date parsing and manipulation |
| `anyhow` | Debugging and Error handling |


### Sources used:
'Starter' code/main source used for how to read csv in rust - https://github.com/BurntSushi/rust-csv

https://serde.rs
https://docs.rs/chrono/latest/chrono/
https://docs.rs/anyhow/latest/anyhow/

# Inspection results (From prior testing)
C:\Users\jim\zHomeworkClass\CS4804\Final\final-Creative-Team-Name\data-pipeline>cargo run
warning: unused dependency `serde_json`
  --> Cargo.toml:11:1
   |
11 | serde_json = "1.0.154"
   | ^^^^^^^^^^^^^^^^^^^^^^
   |
   = note: `cargo::unused_dependencies` is set to `warn` by default
help: consider removing the dependency on `serde_json`
warning: `data-pipeline` (manifest) generated 1 warning
    Finished `dev` profile [unoptimized + debuginfo] target(s) in 0.11s
     Running `target\debug\data-pipeline.exe`
Start

Loading dataset from:
C:\Users\jim\zHomeworkClass\CS4804\Final\final-Creative-Team-Name\data-pipeline\../data/rawData/us-states.csv

Successfully loaded dataset!
Total records: 61942

First five records:
RawCaseRecord { date: "2020-01-21", state: "Washington", fips: "53", cases: 1, deaths: 0 }
RawCaseRecord { date: "2020-01-22", state: "Washington", fips: "53", cases: 1, deaths: 0 }
RawCaseRecord { date: "2020-01-23", state: "Washington", fips: "53", cases: 1, deaths: 0 }
RawCaseRecord { date: "2020-01-24", state: "Illinois", fips: "17", cases: 1, deaths: 0 }
RawCaseRecord { date: "2020-01-24", state: "Washington", fips: "53", cases: 1, deaths: 0 }

========== DATASET INSPECTION ==========

Total records: 61942
Unique regions: 56
Earliest date: Some(2020-01-21)
Latest date: Some(2023-03-23)

Data quality:
Duplicate records: 0
Invalid dates: 0
Malformed FIPS codes: 0

Records per region:
Alabama                   1106
Alaska                    1107
American Samoa            548
Arizona                   1153
Arkansas                  1108
California                1154
Colorado                  1114
Connecticut               1111
Delaware                  1108
District of Columbia      1112
Florida                   1118
Georgia                   1117
Guam                      1104
Hawaii                    1113
Idaho                     1106
Illinois                  1155
Indiana                   1113
Iowa                      1111
Kansas                    1112
Kentucky                  1113
Louisiana                 1110
Maine                     1107
Maryland                  1114
Massachusetts             1147
Michigan                  1109
Minnesota                 1113
Mississippi               1108
Missouri                  1112
Montana                   1106
Nebraska                  1131
Nevada                    1114
New Hampshire             1117
New Jersey                1115
New Mexico                1108
New York                  1118
North Carolina            1116
North Dakota              1108
Northern Mariana Islands  1091
Ohio                      1110
Oklahoma                  1113
Oregon                    1120
Pennsylvania              1113
Puerto Rico               1106
Rhode Island              1118
South Carolina            1113
South Dakota              1109
Tennessee                 1114
Texas                     1136
Utah                      1123
Vermont                   1112
Virgin Islands            1105
Virginia                  1112
Washington                1158
West Virginia             1102
Wisconsin                 1143
Wyoming                   1108
Inspect worked hopefully

Successfully grouped 56 regions.

=== TIMELINE INSPECTION ===

Alabama (FIPS: 01)
  Date range: 2020-03-13 to 2023-03-23
  Observations: 1106
  Missing days: 0
  Case count decreases: 0
  Death count decreases: 8

Alaska (FIPS: 02)
  Date range: 2020-03-12 to 2023-03-23
  Observations: 1107
  Missing days: 0
  Case count decreases: 1
  Death count decreases: 3

Arizona (FIPS: 04)
  Date range: 2020-01-26 to 2023-03-23
  Observations: 1153
  Missing days: 0
  Case count decreases: 1
  Death count decreases: 20

Arkansas (FIPS: 05)
  Date range: 2020-03-11 to 2023-03-23
  Observations: 1108
  Missing days: 0
  Case count decreases: 1
  Death count decreases: 4

California (FIPS: 06)
  Date range: 2020-01-25 to 2023-03-23
  Observations: 1154
  Missing days: 0
  Case count decreases: 1
  Death count decreases: 11

Colorado (FIPS: 08)
  Date range: 2020-03-05 to 2023-03-23
  Observations: 1114
  Missing days: 0
  Case count decreases: 6
  Death count decreases: 20

Connecticut (FIPS: 09)
  Date range: 2020-03-08 to 2023-03-23
  Observations: 1111
  Missing days: 0
  Case count decreases: 2
  Death count decreases: 30

Delaware (FIPS: 10)
  Date range: 2020-03-11 to 2023-03-23
  Observations: 1108
  Missing days: 0
  Case count decreases: 5
  Death count decreases: 1

District of Columbia (FIPS: 11)
  Date range: 2020-03-07 to 2023-03-23
  Observations: 1112
  Missing days: 0
  Case count decreases: 1
  Death count decreases: 2

Florida (FIPS: 12)
  Date range: 2020-03-01 to 2023-03-23
  Observations: 1118
  Missing days: 0
  Case count decreases: 1
  Death count decreases: 2

Georgia (FIPS: 13)
  Date range: 2020-03-02 to 2023-03-23
  Observations: 1117
  Missing days: 0
  Case count decreases: 7
  Death count decreases: 2

Hawaii (FIPS: 15)
  Date range: 2020-03-06 to 2023-03-23
  Observations: 1113
  Missing days: 0
  Case count decreases: 1
  Death count decreases: 1

Idaho (FIPS: 16)
  Date range: 2020-03-13 to 2023-03-23
  Observations: 1106
  Missing days: 0
  Case count decreases: 1
  Death count decreases: 11

Illinois (FIPS: 17)
  Date range: 2020-01-24 to 2023-03-23
  Observations: 1155
  Missing days: 0
  Case count decreases: 0
  Death count decreases: 1

Indiana (FIPS: 18)
  Date range: 2020-03-06 to 2023-03-23
  Observations: 1113
  Missing days: 0
  Case count decreases: 2
  Death count decreases: 1

Iowa (FIPS: 19)
  Date range: 2020-03-08 to 2023-03-23
  Observations: 1111
  Missing days: 0
  Case count decreases: 0
  Death count decreases: 5

Kansas (FIPS: 20)
  Date range: 2020-03-07 to 2023-03-23
  Observations: 1112
  Missing days: 0
  Case count decreases: 7
  Death count decreases: 30

Kentucky (FIPS: 21)
  Date range: 2020-03-06 to 2023-03-23
  Observations: 1113
  Missing days: 0
  Case count decreases: 2
  Death count decreases: 1

Louisiana (FIPS: 22)
  Date range: 2020-03-09 to 2023-03-23
  Observations: 1110
  Missing days: 0
  Case count decreases: 1
  Death count decreases: 1

Maine (FIPS: 23)
  Date range: 2020-03-12 to 2023-03-23
  Observations: 1107
  Missing days: 0
  Case count decreases: 7
  Death count decreases: 4

Maryland (FIPS: 24)
  Date range: 2020-03-05 to 2023-03-23
  Observations: 1114
  Missing days: 0
  Case count decreases: 1
  Death count decreases: 5

Massachusetts (FIPS: 25)
  Date range: 2020-02-01 to 2023-03-23
  Observations: 1147
  Missing days: 0
  Case count decreases: 1
  Death count decreases: 3

Michigan (FIPS: 26)
  Date range: 2020-03-10 to 2023-03-23
  Observations: 1109
  Missing days: 0
  Case count decreases: 0
  Death count decreases: 4

Minnesota (FIPS: 27)
  Date range: 2020-03-06 to 2023-03-23
  Observations: 1113
  Missing days: 0
  Case count decreases: 0
  Death count decreases: 0

Mississippi (FIPS: 28)
  Date range: 2020-03-11 to 2023-03-23
  Observations: 1108
  Missing days: 0
  Case count decreases: 0
  Death count decreases: 1

Missouri (FIPS: 29)
  Date range: 2020-03-07 to 2023-03-23
  Observations: 1112
  Missing days: 0
  Case count decreases: 14
  Death count decreases: 10

Montana (FIPS: 30)
  Date range: 2020-03-13 to 2023-03-23
  Observations: 1106
  Missing days: 0
  Case count decreases: 1
  Death count decreases: 4

Nebraska (FIPS: 31)
  Date range: 2020-02-17 to 2023-03-23
  Observations: 1131
  Missing days: 0
  Case count decreases: 10
  Death count decreases: 22

Nevada (FIPS: 32)
  Date range: 2020-03-05 to 2023-03-23
  Observations: 1114
  Missing days: 0
  Case count decreases: 1
  Death count decreases: 4

New Hampshire (FIPS: 33)
  Date range: 2020-03-02 to 2023-03-23
  Observations: 1117
  Missing days: 0
  Case count decreases: 0
  Death count decreases: 0

New Jersey (FIPS: 34)
  Date range: 2020-03-04 to 2023-03-23
  Observations: 1115
  Missing days: 0
  Case count decreases: 2
  Death count decreases: 8

New Mexico (FIPS: 35)
  Date range: 2020-03-11 to 2023-03-23
  Observations: 1108
  Missing days: 0
  Case count decreases: 0
  Death count decreases: 2

New York (FIPS: 36)
  Date range: 2020-03-01 to 2023-03-23
  Observations: 1118
  Missing days: 0
  Case count decreases: 0
  Death count decreases: 11

North Carolina (FIPS: 37)
  Date range: 2020-03-03 to 2023-03-23
  Observations: 1116
  Missing days: 0
  Case count decreases: 1
  Death count decreases: 2

North Dakota (FIPS: 38)
  Date range: 2020-03-11 to 2023-03-23
  Observations: 1108
  Missing days: 0
  Case count decreases: 2
  Death count decreases: 4

Ohio (FIPS: 39)
  Date range: 2020-03-09 to 2023-03-23
  Observations: 1110
  Missing days: 0
  Case count decreases: 0
  Death count decreases: 1

Oklahoma (FIPS: 40)
  Date range: 2020-03-06 to 2023-03-23
  Observations: 1113
  Missing days: 0
  Case count decreases: 0
  Death count decreases: 3

Oregon (FIPS: 41)
  Date range: 2020-02-28 to 2023-03-23
  Observations: 1120
  Missing days: 0
  Case count decreases: 1
  Death count decreases: 2

Pennsylvania (FIPS: 42)
  Date range: 2020-03-06 to 2023-03-23
  Observations: 1113
  Missing days: 0
  Case count decreases: 1
  Death count decreases: 4

Rhode Island (FIPS: 44)
  Date range: 2020-03-01 to 2023-03-23
  Observations: 1118
  Missing days: 0
  Case count decreases: 3
  Death count decreases: 2

South Carolina (FIPS: 45)
  Date range: 2020-03-06 to 2023-03-23
  Observations: 1113
  Missing days: 0
  Case count decreases: 0
  Death count decreases: 4

South Dakota (FIPS: 46)
  Date range: 2020-03-10 to 2023-03-23
  Observations: 1109
  Missing days: 0
  Case count decreases: 0
  Death count decreases: 1

Tennessee (FIPS: 47)
  Date range: 2020-03-05 to 2023-03-23
  Observations: 1114
  Missing days: 0
  Case count decreases: 2
  Death count decreases: 6

Texas (FIPS: 48)
  Date range: 2020-02-12 to 2023-03-23
  Observations: 1136
  Missing days: 0
  Case count decreases: 2
  Death count decreases: 1

Utah (FIPS: 49)
  Date range: 2020-02-25 to 2023-03-23
  Observations: 1123
  Missing days: 0
  Case count decreases: 2
  Death count decreases: 2

Vermont (FIPS: 50)
  Date range: 2020-03-07 to 2023-03-23
  Observations: 1112
  Missing days: 0
  Case count decreases: 0
  Death count decreases: 0

Virginia (FIPS: 51)
  Date range: 2020-03-07 to 2023-03-23
  Observations: 1112
  Missing days: 0
  Case count decreases: 1
  Death count decreases: 7

Washington (FIPS: 53)
  Date range: 2020-01-21 to 2023-03-23
  Observations: 1158
  Missing days: 0
  Case count decreases: 5
  Death count decreases: 18

West Virginia (FIPS: 54)
  Date range: 2020-03-17 to 2023-03-23
  Observations: 1102
  Missing days: 0
  Case count decreases: 0
  Death count decreases: 3

Wisconsin (FIPS: 55)
  Date range: 2020-02-05 to 2023-03-23
  Observations: 1143
  Missing days: 0
  Case count decreases: 0
  Death count decreases: 10

Wyoming (FIPS: 56)
  Date range: 2020-03-11 to 2023-03-23
  Observations: 1108
  Missing days: 0
  Case count decreases: 3
  Death count decreases: 0

American Samoa (FIPS: 60)
  Date range: 2021-09-22 to 2023-03-23
  Observations: 548
  Missing days: 0
  Case count decreases: 1
  Death count decreases: 0

Guam (FIPS: 66)
  Date range: 2020-03-15 to 2023-03-23
  Observations: 1104
  Missing days: 0
  Case count decreases: 2
  Death count decreases: 5

Northern Mariana Islands (FIPS: 69)
  Date range: 2020-03-28 to 2023-03-23
  Observations: 1091
  Missing days: 0
  Case count decreases: 2
  Death count decreases: 0

Puerto Rico (FIPS: 72)
  Date range: 2020-03-13 to 2023-03-23
  Observations: 1106
  Missing days: 0
  Case count decreases: 3
  Death count decreases: 1

Virgin Islands (FIPS: 78)
  Date range: 2020-03-14 to 2023-03-23
  Observations: 1105
  Missing days: 0
  Case count decreases: 4
  Death count decreases: 1

Regions remaining after filtering: 51

========== PROCESSED DATA ==========

Total processed records: 59058
Inferred records: 2070

First five processed records:
ProcessedCaseRecord {
    date: "2020-01-21",
    state: "Alabama",
    fips: "01",
    cumulative_cases: 0,
    cumulative_deaths: 0,
    daily_cases: 0,
    daily_deaths: 0,
    reporting_correction: false,
    inferred_record: true,
}
ProcessedCaseRecord {
    date: "2020-01-22",
    state: "Alabama",
    fips: "01",
    cumulative_cases: 0,
    cumulative_deaths: 0,
    daily_cases: 0,
    daily_deaths: 0,
    reporting_correction: false,
    inferred_record: true,
}
ProcessedCaseRecord {
    date: "2020-01-23",
    state: "Alabama",
    fips: "01",
    cumulative_cases: 0,
    cumulative_deaths: 0,
    daily_cases: 0,
    daily_deaths: 0,
    reporting_correction: false,
    inferred_record: true,
}
ProcessedCaseRecord {
    date: "2020-01-24",
    state: "Alabama",
    fips: "01",
    cumulative_cases: 0,
    cumulative_deaths: 0,
    daily_cases: 0,
    daily_deaths: 0,
    reporting_correction: false,
    inferred_record: true,
}
ProcessedCaseRecord {
    date: "2020-01-25",
    state: "Alabama",
    fips: "01",
    cumulative_cases: 0,
    cumulative_deaths: 0,
    daily_cases: 0,
    daily_deaths: 0,
    reporting_correction: false,
    inferred_record: true,
}
Yay it ran!!!