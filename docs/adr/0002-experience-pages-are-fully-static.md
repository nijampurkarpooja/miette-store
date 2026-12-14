# Experience pages are fully static

`/experiences/[slug]` sets `ensureStatic = "navigation"`, so that an unknown slug returns a real 404 status: with Cache Components, `notFound()` only keeps its status when it runs during prerendering. `instant = false` goes with it, because the page reads its slug outside `<Suspense>`. We chose this over checking the slug in `proxy.ts`, which would be a second place that knows which Experiences exist.

## Consequences

- The page cannot render request-time data on the server. A database read or a short-lived cache for live Seats fails the build. When Seats arrive, either load them in the browser, put them on a separate route, or relax `ensureStatic` and move the slug check to `proxy.ts`.
- The status is 404 for an unknown slug, but its not-found message renders in the browser, so it is blank without JavaScript.
