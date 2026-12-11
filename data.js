const data = [
    {"state": "California", "flavor": "Tobacco", "date": "2022-12-04", "units_thousands": 204.2, "share": 24.4, "page": 3, "approximate": false},
    {"state": "California", "flavor": "Tobacco", "date": "2026-06-14", "units_thousands": 248.9, "share": 86.2, "page": 3, "approximate": false},
    {"state": "California", "flavor": "Menthol", "date": "2022-12-04", "units_thousands": 209.5, "share": 25.1, "page": 3, "approximate": false},
    {"state": "California", "flavor": "Menthol", "date": "2026-06-14", "units_thousands": 6.1, "share": 2.1, "page": 3, "approximate": false},
    {"state": "California", "flavor": "Mint", "date": "2022-12-04", "units_thousands": 67.9, "share": 8.1, "page": 3, "approximate": false},
    {"state": "California", "flavor": "Mint", "date": "2026-06-14", "units_thousands": 2.7, "share": 0.9, "page": 3, "approximate": false},
    {"state": "California", "flavor": "All Other", "date": "2022-12-04", "units_thousands": 343.5, "share": 41.1, "page": 3, "approximate": false},
    {"state": "California", "flavor": "All Other", "date": "2026-06-14", "units_thousands": 24.0, "share": 8.3, "page": 3, "approximate": false},
    {"state": "California", "flavor": "Clear/Other Cooling", "date": "2026-06-14", "units_thousands": 6.6, "share": 2.3, "page": 3, "approximate": false},
    {"state": "California", "flavor": "Clear/Other Cooling", "date": "2022-12-04", "units_thousands": 7.4, "share": 0.9, "page": 3, "approximate": false},
    {"state": "Colorado", "flavor": "Tobacco", "date": "2020-02-02", "units_thousands": 116.5, "share": 37.1, "page": 6, "approximate": false},
    {"state": "Colorado", "flavor": "Tobacco", "date": "2026-06-14", "units_thousands": 75.9, "share": 34.3, "page": 6, "approximate": false},
    {"state": "Colorado", "flavor": "Menthol", "date": "2020-02-02", "units_thousands": 111.4, "share": 35.5, "page": 6, "approximate": false},
    {"state": "Colorado", "flavor": "Menthol", "date": "2026-06-14", "units_thousands": 113.0, "share": 51.1, "page": 6, "approximate": false},
    {"state": "Colorado", "flavor": "Mint", "date": "2020-02-02", "units_thousands": 24.8, "share": 7.9, "page": 6, "approximate": false},
    {"state": "Colorado", "flavor": "Mint", "date": "2026-06-14", "units_thousands": 4.8, "share": 2.1, "page": 6, "approximate": false},
    {"state": "Colorado", "flavor": "All Other", "date": "2020-02-02", "units_thousands": 61.4, "share": 19.5, "page": 6, "approximate": false},
    {"state": "Colorado", "flavor": "All Other", "date": "2026-06-14", "units_thousands": 26.5, "share": 12.0, "page": 6, "approximate": false},
    {"state": "Colorado", "flavor": "Clear/Other Cooling", "date": "2026-06-14", "units_thousands": 0.05, "share": 0.0, "page": 6, "approximate": false},
    {"state": "Connecticut", "flavor": "Tobacco", "date": "2020-02-02", "units_thousands": 57.1, "share": 19.1, "page": 9, "approximate": false},
    {"state": "Connecticut", "flavor": "Tobacco", "date": "2026-06-14", "units_thousands": 45.8, "share": 13.5, "page": 9, "approximate": false},
    {"state": "Connecticut", "flavor": "Menthol", "date": "2020-02-02", "units_thousands": 77.7, "share": 26.0, "page": 9, "approximate": false},
    {"state": "Connecticut", "flavor": "Menthol", "date": "2026-06-14", "units_thousands": 70.7, "share": 20.8, "page": 9, "approximate": false},
    {"state": "Connecticut", "flavor": "Mint", "date": "2020-02-02", "units_thousands": 34.8, "share": 11.6, "page": 9, "approximate": false},
    {"state": "Connecticut", "flavor": "Mint", "date": "2026-06-14", "units_thousands": 73.8, "share": 21.7, "page": 9, "approximate": false},
    {"state": "Connecticut", "flavor": "All Other", "date": "2020-02-02", "units_thousands": 129.6, "share": 43.3, "page": 9, "approximate": false},
    {"state": "Connecticut", "flavor": "All Other", "date": "2026-06-14", "units_thousands": 147.9, "share": 43.5, "page": 9, "approximate": false},
    {"state": "Connecticut", "flavor": "Clear/Other Cooling", "date": "2026-06-14", "units_thousands": 0.992, "share": 0.3, "page": 9, "approximate": false},
    {"state": "Illinois", "flavor": "Tobacco", "date": "2020-02-02", "units_thousands": 196.8, "share": 28.4, "page": 12, "approximate": false},
    {"state": "Illinois", "flavor": "Tobacco", "date": "2026-06-14", "units_thousands": 118.4, "share": 18.6, "page": 12, "approximate": false},
    {"state": "Illinois", "flavor": "Menthol", "date": "2020-02-02", "units_thousands": 239.8, "share": 34.6, "page": 12, "approximate": false},
    {"state": "Illinois", "flavor": "Menthol", "date": "2026-06-14", "units_thousands": 163.0, "share": 25.7, "page": 12, "approximate": false},
    {"state": "Illinois", "flavor": "Mint", "date": "2020-02-02", "units_thousands": 51.1, "share": 7.4, "page": 12, "approximate": false},
    {"state": "Illinois", "flavor": "Mint", "date": "2026-06-14", "units_thousands": 41.7, "share": 6.6, "page": 12, "approximate": false},
    {"state": "Illinois", "flavor": "All Other", "date": "2020-02-02", "units_thousands": 205.6, "share": 29.7, "page": 12, "approximate": false},
    {"state": "Illinois", "flavor": "All Other", "date": "2026-06-14", "units_thousands": 308.4, "share": 48.5, "page": 12, "approximate": false},
    {"state": "Illinois", "flavor": "Clear/Other Cooling", "date": "2026-06-14", "units_thousands": 3.0, "share": 0.5, "page": 12, "approximate": false},
    {"state": "Maine", "flavor": "Tobacco", "date": "2020-02-02", "units_thousands": 21.7, "share": 27.4, "page": 15, "approximate": false},
    {"state": "Maine", "flavor": "Tobacco", "date": "2026-06-14", "units_thousands": 21.5, "share": 31.2, "page": 15, "approximate": false},
    {"state": "Maine", "flavor": "Menthol", "date": "2020-02-02", "units_thousands": 33.8, "share": 42.7, "page": 15, "approximate": false},
    {"state": "Maine", "flavor": "Menthol", "date": "2026-06-14", "units_thousands": 36.0, "share": 52.1, "page": 15, "approximate": false},
    {"state": "Maine", "flavor": "Mint", "date": "2020-02-02", "units_thousands": 5.2, "share": 6.6, "page": 15, "approximate": false},
    {"state": "Maine", "flavor": "Mint", "date": "2026-06-14", "units_thousands": 1.5, "share": 2.1, "page": 15, "approximate": false},
    {"state": "Maine", "flavor": "All Other", "date": "2020-02-02", "units_thousands": 18.5, "share": 23.4, "page": 15, "approximate": false},
    {"state": "Maine", "flavor": "All Other", "date": "2026-06-14", "units_thousands": 8.9, "share": 12.9, "page": 15, "approximate": false},
    {"state": "Maine", "flavor": "Clear/Other Cooling", "date": "2026-06-14", "units_thousands": 0, "share": 0, "page": 15, "approximate": true},
    {"state": "Maryland", "flavor": "Tobacco", "date": "2020-02-02", "units_thousands": 60.5, "share": 26.1, "page": 18, "approximate": false},
    {"state": "Maryland", "flavor": "Tobacco", "date": "2026-06-14", "units_thousands": 33.1, "share": 10.2, "page": 18, "approximate": false},
    {"state": "Maryland", "flavor": "Menthol", "date": "2020-02-02", "units_thousands": 99.9, "share": 43.1, "page": 18, "approximate": false},
    {"state": "Maryland", "flavor": "Menthol", "date": "2026-06-14", "units_thousands": 107.0, "share": 32.9, "page": 18, "approximate": false},
    {"state": "Maryland", "flavor": "Mint", "date": "2020-02-02", "units_thousands": 32.8, "share": 14.1, "page": 18, "approximate": false},
    {"state": "Maryland", "flavor": "Mint", "date": "2026-06-14", "units_thousands": 12.6, "share": 3.9, "page": 18, "approximate": false},
    {"state": "Maryland", "flavor": "All Other", "date": "2020-02-02", "units_thousands": 38.4, "share": 16.6, "page": 18, "approximate": false},
    {"state": "Maryland", "flavor": "All Other", "date": "2026-06-14", "units_thousands": 172.1, "share": 53.0, "page": 18, "approximate": false},
    {"state": "Maryland", "flavor": "Clear/Other Cooling", "date": "2026-06-14", "units_thousands": 0, "share": 0, "page": 18, "approximate": true},
    {"state": "Massachusetts", "flavor": "Tobacco", "date": "2019-09-15", "units_thousands": 135.8, "share": 24.8, "page": 21, "approximate": false},
    {"state": "Massachusetts", "flavor": "Tobacco", "date": "2026-06-14", "units_thousands": 34.1, "share": 49.2, "page": 21, "approximate": false},
    {"state": "Massachusetts", "flavor": "Menthol", "date": "2019-09-15", "units_thousands": 55.5, "share": 10.1, "page": 21, "approximate": false},
    {"state": "Massachusetts", "flavor": "Menthol", "date": "2026-06-14", "units_thousands": 0.558, "share": 0.8, "page": 21, "approximate": false},
    {"state": "Massachusetts", "flavor": "Mint", "date": "2019-09-15", "units_thousands": 324.9, "share": 59.2, "page": 21, "approximate": false},
    {"state": "Massachusetts", "flavor": "Mint", "date": "2026-06-14", "units_thousands": 0.544, "share": 0.8, "page": 21, "approximate": false},
    {"state": "Massachusetts", "flavor": "All Other", "date": "2019-09-15", "units_thousands": 32.4, "share": 5.9, "page": 21, "approximate": false},
    {"state": "Massachusetts", "flavor": "All Other", "date": "2026-06-14", "units_thousands": 1.3, "share": 1.9, "page": 21, "approximate": false},
    {"state": "Massachusetts", "flavor": "Clear/Other Cooling", "date": "2026-06-14", "units_thousands": 26.0, "share": 37.6, "page": 21, "approximate": false},
    {"state": "Michigan", "flavor": "Tobacco", "date": "2020-02-02", "units_thousands": 135.5, "share": 42.4, "page": 24, "approximate": false},
    {"state": "Michigan", "flavor": "Tobacco", "date": "2026-06-14", "units_thousands": 93.9, "share": 7.0, "page": 24, "approximate": false},
    {"state": "Michigan", "flavor": "Menthol", "date": "2020-02-02", "units_thousands": 94.6, "share": 29.6, "page": 24, "approximate": false},
    {"state": "Michigan", "flavor": "Menthol", "date": "2026-06-14", "units_thousands": 124.7, "share": 9.3, "page": 24, "approximate": false},
    {"state": "Michigan", "flavor": "Mint", "date": "2020-02-02", "units_thousands": 31.1, "share": 9.7, "page": 24, "approximate": false},
    {"state": "Michigan", "flavor": "Mint", "date": "2026-06-14", "units_thousands": 215.6, "share": 16.0, "page": 24, "approximate": false},
    {"state": "Michigan", "flavor": "All Other", "date": "2020-02-02", "units_thousands": 57.0, "share": 17.9, "page": 24, "approximate": false},
    {"state": "Michigan", "flavor": "All Other", "date": "2026-06-14", "units_thousands": 907.7, "share": 67.6, "page": 24, "approximate": false},
    {"state": "Michigan", "flavor": "Clear/Other Cooling", "date": "2026-06-14", "units_thousands": 0, "share": 0, "page": 24, "approximate": true},
    {"state": "Minnesota", "flavor": "Tobacco", "date": "2020-02-02", "units_thousands": 31.0, "share": 37.7, "page": 27, "approximate": false},
    {"state": "Minnesota", "flavor": "Tobacco", "date": "2026-06-14", "units_thousands": 20.2, "share": 15.7, "page": 27, "approximate": false},
    {"state": "Minnesota", "flavor": "Menthol", "date": "2020-02-02", "units_thousands": 34.3, "share": 41.7, "page": 27, "approximate": false},
    {"state": "Minnesota", "flavor": "Menthol", "date": "2026-06-14", "units_thousands": 19.0, "share": 14.8, "page": 27, "approximate": false},
    {"state": "Minnesota", "flavor": "Mint", "date": "2020-02-02", "units_thousands": 4.0, "share": 4.9, "page": 27, "approximate": false},
    {"state": "Minnesota", "flavor": "Mint", "date": "2026-06-14", "units_thousands": 23.5, "share": 18.2, "page": 27, "approximate": false},
    {"state": "Minnesota", "flavor": "All Other", "date": "2020-02-02", "units_thousands": 12.8, "share": 15.6, "page": 27, "approximate": false},
    {"state": "Minnesota", "flavor": "All Other", "date": "2026-06-14", "units_thousands": 63.5, "share": 49.3, "page": 27, "approximate": false},
    {"state": "Minnesota", "flavor": "Clear/Other Cooling", "date": "2026-06-14", "units_thousands": 2.5, "share": 1.9, "page": 27, "approximate": false},
    {"state": "Nevada", "flavor": "Tobacco", "date": "2020-02-02", "units_thousands": 29.6, "share": 30.2, "page": 30, "approximate": false},
    {"state": "Nevada", "flavor": "Tobacco", "date": "2026-06-14", "units_thousands": 21.0, "share": 26.2, "page": 30, "approximate": false},
    {"state": "Nevada", "flavor": "Menthol", "date": "2020-02-02", "units_thousands": 32.5, "share": 33.2, "page": 30, "approximate": false},
    {"state": "Nevada", "flavor": "Menthol", "date": "2026-06-14", "units_thousands": 27.0, "share": 33.7, "page": 30, "approximate": false},
    {"state": "Nevada", "flavor": "Mint", "date": "2020-02-02", "units_thousands": 9.6, "share": 9.8, "page": 30, "approximate": false},
    {"state": "Nevada", "flavor": "Mint", "date": "2026-06-14", "units_thousands": 2.2, "share": 2.7, "page": 30, "approximate": false},
    {"state": "Nevada", "flavor": "All Other", "date": "2020-02-02", "units_thousands": 26.0, "share": 26.6, "page": 30, "approximate": false},
    {"state": "Nevada", "flavor": "All Other", "date": "2026-06-14", "units_thousands": 29.7, "share": 37.1, "page": 30, "approximate": false},
    {"state": "Nevada", "flavor": "Clear/Other Cooling", "date": "2026-06-14", "units_thousands": 0, "share": 0, "page": 30, "approximate": true},
    {"state": "New Hampshire", "flavor": "Tobacco", "date": "2020-02-02", "units_thousands": 48.2, "share": 28.1, "page": 33, "approximate": false},
    {"state": "New Hampshire", "flavor": "Tobacco", "date": "2026-06-14", "units_thousands": 48.19, "share": 28.3, "page": 33, "approximate": false},
    {"state": "New Hampshire", "flavor": "Menthol", "date": "2020-02-02", "units_thousands": 72.3, "share": 42.1, "page": 33, "approximate": false},
    {"state": "New Hampshire", "flavor": "Menthol", "date": "2026-06-14", "units_thousands": 64.6, "share": 38.0, "page": 33, "approximate": false},
    {"state": "New Hampshire", "flavor": "Mint", "date": "2020-02-02", "units_thousands": 21.0, "share": 12.3, "page": 33, "approximate": false},
    {"state": "New Hampshire", "flavor": "Mint", "date": "2026-06-14", "units_thousands": 8.3, "share": 4.9, "page": 33, "approximate": false},
    {"state": "New Hampshire", "flavor": "All Other", "date": "2020-02-02", "units_thousands": 30.0, "share": 17.5, "page": 33, "approximate": false},
    {"state": "New Hampshire", "flavor": "All Other", "date": "2026-06-14", "units_thousands": 46.6, "share": 27.4, "page": 33, "approximate": false},
    {"state": "New Hampshire", "flavor": "Clear/Other Cooling", "date": "2026-06-14", "units_thousands": 1.7, "share": 1.0, "page": 33, "approximate": false},
    {"state": "New York", "flavor": "Tobacco", "date": "2020-05-24", "units_thousands": 580.5, "share": 35.0, "page": 36, "approximate": false},
    {"state": "New York", "flavor": "Tobacco", "date": "2026-06-14", "units_thousands": 373.0, "share": 55.1, "page": 36, "approximate": false},
    {"state": "New York", "flavor": "Menthol", "date": "2020-05-24", "units_thousands": 575.4, "share": 34.7, "page": 36, "approximate": false},
    {"state": "New York", "flavor": "Menthol", "date": "2026-06-14", "units_thousands": 160.0, "share": 23.6, "page": 36, "approximate": false},
    {"state": "New York", "flavor": "Mint", "date": "2020-05-24", "units_thousands": 91.7, "share": 5.5, "page": 36, "approximate": false},
    {"state": "New York", "flavor": "Mint", "date": "2026-06-14", "units_thousands": 22.7, "share": 3.4, "page": 36, "approximate": false},
    {"state": "New York", "flavor": "All Other", "date": "2020-05-24", "units_thousands": 410.0, "share": 24.7, "page": 36, "approximate": false},
    {"state": "New York", "flavor": "All Other", "date": "2026-06-14", "units_thousands": 100.1, "share": 14.8, "page": 36, "approximate": false},
    {"state": "New York", "flavor": "Clear/Other Cooling", "date": "2026-06-14", "units_thousands": 13.9, "share": 2.1, "page": 36, "approximate": false},
    {"state": "Oregon", "flavor": "Tobacco", "date": "2020-02-02", "units_thousands": 56.5, "share": 30.3, "page": 39, "approximate": false},
    {"state": "Oregon", "flavor": "Tobacco", "date": "2026-06-14", "units_thousands": 35.3, "share": 14.0, "page": 39, "approximate": false},
    {"state": "Oregon", "flavor": "Menthol", "date": "2020-02-02", "units_thousands": 77.4, "share": 41.5, "page": 39, "approximate": false},
    {"state": "Oregon", "flavor": "Menthol", "date": "2026-06-14", "units_thousands": 71.5, "share": 28.3, "page": 39, "approximate": false},
    {"state": "Oregon", "flavor": "Mint", "date": "2020-02-02", "units_thousands": 34.3, "share": 18.4, "page": 39, "approximate": false},
    {"state": "Oregon", "flavor": "Mint", "date": "2026-06-14", "units_thousands": 7.9, "share": 3.1, "page": 39, "approximate": false},
    {"state": "Oregon", "flavor": "All Other", "date": "2020-02-02", "units_thousands": 18.3, "share": 9.8, "page": 39, "approximate": false},
    {"state": "Oregon", "flavor": "All Other", "date": "2026-06-14", "units_thousands": 137.6, "share": 54.5, "page": 39, "approximate": false},
    {"state": "Oregon", "flavor": "Clear/Other Cooling", "date": "2026-06-14", "units_thousands": 0.003, "share": 0.0, "page": 39, "approximate": false},
    {"state": "Rhode Island", "flavor": "Tobacco", "date": "2019-09-15", "units_thousands": 22.6, "share": 23.3, "page": 42, "approximate": false},
    {"state": "Rhode Island", "flavor": "Tobacco", "date": "2026-06-14", "units_thousands": 35.5, "share": 57.9, "page": 42, "approximate": false},
    {"state": "Rhode Island", "flavor": "Menthol", "date": "2019-09-15", "units_thousands": 12.1, "share": 12.4, "page": 42, "approximate": true},
    {"state": "Rhode Island", "flavor": "Menthol", "date": "2026-06-14", "units_thousands": 24.9, "share": 40.7, "page": 42, "approximate": false},
    {"state": "Rhode Island", "flavor": "Mint", "date": "2019-09-15", "units_thousands": 53.8, "share": 55.3, "page": 42, "approximate": false},
    {"state": "Rhode Island", "flavor": "Mint", "date": "2026-06-14", "units_thousands": 0.05, "share": 0.0, "page": 42, "approximate": false},
    {"state": "Rhode Island", "flavor": "All Other", "date": "2019-09-15", "units_thousands": 8.7, "share": 9.0, "page": 42, "approximate": false},
    {"state": "Rhode Island", "flavor": "All Other", "date": "2026-06-14", "units_thousands": 0.547, "share": 0.9, "page": 42, "approximate": false},
    {"state": "Rhode Island", "flavor": "Clear/Other Cooling", "date": "2026-06-14", "units_thousands": 0.248, "share": 0.4, "page": 42, "approximate": false},
    {"state": "Utah", "flavor": "Tobacco", "date": "2020-06-21", "units_thousands": 47.1, "share": 32.6, "page": 45, "approximate": false},
    {"state": "Utah", "flavor": "Tobacco", "date": "2026-06-14", "units_thousands": 13.0, "share": 28.3, "page": 45, "approximate": false},
    {"state": "Utah", "flavor": "Menthol", "date": "2020-06-21", "units_thousands": 67.8, "share": 47.0, "page": 45, "approximate": false},
    {"state": "Utah", "flavor": "Menthol", "date": "2026-06-14", "units_thousands": 32.9, "share": 71.7, "page": 45, "approximate": false},
    {"state": "Utah", "flavor": "Mint", "date": "2020-06-21", "units_thousands": 2.5, "share": 1.7, "page": 45, "approximate": false},
    {"state": "Utah", "flavor": "Mint", "date": "2026-06-14", "units_thousands": 0.001, "share": 0.0, "page": 45, "approximate": false},
    {"state": "Utah", "flavor": "All Other", "date": "2020-06-21", "units_thousands": 26.6, "share": 18.4, "page": 45, "approximate": false},
    {"state": "Utah", "flavor": "All Other", "date": "2026-06-14", "units_thousands": 0.004, "share": 0.0, "page": 45, "approximate": false},
    {"state": "Utah", "flavor": "Clear/Other Cooling", "date": "2026-06-14", "units_thousands": 0, "share": 0, "page": 45, "approximate": true},
    {"state": "Vermont", "flavor": "Tobacco", "date": "2020-02-02", "units_thousands": 14.5, "share": 29.7, "page": 48, "approximate": false},
    {"state": "Vermont", "flavor": "Tobacco", "date": "2026-06-14", "units_thousands": 7.6, "share": 5.9, "page": 48, "approximate": false},
    {"state": "Vermont", "flavor": "Menthol", "date": "2020-02-02", "units_thousands": 13.0, "share": 26.5, "page": 48, "approximate": false},
    {"state": "Vermont", "flavor": "Menthol", "date": "2026-06-14", "units_thousands": 4.0, "share": 3.2, "page": 48, "approximate": false},
    {"state": "Vermont", "flavor": "Mint", "date": "2020-02-02", "units_thousands": 8.6, "share": 17.5, "page": 48, "approximate": false},
    {"state": "Vermont", "flavor": "Mint", "date": "2026-06-14", "units_thousands": 38.1, "share": 29.7, "page": 48, "approximate": false},
    {"state": "Vermont", "flavor": "All Other", "date": "2020-02-02", "units_thousands": 12.9, "share": 26.3, "page": 48, "approximate": false},
    {"state": "Vermont", "flavor": "All Other", "date": "2026-06-14", "units_thousands": 77.5, "share": 60.5, "page": 48, "approximate": false},
    {"state": "Vermont", "flavor": "Clear/Other Cooling", "date": "2026-06-14", "units_thousands": 0.637, "share": 0.5, "page": 48, "approximate": false},
    {"state": "Washington", "flavor": "Tobacco", "date": "2020-02-02", "units_thousands": 152.0, "share": 93.5, "page": 51, "approximate": false},
    {"state": "Washington", "flavor": "Tobacco", "date": "2026-06-14", "units_thousands": 58.3, "share": 17.4, "page": 51, "approximate": false},
    {"state": "Washington", "flavor": "Menthol", "date": "2020-02-02", "units_thousands": 5.0, "share": 3.1, "page": 51, "approximate": false},
    {"state": "Washington", "flavor": "Menthol", "date": "2026-06-14", "units_thousands": 60.4, "share": 18.0, "page": 51, "approximate": false},
    {"state": "Washington", "flavor": "Mint", "date": "2020-02-02", "units_thousands": 4.2, "share": 2.6, "page": 51, "approximate": false},
    {"state": "Washington", "flavor": "Mint", "date": "2026-06-14", "units_thousands": 14.8, "share": 4.4, "page": 51, "approximate": false},
    {"state": "Washington", "flavor": "All Other", "date": "2020-02-02", "units_thousands": 1.5, "share": 0.9, "page": 51, "approximate": false},
    {"state": "Washington", "flavor": "All Other", "date": "2026-06-14", "units_thousands": 200.3, "share": 59.8, "page": 51, "approximate": false},
    {"state": "Washington", "flavor": "Clear/Other Cooling", "date": "2026-06-14", "units_thousands": 0, "share": 0, "page": 51, "approximate": true}
];

