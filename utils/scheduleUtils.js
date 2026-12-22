// JavaScript's Date string parsing is notoriously inconsistent across formats
// (e.g. 2-digit years, slash vs dash separators can silently produce the
// wrong year/month). This requires an exact format and builds the Date
// explicitly from numbers instead of trusting the built-in string parser.
//
// Expected format: YYYY-MM-DD HH:MM (24-hour time), e.g. 2026-08-05 21:19

function parseScheduledDate(input) {
    const match = input.trim().match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})$/);

    if (!match) {
        return null;
    }

    const [, year, month, day, hour, minute] = match.map(Number);

    if (month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || minute > 59) {
        return null;
    }

    const date = new Date(year, month - 1, day, hour, minute);

    // Catches invalid dates like Feb 30 that don't throw but roll over
    if (date.getMonth() !== month - 1) {
        return null;
    }

    return date;
}

module.exports = { parseScheduledDate };