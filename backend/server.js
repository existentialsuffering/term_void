import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import db from './db.js';
import boardsRouter from './routes/boards.js';
import articlesRouter from './routes/articles.js';
import crawlRouter from './routes/crawl.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();

app.use(cors());
app.use(express.json());

app.use('/api/boards', boardsRouter);
app.use('/api/articles', articlesRouter);
app.use('/api/crawl', crawlRouter);

app.get('/api/debug', (req, res) => {
  const boardsCount = db.prepare('SELECT COUNT(*) as c FROM boards').get().c;
  const articlesCount = db.prepare('SELECT COUNT(*) as c FROM articles').get().c;
  const commentsCount = db.prepare('SELECT COUNT(*) as c FROM comments').get().c;
  const lastBoards = db.prepare('SELECT name, last_crawled_at FROM boards ORDER BY last_crawled_at DESC LIMIT 5').all();
  res.json({
    boards: boardsCount,
    articles: articlesCount,
    comments: commentsCount,
    recentBoards: lastBoards,
  });
});

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../frontend/dist')));
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/dist/index.html'));
  });
}

process.on('unhandledRejection', (err) => {
  console.error('Unhandled rejection:', err);
});

const PORT = process.env.PORT || 3001;
const server = app.listen(PORT, () => {
  console.log(`Backend running on http://localhost:${PORT}`);
});

server.on('error', (err) => {
  console.error('Server error:', err);
});
