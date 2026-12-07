use crate::geography_to_fips::state_to_fips;
use crate::model_data::{MODEL_DAYS, MODEL_END_DATE, MODEL_START_DATE};
use crate::types::{ProcessedPopulationRecord, ProcessedVaccinationRecord, RawVaccinationRecord};
use anyhow::{Context, Result, ensure};
use chrono::{Duration, NaiveDate};
use std::collections::BTreeMap;
use std::path::Path;

/*
Function: load_vaccinations
Parameters: path - original vaccination CSV file path
Returns: vector of raw vaccination records or an error
Description: loads and deserializes the CDC vaccination dataset
*/
pub fn load_vaccinations(path: &Path) -> Result<Vec<RawVaccinationRecord>> {
    let mut reader = csv::Reader::from_path(path)?;
    let mut records = Vec::new();

    for result in reader.deserialize() {
        let record: RawVaccinationRecord = result?;
        records.push(record);
    }

    Ok(records)
}

/*
Function: parse_count
Parameters: value - numerical string
Returns: unsigned integer or an error
Description: removes commas before parsing a vaccination count
*/
fn parse_count(value: &str) -> Result<u64> {
    let count = value
        .trim()
        .replace(",", "")
        .parse::<u64>()
        .with_context(|| format!("Invalid vaccination count: {}", value))?;
    Ok(count)
}

/*
Note: This one sucked to work on! It was all different from the population and case data!
Function: process_vaccinations
Parameters: records - slice of raw vaccination records
            populations - slice of processed population records
Returns: standardized vaccination records or an error
Description: filters and groups vaccination records, standardizes geographic identifiers and dates,
fills the pre-rollout timeline, and identifies negative reporting corrections.
*/
pub fn process_vaccinations(
    records: &[RawVaccinationRecord],
    populations: &[ProcessedPopulationRecord],
) -> Result<Vec<ProcessedVaccinationRecord>> {
    let start_date = NaiveDate::parse_from_str(MODEL_START_DATE, "%Y-%m-%d")?;
    let end_date = NaiveDate::parse_from_str(MODEL_END_DATE, "%Y-%m-%d")?;
    let rollout_date = NaiveDate::parse_from_str("2020-12-14", "%Y-%m-%d")?;
    let population_map: BTreeMap<_, _> = populations
        .iter()
        .map(|record| (record.fips.as_str(), record))
        .collect();

    let mut grouped_records: BTreeMap<String, Vec<ProcessedVaccinationRecord>> = BTreeMap::new();

    for record in records {
        let Some(fips) = state_to_fips(&record.abbreviation) else {
            continue;
        };

        let date = NaiveDate::parse_from_str(&record.date, "%m/%d/%Y")?;

        if date < start_date || date > end_date {
            continue;
        }

        ensure!(
            date >= rollout_date,
            "Unexpected pre-rollout observation: {}",
            date
        );

        let population = population_map
            .get(fips)
            .with_context(|| format!("Missing population for FIPS {}", fips))?;

        ensure!(
            (0.0..=100.0).contains(&record.first_dose_percent),
            "Invalid first-dose coverage for {} on {}",
            population.state,
            date
        );

        ensure!(
            (0.0..=100.0).contains(&record.primary_series_percent),
            "Invalid primary-series coverage for {} on {}",
            population.state,
            date
        );

        let additional_doses = record
            .additional_doses
            .as_deref()
            .map(parse_count)
            .transpose()?;

        let processed = ProcessedVaccinationRecord {
            date: date.to_string(),
            state: population.state.clone(),
            fips: fips.to_string(),
            abbreviation: record.abbreviation.clone(),

            first_dose: parse_count(&record.first_dose)?,
            primary_series: parse_count(&record.primary_series)?,
            additional_doses,

            first_dose_coverage: record.first_dose_percent / 100.0,
            primary_series_coverage: record.primary_series_percent / 100.0,

            reporting_correction: false,
            inferred_record: false,
        };

        ensure!(
            processed.primary_series <= processed.first_dose,
            "Primary-series count exceeds first-dose count for {} on {}",
            population.state,
            date
        );

        grouped_records
            .entry(fips.to_string())
            .or_default()
            .push(processed);
    }

    let mut processed_records: Vec<ProcessedVaccinationRecord> =
        Vec::with_capacity(populations.len() * MODEL_DAYS);

    // Standardize each state's timeline.
    for population in populations {
        let mut state_records = grouped_records
            .remove(&population.fips)
            .with_context(|| format!("Missing vaccination data for {}", population.state))?;

        state_records.sort_by(|a, b| a.date.cmp(&b.date));

        let abbreviation = state_records[0].abbreviation.clone();

        let mut current_date = start_date;
        let state_start_index = processed_records.len();

        // Fill dates preceding the vaccination reporting period
        while current_date < rollout_date && current_date <= end_date {
            processed_records.push(ProcessedVaccinationRecord {
                date: current_date.to_string(),
                state: population.state.clone(),
                fips: population.fips.clone(),
                abbreviation: abbreviation.clone(),

                first_dose: 0,
                primary_series: 0,
                additional_doses: None,

                first_dose_coverage: 0.0,
                primary_series_coverage: 0.0,

                reporting_correction: false,
                inferred_record: true,
            });

            current_date += Duration::days(1);
        }

        // Append reported observations and detect corrections.
        for mut record in state_records {
            ensure!(
                record.date == current_date.to_string(),
                "Unexpected date for {}: expected {}, found {}",
                record.state,
                current_date,
                record.date
            );

            if processed_records.len() > state_start_index {
                let previous = processed_records.last().unwrap();

                let additional_dose_correction = previous
                    .additional_doses
                    .zip(record.additional_doses)
                    .is_some_and(|(previous, current)| current < previous);

                record.reporting_correction = record.first_dose < previous.first_dose
                    || record.primary_series < previous.primary_series
                    || record.first_dose_coverage < previous.first_dose_coverage
                    || record.primary_series_coverage < previous.primary_series_coverage
                    || additional_dose_correction;
            }

            processed_records.push(record);

            current_date += Duration::days(1);
        }

        let state_record_count = processed_records.len() - state_start_index;

        ensure!(
            state_record_count == MODEL_DAYS,
            "Expected {} records for {}, found {}",
            MODEL_DAYS,
            population.state,
            state_record_count
        );
    }

    Ok(processed_records)
}