// America’s Health Rankings / CDC BRFSS 2025; null means unavailable.
const prevalence = {
    "AK": 9.5,
    "AL": 9.2,
    "AR": 10.5,
    "AZ": 8.3,
    "CA": null,
    "CO": 8.3,
    "CT": 6.5,
    "DC": 5.2,
    "DE": 7.1,
    "FL": 7.9,
    "GA": 7.7,
    "HI": 10.2,
    "IA": 8.9,
    "ID": 7.3,
    "IL": 6.6,
    "IN": 8.3,
    "KS": 8.9,
    "KY": 10.4,
    "LA": 10.4,
    "MA": 5.3,
    "MD": 5.9,
    "ME": 6.4,
    "MI": 9.6,
    "MN": 7.3,
    "MO": 8.7,
    "MS": null,
    "MT": 8.9,
    "NC": 6.1,
    "ND": 7.8,
    "NE": 8.4,
    "NH": 6.9,
    "NJ": 5.9,
    "NM": 7.8,
    "NV": null,
    "NY": 6.1,
    "OH": 8.8,
    "OK": 10.1,
    "OR": 8.2,
    "PA": 7.6,
    "RI": 6.0,
    "SC": 10.4,
    "SD": 8.7,
    "TN": 8.8,
    "TX": 8.0,
    "UT": 6.4,
    "VA": 6.8,
    "VT": 6.5,
    "WA": 7.1,
    "WI": 8.6,
    "WV": 10.9,
    "WY": 9.2
};
const nationalPrevalence = 8.1;

