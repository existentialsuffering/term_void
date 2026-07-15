import { useState, useEffect, useRef } from 'react';

const API = '/api';

function Starfield() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animationId;
    let stars = [];
    const STAR_COUNT = 400;
    const SPEED = 8;
    const LAYERS = 3;

    function resize() {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }
    resize();
    window.addEventListener('resize', resize);

    function createStar() {
      return {
        x: (Math.random() - 0.5) * canvas.width * 2,
        y: (Math.random() - 0.5) * canvas.height * 2,
        z: Math.random() * canvas.width,
        layer: Math.floor(Math.random() * LAYERS),
      };
    }

    for (let i = 0; i < STAR_COUNT; i++) {
      stars.push(createStar());
    }

    function animate() {
      ctx.fillStyle = 'rgba(10, 10, 20, 0.25)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const cx = canvas.width / 2;
      const cy = canvas.height / 2;

      for (const star of stars) {
        star.z -= SPEED * (star.layer + 1) * 0.5;
        if (star.z <= 0) {
          star.x = (Math.random() - 0.5) * canvas.width * 2;
          star.y = (Math.random() - 0.5) * canvas.height * 2;
          star.z = canvas.width;
          star.layer = Math.floor(Math.random() * LAYERS);
        }

        const sx = (star.x / star.z) * canvas.width + cx;
        const sy = (star.y / star.z) * canvas.height + cy;
        const size = Math.max(0.5, (1 - star.z / canvas.width) * (star.layer + 1) * 1.5);
        const alpha = Math.min(1, (1 - star.z / canvas.width) * (star.layer + 1) / LAYERS);

        const hue = 200 + star.layer * 20;
        ctx.fillStyle = `hsla(${hue}, 80%, 80%, ${alpha})`;
        ctx.beginPath();
        ctx.arc(sx, sy, size, 0, Math.PI * 2);
        ctx.fill();

        if (star.layer === 2 && star.z < canvas.width * 0.3) {
          ctx.strokeStyle = `rgba(150, 200, 255, ${alpha * 0.4})`;
          ctx.lineWidth = size * 0.5;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          const trailX = (star.x / (star.z + SPEED * 2)) * canvas.width + cx;
          const trailY = (star.y / (star.z + SPEED * 2)) * canvas.height + cy;
          ctx.lineTo(trailX, trailY);
          ctx.stroke();
        }
      }

      animationId = requestAnimationFrame(animate);
    }

    animate();

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        zIndex: -1,
        background: 'radial-gradient(ellipse at center, #0a0a1e 0%, #000000 100%)',
      }}
    />
  );
}

