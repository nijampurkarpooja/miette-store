import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";

export const experiences = pgTable("experiences", {
  id: text().primaryKey(),
  slug: text().notNull().unique("experiences_slug_unique"),
  title: text().notNull(),
  priceInPaise: integer().notNull(),
  rotationPosition: integer()
    .notNull()
    .unique("experiences_rotation_position_unique"),
});

export const sessions = pgTable(
  "sessions",
  {
    id: uuid().primaryKey().defaultRandom(),
    experienceId: text()
      .notNull()
      .references(() => experiences.id),
    startsAt: timestamp({ withTimezone: true }).notNull(),
    endsAt: timestamp({ withTimezone: true }).notNull(),
    priceInPaise: integer().notNull(),
    seats: integer().notNull(),
    offlineSeats: integer().notNull().default(0),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    unique("sessions_experience_starts_at_unique").on(
      table.experienceId,
      table.startsAt,
    ),
    index("sessions_starts_at_idx").on(table.startsAt),
    check(
      "sessions_ends_after_starts",
      sql`${table.endsAt} > ${table.startsAt}`,
    ),
    check("sessions_seats_positive", sql`${table.seats} > 0`),
    check(
      "sessions_offline_seats_within_capacity",
      sql`${table.offlineSeats} between 0 and ${table.seats}`,
    ),
  ],
);
