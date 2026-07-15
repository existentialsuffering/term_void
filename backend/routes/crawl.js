import { Router } from 'express';
import db from '../db.js';
import scraper from '../scraper.js';
import translator from '../translator.js';

const router = Router();

router.post('/board/:boardName', async (req, res) => {
  const { boardName } = req.params;

  let board = db.prepare('SELECT id FROM boards WHERE name = ?').get(boardName);
  if (!board) {
    const info = await scraper.getBoardArticles(boardName, 'index.html').catch(() => []);
    if (info.length === 0) {
      db.prepare('INSERT OR IGNORE INTO boards (name, title) VALUES (?, ?)').run(boardName, boardName);
    } else {
      db.prepare('INSERT OR IGNORE INTO boards (name, title) VALUES (?, ?)').run(boardName, info[0].title || boardName);
    }
    board = db.prepare('SELECT id FROM boards WHERE name = ?').get(boardName);
  }

  let articles;
  try {
    articles = await scraper.getBoardArticles(boardName);
  } catch (e) {
    console.error(`Failed to fetch board list ${boardName}:`, e.message);
    return res.status(500).json({ error: `Failed to fetch board list: ${e.message}` });
  }

  let count = 0;

  for (const art of articles) {
    const exists = db.prepare('SELECT id FROM articles WHERE aid = ?').get(art.aid);
    if (exists) continue;

    let full;
    try {
      full = await scraper.getArticle(boardName, art.aid);
    } catch (e) {
      console.warn(`Skipping article ${boardName}/${art.aid}: ${e.message}`);
      continue;
    }
    if (!full) continue;

    let contentTranslated, titleTranslated;
    try {
      contentTranslated = await translator.translate(full.content);
      titleTranslated = await translator.translate(full.title);
    } catch (e) {
      console.warn(`Translation failed for ${art.aid}: ${e.message}`);
      contentTranslated = full.content;
      titleTranslated = full.title;
    }

    const result = db.prepare(
      `INSERT INTO articles (aid, board, title, title_translated, author, date, content, url, content_translated, pushes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      full.aid, full.board, full.title, titleTranslated, full.author, full.date,
      full.content, full.url, contentTranslated, art.pushes
    );

    const articleId = result.lastInsertRowid;
    for (const c of full.comments) {
      let commentTranslated;
      try {
        commentTranslated = await translator.translate(c.content);
      } catch (e) {
        commentTranslated = c.content;
      }
      db.prepare(
        `INSERT INTO comments (article_id, user, tag, content, content_translated, date)
         VALUES (?, ?, ?, ?, ?, ?)`
      ).run(articleId, c.user, c.tag, c.content, commentTranslated, c.date);
    }
    count++;
  }

  db.prepare('UPDATE boards SET last_crawled_at = CURRENT_TIMESTAMP WHERE name = ?').run(boardName);
  res.json({ crawled: count, board: boardName });
});

router.post('/article/:boardName/:aid', async (req, res) => {
  const { boardName, aid } = req.params;

  let full;
  try {
    full = await scraper.getArticle(boardName, aid);
  } catch (e) {
    console.error(`Failed to fetch article ${boardName}/${aid}:`, e.message);
    return res.status(404).json({ detail: `Failed to fetch article: ${e.message}` });
  }
  if (!full) return res.status(404).json({ detail: 'Article not found' });

  let article = db.prepare('SELECT id FROM articles WHERE aid = ?').get(aid);

  let contentTranslated, titleTranslated;
  try {
    contentTranslated = await translator.translate(full.content);
    titleTranslated = await translator.translate(full.title);
  } catch (e) {
    console.warn(`Translation failed for ${aid}: ${e.message}`);
    contentTranslated = full.content;
    titleTranslated = full.title;
  }

  if (!article) {
    const result = db.prepare(
      `INSERT INTO articles (aid, board, title, title_translated, author, date, content, url, content_translated)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(full.aid, full.board, full.title, titleTranslated, full.author, full.date, full.content, full.url, contentTranslated);
    article = { id: result.lastInsertRowid };
  } else {
    db.prepare('UPDATE articles SET content = ?, content_translated = ?, title_translated = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
      .run(full.content, contentTranslated, titleTranslated, article.id);
  }

  for (const c of full.comments) {
    const exists = db.prepare('SELECT id FROM comments WHERE article_id = ? AND user = ? AND content = ?')
      .get(article.id, c.user, c.content);
    if (exists) continue;
    let commentTranslated;
    try {
      commentTranslated = await translator.translate(c.content);
    } catch (e) {
      commentTranslated = c.content;
    }
    db.prepare(
      `INSERT INTO comments (article_id, user, tag, content, content_translated, date)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(article.id, c.user, c.tag, c.content, commentTranslated, c.date);
  }

  res.json({ article: aid, comments: full.comments.length });
});

export default router;
