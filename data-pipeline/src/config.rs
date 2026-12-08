use std::path::PathBuf;

pub fn raw_cases_path() -> PathBuf {
    PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../data/rawData/us-states.csv")
}

pub fn raw_population_path() -> PathBuf {
    PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../data/rawData/NST-EST2025-ALLDATA.csv")
}

pub fn processed_data_path() -> PathBuf {
    PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../data/processed")
}

pub fn model_data_path() -> PathBuf {
    PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../data")
}

pub fn raw_vaccinations_path() -> PathBuf {
    PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../data/rawData/vaccinations.csv")
}

pub fn raw_health_path() -> PathBuf {
    PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../data/rawData/brfss.csv")
}

pub fn raw_behavior_path() -> PathBuf {
    PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../data/rawData/health-behavior.csv")
}
