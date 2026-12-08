use serde::{Deserialize, Deserializer, Serialize};
use std::fmt::Display;
use std::str::FromStr;
// Convert the csv files into a readable format

/*
Function: deserialize_optional_number
Parameters: deserializer - Serde deserializer
Returns: optional numerical value or a deserialization error
Description: I had an awful bug I couldnt figure out for hours. Turns out empty and NA values werent being treated as missing.
This function treats empty fields and NA values as missing before attempting to parse numerical values.
*/
fn deserialize_optional_number<'de, D, T>(deserializer: D) -> Result<Option<T>, D::Error>
where
    D: Deserializer<'de>,
    T: FromStr,
    T::Err: Display,
{
    let value = Option::<String>::deserialize(deserializer)?;

    match value {
        None => Ok(None),
        Some(value) => {
            let value = value.trim();

            if value.is_empty() || value == "NA" {
                Ok(None)
            } else {
                value
                    .parse::<T>()
                    .map(Some)
                    .map_err(serde::de::Error::custom)
            }
        }
    }
}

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

// Relevant fields from the original BRFSS
// I renamed a bunch of the columns so that it matches the standard naming in place and to avoid typing super long column names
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

// Standardized static health profile for an individual state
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

// Relevant fields from the COVID States Project Health Behavior dataset.
// I renamed a bunch of the columns so that it matches the standard naming in place and to avoid typing super long column names
#[derive(Debug, Deserialize)]
pub struct RawBehaviorRecord {
    #[serde(rename = "State")]
    pub state: String,

    #[serde(rename = "StateFIPS")]
    #[serde(deserialize_with = "deserialize_optional_number")]
    pub fips: Option<u8>,

    #[serde(rename = "Start_Date")]
    pub start_date: String,

    #[serde(rename = "End_Date")]
    pub end_date: String,

    #[serde(rename = "Go to work")]
    #[serde(deserialize_with = "deserialize_optional_number")]
    pub go_to_work: Option<f64>,

    #[serde(rename = "Go to the gym")]
    #[serde(deserialize_with = "deserialize_optional_number")]
    pub go_to_gym: Option<f64>,

    #[serde(rename = "Go visit a friend")]
    #[serde(deserialize_with = "deserialize_optional_number")]
    pub visit_friends: Option<f64>,

    #[serde(rename = "Go to a cafe, bar, or restaurant")]
    #[serde(deserialize_with = "deserialize_optional_number")]
    pub visit_restaurants: Option<f64>,

    #[serde(rename = "Go to a doctor or visit a hospital")]
    #[serde(deserialize_with = "deserialize_optional_number")]
    pub visit_healthcare: Option<f64>,

    #[serde(rename = "Go to church or another place of worship")]
    #[serde(deserialize_with = "deserialize_optional_number")]
    pub attend_worship: Option<f64>,

    #[serde(rename = "Take mass transit (e.g. subway, bus or train)")]
    #[serde(deserialize_with = "deserialize_optional_number")]
    pub mass_transit: Option<f64>,

    #[serde(rename = "Avoiding contact with other people")]
    #[serde(deserialize_with = "deserialize_optional_number")]
    pub avoid_contact: Option<f64>,

    #[serde(rename = "Avoiding public or crowded places")]
    #[serde(deserialize_with = "deserialize_optional_number")]
    pub avoid_crowds: Option<f64>,

    #[serde(rename = "Frequently washing hands")]
    #[serde(deserialize_with = "deserialize_optional_number")]
    pub wash_hands: Option<f64>,

    #[serde(rename = "Wearing a face mask when outside of your home")]
    #[serde(deserialize_with = "deserialize_optional_number")]
    pub wear_mask: Option<f64>,

    #[serde(rename = "Been in a room with someone outside of \n household in the past 24 hours")]
    #[serde(deserialize_with = "deserialize_optional_number")]
    pub non_household_contact: Option<f64>,

    #[serde(rename = "Yes, 5-10 people")]
    #[serde(deserialize_with = "deserialize_optional_number")]
    pub gathering_small: Option<f64>,

    #[serde(rename = "Yes, 11-50 people")]
    #[serde(deserialize_with = "deserialize_optional_number")]
    pub gathering_medium: Option<f64>,

    #[serde(rename = "Yes, 50 or more people")]
    #[serde(deserialize_with = "deserialize_optional_number")]
    pub gathering_large: Option<f64>,
}

// Static behavioral profile averaged across selected survey waves.
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ProcessedBehaviorRecord {
    pub state: String,
    pub fips: String,

    pub survey_waves: usize,
    pub survey_start_date: String,
    pub survey_end_date: String,

    pub go_to_work: f64,
    pub go_to_gym: f64,
    pub visit_friends: f64,
    pub visit_restaurants: f64,
    pub visit_healthcare: f64,
    pub attend_worship: f64,
    pub mass_transit: f64,

    pub avoid_contact: f64,
    pub avoid_crowds: f64,
    pub wash_hands: f64,
    pub wear_mask: f64,

    pub non_household_contact: f64,
    pub gathering_small: f64,
    pub gathering_medium: f64,
    pub gathering_large: f64,
}

// derived state level health and transmission indices
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct StateFactorsRecord {
    pub state: String,
    pub fips: String,
    pub population: u64,

    pub age_score: f64,
    pub chronic_disease_score: f64,

    pub contact_score: f64,
    pub lack_of_protection_score: f64,

    pub severity_score: f64,
    pub transmission_score: f64,
}
