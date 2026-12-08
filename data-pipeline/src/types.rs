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

// Represents the RELEVANT fields from the original CDC vaccination dataset.
// I renamed a bunch of the columns so that it matches the standard naming in place and to avoid typing super long column names
#[derive(Debug, Deserialize)]
pub struct RawVaccinationRecord {
    #[serde(rename = "Date")]
    pub date: String,

    #[serde(rename = "Location")]
    pub abbreviation: String,

    #[serde(rename = "Administered_Dose1_Recip")]
    pub first_dose: String,

    #[serde(rename = "Administered_Dose1_Pop_Pct")]
    pub first_dose_percent: f64,

    #[serde(rename = "Series_Complete_Yes")]
    pub primary_series: String,

    #[serde(rename = "Series_Complete_Pop_Pct")]
    pub primary_series_percent: f64,

    #[serde(rename = "Additional_Doses")]
    pub additional_doses: Option<String>,
}

// Represents the cleaned/standardized state-level vaccination observation.
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ProcessedVaccinationRecord {
    pub date: String,
    pub state: String,
    pub fips: String,
    pub abbreviation: String,

    pub first_dose: u64,
    pub primary_series: u64,
    pub additional_doses: Option<u64>,

    pub first_dose_coverage: f64,
    pub primary_series_coverage: f64,

    pub reporting_correction: bool,
    pub inferred_record: bool,
}

// Relevant fields from the original BRFSS dataset.
#[derive(Debug, Deserialize)]
pub struct RawHealthRecord {
    #[serde(rename = "Year")]
    pub year: u16,

    #[serde(rename = "Locationabbr")]
    pub abbreviation: String,

    #[serde(rename = "LocationID")]
    pub fips: String,

    #[serde(rename = "QuestionID")]
    pub question_id: String,

    #[serde(rename = "ResponseID")]
    pub response_id: String,

    #[serde(rename = "Break_Out")]
    pub breakout: String,

    #[serde(rename = "Data_value_type")]
    pub value_type: String,

    #[serde(rename = "Data_value")]
    pub prevalence: Option<f64>,
}

// Standardized static health profile for an individual state.
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ProcessedHealthRecord {
    pub year: u16,
    pub state: String,
    pub fips: String,
    pub abbreviation: String,

    pub age65_plus: f64,
    pub obesity: f64,
    pub diabetes: f64,
    pub copd: f64,
    pub kidney_disease: f64,
    pub heart_disease: f64,
    pub current_smoking: f64,
    pub current_asthma: f64,
    pub fair_or_poor_health: f64,
}
