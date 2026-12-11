export const DAY = 24 * 60 * 60 * 1000
export const HOUSTON = 5 * 60 * 60 * 1000 // CDT (UTC-5)

// start of the day = midnight 
export const start = (t: number) =>
    Math.floor((t - HOUSTON) / DAY) * DAY + HOUSTON

// Cap the viewable range at Sep 22, 2017 (Houston local time) instead of
export const RANGE_END = start(Date.UTC(2017, 8, 23, 12))