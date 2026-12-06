use anyhow::{Context, Result, ensure};
use chrono::NaiveDate;
//use std::collections::{BTreeMap, HashSet}; HashSet used for debugging/testing only
use std::collections::BTreeMap;
use std::path::Path;

use crate::types::{ProcessedCaseRecord, ProcessedPopulationRecord, RawCaseRecord};
/*
Function: load_cases
Parameters: path - path to the raw CSV dataset
Returns: vector of raw case records or an error
Description: reads and deserializes the original COVID dataset
*/
pub fn load_cases(path: &Path) -> Result<Vec<RawCaseRecord>> {
    let mut reader = csv::Reader::from_path(path)?;
    let mut records = Vec::new();

    for result in reader.deserialize() {
        let record: RawCaseRecord = result?;
        records.push(record);
    }

    Ok(records)
}

/*
THIS FUNCTION WAS JUST MADE SO I CAN DEBUG AND UNDERSTAND THE DATASET I THOUGHT IT MIGHT
BE NICE TO KEEP BUT IT DOES NOT ADD ANYTHING USEFUL!
/*
Function: inspect_cases
Parameters: records - slice of raw case records
Returns: N/A
Description: reports dataset coverage, duplicate records, invalid dates, and invalid FIPS codes
*/
pub fn inspect_cases(records: &[RawCaseRecord]) {
    let mut records_per_state: BTreeMap<&str, usize> = BTreeMap::new();
    let mut seen_records = HashSet::new();

    let mut earliest_date: Option<NaiveDate> = None;
    let mut latest_date: Option<NaiveDate> = None;

    let mut duplicate_records = 0;
    let mut invalid_dates = 0;
    let mut invalid_fips = 0;

    for record in records {
        let state = record.state.as_str();
        *records_per_state.entry(state).or_insert(0) += 1;

        // Each region should have only one record per date. Detect duplicates
        let key = (record.state.as_str(), record.date.as_str());

        if !seen_records.insert(key) {
            duplicate_records += 1;
        }

        //Fips formating
        if record.fips.len() != 2 || !record.fips.chars().all(|c| c.is_ascii_digit()) {
            invalid_fips += 1;
        }

        // Parse dates/data range
        match NaiveDate::parse_from_str(&record.date, "%Y-%m-%d") {
            Ok(date) => {
                earliest_date = Some(earliest_date.map_or(date, |d| d.min(date)));
                latest_date = Some(latest_date.map_or(date, |d| d.max(date)));
            }

            Err(_) => {
                invalid_dates += 1;
            }
        }
    }

    // Print the inspection results. Delete later
    println!("\n========== DATASET INSPECTION ==========\n");

    println!("Total records: {}", records.len());
    println!("Unique regions: {}", records_per_state.len());

    println!("Earliest date: {:?}", earliest_date);
    println!("Latest date: {:?}", latest_date);

    println!("\nData quality:");

    println!("Duplicate records: {}", duplicate_records);
    println!("Invalid dates: {}", invalid_dates);
    println!("Malformed FIPS codes: {}", invalid_fips);

    println!("\nRecords per region:");

    for (state, count) in &records_per_state {
        println!("{:<25} {}", state, count);
    }
}
*/

/*
Function: group_by_state
Parameters: records - slice of raw case records
Returns: map of FIPS codes to vectors of borrowed case records
Description: group data by geographic location
*/
pub fn group_by_state(records: &[RawCaseRecord]) -> BTreeMap<&str, Vec<&RawCaseRecord>> {
    let mut grouped_records: BTreeMap<&str, Vec<&RawCaseRecord>> = BTreeMap::new();

    for record in records {
        grouped_records
            .entry(record.fips.as_str())
            .or_default()
            .push(record);
    }

    grouped_records
}

/*
Function: sort_records
Parameters: grouped_records - mutable map of grouped cases
Returns: N/A
Description: sorts each regions observations by chronological order
*/
pub fn sort_records(grouped_records: &mut BTreeMap<&str, Vec<&RawCaseRecord>>) {
    for records in grouped_records.values_mut() {
        records.sort_by(|a, b| a.date.cmp(&b.date));
    }
}

