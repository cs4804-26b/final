use crate::types::{
    ProcessedBehaviorRecord, ProcessedHealthRecord, ProcessedPopulationRecord, StateFactorsRecord,
};
use anyhow::{Context, Result};
use std::collections::BTreeMap;

// Severity weight
const AGE_WEIGHT: f64 = 0.50;
const CHRONIC_DISEASE_WEIGHT: f64 = 0.50;

// Contact weight
const NON_HOUSEHOLD_WEIGHT: f64 = 0.60;
const MEDIUM_GATHERING_WEIGHT: f64 = 0.20;
const LARGE_GATHERING_WEIGHT: f64 = 0.20;

// behavior weight
const MASK_WEIGHT: f64 = 0.50;
const CROWD_AVOIDANCE_WEIGHT: f64 = 0.40;
const HANDWASHING_WEIGHT: f64 = 0.10;

// transmission weight
const CONTACT_WEIGHT: f64 = 0.50;
const PROTECTION_WEIGHT: f64 = 0.50;

/*
Function: normalize_indicator
Parameters: records - collection of processed state records
            select - function selecting an indicator
            value - indicator value being normalized
            reverse - whether to reverse the normalized value (This is for values that when increased, decrease transmission)
Returns: normalized value between 0 and 1
Description: performs min-max normalization across states and can reverses protective indicators
*/
fn normalize_indicator<T>(records: &[T], select: fn(&T) -> f64, value: f64, reverse: bool) -> f64 {
    let mut minimum = f64::INFINITY;
    let mut maximum = f64::NEG_INFINITY;

    for record in records {
        let measurement = select(record);
        minimum = minimum.min(measurement);
        maximum = maximum.max(measurement);
    }

    // for division by 0
    if maximum == minimum {
        return 0.5;
    }

    let normalized = (value - minimum) / (maximum - minimum);

    if reverse {
        1.0 - normalized
    } else {
        normalized
    }
}

/*
Function: process_state_factors
Parameters: health - processed state health profiles
            behavior - processed state behavior profiles
            populations - processed population records
Returns: state level severity and transmission scores or an error
Description: joins datasets by FIPS, normalizes selected measurements and calculates weighted indices
*/
pub fn process_state_factors(
    health: &[ProcessedHealthRecord],
    behavior: &[ProcessedBehaviorRecord],
    populations: &[ProcessedPopulationRecord],
) -> Result<Vec<StateFactorsRecord>> {
    let health_map: BTreeMap<_, _> = health
        .iter()
        .map(|record| (record.fips.as_str(), record))
        .collect();
    let behavior_map: BTreeMap<_, _> = behavior
        .iter()
        .map(|record| (record.fips.as_str(), record))
        .collect();

    let mut processed_records = Vec::with_capacity(populations.len());

    for population in populations {
        let fips = population.fips.as_str();

        let health_record = health_map
            .get(fips)
            .with_context(|| format!("Missing health data for {}", population.state))?;

        let behavior_record = behavior_map
            .get(fips)
            .with_context(|| format!("Missing behavior data for {}", population.state))?;

        let normalize_health = |select: fn(&ProcessedHealthRecord) -> f64| {
            normalize_indicator(health, select, select(health_record), false)
        };

        let normalize_behavior = |select: fn(&ProcessedBehaviorRecord) -> f64, reverse: bool| {
            normalize_indicator(behavior, select, select(behavior_record), reverse)
        };

        // calculate severity
        let age_score = normalize_health(|r| r.age65_plus);
        let chronic_disease_score = (normalize_health(|r| r.obesity)
            + normalize_health(|r| r.diabetes)
            + normalize_health(|r| r.copd)
            + normalize_health(|r| r.kidney_disease)
            + normalize_health(|r| r.heart_disease))
            / 5.0;
        let severity_score =
            AGE_WEIGHT * age_score + CHRONIC_DISEASE_WEIGHT * chronic_disease_score;

        // Calculate transmission
        let contact_score = NON_HOUSEHOLD_WEIGHT
            * normalize_behavior(|r| r.non_household_contact, false)
            + MEDIUM_GATHERING_WEIGHT * normalize_behavior(|r| r.gathering_medium, false)
            + LARGE_GATHERING_WEIGHT * normalize_behavior(|r| r.gathering_large, false);

        let lack_of_protection_score = MASK_WEIGHT * normalize_behavior(|r| r.wear_mask, true)
            + CROWD_AVOIDANCE_WEIGHT * normalize_behavior(|r| r.avoid_crowds, true)
            + HANDWASHING_WEIGHT * normalize_behavior(|r| r.wash_hands, true);

        let transmission_score =
            CONTACT_WEIGHT * contact_score + PROTECTION_WEIGHT * lack_of_protection_score;

        // Convert scores from 0-1 to 0-100
        processed_records.push(StateFactorsRecord {
            state: population.state.clone(),
            fips: population.fips.clone(),
            population: population.population,

            age_score: age_score * 100.0,
            chronic_disease_score: chronic_disease_score * 100.0,

            contact_score: contact_score * 100.0,
            lack_of_protection_score: lack_of_protection_score * 100.0,

            severity_score: severity_score * 100.0,
            transmission_score: transmission_score * 100.0,
        });
    }

    Ok(processed_records)
}
