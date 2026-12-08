use std::fs::{self, File};
use std::io::{BufWriter, Write};
use std::path::Path;

use anyhow::Result;
use serde::Serialize;

use crate::types::{
    ProcessedBehaviorRecord, ProcessedCaseRecord, ProcessedHealthRecord, ProcessedPopulationRecord,
    ProcessedVaccinationRecord, StateFactorsRecord,
};
/*
Function: export_cases_csv
Parameters: records - slice of processed case records
            path - destination CSV file path
Returns: successful completion or an error
Description: serializes processed case records into a CSV file
*/
pub fn export_cases_csv(records: &[ProcessedCaseRecord], path: &Path) -> Result<()> {
    let mut writer = csv::Writer::from_path(path)?;

    for record in records {
        writer.serialize(record)?;
    }

    writer.flush()?;

    Ok(())
}

/*
Function: export_cases_json
Parameters: records - slice of processed case records
            path - destination JSON file path
Returns: successful completion or an error
Description: serializes processed case records into a JSON file
*/
pub fn export_cases_json(records: &[ProcessedCaseRecord], path: &Path) -> Result<()> {
    let file = File::create(path)?;
    let mut writer = BufWriter::new(file);

    serde_json::to_writer_pretty(&mut writer, records)?;

    writer.flush()?;

    Ok(())
}

/*
Function: export_cases
Parameters: records - slice of processed case records
            directory - file path directory
Returns: successful completion or an error
Description: export the processed dataset in both CSV and JSON files
*/
pub fn export_cases(records: &[ProcessedCaseRecord], directory: &Path) -> Result<()> {
    fs::create_dir_all(directory)?;

    let csv_path = directory.join("cases.csv");
    let json_path = directory.join("cases.json");

    export_cases_csv(records, &csv_path)?;
    export_cases_json(records, &json_path)?;

    println!("CSV exported to: {}", csv_path.display());
    println!("JSON exported to: {}", json_path.display());

    Ok(())
}

/*
Function: export_population_csv
Parameters: records - slice of processed population records
            path - destination CSV file path
Returns: successful completion or an error
Description: serializes processed population records into a CSV file.
*/
pub fn export_population_csv(records: &[ProcessedPopulationRecord], path: &Path) -> Result<()> {
    let mut writer = csv::Writer::from_path(path)?;

    for record in records {
        writer.serialize(record)?;
    }

    writer.flush()?;

    Ok(())
}

/*
Function: export_population_json
Parameters: records - slice of processed population records
            path - destination JSON file path
Returns: successful completion or an error
Description: serializes processed population records into a JSON file.
*/
pub fn export_population_json(records: &[ProcessedPopulationRecord], path: &Path) -> Result<()> {
    let file = File::create(path)?;
    let mut writer = BufWriter::new(file);

    serde_json::to_writer_pretty(&mut writer, records)?;

    writer.flush()?;

    Ok(())
}

/*
Function: export_population
Parameters: records - slice of processed population records
            directory - destination output directory
Returns: successful completion or an error
Description: Exports processed population data in CSV and JSON formats.
*/
pub fn export_population(records: &[ProcessedPopulationRecord], directory: &Path) -> Result<()> {
    fs::create_dir_all(directory)?;

    let csv_path = directory.join("population.csv");
    let json_path = directory.join("population.json");

    export_population_csv(records, &csv_path)?;
    export_population_json(records, &json_path)?;

    println!("CSV exported to: {}", csv_path.display());
    println!("JSON exported to: {}", json_path.display());

    Ok(())
}

/*
Function: export_json
Parameters: data - serializable data
            path - destination output directory
Returns: successful completion or an error
Description: Exports any serializable dataset to a JSON file.
*/
pub fn export_json<T: Serialize>(data: &T, path: &Path) -> Result<()> {
    let file = File::create(path)?;
    let mut writer = BufWriter::new(file);

    serde_json::to_writer_pretty(&mut writer, data)?;

    writer.flush()?;
    Ok(())
}

