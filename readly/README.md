# Readly

Reader-facing publishing network for Studio. **No more login** required.

Publishers design in Studio; readers use **Readly** at `/readly`.

## URLs

| Page | URL |
|------|-----|
| Network home | `/readly` |
| Publication hub | `/readly/p/{publication-slug}` |
| Read edition | `/readly/read/{publication-slug}/{edition-slug}` |

Legacy `/press/*` URLs redirect to `/readly/*`.

## Studio

Use **Publish desk** (workflow bar or Publish menu) → **Publish to Readly**.

Set `READLY_ORIGIN` in `.env` for a dedicated reader domain (e.g. `https://read.example.com`).
