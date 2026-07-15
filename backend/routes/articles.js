import { Router } from 'express';
import db from '../db.js';

const router = Router();

router.get('/', (req, res) => {
  const board = req.query.board;
  const page = parseInt(req.query.page) || 1;
  const pageSize = parseInt(req.query.page_size) || 25;

  if (!board) return res.status(400).json({ error: 'board query param required' });

  const offset = (page - 1) * pageSize;
  const total = db.prepare('SELECT COUNT(*) as c FROM articles WHERE board = ?').get(board).c;

  let articles;
  try {
    articles = db.prepare(
      'SELECT id, aid, board, title, title_translated, author, date, url, content, content_translated, pushes, created_at FROM articles WHERE board = ? ORDER BY id DESC LIMIT ? OFFSET ?'
    ).all(board, pageSize, offset);
  } catch (e) {
    articles = db.prepare(
      'SELECT id, aid, board, title, author, date, url, content, content_translated, pushes, created_at FROM articles WHERE board = ? ORDER BY id DESC LIMIT ? OFFSET ?'
    ).all(board, pageSize, offset);
  }

  res.json({ articles, total, page, page_size: pageSize });
});

router.get('/:aid', (req, res) => {
  const { aid } = req.params;
  let article;
  try {
    article = db.prepare(
      'SELECT id, aid, board, title, title_translated, author, date, url, content, content_translated, pushes, created_at FROM articles WHERE aid = ?'
    ).get(aid);
  } catch (e) {
    article = db.prepare(
      'SELECT id, aid, board, title, author, date, url, content, content_translated, pushes, created_at FROM articles WHERE aid = ?'
    ).get(aid);
  }

  if (!article) return res.status(404).json({ detail: 'Not found' });

  const comments = db.prepare(
    'SELECT id, user, tag, content, content_translated, date FROM comments WHERE article_id = ?'
  ).all(article.id);

  res.json({ article, comments });
});

export default router;
