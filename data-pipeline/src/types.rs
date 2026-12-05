use serde::{Deserialize, Serialize};
// Convert the csv files into a readable format

/*
represents an original state-level observation from the NYT COVID dataset.
*/
#[derive(Debug, Deserialize)]
pub struct RawCaseRecord {
    pub date: String,
    pub state: String,
    pub fips: String,
    pub cases: u64,
    pub deaths: u64,
}

/*
represents a standardized historical observation containing derived measurements and data quality flags
*/
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ProcessedCaseRecord {
    pub date: String,
    pub state: String,
    pub fips: String,

    pub cumulative_cases: u64,
    pub cumulative_deaths: u64,

    pub daily_cases: i64,
    pub daily_deaths: i64,

    pub rolling_average_cases: Option<f64>,
    pub rolling_average_deaths: Option<f64>,

    pub reporting_correction: bool,
    pub inferred_record: bool,
}
