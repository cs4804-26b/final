use std::path::PathBuf;

pub fn raw_cases_path() -> PathBuf {
    PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../data/rawData/us-states.csv")
}

pub fn processed_data_path() -> PathBuf {
    PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../data/processed")
}
