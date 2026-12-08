use std::collections::{BTreeMap, BTreeSet};
use std::path::Path;

use anyhow::{Context, Result, ensure};
use chrono::NaiveDate;

use crate::model_data::{MODEL_END_DATE, MODEL_START_DATE};
use crate::types::{ProcessedBehaviorRecord, ProcessedPopulationRecord, RawBehaviorRecord};

const EXPECTED_SURVEY_WAVES: usize = 17;

/*
Function: load_behavior
Parameters: path - original health behavior CSV file path
Returns: vector of raw behavior records or an error
Description: loads and deserializes the health behavior dataset.
*/
pub fn load_behavior(path: &Path) -> Result<Vec<RawBehaviorRecord>> {
    let mut reader = csv::Reader::from_path(path)?;
    let mut records = Vec::new();

    for result in reader.deserialize() {
        let record: RawBehaviorRecord = result?;
        records.push(record);
    }

    Ok(records)
}

/*
Function: average_indicator
Parameters: records - state level survey records
            indicator - name of the behavioral indicator
            select - function selecting the desired measurement
Returns: average prevalence fractoin or an error
Description: validates and averages a selected behavioral measurement across the state's survey waves
*/
fn average_indicator(
    records: &[&RawBehaviorRecord],
    indicator: &str,
    select: fn(&RawBehaviorRecord) -> Option<f64>,
) -> Result<f64> {
    ensure!(
        !records.is_empty(),
        "Collection is empty, cannot average an empty collection"
    );

    let mut total = 0.0;

    for record in records {
        let value = select(record).with_context(|| {
            format!(
                "Missing {} measurement for {} on {}",
                indicator, record.state, record.start_date
            )
        })?;

        ensure!(
            (0.0..=100.0).contains(&value),
            "Invalid {} measurement for {}: {}",
            indicator,
            record.state,
            value
        );

        total += value;
    }

    Ok(total / records.len() as f64 / 100.0)
}

/*
Function: process_behavior
Parameters: records - slice of raw behavioral records
            populations - slice of processed population records
Returns: standardized state behavioral profiles or an error
Description: filters survey waves, groups records by state,
             validates coverage and calculates average
             behavioral prevalence measurements.
*/
pub fn process_behavior(
    records: &[RawBehaviorRecord],
    populations: &[ProcessedPopulationRecord],
) -> Result<Vec<ProcessedBehaviorRecord>> {
    let start_date = NaiveDate::parse_from_str(MODEL_START_DATE, "%Y-%m-%d")?;
    let end_date = NaiveDate::parse_from_str(MODEL_END_DATE, "%Y-%m-%d")?;

    let population_map: BTreeMap<_, _> = populations
        .iter()
        .map(|record| (record.fips.as_str(), record))
        .collect();

    let mut grouped_records: BTreeMap<String, Vec<&RawBehaviorRecord>> = BTreeMap::new();

    let mut seen_records = BTreeSet::new();
    let mut survey_periods = BTreeSet::new();

    for record in records {
        let Some(fips) = record.fips else {
            continue;
        };

        let fips = format!("{:02}", fips);

        let Some(population) = population_map.get(fips.as_str()) else {
            continue;
        };

        let survey_start = NaiveDate::parse_from_str(&record.start_date, "%Y-%m-%d")?;
        let survey_end = NaiveDate::parse_from_str(&record.end_date, "%Y-%m-%d")?;

        ensure!(
            survey_start <= survey_end,
            "Invalid survey period for {}",
            record.state
        );

        if survey_start < start_date || survey_end > end_date {
            continue;
        }

        ensure!(
            record.state == population.state,
            "State name mismatch for FIPS {}",
            fips
        );

        // reject duplicate state survey observation
        ensure!(
            seen_records.insert((fips.clone(), survey_start, survey_end,)),
            "Duplicate survey observation for {} on {}",
            record.state,
            survey_start
        );

        survey_periods.insert((survey_start, survey_end));

        grouped_records.entry(fips).or_default().push(record);
    }

    ensure!(
        survey_periods.len() == EXPECTED_SURVEY_WAVES,
        "Expected {} survey waves, found {}",
        EXPECTED_SURVEY_WAVES,
        survey_periods.len()
    );

    let mut processed_records = Vec::with_capacity(populations.len());

    // Calculate one static behavioral profile per state.
    for population in populations {
        let state_records = grouped_records
            .get(&population.fips)
            .with_context(|| format!("Missing behavior data for {}", population.state))?;

        ensure!(
            state_records.len() == EXPECTED_SURVEY_WAVES,
            "Expected {} survey waves for {}, found {}",
            EXPECTED_SURVEY_WAVES,
            population.state,
            state_records.len()
        );

        let first_survey = state_records
            .iter()
            .map(|record| record.start_date.as_str())
            .min()
            .context("Missing survey start date")?;

        let last_survey = state_records
            .iter()
            .map(|record| record.end_date.as_str())
            .max()
            .context("Missing survey end date")?;

        let average = |name: &str, select: fn(&RawBehaviorRecord) -> Option<f64>| -> Result<f64> {
            average_indicator(state_records, name, select)
        };

        processed_records.push(ProcessedBehaviorRecord {
            state: population.state.clone(),
            fips: population.fips.clone(),

            survey_waves: state_records.len(),
            survey_start_date: first_survey.to_string(),
            survey_end_date: last_survey.to_string(),

            go_to_work: average("goToWork", |r| r.go_to_work)?,
            go_to_gym: average("goToGym", |r| r.go_to_gym)?,
            visit_friends: average("visitFriends", |r| r.visit_friends)?,
            visit_restaurants: average("visitRestaurants", |r| r.visit_restaurants)?,
            visit_healthcare: average("visitHealthcare", |r| r.visit_healthcare)?,
            attend_worship: average("attendWorship", |r| r.attend_worship)?,
            mass_transit: average("massTransit", |r| r.mass_transit)?,
            avoid_contact: average("avoidContact", |r| r.avoid_contact)?,
            avoid_crowds: average("avoidCrowds", |r| r.avoid_crowds)?,
            wash_hands: average("washHands", |r| r.wash_hands)?,
            wear_mask: average("wearMask", |r| r.wear_mask)?,
            non_household_contact: average("nonHouseholdContact", |r| r.non_household_contact)?,
            gathering_small: average("gatheringSmall", |r| r.gathering_small)?,
            gathering_medium: average("gatheringMedium", |r| r.gathering_medium)?,
            gathering_large: average("gatheringLarge", |r| r.gathering_large)?,
        });
    }

    ensure!(
        processed_records.len() == 51,
        "Expected 51 behavioral profiles, found {}",
        processed_records.len()
    );

    Ok(processed_records)
}
