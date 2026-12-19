import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  pgTable,
  primaryKey,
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

export const holds = pgTable(
  "holds",
  {
    id: uuid().primaryKey().defaultRandom(),
    sessionId: uuid()
      .notNull()
      .references(() => sessions.id),
    seats: integer().notNull(),
    name: text().notNull(),
    email: text().notNull(),
    phone: text(),
    orderId: text().unique("holds_order_id_unique"),
    expiresAt: timestamp({ withTimezone: true }).notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("holds_session_id_idx").on(table.sessionId),
    check("holds_seats_between_1_and_4", sql`${table.seats} between 1 and 4`),
  ],
);

export const payments = pgTable(
  "payments",
  {
    id: uuid().primaryKey().defaultRandom(),
    orderId: text().notNull().unique("payments_order_id_unique"),
    amountInPaise: integer().notNull(),
    refundId: text().unique("payments_refund_id_unique"),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check("payments_amount_positive", sql`${table.amountInPaise} > 0`),
  ],
);

export const bookings = pgTable("bookings", {
  id: uuid().primaryKey().defaultRandom(),
  holdId: uuid()
    .notNull()
    .unique("bookings_hold_id_unique")
    .references(() => holds.id),
  paymentId: uuid()
    .notNull()
    .unique("bookings_payment_id_unique")
    .references(() => payments.id),
  reference: text().notNull().unique("bookings_reference_unique"),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

export const rateLimits = pgTable(
  "rate_limits",
  {
    windowStart: timestamp({ withTimezone: true }).notNull(),
    key: text().notNull(),
    attempts: integer().notNull().default(1),
  },
  (table) => [primaryKey({ columns: [table.windowStart, table.key] })],
);
