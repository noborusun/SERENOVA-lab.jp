// noteのRSSから新着記事を data/posts.json に蓄積する（Node 20+）
const fs = require('fs');
const FEED = 'https://note.com/hip_donkey570/rss';
const SINCE = '2026-12-13'; // これより前の記事はLPに手作業で掲載済み
const OUT = 'data/posts.json';
const text = s => s.replace(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/, '$1')
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&amp;/g, '&').trim();
const pick = (x, t) => text((x.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`)) || [])[1] || '');
function parse(xml) {
  return (xml.match(/<item>[\s\S]*?<\/item>/g) || []).map(x => {
    const d = new Date(pick(x, 'pubDate'));
    return { title: pick(x, 'title'), url: pick(x, 'link'),
      date: isNaN(d) ? '' : d.toLocaleDateString('sv-SE', { timeZone: 'Asia/Tokyo' }) };
  }).filter(p => p.title && p.url && p.date);
}
(async () => {
  const r = await fetch(FEED);
  if (!r.ok) throw new Error('RSS ' + r.status);
  const items = parse(await r.text());
  if (!items.length) throw new Error('RSSから記事を読めませんでした');
  const old = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : [];
  const map = new Map(old.map(p => [p.url, p]));
  items.filter(p => p.date >= SINCE).forEach(p => map.set(p.url, p));
  const list = [...map.values()].sort((a, b) => b.date.localeCompare(a.date));
  fs.writeFileSync(OUT, JSON.stringify(list, null, 1) + '\n');
  console.log('RSS', items.length, '件 / LP反映', list.length, '件');
})().catch(e => { console.error(e.message); process.exit(1); });