// AHR / BRFSS 2024, and SAMHSA NSDUH Table 18.
const prevalence2024 = {
  "MD": 5.1,
  "CT": 5.6,
  "MA": 5.6,
  "NH": 5.7,
  "VT": 5.9,
  "NJ": 6.1,
  "NY": 6.3,
  "FL": 6.4,
  "CA": 6.5,
  "ME": 6.5,
  "DE": 6.6,
  "IL": 6.8,
  "UT": 6.9,
  "RI": 7.0,
  "MN": 7.1,
  "VA": 7.2,
  "NC": 7.3,
  "GA": 7.6,
  "ND": 7.6,
  "PA": 7.6,
  "WA": 7.6,
  "OR": 7.8,
  "TX": 7.9,
  "ID": 8.0,
  "SD": 8.0,
  "MO": 8.2,
  "MS": 8.2,
  "NM": 8.2,
  "NE": 8.3,
  "WI": 8.3,
  "AK": 8.4,
  "AZ": 8.5,
  "SC": 8.5,
  "CO": 8.8,
  "IA": 8.9,
  "OH": 9.0,
  "IN": 9.2,
  "HI": 9.3,
  "NV": 9.3,
  "KS": 9.4,
  "MT": 9.5,
  "LA": 9.6,
  "MI": 9.8,
  "AL": 9.9,
  "WV": 10.5,
  "AR": 10.7,
  "KY": 10.7,
  "WY": 10.7,
  "OK": 10.8,
  "US": 8.0,
  "DC": 4.8,
  "TN": null
};
const agePrevalence = {
  "US": {
    "2022-2023": {
      "12+": 8.86,
      "12-17": 6.82,
      "18-25": 24.04,
      "26+": 6.75,
      "18+": 9.07
    },
    "2023-2024": {
      "12+": 9.49,
      "12-17": 6.39,
      "18-25": 23.92,
      "26+": 7.64,
      "18+": 9.8
    }
  },
  "AL": {
    "2022-2023": {
      "12+": 11.33,
      "12-17": 8.55,
      "18-25": 27.82,
      "26+": 9.0,
      "18+": 11.61
    },
    "2023-2024": {
      "12+": 13.73,
      "12-17": 9.27,
      "18-25": 27.1,
      "26+": 12.12,
      "18+": 14.18
    }
  },
  "AK": {
    "2022-2023": {
      "12+": 9.09,
      "12-17": 7.16,
      "18-25": 24.7,
      "26+": 7.14,
      "18+": 9.31
    },
    "2023-2024": {
      "12+": 10.49,
      "12-17": 6.0,
      "18-25": 24.76,
      "26+": 9.05,
      "18+": 10.98
    }
  },
  "AZ": {
    "2022-2023": {
      "12+": 8.54,
      "12-17": 6.24,
      "18-25": 21.43,
      "26+": 6.75,
      "18+": 8.78
    },
    "2023-2024": {
      "12+": 9.34,
      "12-17": 5.86,
      "18-25": 20.41,
      "26+": 7.99,
      "18+": 9.68
    }
  },
  "AR": {
    "2022-2023": {
      "12+": 11.71,
      "12-17": 9.08,
      "18-25": 29.42,
      "26+": 9.18,
      "18+": 12.0
    },
    "2023-2024": {
      "12+": 13.34,
      "12-17": 9.17,
      "18-25": 30.16,
      "26+": 11.17,
      "18+": 13.79
    }
  },
  "CA": {
    "2022-2023": {
      "12+": 6.6,
      "12-17": 4.69,
      "18-25": 16.85,
      "26+": 5.23,
      "18+": 6.79
    },
    "2023-2024": {
      "12+": 7.06,
      "12-17": 4.75,
      "18-25": 18.1,
      "26+": 5.64,
      "18+": 7.3
    }
  },
  "CO": {
    "2022-2023": {
      "12+": 9.51,
      "12-17": 6.96,
      "18-25": 24.15,
      "26+": 7.53,
      "18+": 9.76
    },
    "2023-2024": {
      "12+": 10.31,
      "12-17": 6.94,
      "18-25": 23.38,
      "26+": 8.69,
      "18+": 10.63
    }
  },
  "CT": {
    "2022-2023": {
      "12+": 8.76,
      "12-17": 6.87,
      "18-25": 26.91,
      "26+": 6.16,
      "18+": 8.93
    },
    "2023-2024": {
      "12+": 10.81,
      "12-17": 9.23,
      "18-25": 28.26,
      "26+": 8.33,
      "18+": 10.96
    }
  },
  "DE": {
    "2022-2023": {
      "12+": 7.91,
      "12-17": 5.93,
      "18-25": 22.34,
      "26+": 6.15,
      "18+": 8.09
    },
    "2023-2024": {
      "12+": 8.8,
      "12-17": 6.99,
      "18-25": 22.67,
      "26+": 7.11,
      "18+": 8.97
    }
  },
  "DC": {
    "2022-2023": {
      "12+": 7.49,
      "12-17": 6.1,
      "18-25": 17.92,
      "26+": 5.79,
      "18+": 7.58
    },
    "2023-2024": {
      "12+": 6.92,
      "12-17": 4.57,
      "18-25": 15.94,
      "26+": 5.56,
      "18+": 7.08
    }
  },
  "FL": {
    "2022-2023": {
      "12+": 8.58,
      "12-17": 7.31,
      "18-25": 25.14,
      "26+": 6.56,
      "18+": 8.69
    },
    "2023-2024": {
      "12+": 8.86,
      "12-17": 6.57,
      "18-25": 24.45,
      "26+": 7.08,
      "18+": 9.06
    }
  },
  "GA": {
    "2022-2023": {
      "12+": 9.34,
      "12-17": 7.28,
      "18-25": 22.31,
      "26+": 7.5,
      "18+": 9.57
    },
    "2023-2024": {
      "12+": 10.57,
      "12-17": 7.19,
      "18-25": 25.94,
      "26+": 8.54,
      "18+": 10.94
    }
  },
  "HI": {
    "2022-2023": {
      "12+": 9.28,
      "12-17": 9.48,
      "18-25": 27.48,
      "26+": 7.05,
      "18+": 9.26
    },
    "2023-2024": {
      "12+": 8.78,
      "12-17": 7.27,
      "18-25": 24.76,
      "26+": 7.03,
      "18+": 8.91
    }
  },
  "ID": {
    "2022-2023": {
      "12+": 12.47,
      "12-17": 7.59,
      "18-25": 30.69,
      "26+": 9.98,
      "18+": 13.04
    },
    "2023-2024": {
      "12+": 12.85,
      "12-17": 6.62,
      "18-25": 29.53,
      "26+": 10.83,
      "18+": 13.57
    }
  },
  "IL": {
    "2022-2023": {
      "12+": 8.73,
      "12-17": 7.87,
      "18-25": 26.4,
      "26+": 6.11,
      "18+": 8.81
    },
    "2023-2024": {
      "12+": 9.36,
      "12-17": 6.68,
      "18-25": 25.4,
      "26+": 7.21,
      "18+": 9.63
    }
  },
  "IN": {
    "2022-2023": {
      "12+": 9.43,
      "12-17": 7.03,
      "18-25": 25.88,
      "26+": 6.95,
      "18+": 9.69
    },
    "2023-2024": {
      "12+": 11.02,
      "12-17": 6.95,
      "18-25": 26.06,
      "26+": 9.01,
      "18+": 11.45
    }
  },
  "IA": {
    "2022-2023": {
      "12+": 8.97,
      "12-17": 8.03,
      "18-25": 26.24,
      "26+": 6.09,
      "18+": 9.07
    },
    "2023-2024": {
      "12+": 10.24,
      "12-17": 6.88,
      "18-25": 26.19,
      "26+": 7.91,
      "18+": 10.6
    }
  },
  "KS": {
    "2022-2023": {
      "12+": 10.27,
      "12-17": 8.2,
      "18-25": 26.86,
      "26+": 7.61,
      "18+": 10.51
    },
    "2023-2024": {
      "12+": 11.11,
      "12-17": 7.97,
      "18-25": 25.48,
      "26+": 9.0,
      "18+": 11.47
    }
  },
  "KY": {
    "2022-2023": {
      "12+": 10.55,
      "12-17": 7.8,
      "18-25": 28.45,
      "26+": 8.13,
      "18+": 10.84
    },
    "2023-2024": {
      "12+": 12.76,
      "12-17": 8.58,
      "18-25": 29.38,
      "26+": 10.72,
      "18+": 13.19
    }
  },
  "LA": {
    "2022-2023": {
      "12+": 11.54,
      "12-17": 7.9,
      "18-25": 27.17,
      "26+": 9.54,
      "18+": 11.93
    },
    "2023-2024": {
      "12+": 13.22,
      "12-17": 8.23,
      "18-25": 28.26,
      "26+": 11.51,
      "18+": 13.76
    }
  },
  "ME": {
    "2022-2023": {
      "12+": 8.78,
      "12-17": 6.91,
      "18-25": 29.31,
      "26+": 6.39,
      "18+": 8.93
    },
    "2023-2024": {
      "12+": 10.28,
      "12-17": 7.38,
      "18-25": 33.69,
      "26+": 7.63,
      "18+": 10.51
    }
  },
  "MD": {
    "2022-2023": {
      "12+": 7.07,
      "12-17": 6.28,
      "18-25": 21.49,
      "26+": 5.11,
      "18+": 7.15
    },
    "2023-2024": {
      "12+": 7.7,
      "12-17": 6.44,
      "18-25": 18.59,
      "26+": 6.31,
      "18+": 7.83
    }
  },
  "MA": {
    "2022-2023": {
      "12+": 7.49,
      "12-17": 7.21,
      "18-25": 22.03,
      "26+": 5.17,
      "18+": 7.52
    },
    "2023-2024": {
      "12+": 7.81,
      "12-17": 5.65,
      "18-25": 22.09,
      "26+": 5.72,
      "18+": 7.99
    }
  },
  "MI": {
    "2022-2023": {
      "12+": 9.77,
      "12-17": 6.25,
      "18-25": 26.73,
      "26+": 7.53,
      "18+": 10.11
    },
    "2023-2024": {
      "12+": 10.85,
      "12-17": 7.46,
      "18-25": 26.78,
      "26+": 8.79,
      "18+": 11.18
    }
  },
  "MN": {
    "2022-2023": {
      "12+": 9.5,
      "12-17": 6.99,
      "18-25": 28.59,
      "26+": 6.91,
      "18+": 9.76
    },
    "2023-2024": {
      "12+": 9.55,
      "12-17": 5.76,
      "18-25": 23.42,
      "26+": 7.92,
      "18+": 9.95
    }
  },
  "MS": {
    "2022-2023": {
      "12+": 11.59,
      "12-17": 8.34,
      "18-25": 30.01,
      "26+": 8.94,
      "18+": 11.95
    },
    "2023-2024": {
      "12+": 12.64,
      "12-17": 9.24,
      "18-25": 26.86,
      "26+": 10.74,
      "18+": 13.02
    }
  },
  "MO": {
    "2022-2023": {
      "12+": 10.04,
      "12-17": 6.84,
      "18-25": 26.26,
      "26+": 7.89,
      "18+": 10.37
    },
    "2023-2024": {
      "12+": 12.1,
      "12-17": 7.31,
      "18-25": 29.96,
      "26+": 9.91,
      "18+": 12.58
    }
  },
  "MT": {
    "2022-2023": {
      "12+": 8.78,
      "12-17": 7.22,
      "18-25": 27.5,
      "26+": 6.11,
      "18+": 8.93
    },
    "2023-2024": {
      "12+": 11.1,
      "12-17": 7.08,
      "18-25": 28.44,
      "26+": 8.96,
      "18+": 11.48
    }
  },
  "NE": {
    "2022-2023": {
      "12+": 9.09,
      "12-17": 6.26,
      "18-25": 23.79,
      "26+": 6.92,
      "18+": 9.41
    },
    "2023-2024": {
      "12+": 10.32,
      "12-17": 5.91,
      "18-25": 25.75,
      "26+": 8.23,
      "18+": 10.82
    }
  },
  "NV": {
    "2022-2023": {
      "12+": 9.23,
      "12-17": 7.75,
      "18-25": 22.88,
      "26+": 7.56,
      "18+": 9.38
    },
    "2023-2024": {
      "12+": 9.66,
      "12-17": 6.64,
      "18-25": 23.06,
      "26+": 8.24,
      "18+": 9.96
    }
  },
  "NH": {
    "2022-2023": {
      "12+": 9.39,
      "12-17": 7.65,
      "18-25": 30.62,
      "26+": 6.65,
      "18+": 9.53
    },
    "2023-2024": {
      "12+": 10.91,
      "12-17": 8.0,
      "18-25": 31.25,
      "26+": 8.42,
      "18+": 11.14
    }
  },
  "NJ": {
    "2022-2023": {
      "12+": 7.41,
      "12-17": 6.07,
      "18-25": 24.51,
      "26+": 5.16,
      "18+": 7.54
    },
    "2023-2024": {
      "12+": 7.97,
      "12-17": 5.77,
      "18-25": 23.77,
      "26+": 6.01,
      "18+": 8.19
    }
  },
  "NM": {
    "2022-2023": {
      "12+": 10.86,
      "12-17": 10.21,
      "18-25": 28.69,
      "26+": 8.13,
      "18+": 10.93
    },
    "2023-2024": {
      "12+": 11.01,
      "12-17": 9.1,
      "18-25": 25.01,
      "26+": 9.06,
      "18+": 11.21
    }
  },
  "NY": {
    "2022-2023": {
      "12+": 7.94,
      "12-17": 7.66,
      "18-25": 22.35,
      "26+": 5.82,
      "18+": 7.96
    },
    "2023-2024": {
      "12+": 7.46,
      "12-17": 5.61,
      "18-25": 22.48,
      "26+": 5.42,
      "18+": 7.62
    }
  },
  "NC": {
    "2022-2023": {
      "12+": 8.96,
      "12-17": 7.0,
      "18-25": 24.34,
      "26+": 6.81,
      "18+": 9.16
    },
    "2023-2024": {
      "12+": 9.77,
      "12-17": 6.61,
      "18-25": 26.24,
      "26+": 7.6,
      "18+": 10.08
    }
  },
  "ND": {
    "2022-2023": {
      "12+": 9.93,
      "12-17": 6.28,
      "18-25": 26.0,
      "26+": 7.23,
      "18+": 10.31
    },
    "2023-2024": {
      "12+": 10.39,
      "12-17": 5.25,
      "18-25": 25.01,
      "26+": 8.18,
      "18+": 10.94
    }
  },
  "OH": {
    "2022-2023": {
      "12+": 10.95,
      "12-17": 8.5,
      "18-25": 32.51,
      "26+": 7.97,
      "18+": 11.19
    },
    "2023-2024": {
      "12+": 11.04,
      "12-17": 7.58,
      "18-25": 29.46,
      "26+": 8.68,
      "18+": 11.39
    }
  },
  "OK": {
    "2022-2023": {
      "12+": 11.27,
      "12-17": 7.29,
      "18-25": 30.9,
      "26+": 8.41,
      "18+": 11.72
    },
    "2023-2024": {
      "12+": 12.49,
      "12-17": 6.86,
      "18-25": 31.59,
      "26+": 9.98,
      "18+": 13.13
    }
  },
  "OR": {
    "2022-2023": {
      "12+": 9.17,
      "12-17": 7.01,
      "18-25": 25.73,
      "26+": 7.07,
      "18+": 9.37
    },
    "2023-2024": {
      "12+": 9.9,
      "12-17": 6.77,
      "18-25": 25.14,
      "26+": 8.12,
      "18+": 10.18
    }
  },
  "PA": {
    "2022-2023": {
      "12+": 8.24,
      "12-17": 6.74,
      "18-25": 23.17,
      "26+": 6.17,
      "18+": 8.38
    },
    "2023-2024": {
      "12+": 8.75,
      "12-17": 6.37,
      "18-25": 23.42,
      "26+": 6.84,
      "18+": 8.97
    }
  },
  "RI": {
    "2022-2023": {
      "12+": 9.23,
      "12-17": 8.31,
      "18-25": 28.16,
      "26+": 6.26,
      "18+": 9.31
    },
    "2023-2024": {
      "12+": 9.76,
      "12-17": 7.23,
      "18-25": 27.23,
      "26+": 7.2,
      "18+": 9.96
    }
  },
  "SC": {
    "2022-2023": {
      "12+": 10.18,
      "12-17": 6.75,
      "18-25": 26.95,
      "26+": 8.08,
      "18+": 10.52
    },
    "2023-2024": {
      "12+": 11.32,
      "12-17": 7.28,
      "18-25": 30.64,
      "26+": 8.94,
      "18+": 11.72
    }
  },
  "SD": {
    "2022-2023": {
      "12+": 10.84,
      "12-17": 7.0,
      "18-25": 29.63,
      "26+": 8.23,
      "18+": 11.27
    },
    "2023-2024": {
      "12+": 11.19,
      "12-17": 6.16,
      "18-25": 26.3,
      "26+": 9.36,
      "18+": 11.74
    }
  },
  "TN": {
    "2022-2023": {
      "12+": 10.45,
      "12-17": 8.68,
      "18-25": 29.02,
      "26+": 7.84,
      "18+": 10.63
    },
    "2023-2024": {
      "12+": 12.05,
      "12-17": 8.06,
      "18-25": 31.63,
      "26+": 9.56,
      "18+": 12.45
    }
  },
  "TX": {
    "2022-2023": {
      "12+": 8.57,
      "12-17": 5.89,
      "18-25": 19.96,
      "26+": 6.95,
      "18+": 8.89
    },
    "2023-2024": {
      "12+": 8.5,
      "12-17": 5.02,
      "18-25": 18.53,
      "26+": 7.24,
      "18+": 8.9
    }
  },
  "UT": {
    "2022-2023": {
      "12+": 8.14,
      "12-17": 3.79,
      "18-25": 18.73,
      "26+": 6.45,
      "18+": 8.74
    },
    "2023-2024": {
      "12+": 8.79,
      "12-17": 3.74,
      "18-25": 18.62,
      "26+": 7.4,
      "18+": 9.48
    }
  },
  "VT": {
    "2022-2023": {
      "12+": 9.52,
      "12-17": 7.34,
      "18-25": 30.02,
      "26+": 6.51,
      "18+": 9.69
    },
    "2023-2024": {
      "12+": 10.29,
      "12-17": 7.4,
      "18-25": 29.47,
      "26+": 7.62,
      "18+": 10.52
    }
  },
  "VA": {
    "2022-2023": {
      "12+": 8.7,
      "12-17": 6.88,
      "18-25": 24.49,
      "26+": 6.48,
      "18+": 8.88
    },
    "2023-2024": {
      "12+": 9.94,
      "12-17": 7.15,
      "18-25": 24.76,
      "26+": 8.01,
      "18+": 10.22
    }
  },
  "WA": {
    "2022-2023": {
      "12+": 8.6,
      "12-17": 6.51,
      "18-25": 24.45,
      "26+": 6.61,
      "18+": 8.8
    },
    "2023-2024": {
      "12+": 8.95,
      "12-17": 5.33,
      "18-25": 21.98,
      "26+": 7.54,
      "18+": 9.29
    }
  },
  "WV": {
    "2022-2023": {
      "12+": 11.2,
      "12-17": 9.07,
      "18-25": 32.51,
      "26+": 8.32,
      "18+": 11.39
    },
    "2023-2024": {
      "12+": 11.57,
      "12-17": 7.85,
      "18-25": 32.12,
      "26+": 9.02,
      "18+": 11.9
    }
  },
  "WI": {
    "2022-2023": {
      "12+": 10.89,
      "12-17": 7.96,
      "18-25": 28.92,
      "26+": 8.39,
      "18+": 11.18
    },
    "2023-2024": {
      "12+": 10.29,
      "12-17": 6.36,
      "18-25": 26.02,
      "26+": 8.27,
      "18+": 10.67
    }
  },
  "WY": {
    "2022-2023": {
      "12+": 12.36,
      "12-17": 8.28,
      "18-25": 34.07,
      "26+": 9.51,
      "18+": 12.8
    },
    "2023-2024": {
      "12+": 13.8,
      "12-17": 7.51,
      "18-25": 32.79,
      "26+": 11.69,
      "18+": 14.47
    }
  }
};

