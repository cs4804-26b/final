mod cases;
mod config;
mod export;
mod model_data;
mod population;
mod types;
use anyhow::Result;

fn main() -> Result<()> {
    let path = config::raw_cases_path();
    let records = cases::load_cases(&path)?;

    let mut grouped_records = cases::group_by_state(&records);

    cases::sort_records(&mut grouped_records);
    cases::filter_territories(&mut grouped_records);

    let mut processed_records = cases::process_cases(&grouped_records)?;

    cases::calculate_rolling_averages(&mut processed_records);

    let population_path = config::raw_population_path();
    let population_records = population::load_population(&population_path)?;
    let processed_population = population::process_population(&population_records)?;

    cases::normalize_cases(&mut processed_records, &processed_population)?;

    let model_population = model_data::prepare_model_population(&processed_population);
    let model_cases = model_data::prepare_model_cases(&processed_records, &model_population)?;

    let output_directory = config::processed_data_path();
    export::export_cases(&processed_records, &output_directory)?;
    export::export_population(&processed_population, &output_directory)?;

    let model_directory = config::model_data_path();

    export::export_json(&model_population, &model_directory.join("population.json"))?;
    export::export_json(&model_cases, &model_directory.join("cases_daily.json"))?;

    Ok(())
}
