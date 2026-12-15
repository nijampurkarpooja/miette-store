const TIME_ZONE = "Asia/Kolkata";

const dateFormat = new Intl.DateTimeFormat("en-IN", {
  timeZone: TIME_ZONE,
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
});

const timeFormat = new Intl.DateTimeFormat("en-IN", {
  timeZone: TIME_ZONE,
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

export function formatSessionDate(startsAt: string): string {
  return dateFormat.format(new Date(startsAt));
}

export function formatSessionTimes(startsAt: string, endsAt: string): string {
  return `${timeFormat.format(new Date(startsAt))} – ${timeFormat.format(new Date(endsAt))} IST`;
}
