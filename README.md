# Term Void

Were you ever interested what is going on on ptt.cc?

PTT is Taiwan's largest bulletin board system, filled with millions of posts across thousands of boards covering everything from technology and politics to anime and gossip. But there's one problem: it's almost entirely in Traditional Chinese.

**Term Void** fixes that. It's a full-stack web app that crawls ptt.cc, translates every board, article, and comment into English, and serves it through a dark, spaceship-themed interface.

## What It Does

- **Scrapes ptt.cc** — boards, articles, and comments
- **Auto-translates** — board titles, article titles, post content, and all comments using Google Translate
- **Shows both** — original Chinese text alongside English translation
- **Starfield UI** — warp-speed space background with glowing dark theme
- **Local-first** — articles load instantly from SQLite after first crawl

## Tech Stack

- **Backend:** Node.js + Express + SQLite (`better-sqlite3`)
- **Frontend:** React + Vite
- **Scraping:** Axios + Cheerio
- **Translation:** Google Translate API (free, no key required)
- **Deployment:** Podman / Docker

## Project Structure

```
term_void/
├── backend/
│   ├── server.js              # Express server + debug endpoint
│   ├── db.js                  # SQLite database setup
│   ├── scraper.js             # ptt.cc web scraper
│   ├── translator.js          # Translation service with caching
│   └── routes/
│       ├── boards.js          # Board listing + articles
│       ├── articles.js        # Article detail + comments
│       └── crawl.js           # Crawl triggers with translation
├── frontend/
│   ├── src/
│   │   ├── main.jsx           # React entry
│   │   ├── App.jsx            # Main app with starfield
│   │   └── App.css            # Dark space theme
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── Containerfile              # Production build
├── Containerfile.dev          # Development build
└── docker-compose.yml         # Multi-service setup
```

## Running Locally

### Prerequisites

- Node.js 18+
- npm

### Backend

```bash
cd /Users/adamr/Prožekty/term_void/backend
npm install
npm run dev
```

### Frontend

In another terminal:

```bash
cd /Users/adamr/Prožekty/term_void/frontend
npm install
npm run dev
```

### Open

Visit [http://localhost:5173](http://localhost:5173)

## Running with Podman

### Prerequisites

- Podman installed and running (`podman machine start`)

### Build and Run

```bash
cd /Users/adamr/Prožekty/term_void
podman build -t ptt-translate .
podman rm -f ptt-api
podman run -d --name ptt-api -p 3001:3001 ptt-translate
```

### View Logs

```bash
podman logs -f ptt-api
```

Or save to file:

```bash
podman logs ptt-api > ptt-api.log 2>&1
```

### Open

Visit [http://localhost:3001](http://localhost:3001)

## Using the App

### Navigation

- **Home** — always visible, returns to board list
- **Reload** — visible on articles page, reloads from local database
- **Back** — visible on article detail, returns to articles list
- **Debug** — top-right button, shows database stats and recent activity

### Boards

1. On first visit, the app auto-loads all ptt.cc boards
2. Click **View Articles** to see cached articles from SQLite (fast)
3. Click **Crawl** to fetch + translate all articles from ptt.cc (slow, may fail if blocked)

### Articles

- Click **Refresh from ptt.cc** to scrape live articles
- Click **Translate** on any article to fetch + translate it
- Titles show English first, with original Chinese below if different

### Article Detail

- Shows original Chinese and English translation side-by-side
- All comments are translated
- Push/boo tags are color-coded (green/red)

### Debug Panel

Click the **Debug** button in the top-right to see:

- Number of boards, articles, and comments in the database
- Recently crawled boards with timestamps
- Helps diagnose why things aren't loading

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/boards/` | GET | List all boards (auto-populates if empty) |
| `/api/boards/hot` | GET | Get hot boards from ptt.cc |
| `/api/boards/{board}` | GET | Get live articles from a board (scrapes ptt.cc) |
| `/api/articles/` | GET | List cached articles (`?board=Gossiping`) |
| `/api/articles/{aid}` | GET | Get article detail with comments |
| `/api/crawl/board/{board}` | POST | Crawl and translate all articles in a board |
| `/api/crawl/article/{board}/{aid}` | POST | Crawl and translate a single article |
| `/api/debug` | GET | Database stats and recent crawls |

## Translation

The app uses the free Google Translate endpoint (`translate.googleapis.com`). No API key is required, but it may be rate-limited. For production use, consider switching to a paid translation API.

All translations are cached in SQLite to avoid redundant requests.

## Database

SQLite database is stored at `/Users/adamr/Prožekty/term_void/ptt_translate.db` locally, or `/app/ptt_translate.db` in the container.

Tables:
- `boards` — board metadata with `title_translated`
- `articles` — posts with original + translated content and `title_translated`
- `comments` — comments with original + translated content

## Troubleshooting

### "Loading failed" or empty articles

1. Click the **Debug** button to check if articles exist in the database
2. If empty, click **Refresh from ptt.cc** or **Crawl** on a board
3. If crawl fails, ptt.cc is likely blocking the container IP (see below)

### ptt.cc connection blocked

ptt.cc may reject connections from datacenter IPs. Symptoms:

- `AxiosError: Request failed with status code 404`
- Empty board list
- Crawl endpoints fail

Solutions:

- Run the backend locally (not in podman) to use your Mac's residential IP
- Or route podman through a residential VPN/proxy

### Backend crashes

Check logs:

```bash
podman logs ptt-api --tail 50
```

The backend now handles individual article failures gracefully, but if the whole process crashes, restart it:

```bash
podman restart ptt-api
```

## Notes

- ptt.cc may block connections from datacenter IPs (including podman VMs). If you get connection errors, you may need to route through a residential VPN or proxy.
- The first crawl of a board takes time as each article is fetched and translated individually.
- The free Google Translate endpoint has usage limits and may fail silently; the app falls back to showing original text.
- Articles load from local SQLite by default for speed. Use "Refresh from ptt.cc" to get fresh data.

## License

MIT
