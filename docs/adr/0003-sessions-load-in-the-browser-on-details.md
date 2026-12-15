# Experience Details loads Sessions in the browser

Sessions and their Seats left live in Postgres, but `/experiences/[slug]` was meant to stay fully static (ADR 0002). ADR 0002's update made it dynamic: the page now reads Postgres after `connection()` to 404 any Experience outside the Rotation, and Sessions still load in the browser. The Details page renders a client component that fetches `GET /api/experiences/[slug]/sessions` and shows loading, empty and error states. The route answers 404 for a slug that is not in content, without touching the database.

`/experiences` has no such constraint. It reads Sessions from Postgres inside `<Suspense>` after `connection()`, so the rest of the page is prerendered and the build needs no database.

Both read through one query, `listUpcomingSessions`, which takes the clock as a parameter.

## Consequences

- Seats left on Details appear after the page loads, and are blank without JavaScript.
- A Booking flow that needs a fresh Seat count must read it on the server, not trust what the browser fetched.
- If Details later needs server-rendered Sessions, ADR 0002's other options apply: a separate route, or relaxing `ensureStatic` and moving the slug check to `proxy.ts`.
