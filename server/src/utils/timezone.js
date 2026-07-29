/**
 * Milliseconds to ADD to a UTC instant to get that instant's wall-clock
 * fields (expressed as if they were UTC) in the given IANA timezone.
 */
const getTimezoneOffsetMs = (date, timeZone) => {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  })
    .formatToParts(date)
    .reduce((acc, part) => {
      if (part.type !== "literal") acc[part.type] = part.value;
      return acc;
    }, {});

  const asUTC = Date.UTC(
    Number(parts.year),
    Number(parts.month) - 1,
    Number(parts.day),
    Number(parts.hour),
    Number(parts.minute),
    Number(parts.second),
  );
  return asUTC - date.getTime();
};

/**
 * The UTC instant corresponding to local midnight, on `date`'s local
 * calendar day, in `timeZone`. Dependency-free (Intl only) — good enough
 * for a day-boundary; not meant for precise instant-level DST math.
 */
const startOfDayInTimezone = (date, timeZone) => {
  const offsetMs = getTimezoneOffsetMs(date, timeZone);
  const wallClock = new Date(date.getTime() + offsetMs);
  const localMidnight = Date.UTC(
    wallClock.getUTCFullYear(),
    wallClock.getUTCMonth(),
    wallClock.getUTCDate(),
  );
  return new Date(localMidnight - offsetMs);
};

/** 'YYYY-MM-DD' for `date`'s local calendar day in `timeZone` — matches how
 * MongoDB's $dateToString with the same timezone renders the same instant,
 * so client-side zero-fill keys line up with aggregation-produced keys. */
const formatDateKeyInTimezone = (date, timeZone) => {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  })
    .formatToParts(date)
    .reduce((acc, part) => {
      if (part.type !== "literal") acc[part.type] = part.value;
      return acc;
    }, {});
  return `${parts.year}-${parts.month}-${parts.day}`;
};

const isValidTimezone = (timeZone) => {
  try {
    // eslint-disable-next-line no-new
    new Intl.DateTimeFormat(undefined, { timeZone });
    return true;
  } catch (err) {
    return false;
  }
};

module.exports = {
  startOfDayInTimezone,
  formatDateKeyInTimezone,
  isValidTimezone,
};