const smokingPrevalence = {"US":{"2022-2023":{"12+":14.1,"12-17":1.28,"18-25":10.67,"26+":16.12,"18+":15.39},"2023-2024":{"12+":13.38,"12-17":1.28,"18-25":10.1,"26+":15.27,"18+":14.58}},"AL":{"2022-2023":{"12+":20.67,"12-17":1.61,"18-25":11.45,"26+":24.41,"18+":22.61},"2023-2024":{"12+":19.72,"12-17":1.54,"18-25":11.04,"26+":23.24,"18+":21.57}},"AK":{"2022-2023":{"12+":13.74,"12-17":1.7,"18-25":15.1,"26+":15.08,"18+":15.09},"2023-2024":{"12+":12.64,"12-17":1.74,"18-25":11.26,"26+":14.21,"18+":13.85}},"AZ":{"2022-2023":{"12+":14.48,"12-17":1.52,"18-25":9.86,"26+":16.74,"18+":15.79},"2023-2024":{"12+":13.76,"12-17":1.39,"18-25":8.82,"26+":15.95,"18+":14.97}},"AR":{"2022-2023":{"12+":19.59,"12-17":1.67,"18-25":12.6,"26+":22.97,"18+":21.52},"2023-2024":{"12+":18.8,"12-17":1.73,"18-25":12.69,"26+":21.9,"18+":20.63}},"CA":{"2022-2023":{"12+":9.15,"12-17":1.07,"18-25":8.14,"26+":10.25,"18+":9.96},"2023-2024":{"12+":9.03,"12-17":1.08,"18-25":7.97,"26+":10.12,"18+":9.83}},"CO":{"2022-2023":{"12+":12.23,"12-17":1.38,"18-25":12.92,"26+":13.33,"18+":13.27},"2023-2024":{"12+":11.01,"12-17":1.43,"18-25":10.95,"26+":12.06,"18+":11.92}},"CT":{"2022-2023":{"12+":12.63,"12-17":0.98,"18-25":10.73,"26+":14.19,"18+":13.73},"2023-2024":{"12+":11.6,"12-17":1.16,"18-25":10.26,"26+":12.91,"18+":12.56}},"DE":{"2022-2023":{"12+":15.6,"12-17":1.56,"18-25":10.92,"26+":17.72,"18+":16.9},"2023-2024":{"12+":14.71,"12-17":1.66,"18-25":10.92,"26+":16.6,"18+":15.92}},"DC":{"2022-2023":{"12+":11.95,"12-17":2.34,"18-25":15.68,"26+":12.04,"18+":12.57},"2023-2024":{"12+":12.01,"12-17":1.97,"18-25":14.54,"26+":12.37,"18+":12.69}},"FL":{"2022-2023":{"12+":12.22,"12-17":0.93,"18-25":9.0,"26+":13.73,"18+":13.19},"2023-2024":{"12+":11.92,"12-17":0.98,"18-25":8.91,"26+":13.37,"18+":12.87}},"GA":{"2022-2023":{"12+":16.23,"12-17":1.31,"18-25":10.33,"26+":19.11,"18+":17.88},"2023-2024":{"12+":16.93,"12-17":1.55,"18-25":13.22,"26+":19.48,"18+":18.61}},"HI":{"2022-2023":{"12+":12.14,"12-17":1.76,"18-25":9.13,"26+":13.54,"18+":13.07},"2023-2024":{"12+":10.09,"12-17":1.41,"18-25":6.81,"26+":11.35,"18+":10.88}},"ID":{"2022-2023":{"12+":12.69,"12-17":1.11,"18-25":13.01,"26+":14.22,"18+":14.03},"2023-2024":{"12+":12.49,"12-17":1.28,"18-25":10.72,"26+":14.31,"18+":13.78}},"IL":{"2022-2023":{"12+":14.38,"12-17":1.59,"18-25":10.03,"26+":16.55,"18+":15.68},"2023-2024":{"12+":13.65,"12-17":1.28,"18-25":9.7,"26+":15.68,"18+":14.89}},"IN":{"2022-2023":{"12+":17.39,"12-17":1.32,"18-25":11.54,"26+":20.41,"18+":19.12},"2023-2024":{"12+":17.12,"12-17":1.42,"18-25":10.68,"26+":20.17,"18+":18.81}},"IA":{"2022-2023":{"12+":15.02,"12-17":1.54,"18-25":12.57,"26+":17.13,"18+":16.45},"2023-2024":{"12+":16.68,"12-17":1.8,"18-25":12.85,"26+":19.18,"18+":18.25}},"KS":{"2022-2023":{"12+":14.93,"12-17":1.73,"18-25":11.38,"26+":17.32,"18+":16.42},"2023-2024":{"12+":13.17,"12-17":1.47,"18-25":9.58,"26+":15.35,"18+":14.49}},"KY":{"2022-2023":{"12+":19.82,"12-17":1.5,"18-25":13.29,"26+":23.01,"18+":21.72},"2023-2024":{"12+":20.04,"12-17":1.67,"18-25":12.96,"26+":23.31,"18+":21.94}},"LA":{"2022-2023":{"12+":20.37,"12-17":1.49,"18-25":12.56,"26+":23.95,"18+":22.4},"2023-2024":{"12+":19.99,"12-17":1.61,"18-25":12.95,"26+":23.38,"18+":21.98}},"ME":{"2022-2023":{"12+":16.43,"12-17":1.95,"18-25":16.17,"26+":17.77,"18+":17.6},"2023-2024":{"12+":16.73,"12-17":2.15,"18-25":16.64,"26+":18.04,"18+":17.89}},"MD":{"2022-2023":{"12+":11.38,"12-17":0.87,"18-25":8.79,"26+":12.95,"18+":12.44},"2023-2024":{"12+":9.77,"12-17":0.86,"18-25":7.19,"26+":11.16,"18+":10.67}},"MA":{"2022-2023":{"12+":10.63,"12-17":1.51,"18-25":11.09,"26+":11.46,"18+":11.41},"2023-2024":{"12+":10.07,"12-17":1.36,"18-25":10.43,"26+":10.87,"18+":10.81}},"MI":{"2022-2023":{"12+":15.9,"12-17":1.19,"18-25":10.57,"26+":18.38,"18+":17.33},"2023-2024":{"12+":16.13,"12-17":1.32,"18-25":10.27,"26+":18.66,"18+":17.54}},"MN":{"2022-2023":{"12+":12.75,"12-17":1.1,"18-25":14.14,"26+":13.95,"18+":13.98},"2023-2024":{"12+":11.78,"12-17":1.24,"18-25":10.31,"26+":13.27,"18+":12.88}},"MS":{"2022-2023":{"12+":20.19,"12-17":1.36,"18-25":12.05,"26+":24.02,"18+":22.31},"2023-2024":{"12+":18.88,"12-17":1.42,"18-25":11.04,"26+":22.44,"18+":20.82}},"MO":{"2022-2023":{"12+":18.89,"12-17":1.63,"18-25":11.55,"26+":22.07,"18+":20.65},"2023-2024":{"12+":17.96,"12-17":1.6,"18-25":13.15,"26+":20.63,"18+":19.63}},"MT":{"2022-2023":{"12+":14.44,"12-17":1.49,"18-25":17.98,"26+":15.33,"18+":15.68},"2023-2024":{"12+":14.77,"12-17":1.82,"18-25":18.06,"26+":15.68,"18+":15.99}},"NE":{"2022-2023":{"12+":12.39,"12-17":1.11,"18-25":9.66,"26+":14.37,"18+":13.67},"2023-2024":{"12+":11.41,"12-17":1.09,"18-25":8.15,"26+":13.35,"18+":12.58}},"NV":{"2022-2023":{"12+":15.64,"12-17":1.04,"18-25":10.24,"26+":18.02,"18+":17.1},"2023-2024":{"12+":14.82,"12-17":1.2,"18-25":11.16,"26+":16.82,"18+":16.16}},"NH":{"2022-2023":{"12+":12.75,"12-17":1.24,"18-25":14.37,"26+":13.6,"18+":13.7},"2023-2024":{"12+":12.61,"12-17":1.45,"18-25":12.49,"26+":13.65,"18+":13.51}},"NJ":{"2022-2023":{"12+":10.42,"12-17":0.93,"18-25":8.23,"26+":11.8,"18+":11.36},"2023-2024":{"12+":10.35,"12-17":1.06,"18-25":8.73,"26+":11.62,"18+":11.26}},"NM":{"2022-2023":{"12+":16.03,"12-17":2.45,"18-25":15.06,"26+":17.82,"18+":17.45},"2023-2024":{"12+":15.72,"12-17":1.69,"18-25":11.96,"26+":17.96,"18+":17.15}},"NY":{"2022-2023":{"12+":12.6,"12-17":1.12,"18-25":9.38,"26+":14.26,"18+":13.62},"2023-2024":{"12+":11.36,"12-17":1.14,"18-25":9.29,"26+":12.7,"18+":12.26}},"NC":{"2022-2023":{"12+":15.58,"12-17":1.27,"18-25":10.78,"26+":17.97,"18+":17.01},"2023-2024":{"12+":14.63,"12-17":1.25,"18-25":9.43,"26+":16.97,"18+":15.96}},"ND":{"2022-2023":{"12+":16.39,"12-17":1.75,"18-25":12.9,"26+":18.94,"18+":17.94},"2023-2024":{"12+":15.2,"12-17":1.89,"18-25":14.08,"26+":17.11,"18+":16.61}},"OH":{"2022-2023":{"12+":18.72,"12-17":1.62,"18-25":13.71,"26+":21.45,"18+":20.43},"2023-2024":{"12+":17.29,"12-17":1.62,"18-25":12.56,"26+":19.8,"18+":18.86}},"OK":{"2022-2023":{"12+":19.11,"12-17":1.62,"18-25":17.91,"26+":21.64,"18+":21.08},"2023-2024":{"12+":18.34,"12-17":1.58,"18-25":14.73,"26+":21.17,"18+":20.23}},"OR":{"2022-2023":{"12+":14.71,"12-17":2.19,"18-25":14.76,"26+":15.99,"18+":15.84},"2023-2024":{"12+":13.79,"12-17":1.89,"18-25":11.31,"26+":15.33,"18+":14.85}},"PA":{"2022-2023":{"12+":15.47,"12-17":1.57,"18-25":10.6,"26+":17.66,"18+":16.74},"2023-2024":{"12+":14.84,"12-17":1.32,"18-25":10.38,"26+":16.92,"18+":16.08}},"RI":{"2022-2023":{"12+":14.29,"12-17":1.21,"18-25":11.52,"26+":15.99,"18+":15.36},"2023-2024":{"12+":12.34,"12-17":1.11,"18-25":9.14,"26+":13.91,"18+":13.25}},"SC":{"2022-2023":{"12+":16.68,"12-17":1.11,"18-25":12.26,"26+":19.1,"18+":18.22},"2023-2024":{"12+":15.65,"12-17":1.34,"18-25":11.42,"26+":17.88,"18+":17.06}},"SD":{"2022-2023":{"12+":16.54,"12-17":1.73,"18-25":14.35,"26+":18.83,"18+":18.19},"2023-2024":{"12+":13.74,"12-17":1.7,"18-25":11.59,"26+":15.65,"18+":15.08}},"TN":{"2022-2023":{"12+":17.82,"12-17":1.35,"18-25":11.58,"26+":20.67,"18+":19.48},"2023-2024":{"12+":17.52,"12-17":1.44,"18-25":11.41,"26+":20.29,"18+":19.13}},"TX":{"2022-2023":{"12+":14.37,"12-17":1.0,"18-25":9.53,"26+":17.09,"18+":15.96},"2023-2024":{"12+":12.64,"12-17":1.01,"18-25":9.01,"26+":14.86,"18+":14.0}},"UT":{"2022-2023":{"12+":7.94,"12-17":0.7,"18-25":7.88,"26+":9.2,"18+":8.94},"2023-2024":{"12+":8.06,"12-17":0.84,"18-25":7.66,"26+":9.37,"18+":9.04}},"VT":{"2022-2023":{"12+":13.94,"12-17":1.66,"18-25":15.1,"26+":14.9,"18+":14.93},"2023-2024":{"12+":13.69,"12-17":1.84,"18-25":14.61,"26+":14.63,"18+":14.63}},"VA":{"2022-2023":{"12+":12.87,"12-17":1.14,"18-25":9.78,"26+":14.68,"18+":14.03},"2023-2024":{"12+":11.67,"12-17":1.18,"18-25":9.04,"26+":13.26,"18+":12.71}},"WA":{"2022-2023":{"12+":12.31,"12-17":1.59,"18-25":11.18,"26+":13.62,"18+":13.32},"2023-2024":{"12+":10.93,"12-17":1.3,"18-25":9.44,"26+":12.17,"18+":11.84}},"WV":{"2022-2023":{"12+":24.44,"12-17":2.32,"18-25":17.96,"26+":27.69,"18+":26.46},"2023-2024":{"12+":20.98,"12-17":2.21,"18-25":14.17,"26+":23.91,"18+":22.69}},"WI":{"2022-2023":{"12+":14.5,"12-17":1.65,"18-25":12.37,"26+":16.3,"18+":15.76},"2023-2024":{"12+":13.2,"12-17":1.37,"18-25":10.2,"26+":15.01,"18+":14.36}},"WY":{"2022-2023":{"12+":16.93,"12-17":1.61,"18-25":19.41,"26+":18.46,"18+":18.59},"2023-2024":{"12+":16.77,"12-17":2.03,"18-25":17.29,"26+":18.49,"18+":18.34}}};
