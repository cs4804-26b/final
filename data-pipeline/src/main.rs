mod behavior;
mod cases;
mod config;
mod export;
mod geography_to_fips;
mod health;
mod model_data;
mod population;
mod state_factors;
mod types;
mod vaccinations;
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
    let vaccination_path = config::raw_vaccinations_path();
    let vaccination_records = vaccinations::load_vaccinations(&vaccination_path)?;
    let processed_vaccinations =
        vaccinations::process_vaccinations(&vaccination_records, &processed_population)?;

    let health_path = config::raw_health_path();
    let health_records = health::load_health(&health_path)?;
    let processed_health = health::process_health(&health_records, &processed_population)?;

    let model_population = model_data::prepare_model_population(&processed_population);
    let model_cases = model_data::prepare_model_cases(&processed_records, &model_population)?;
    let model_vaccinations = model_data::prepare_model_vaccinations(&processed_vaccinations);

    let behavior_path = config::raw_behavior_path();
    let behavior_records = behavior::load_behavior(&behavior_path)?;
    let processed_behavior = behavior::process_behavior(&behavior_records, &processed_population)?;

    let processed_state_factors = state_factors::process_state_factors(
        &processed_health,
        &processed_behavior,
        &processed_population,
    )?;
    let model_state_factors = model_data::prepare_model_state_factors(&processed_state_factors);

    let output_directory = config::processed_data_path();
    export::export_cases(&processed_records, &output_directory)?;
    export::export_population(&processed_population, &output_directory)?;

    let model_directory = config::model_data_path();

    export::export_json(&model_population, &model_directory.join("population.json"))?;
    export::export_json(&model_cases, &model_directory.join("cases_daily.json"))?;

    export::export_vaccinations(&processed_vaccinations, &output_directory)?;
    export::export_json(
        &model_vaccinations,
        &model_directory.join("vaccinations_daily.json"),
    )?;

    export::export_behavior(&processed_behavior, &output_directory)?;
    export::export_health(&processed_health, &output_directory)?;

    export::export_state_factors(&processed_state_factors, &output_directory)?;
    export::export_json(
        &model_state_factors,
        &model_directory.join("state_factors.json"),
    )?;
    Ok(())
}