/*
Function: filter_territories
Parameters: grouped_records - mutable map of grouped cases
Returns: N/A
Description: exclude the 5 U.S. territories present in the NYT dataset
*/
pub fn filter_territories(grouped_records: &mut BTreeMap<&str, Vec<&RawCaseRecord>>) {
    let excluded_regions = ["60", "66", "69", "72", "78"];
    grouped_records.retain(|fips, _records| !excluded_regions.contains(fips));
}

/*
THIS FUNCTION WAS JUST MADE SO I CAN DEBUG AND UNDERSTAND THE DATASET I THOUGHT IT MIGHT
BE NICE TO KEEP BUT IT DOES NOT ADD ANYTHING USEFUL!

/*
Function: inspect_timeline
Parameters: grouped_records - map of chronologically sorted cases
Returns: successful completion or an error
Description: reports each regions date coverage, internal missing days, and decreases in cumulative case and death count
*/
pub fn inspect_timeline(grouped_records: &BTreeMap<&str, Vec<&RawCaseRecord>>) -> Result<()> {
    println!("\n=== TIMELINE INSPECTION ===\n");

    for (fips, records) in grouped_records {
        if records.is_empty() {
            continue;
        }

        let mut missing_days = 0;
        let mut case_corrections = 0;
        let mut death_corrections = 0;

        let first_record = &records[0];
        let last_record = &records[records.len() - 1];

        for pair in records.windows(2) {
            let previous = pair[0];
            let current = pair[1];

            // parse dates and find the gaps between them
            let previous_date = NaiveDate::parse_from_str(&previous.date, "%Y-%m-%d")?;
            let current_date = NaiveDate::parse_from_str(&current.date, "%Y-%m-%d")?;

            let days_between = (current_date - previous_date).num_days();

            // exclude the two observed dates when counting missing days
            if days_between > 1 {
                missing_days += days_between - 1;
            }

            // detect decreases in cumulative cases
            if current.cases < previous.cases {
                case_corrections += 1;
            }

            // detect decreases in cumulative deaths
            if current.deaths < previous.deaths {
                death_corrections += 1;
            }
        }

        println!("{} (FIPS: {})", first_record.state, fips);

        println!(
            "  Date range: {} to {}",
            first_record.date, last_record.date
        );

        println!("  Observations: {}", records.len());
        println!("  Missing days: {}", missing_days);
        println!("  Case count decreases: {}", case_corrections);
        println!("  Death count decreases: {}", death_corrections);

        println!();
    }

    Ok(())
}
*/

/*
Function: process_cases
Parameters: grouped_records - map of chronologically sorted case records
Returns: vector of processed case records or an error
Description: standardize regional timelines, calculate daily changes in cases/deaths, and flag reporting corrections.
*/
pub fn process_cases(
    grouped_records: &BTreeMap<&str, Vec<&RawCaseRecord>>,
) -> Result<Vec<ProcessedCaseRecord>> {
    let start_date = NaiveDate::parse_from_str("2020-01-21", "%Y-%m-%d")?;

    let mut processed_records = Vec::new();

    for (fips, records) in grouped_records {
        if records.is_empty() {
            continue;
        }
        let first_record = records[0];

        let first_date = NaiveDate::parse_from_str(&first_record.date, "%Y-%m-%d")?;
        let mut current_date = start_date;

        let mut previous_cases: i64 = 0;
        let mut previous_deaths: i64 = 0;

        // generated records are flagged to distinguish them from NYT data
        while current_date < first_date {
            processed_records.push(ProcessedCaseRecord {
                date: current_date.to_string(),
                state: first_record.state.clone(),
                fips: fips.to_string(),
                population: 0,

                cumulative_cases: 0,
                cumulative_deaths: 0,
                cumulative_cases_per_100k: 0.0,
                cumulative_deaths_per_100k: 0.0,
                daily_cases: 0,
                daily_deaths: 0,
                daily_cases_per_100k: 0.0,
                daily_deaths_per_100k: 0.0,
                rolling_average_cases: None,
                rolling_average_deaths: None,
                rolling_average_cases_per_100k: None,
                rolling_average_deaths_per_100k: None,
                reporting_correction: false,
                inferred_record: true,
            });

            current_date = current_date.succ_opt().context("Could not advance date")?;
        }

        for record in records {
            let record_date = NaiveDate::parse_from_str(&record.date, "%Y-%m-%d")?;

            // Verify the timeline is continuous. This was used for debugging and testing earlier
            ensure!(
                record_date == current_date,
                "Unexpected date for {}: {}",
                record.state,
                record.date
            );

            let current_cases = i64::try_from(record.cases)?;
            let current_deaths = i64::try_from(record.deaths)?;

            let daily_cases = current_cases - previous_cases;
            let daily_deaths = current_deaths - previous_deaths;

            let reporting_correction = daily_cases < 0 || daily_deaths < 0;

            // Generate the processed record
            processed_records.push(ProcessedCaseRecord {
                date: record.date.clone(),
                state: record.state.clone(),
                fips: record.fips.clone(),
                population: 0,

                cumulative_cases: record.cases,
                cumulative_deaths: record.deaths,
                cumulative_cases_per_100k: 0.0,
                cumulative_deaths_per_100k: 0.0,

                daily_cases,
                daily_deaths,
                daily_cases_per_100k: 0.0,
                daily_deaths_per_100k: 0.0,

                rolling_average_cases: None,
                rolling_average_deaths: None,
                rolling_average_cases_per_100k: None,
                rolling_average_deaths_per_100k: None,

                reporting_correction,
                inferred_record: false,
            }); // Please work ):

            // Save the counts for the next iteration.
            previous_cases = current_cases;
            previous_deaths = current_deaths;

            current_date = current_date.succ_opt().context("Could not advance date")?;
        }
    }
    Ok(processed_records)
}

