const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
const WEEK_MS = 7 * DAY_MS;
const IST_OFFSET_MS = 5.5 * HOUR_MS;

export const SESSION_DURATION_MS = 2.5 * HOUR_MS;

const SLOT_OFFSETS_FROM_MONDAY_MS = [
  4 * DAY_MS + 19 * HOUR_MS,
  5 * DAY_MS + 14 * HOUR_MS,
  6 * DAY_MS + 11 * HOUR_MS,
];

export function startOfIstWeek(instant: Date): number {
  const istClock = instant.getTime() + IST_OFFSET_MS;
  const daysSinceMonday = (new Date(istClock).getUTCDay() + 6) % 7;
  const istDayStart = istClock - (istClock % DAY_MS);
  return istDayStart - daysSinceMonday * DAY_MS - IST_OFFSET_MS;
}

export function planSessionStarts(
  latestStart: Date | null,
  now: Date,
  count: number,
  random: () => number,
): Date[] {
  const currentWeek = startOfIstWeek(now);
  let week = latestStart
    ? Math.max(startOfIstWeek(latestStart) + WEEK_MS, currentWeek)
    : currentWeek;
  const starts: Date[] = [];
  while (starts.length < count) {
    const slots = SLOT_OFFSETS_FROM_MONDAY_MS.map(
      (offset) => new Date(week + offset),
    ).filter((slot) => slot > now);
    if (slots.length > 0) {
      starts.push(slots[Math.floor(random() * slots.length)]);
    }
    week += WEEK_MS;
  }
  return starts;
}
