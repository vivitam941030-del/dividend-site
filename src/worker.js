// Cloudflare WorkerÔºö/api/* Áî±ÈÄôÊîØÁ®ãÂºèËôïÁêÜÔºåÂÖ∂È§òÁ∂≤ÂùÄÁõ¥Êé•ÂõûÂÇ≥ public/ ÂÖßÁöÑÁ∂≤È†Å
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/stock') return stock(url.searchParams.get('code') || '');
    return env.ASSETS.fetch(request);
  }
};

async function stock(code) {
  if (!/^[0-9A-Za-z]{4,6}$/.test(code)) return json({ error: 'bad code' }, 400);
  for (const suf of ['.TW', '.TWO']) { // ‰∏äÂ∏Ç .TWÔºå‰∏äÊ´É .TWO
    const api = `https://query1.finance.yahoo.com/v8/finance/chart/${code}${suf}?range=6y&interval=1mo&events=div`;
    let r;
    try { r = await fetch(api, { headers: { 'User-Agent': 'Mozilla/5.0' }, cf: { cacheTtl: 3600, cacheEverything: true } }); } catch (e) { continue; }
    if (!r.ok) continue;
    const j = await r.json();
    const res = j.chart && j.chart.result && j.chart.result[0];
    if (!res || !res.meta) continue;
    const m = res.meta, divs = Object.values((res.events && res.events.dividends) || {});
    const thisYear = new Date().getUTCFullYear(), by = {};
    for (const d of divs) {
      const y = new Date(d.date * 1000).getUTCFullYear();
      if (y < thisYear) by[y] = (by[y] || 0) + d.amount; // Âè™ÂèñÂ∑≤ÁµêÊùüÁöÑÂπ¥Â∫¶
    }
    const years = Object.keys(by).sort().slice(-5).map(y => ({ year: +y, sum: Math.round(by[y] * 10000) / 10000 }));
    return json({ code, name: m.shortName || m.symbol, price: m.regularMarketPrice,
      asOf: new Date(m.regularMarketTime * 1000).toISOString().slice(0, 10), years });
  }
  return json({ error: 'not found' }, 404);
}
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=3600' } });

