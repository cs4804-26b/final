# Raw Data

The data in this folder is pulled directly from the NSDUH data codebooks for the 2024 and 2025 survey years.

The codebooks.py file was used to generated the *toc.json files, and the *text.txt files, which are the PDF's table of contents and raw text, respectively.
This data was then fed to an LLM, with the request to generate a script that created json files (\*labels.json) with the category codes for each variable (if relevant).
The script that was generated is attached as nsduh_labels.py

### Data Sources
[2024 Data](https://www.samhsa.gov/data/data-we-collect/nsduh-national-survey-drug-use-and-health/datafiles/2024) and [2024 Codebook](https://www.samhsa.gov/data/system/files/media-puf-file/nsduh-2024-ds0001-info-codebook_v1.pdf)

[2025 Data](https://www.samhsa.gov/data/system/files/media-puf-file/NSDUH-2025-DS0001-info-codebook_v1.pdf) and [2024 Codebook](https://www.samhsa.gov/data/system/files/media-puf-file/nsduh-2025-ds0001-info-codebook_v1.pdf#page=484)
