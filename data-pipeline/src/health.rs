use crate::geography_to_fips::state_to_fips;
use crate::types::{ProcessedHealthRecord, ProcessedPopulationRecord, RawHealthRecord};
use anyhow::{Context, Result, ensure};
use std::collections::BTreeMap;
use std::path::Path;
const HEALTH_BASELINE_YEAR: u16 = 2020;

/*
Function: load_health
Parameters: path - original BRFSS CSV file path
Returns: vector of raw health records or an error
Description: loads and deserializes the BRFSS dataset
*/
pub fn load_health(path: &Path) -> Result<Vec<RawHealthRecord>> {
    let mut reader = csv::Reader::from_path(path)?;
    let mut records = Vec::new();

    for result in reader.deserialize() {
        let record: RawHealthRecord = result?;
        records.push(record);
    }

    Ok(records)
}

/*
Function: identify_indicator
Parameters: question_id - BRFSS question identifier
            response_id - BRFSS response identifier
Returns: standardized indicator name if relevant
Description: identifies selected health prevalence measurements
*/
fn identify_indicator(question_id: &str, response_id: &str) -> Option<&'static str> {
    match (question_id, response_id) {
        ("AGE", "RESP015") => Some("age65Plus"),
        ("_BMI5CAT", "RESP039") => Some("obesity"),
        ("DIABETE4", "RESP046") => Some("diabetes"),
        ("CHCCOPD2", "RESP046") => Some("copd"),
        ("CHCKDNY2", "RESP046") => Some("kidneyDisease"),
        ("_MICHD", "RESP203") => Some("heartDisease"),
        ("_RFSMOK3", "RESP046") => Some("currentSmoking"),
        ("_CASTHM1", "RESP046") => Some("currentAsthma"),
        ("_RFHLTH", "RESP062") => Some("fairOrPoorHealth"),
        _ => None,
    }
}

/*
Function: process_health
Parameters: records - slice of raw health records
            populations - slice of processed population records
Returns: standardized state health records or an error
Description: filters and groups selected health indicators, normalizes prevalence valeus and validates state-level geographic coverage.
*/
pub fn process_health(
    records: &[RawHealthRecord],
    populations: &[ProcessedPopulationRecord],
) -> Result<Vec<ProcessedHealthRecord>> {
    let mut grouped_records: BTreeMap<&str, (&str, BTreeMap<&str, f64>)> = BTreeMap::new();
    for record in records {
        if record.year != HEALTH_BASELINE_YEAR
            || record.breakout != "Overall"
            || record.value_type != "Crude Prevalence"
        {
            continue;
        }

        let Some(fips) = state_to_fips(&record.abbreviation) else {
            continue;
        };

        let Some(indicator) = identify_indicator(&record.question_id, &record.response_id) else {
            continue;
        };

        ensure!(
            record.fips == fips,
            "FIPS mismatch for {}",
            record.abbreviation
        );

        let prevalence = record.prevalence.with_context(|| {
            format!(
                "Missing {} prevalence for {}",
                indicator, record.abbreviation
            )
        })?;

        ensure!(
            (0.0..=100.0).contains(&prevalence),
            "Invalid {} prevalence for {}",
            indicator,
            record.abbreviation
        );

        let (_, indicators) = grouped_records
            .entry(fips)
            .or_insert_with(|| (record.abbreviation.as_str(), BTreeMap::new()));

        let previous = indicators.insert(indicator, prevalence / 100.0);

        ensure!(
            previous.is_none(),
            "Duplicate {} indicator for FIPS {}",
            indicator,
            fips
        );
    }

    let mut processed_records = Vec::with_capacity(populations.len());

    // Convert the grouped observations into one record per state.
    for population in populations {
        let (abbreviation, indicators) = grouped_records
            .get(population.fips.as_str())
            .with_context(|| format!("Missing health data for {}", population.state))?;

        let get_indicator = |name: &str| -> Result<f64> {
            indicators
                .get(name)
                .copied()
                .with_context(|| format!("Missing {} indicator for {}", name, population.state))
        };

        processed_records.push(ProcessedHealthRecord {
            year: HEALTH_BASELINE_YEAR,
            state: population.state.clone(),
            fips: population.fips.clone(),
            abbreviation: abbreviation.to_string(),

            age65_plus: get_indicator("age65Plus")?,
            obesity: get_indicator("obesity")?,
            diabetes: get_indicator("diabetes")?,
            copd: get_indicator("copd")?,
            kidney_disease: get_indicator("kidneyDisease")?,
            heart_disease: get_indicator("heartDisease")?,
            current_smoking: get_indicator("currentSmoking")?,
            current_asthma: get_indicator("currentAsthma")?,
            fair_or_poor_health: get_indicator("fairOrPoorHealth")?,
        });
    }

    ensure!(
        processed_records.len() == 51,
        "Expected 51 health records, found {}",
        processed_records.len()
    );

    Ok(processed_records)
}
