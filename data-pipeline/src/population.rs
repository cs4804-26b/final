use crate::types::{ProcessedPopulationRecord, RawPopulationRecord};
use anyhow::{Result, ensure};
use std::collections::HashSet;
use std::path::Path;

/*
Function: load_population
Parameters: path - path to the raw population CSV dataset
Returns: vector of raw population records or an error
Description: reads and deserializes the original Census population dataset.
*/
pub fn load_population(path: &Path) -> Result<Vec<RawPopulationRecord>> {
    let mut reader = csv::Reader::from_path(path)?;
    let mut records = Vec::new();

    for result in reader.deserialize() {
        let record: RawPopulationRecord = result?;
        records.push(record);
    }

    Ok(records)
}

/*
Function: process_population
Parameters: records - slice of raw population records
Returns: vector of processed population records or an error.
Description: filters the population dataset to retain just the50 U.S. states and Washington, D.C.,
while validating their population values and FIPS codes.
*/
pub fn process_population(
    records: &[RawPopulationRecord],
) -> Result<Vec<ProcessedPopulationRecord>> {
    let mut processed_records = Vec::new();
    let mut seen_fips = HashSet::new();

    for record in records {
        if record.sumlev != "040" {
            //THis is state level records
            continue;
        }

        // exclude Puerto Rico to match the Covid data set
        if record.fips == "72" {
            continue;
        }

        //Check for valid population
        ensure!(
            record.population > 0,
            "Invalid population for {}",
            record.state
        );

        //Check for valid fips format
        ensure!(
            record.fips.len() == 2 && record.fips.chars().all(|c| c.is_ascii_digit()),
            "Invalid FIPS code for {}",
            record.state
        );

        // Check for duplicate fips
        ensure!(
            seen_fips.insert(record.fips.as_str()),
            "Duplicate FIPS code: {}",
            record.fips
        );

        processed_records.push(ProcessedPopulationRecord {
            fips: record.fips.clone(),
            state: record.state.clone(),
            population: record.population,
        });
    }

    processed_records.sort_by(|a, b| a.fips.cmp(&b.fips));

    // Check that only states are included this time!!!
    ensure!(
        processed_records.len() == 51,
        "Expected 51 population records, found {}",
        processed_records.len()
    );

    Ok(processed_records)
}
