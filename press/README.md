# more Press

Reader-facing publishing network for Megstudio editions. **No more login required** to read.

Publishers design in Megstudio (`/megstudio.html`) and publish editions; readers use Press.

## URLs

| Page | URL |
|------|-----|
| Network home | `/press` |
| Publication hub | `/press/p/{publication-slug}` |
| Read edition | `/press/read/{publication-slug}/{edition-slug}` |
| RSS (API) | `/e/{publication-slug}/{edition-slug}/feed` |

## API (public)

- `GET /editions/catalog` — list published publications
- `GET /editions/:publicationSlug` — editions in a publication
- `GET /e/:pub/:slug/read` — edition HTML (used by read shell)
- `POST /editions/access/confirm` — Stripe grant after paid checkout

## Structure

```
press/
  index.html          Network landing + publication discovery
  publication.html    Masthead + edition archive for one publication
  read.html           Edition reader (access codes, paid grants, iframe)
  css/press.css       Reader network styles
  js/press-core.js    API client + shared helpers
  js/home.js
  js/publication.js
  js/read.js
```

## Local dev

With the more server running (`npm start`), open [http://localhost:3001/press](http://localhost:3001/press).

After publishing from Megstudio, the hosted URL defaults to `/press/read/...` and the publication hub to `/press/p/...`.
