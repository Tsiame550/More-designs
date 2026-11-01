# Readly

Reader-facing publishing network for Megstudio. **No more login** required.

Publishers design in Megstudio; readers use **Readly** at `/readly`.

## URLs

| Page | URL |
|------|-----|
| Network home | `/readly` |
| Publication hub | `/readly/p/{publication-slug}` |
| Read edition | `/readly/read/{publication-slug}/{edition-slug}` |

Legacy `/press/*` URLs redirect to `/readly/*`.

## Megstudio

Use **Publish desk** (workflow bar or Publish menu) → **Publish to Readly**.

Set `READLY_ORIGIN` in `.env` for a dedicated reader domain (e.g. `https://read.example.com`).
