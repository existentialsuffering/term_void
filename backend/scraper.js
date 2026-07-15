import axios from 'axios';
import * as cheerio from 'cheerio';

const BASE_URL = 'https://www.ptt.cc';
const cookies = { over18: '1' };

const headers = {
  'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'zh-TW,zh;q=0.9,en;q=0.8',
};

class PTTScraper {
  constructor() {
    this.client = axios.create({ headers, cookies });
  }

  async getBoards() {
    const { data } = await this.client.get(`${BASE_URL}/bbs/index.html`);
    const $ = cheerio.load(data);
    const boards = [];
    $('a.board').each((_, el) => {
      const href = $(el).attr('href') || '';
      if (href.includes('/bbs/')) {
        const name = href.split('/')[2];
        const title = $(el).text().trim();
        boards.push({ name, title, category: '' });
      }
    });
    return boards;
  }

  async getBoardArticles(board, page = 'index.html') {
    const { data } = await this.client.get(`${BASE_URL}/bbs/${board}/${page}`);
    const $ = cheerio.load(data);
    const articles = [];
    $('div.r-ent').each((_, el) => {
      const titleTag = $(el).find('div.title a').first();
      if (!titleTag.length) return;
      const title = titleTag.text().trim();
      const href = titleTag.attr('href') || '';
      const aid = href.split('/').pop().replace('.html', '');
      const author = $(el).find('div.meta div.author').text().trim();
      const date = $(el).find('div.meta div.date').text().trim();
      const pushesText = $(el).find('div.nrec span').text().trim();
      const pushes = /^\d+$/.test(pushesText) ? parseInt(pushesText, 10) : 0;
      articles.push({
        aid,
        board,
        title,
        author,
        date,
        pushes,
        url: `${BASE_URL}${href}`,
      });
    });
    return articles;
  }

  async getArticle(board, aid) {
    const { data } = await this.client.get(`${BASE_URL}/bbs/${board}/${aid}.html`);
    const $ = cheerio.load(data);
    const main = $('#main-content');
    if (!main.length) return null;

    const info = {};
    main.find('span.article-meta-tag').each((_, el) => {
      const tag = $(el).text().trim();
      const value = $(el).next('span.article-meta-value');
      if (value.length) info[tag] = value.text().trim();
    });

    let body = main.text().replace(/\s+/g, ' ').trim();
    body = body.split('--').shift().trim();

    const comments = [];
    $('div.push').each((_, el) => {
      const tag = $(el).find('span.push-tag').text().trim();
      const user = $(el).find('span.push-userid').text().trim();
      let content = $(el).find('span.push-content').text().trim();
      content = content.replace(/^: /, '');
      const date = $(el).find('span.push-ipdatetime').text().trim();
      comments.push({ tag, user, content, date });
    });

    return {
      aid,
      board,
      title: info['標題'] || '',
      author: info['作者'] || '',
      date: info['日期'] || '',
      content: body,
      url: `${BASE_URL}/bbs/${board}/${aid}.html`,
      comments,
    };
  }

  async getHotBoards() {
    const { data } = await this.client.get(`${BASE_URL}/bbs/hotboards.html`);
    const $ = cheerio.load(data);
    const boards = [];
    $('a.board').each((_, el) => {
      const href = $(el).attr('href') || '';
      if (href.includes('/bbs/')) boards.push(href.split('/')[2]);
    });
    return boards;
  }
}

export default new PTTScraper();
