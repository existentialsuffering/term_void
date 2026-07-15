import axios from 'axios';

const CHINESE_RE = /[\u4e00-\u9fff\u3400-\u4dbf\U00020000-\U0002a6df\U0002a700-\U0002b73f\U0002b740-\U0002b81f\U0002f800-\U0002fa1f]+/;

class TranslationService {
  constructor() {
    this.cache = new Map();
  }

  async translate(text) {
    if (!text || !text.trim()) return text;
    if (this.cache.has(text)) return this.cache.get(text);
    if (!CHINESE_RE.test(text)) return text;
    try {
      const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=zh-TW&tl=en&dt=t&q=${encodeURIComponent(text)}`;
      const { data } = await axios.get(url, { timeout: 10000 });
      if (data && data[0]) {
        const translated = data[0].map(item => item[0]).join('');
        this.cache.set(text, translated);
        return translated;
      }
      return text;
    } catch (e) {
      console.warn('Translation failed:', e.message);
      return text;
    }
  }
}

export default new TranslationService();
