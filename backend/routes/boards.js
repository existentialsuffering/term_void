import { Router } from 'express';
import db from '../db.js';
import scraper from '../scraper.js';
import translator from '../translator.js';

const router = Router();

router.get('/', async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const pageSize = parseInt(req.query.page_size) || 50;
  const offset = (page - 1) * pageSize;

  const totalRow = db.prepare('SELECT COUNT(*) as c FROM boards WHERE is_online = 1').get();
  let total = totalRow.c;

  if (total === 0) {
    try {
      const remote = await scraper.getBoards();
      const insert = db.prepare('INSERT OR IGNORE INTO boards (name, title, category, title_translated) VALUES (?, ?, ?, ?)');
      const tx = db.transaction(() => {
        for (const b of remote) {
          insert.run(b.name, b.title, b.category || '', b.title || b.name);
        }
      });
      tx();
      total = db.prepare('SELECT COUNT(*) as c FROM boards WHERE is_online = 1').get().c;
    } catch (e) {
      console.warn('Auto-fetch boards failed:', e.message);
    }
  }

  let boards = db.prepare(
    'SELECT id, name, title, title_translated, category, is_online FROM boards WHERE is_online = 1 ORDER BY name LIMIT ? OFFSET ?'
  ).all(pageSize, offset);

  for (const b of boards) {
    try {
      if (!b.title_translated && b.title) {
        b.title_translated = await translator.translate(b.title);
      }
    } catch (e) {
      b.title_translated = b.title || b.name;
    }
  }

  res.json({ boards, total, page, page_size: pageSize });
});

router.get('/hot', async (req, res) => {
  try {
    const boards = await scraper.getHotBoards();
    res.json(boards);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/:boardName', async (req, res) => {
  const { boardName } = req.params;
  const page = req.query.page || 'index.html';

  try {
    const articles = await scraper.getBoardArticles(boardName, page);
    for (const a of articles) {
      try {
        if (!a.title_translated) {
          a.title_translated = await translator.translate(a.title);
        }
      } catch (e) {
        a.title_translated = a.title;
      }
    }
    res.json(articles);
  } catch (e) {
    console.error(`Failed to fetch board ${boardName}:`, e.message);
    res.status(500).json({ error: e.message });
  }
});

export default router;
