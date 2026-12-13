# Content in repo files, bookings in Postgres

There is no admin panel yet, so Experiences, shop objects, Community Shelf pieces and Little Moments live as typed content files in the repo, validated against a schema at build time. Sessions, Holds, Bookings, Waitlist Entries, Postcards and Zine Dispatch subscribers live in Postgres, because seat counts must change inside transactions. We chose this over a headless CMS, which would add a hosted dependency and is in effect an admin panel under another name.

## Consequences

- The content files follow the shape of the future tables: a stable ID on every record, flat fields, references by ID and images by path. When the admin panel arrives, one import script moves them into Postgres, and the files are deleted.
- Experiences already exist in both places: the daily job copies them from the files into Postgres so Sessions can reference them. Until the admin panel arrives, the files are the source of truth.
