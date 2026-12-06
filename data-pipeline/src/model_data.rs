use crate::types::{ProcessedCaseRecord, ProcessedPopulationRecord};

use anyhow::{Context, Result, ensure};
use chrono::{Duration, NaiveDate};
use std::collections::BTreeMap;

const MODEL_START_DATE: &str = "2020-03-01";
const MODEL_END_DATE: &str = "2022-03-01";
const MODEL_DAYS: usize = 731;

/*
Function: prepare_model_population
Parameters: records - slice of processed population records
Returns: BTreeMap containing mapped FIPS codes to populations
Description: converts population records into the lookup format required by the simulation model
*/
pub fn prepare_model_population(records: &[ProcessedPopulationRecord]) -> BTreeMap<String, u64> {
    let mut population_map = BTreeMap::new();

    for record in records {
        population_map.insert(record.fips.clone(), record.population);
    }

    population_map
}

/*
Function: prepare_model_cases
Parameters: records - slice of processed COVID records
            populations - FIPS-key population lookup
Returns: BTreeMap containing historical time series or an error
Description: extracts seven-day average case rates within the simulation timeline for each state
*/
pub fn prepare_model_cases(
    records: &[ProcessedCaseRecord],
    populations: &BTreeMap<String, u64>,
) -> Result<BTreeMap<String, Vec<f64>>> {
    let mut state_cases = BTreeMap::new();

    let start_date = NaiveDate::parse_from_str(MODEL_START_DATE, "%Y-%m-%d")?;

    // Initialize an empty time series for each state.
    for fips in populations.keys() {
        state_cases.insert(fips.clone(), Vec::with_capacity(MODEL_DAYS));
    }

    for record in records {
        if record.date.as_str() < MODEL_START_DATE || record.date.as_str() > MODEL_END_DATE {
            continue;
        }

        let series = state_cases
            .get_mut(&record.fips)
            .with_context(|| format!("Missing population for {}", record.state))?;

        // Verify that observations match the model's day indices.
        let expected_date = start_date + Duration::days(series.len() as i64);
        let record_date = NaiveDate::parse_from_str(&record.date, "%Y-%m-%d")?;
        ensure!(
            record_date == expected_date,
            "Unexpected date for {}: expected {}, found {}",
            record.state,
            expected_date,
            record_date
        );

        let case_rate = record.rolling_average_cases_per_100k.with_context(|| {
            format!(
                "Missing rolling average for {} on {}",
                record.state, record.date
            )
        })?;

        series.push(case_rate);
    }

    for (fips, series) in &state_cases {
        ensure!(
            series.len() == MODEL_DAYS,
            "Expected {} observations for FIPS {}, found {}",
            MODEL_DAYS,
            fips,
            series.len()
        );
    }

    Ok(state_cases)
}