/*
Function: calculate_rolling_averages
Parameters: records - mutable slice of processed case records
Returns: N/A
Description: calculates trailing 7 day / 1 week averages for daily cases and deaths, including reporting corrections.
Records must be grouped by FIPS and sorted by date first.
*/
pub fn calculate_rolling_averages(records: &mut [ProcessedCaseRecord]) {
    const WEEK_AVG: usize = 7;

    for i in 0..records.len() {
        // Reset averages before calculating
        records[i].rolling_average_cases = None;
        records[i].rolling_average_deaths = None;

        // check if at least 7 records are available
        if i < WEEK_AVG - 1 {
            continue;
        }

        let start = i + 1 - WEEK_AVG;

        // skip calculating averages across different states
        if records[start].fips != records[i].fips {
            continue;
        }

        let window = &records[start..=i];

        // Calculate the sum of cases and deaths.
        let total_cases: i64 = window.iter().map(|record| record.daily_cases).sum();
        let total_deaths: i64 = window.iter().map(|record| record.daily_deaths).sum();

        records[i].rolling_average_cases = Some(total_cases as f64 / WEEK_AVG as f64);

        records[i].rolling_average_deaths = Some(total_deaths as f64 / WEEK_AVG as f64);
    }
}

/*
Function: normalize_cases
Parameters: records - mutable slice of processed COVID records
            populations - slice of processed population records
Returns: successful completion or an error
Description: match historical records with their respective state populations and calculat rates per 100,000 residents.
*/
pub fn normalize_cases(
    records: &mut [ProcessedCaseRecord],
    populations: &[ProcessedPopulationRecord],
) -> Result<()> {
    let mut population_map = BTreeMap::new();
    const NORMALIZED_COUNT: f64 = 100_000.0;

    for record in populations {
        population_map.insert(record.fips.as_str(), record.population);
    }

    for record in records {
        let population = population_map
            .get(record.fips.as_str())
            .context(format!("Missing population for {}", record.state))?;

        record.population = *population;

        let scale = NORMALIZED_COUNT / record.population as f64;

        record.cumulative_cases_per_100k = record.cumulative_cases as f64 * scale;
        record.cumulative_deaths_per_100k = record.cumulative_deaths as f64 * scale;
        record.daily_cases_per_100k = record.daily_cases as f64 * scale;
        record.daily_deaths_per_100k = record.daily_deaths as f64 * scale;
        record.rolling_average_cases_per_100k =
            record.rolling_average_cases.map(|average| average * scale);
        record.rolling_average_deaths_per_100k =
            record.rolling_average_deaths.map(|average| average * scale);
    }

    Ok(())
}

// hi
