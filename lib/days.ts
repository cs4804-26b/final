export const DAY = 24 * 60 * 60 * 1000
export const HOUSTON = 5 * 60 * 60 * 1000 // CDT (UTC-5)

// start of the day = midnight 
export const start = (t: number) =>
    Math.floor((t - HOUSTON) / DAY) * DAY + HOUSTON