function App() {
  const [view, setView] = useState('boards');
  const [boards, setBoards] = useState([]);
  const [articles, setArticles] = useState([]);
  const [article, setArticle] = useState(null);
  const [loading, setLoading] = useState(false);
  const [boardName, setBoardName] = useState('');
  const [aid, setAid] = useState('');
  const [error, setError] = useState('');
  const [crawlStatus, setCrawlStatus] = useState('');
  const [debugInfo, setDebugInfo] = useState(null);
  const [showDebug, setShowDebug] = useState(false);

  useEffect(() => {
    fetchBoards();
    fetchDebug();
  }, []);

  const fetchBoards = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API}/boards/`);
      const data = await res.json();
      setBoards(data.boards || []);
    } catch (e) {
      setError(`Boards failed: ${e.message}`);
    } finally {
      setLoading(false);
    }
  };

  const fetchDebug = async () => {
    try {
      const res = await fetch(`${API}/debug`);
      const data = await res.json();
      setDebugInfo(data);
    } catch (e) {
      console.warn('Debug fetch failed:', e.message);
    }
  };

  const fetchArticles = async (board) => {
    setLoading(true);
    setError('');
    setBoardName(board);
    setView('articles');
    try {
      const res = await fetch(`${API}/articles/?board=${encodeURIComponent(board)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load articles');
      setArticles(data.articles || []);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const refreshArticles = async (board) => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API}/boards/${encodeURIComponent(board)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to refresh articles');
      setArticles(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchArticle = async (articleId) => {
    setLoading(true);
    setError('');
    setAid(articleId);
    setView('article');
    try {
      const res = await fetch(`${API}/articles/${articleId}`);
      const data = await res.json();
      setArticle(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const crawlBoard = async (board) => {
    setCrawlStatus(`Crawling ${board}...`);
    try {
      const res = await fetch(`${API}/crawl/board/${board}`, { method: 'POST' });
      const data = await res.json();
      setCrawlStatus(`Crawled ${data.crawled} new articles from ${board}`);
      setTimeout(() => setCrawlStatus(''), 3000);
      fetchArticles(board);
    } catch (e) {
      setCrawlStatus(`Error: ${e.message}`);
    }
  };

  const crawlArticle = async () => {
    if (!boardName || !aid) return;
    setCrawlStatus(`Crawling ${boardName}/${aid}...`);
    try {
      const res = await fetch(`${API}/crawl/article/${boardName}/${aid}`, { method: 'POST' });
      const data = await res.json();
      setCrawlStatus(`Crawled article ${data.article}`);
      fetchArticle(aid);
    } catch (e) {
      setCrawlStatus(`Error: ${e.message}`);
    }
  };

  return (
    <div className="app">
      <Starfield />
      <header className="header">
        <h1>PTT.cc Translator</h1>
        <nav>
          <button onClick={() => { setView('boards'); setArticle(null); fetchDebug(); }}>Home</button>
          {view === 'articles' && boardName && (
            <button onClick={() => fetchArticles(boardName)}>Reload</button>
          )}
          {view === 'article' && (
            <button onClick={() => setView('articles')}>Back</button>
          )}
          <button onClick={() => setShowDebug(!showDebug)}>{showDebug ? 'Hide' : 'Debug'}</button>
        </nav>
      </header>

      {crawlStatus && <div className="status">{crawlStatus}</div>}
      {error && <div className="error">{error} <button onClick={fetchDebug}>Check Debug</button></div>}
      {loading && <div className="loading">Loading...</div>}
      {showDebug && debugInfo && (
        <div className="debug-panel">
          <h3>Debug Info</h3>
          <pre>{JSON.stringify(debugInfo, null, 2)}</pre>
          <button onClick={fetchDebug}>Refresh</button>
        </div>
      )}

      {view === 'boards' && (
        <div className="board-list">
          <div className="board-actions">
            <button onClick={fetchBoards}>Refresh Boards</button>
          </div>
          <div className="boards">
            {boards.map(b => (
              <div key={b.id} className="board-card">
                <div className="board-name">{b.name}</div>
                <div className="board-title">{b.title_translated || b.title || b.name}</div>
                {b.title_translated && b.title && b.title_translated !== b.title && (
                  <div className="board-original">{b.title}</div>
                )}
                <div className="board-actions">
                  <button onClick={() => fetchArticles(b.name)}>View Articles</button>
                  <button onClick={() => crawlBoard(b.name)}>Crawl</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {view === 'articles' && (
        <div className="article-list">
          <div className="article-header">
            <button onClick={() => setView('boards')}>← Boards</button>
            <h2>{boardName}</h2>
            <button onClick={() => refreshArticles(boardName)}>Refresh from ptt.cc</button>
          </div>
          {articles.length === 0 && !loading && (
            <div className="empty-state">No articles yet. Click "Refresh from ptt.cc" or crawl this board.</div>
          )}
          <div className="articles">
            {articles.map(a => (
              <div key={a.aid} className="article-card">
                <div className="article-title">
                  <button onClick={() => fetchArticle(a.aid)}>{a.title_translated || a.title}</button>
                </div>
                {a.title_translated && a.title && a.title_translated !== a.title && (
                  <div className="article-original">{a.title}</div>
                )}
                <div className="article-meta">{a.author} · {a.date} · {a.pushes} pushes</div>
                <div className="article-actions">
                  <button onClick={() => fetchArticle(a.aid)}>View</button>
                  <button onClick={() => { setAid(a.aid); crawlArticle(); }}>Translate</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {view === 'article' && article && article.article && (
        <div className="article-detail">
          <button onClick={() => setView('articles')}>← Back to Articles</button>
          <h2>{article.article.title_translated || article.article.title || 'Untitled'}</h2>
          {article.article.title_translated && article.article.title && article.article.title_translated !== article.article.title && (
            <div className="detail-original">{article.article.title}</div>
          )}
          <div className="meta">{article.article.author || 'Unknown'} · {article.article.date || ''}</div>
          <div className="content">
            <h3>Original</h3>
            <pre>{article.article.content}</pre>
            <h3>English</h3>
            <pre>{article.article.content_translated || 'Not translated yet'}</pre>
          </div>
          <h3>Comments ({article.comments?.length || 0})</h3>
          <div className="comments">
            {(article.comments || []).map(c => (
              <div key={c.id} className="comment">
                <span className={`comment-tag ${c.tag === '推' ? 'push' : c.tag === '噓' ? 'boo' : ''}`}>{c.tag || ''}</span>
                <span className="comment-user">{c.user || ''}</span>
                <span className="comment-date">{c.date || ''}</span>
                <div className="comment-content">{c.content || ''}</div>
                <div className="comment-translated">{c.content_translated || ''}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