/*
Function: export_vaccinations_csv
Parameters: records - slice of processed vaccination records
            path - destination CSV file path
Returns: successful completion or an error
Description: serializes vaccination records into a CSV file
*/
pub fn export_vaccinations_csv(records: &[ProcessedVaccinationRecord], path: &Path) -> Result<()> {
    let mut writer = csv::Writer::from_path(path)?;

    for record in records {
        writer.serialize(record)?;
    }

    writer.flush()?;

    Ok(())
}

/*
Function: export_vaccinations
Parameters: records - slice of processed vaccination records
            directory - destination output directory
Returns: successful completion or an error
Description: exports processed vaccination data as CSV and JSON
*/
pub fn export_vaccinations(records: &[ProcessedVaccinationRecord], directory: &Path) -> Result<()> {
    fs::create_dir_all(directory)?;

    let csv_path = directory.join("vaccinations.csv");
    let json_path = directory.join("vaccinations.json");

    export_vaccinations_csv(records, &csv_path)?;
    export_json(&records, &json_path)?;

    println!("CSV exported to: {}", csv_path.display());
    println!("JSON exported to: {}", json_path.display());

    Ok(())
}

/*
Function: export_health_csv
Parameters: records - slice of processed health records
            path - destination CSV file path
Returns: successful completion or an error
Description: serializes processed health records into CSV file
*/
pub fn export_health_csv(records: &[ProcessedHealthRecord], path: &Path) -> Result<()> {
    let mut writer = csv::Writer::from_path(path)?;

    for record in records {
        writer.serialize(record)?;
    }

    writer.flush()?;

    Ok(())
}

/*
Function: export_health
Parameters: records - slice of processed health records
            directory - destination output directory
Returns: successful completion or an error
Description: exports processed health data as CSV and JSON.
*/
pub fn export_health(records: &[ProcessedHealthRecord], directory: &Path) -> Result<()> {
    fs::create_dir_all(directory)?;

    let csv_path = directory.join("health.csv");
    let json_path = directory.join("health.json");

    export_health_csv(records, &csv_path)?;
    export_json(&records, &json_path)?;

    println!("CSV exported to: {}", csv_path.display());
    println!("JSON exported to: {}", json_path.display());

    Ok(())
}

/*
Function: export_behavior_csv
Parameters: records - slice of processed behavior records
            path - destination CSV file path
Returns: successful completion or an error
Description: serializes processed behavior records into CSV
*/
pub fn export_behavior_csv(records: &[ProcessedBehaviorRecord], path: &Path) -> Result<()> {
    let mut writer = csv::Writer::from_path(path)?;

    for record in records {
        writer.serialize(record)?;
    }

    writer.flush()?;

    Ok(())
}

/*
Function: export_behavior
Parameters: records - slice of processed behavior records
            directory - destination output directory
Returns: successful completion or an error
Description: exports processed behavioral data as CSV and JSON
*/
pub fn export_behavior(records: &[ProcessedBehaviorRecord], directory: &Path) -> Result<()> {
    fs::create_dir_all(directory)?;

    let csv_path = directory.join("behavior.csv");
    let json_path = directory.join("behavior.json");

    export_behavior_csv(records, &csv_path)?;
    export_json(&records, &json_path)?;

    println!("CSV exported to: {}", csv_path.display());
    println!("JSON exported to: {}", json_path.display());

    Ok(())
}

/*
Function: export_state_factors
Parameters: records - slice of state factor records
            directory - destination output directory
Returns: successful completion or an error
Description: exports derived state factors as CSV and JSON.
*/
pub fn export_state_factors(records: &[StateFactorsRecord], directory: &Path) -> Result<()> {
    fs::create_dir_all(directory)?;

    let csv_path = directory.join("state_factors.csv");
    let json_path = directory.join("state_factors.json");

    let mut writer = csv::Writer::from_path(&csv_path)?;

    for record in records {
        writer.serialize(record)?;
    }

    writer.flush()?;

    export_json(&records, &json_path)?;

    println!("CSV exported to: {}", csv_path.display());
    println!("JSON exported to: {}", json_path.display());

    Ok(())
}
