/**
 * pktimezone.js
 * A lightweight JavaScript library for timezone conversion and locale-aware time formatting.
 * It uses the built-in Intl API and does not require any dependencies.
 */

const PKTimezone = (() => {

  // ─── Core Utilities ──────────────────────────────────────────────────────────

  /* Returns a list of all supported IANA timezone identifiers in this environment.  */
  function getSupportedTimezones() {
    return Intl.supportedValuesOf("timeZone");
  }

  /* Checks whether a given timezone string is valid. */
  function isValidTimezone(tz) {
    try {
      Intl.DateTimeFormat(undefined, { timeZone: tz });
      return true;
    } catch {
      return false;
    }
  }

  // ─── Conversion Functions ────────────────────────────────────────────────────

  /* Converts a Date (or "now" if omitted) to a formatted string in the target timezone.   */
  function convertTo(targetTimezone, date = new Date(), options = {}) {
    if (!isValidTimezone(targetTimezone)) {
      throw new Error(`Invalid timezone: "${targetTimezone}"`);
    }
    const fmt = new Intl.DateTimeFormat(undefined, {
      timeZone: targetTimezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
      ...options,
    });
    return fmt.format(date);
  }

  /* Converts a Date from one timezone to another, returning a new Date object. The returned Date always represents the same UTC instant — this is useful. when you need to display or compare instants across zones.*/
  function convertBetween(date, fromTimezone, toTimezone) {
    if (!isValidTimezone(fromTimezone)) throw new Error(`Invalid source timezone: "${fromTimezone}"`);
    if (!isValidTimezone(toTimezone))   throw new Error(`Invalid target timezone: "${toTimezone}"`);

    // The underlying UTC instant doesn't change; we just re-render it.
    const formatted = convertTo(toTimezone, date);
    return { date, formatted };
  }

  /*Returns the UTC offset string (e.g. "UTC+05:30") for a timezone at a given date.   */
  function getUTCOffset(timezone, date = new Date()) {
    if (!isValidTimezone(timezone)) throw new Error(`Invalid timezone: "${timezone}"`);
    const fmt = new Intl.DateTimeFormat("en", {
      timeZone: timezone,
      timeZoneName: "shortOffset",
    });
    const parts = fmt.formatToParts(date);
    const offsetPart = parts.find((p) => p.type === "timeZoneName");
    return offsetPart ? offsetPart.value : "UTC";
  }

  /* Returns the UTC offset in minutes for a timezone at a given date. Positive = ahead of UTC, negative = behind UTC. */
  function getUTCOffsetMinutes(timezone, date = new Date()) {
    const offsetStr = getUTCOffset(timezone, date); // e.g. "GMT+5:30" or "UTC-4"
    const match = offsetStr.match(/([+-])(\d{1,2})(?::(\d{2}))?/);
    if (!match) return 0;
    const sign = match[1] === "+" ? 1 : -1;
    const hours = parseInt(match[2], 10);
    const minutes = parseInt(match[3] ?? "0", 10);
    return sign * (hours * 60 + minutes);
  }

  /*Returns the time difference in minutes between two timezones. */
  function getDifference(tz1, tz2, date = new Date()) {
    return getUTCOffsetMinutes(tz1, date) - getUTCOffsetMinutes(tz2, date);
  }

  // ─── Locale-Aware Functions ──────────────────────────────────────────────────

  /*Returns the browser's IANA timezone string (e.g. "America/New_York"). */
  function getBrowserTimezone() {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  }

  /* Returns the browser's locale string (e.g. "en-US").   */
  function getBrowserLocale() {
    return navigator.language || navigator.languages?.[0] || "en";
  }

  /*Formats the current time (or a given Date) using the browser's locale and timezone. This is the primary "locale-aware" function.  */
  function getLocalTime(date = new Date(), options = {}) {
    const locale   = getBrowserLocale();
    const timezone = getBrowserTimezone();

    const fmt = new Intl.DateTimeFormat(locale, {
      timeZone: timezone,
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
      ...options,
    });

    return {
      locale,
      timezone,
      formatted: fmt.format(date),
    };
  }

  /*Formats a Date in the browser's locale but in any target timezone.   */
  function formatInLocale(targetTimezone, date = new Date(), options = {}) {
    if (!isValidTimezone(targetTimezone)) throw new Error(`Invalid timezone: "${targetTimezone}"`);
    const locale = getBrowserLocale();
    const fmt = new Intl.DateTimeFormat(locale, {
      timeZone: targetTimezone,
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
      ...options,
    });
    return fmt.format(date);
  }

  // ─── Convenience Helpers ─────────────────────────────────────────────────────

  /*Converts "now" to multiple timezones at once.  */
  function convertToMany(timezones, date = new Date()) {
    return timezones.map((tz) => ({
      timezone: tz,
      offset: getUTCOffset(tz, date),
      formatted: convertTo(tz, date),
    }));
  }

  /* Parses a datetime string as if it were in a specific timezone and returns a Date (UTC).  */
  function parseInTimezone(dateTimeStr, timezone) {
    if (!isValidTimezone(timezone)) throw new Error(`Invalid timezone: "${timezone}"`);
    // Create the date as UTC, then adjust for the zone offset
    const utcDate = new Date(dateTimeStr + "Z"); // treat as UTC first
    const offsetMs = getUTCOffsetMinutes(timezone, utcDate) * 60 * 1000;
    return new Date(utcDate.getTime() - offsetMs);
  }

  // ─── Public API ──────────────────────────────────────────────────────────────

  return {
    // Core
    getSupportedTimezones,
    isValidTimezone,
    // Conversion
    convertTo,
    convertBetween,
    convertToMany,
    parseInTimezone,
    // Offsets & Differences
    getUTCOffset,
    getUTCOffsetMinutes,
    getDifference,
    // Locale-aware
    getBrowserTimezone,
    getBrowserLocale,
    getLocalTime,
    formatInLocale,
  };

})();

// ─── Export ───────────────────────────────────────────────────────────────────
// Works as an ES module, CommonJS module, or plain browser script.
if (typeof module !== "undefined" && module.exports) {
  module.exports = PKTimezone;
} else if (typeof define === "function" && define.amd) {
  define([], () => PKTimezone);
} else {
  window.PKTimezone = PKTimezone;
}
