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

export function formatTime(at: string): string {
  return `${timeFormat.format(new Date(at))} IST`;
}

export function formatCountdown(milliseconds: number): string {
  const seconds = Math.max(0, Math.ceil(milliseconds / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export function formatSessionTimes(startsAt: string, endsAt: string): string {
  return `${timeFormat.format(new Date(startsAt))} – ${timeFormat.format(new Date(endsAt))} IST`;
}
