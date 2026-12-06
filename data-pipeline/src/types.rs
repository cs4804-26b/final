use serde::{Deserialize, Serialize};
// Convert the csv files into a readable format

// Represents an original state-level observation from the NYT COVID dataset
#[derive(Debug, Deserialize)]
pub struct RawCaseRecord {
    pub date: String,
    pub state: String,
    pub fips: String,
    pub cases: u64,
    pub deaths: u64,
}

// Represents a standardized historical observation containing derived measurements and data quality flags
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ProcessedCaseRecord {
    pub date: String,
    pub state: String,
    pub fips: String,
    pub population: u64,

    pub cumulative_cases: u64,
    pub cumulative_deaths: u64,
    pub cumulative_cases_per_100k: f64,
    pub cumulative_deaths_per_100k: f64,

    pub daily_cases: i64,
    pub daily_deaths: i64,
    pub daily_cases_per_100k: f64,
    pub daily_deaths_per_100k: f64,

    pub rolling_average_cases: Option<f64>,
    pub rolling_average_deaths: Option<f64>,
    pub rolling_average_cases_per_100k: Option<f64>,
    pub rolling_average_deaths_per_100k: Option<f64>,

    pub reporting_correction: bool,
    pub inferred_record: bool,
}
// Represents the RELEVANT fields from the original U.S. Census population dataset
#[derive(Debug, Deserialize)]
pub struct RawPopulationRecord {
    #[serde(rename = "SUMLEV")]
    pub sumlev: String,

    #[serde(rename = "STATE")]
    pub fips: String,

    #[serde(rename = "NAME")]
    pub state: String,

    #[serde(rename = "ESTIMATESBASE2020")]
    pub population: u64,
}

// Represents the cleaned population data for an individual state/region
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ProcessedPopulationRecord {
    pub fips: String,
    pub state: String,
    pub population: u64,
}
