const axios = require('axios');
const cheerio = require('cheerio');
const fs = require('fs');

async function testGoogle() {
  try {
    const res = await axios.get('https://www.google.com/search?q=software+company+India+remote+hiring&num=10', {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html',
        'Accept-Language': 'en-US,en;q=0.9'
      },
      timeout: 12000
    });
    fs.writeFileSync('test-google-raw.html', res.data);
    const $ = cheerio.load(res.data);
    const results = [];
    $('a[href]').each((i, el) => {
      const href = $(el).attr('href') || '';
      if (href.startsWith('/url?q=')) {
        try {
          const url = new URL('https://google.com' + href).searchParams.get('q');
          const title = $(el).find('h3').text().trim();
          if (url && title) results.push({ url, title });
        } catch {}
      }
    });
    fs.writeFileSync('test-google-results.json', JSON.stringify(results, null, 2));
    console.log('Google results:', results.length);
    console.log(results.slice(0, 5));
  } catch (e) {
    console.error('Google failed:', e.message);
  }
}

async function testDDG() {
  try {
    const res = await axios.get('https://html.duckduckgo.com/html/?q=software+company+India+remote+hiring', {
      headers: { 'User-Agent': 'Mozilla/5.0' },
      timeout: 12000
    });
    const $ = cheerio.load(res.data);
    console.log('DDG result__a:', $('.result__a').length);
    console.log('DDG results__a:', $('.results__a').length);
    // dump all class names with "result"
    const classes = new Set();
    $('[class]').each((i, el) => {
      ($(el).attr('class') || '').split(' ').filter(c => c.includes('result')).forEach(c => classes.add(c));
    });
    console.log('DDG result-classes:', [...classes]);
  } catch (e) {
    console.error('DDG failed:', e.message);
  }
}

(async () => {
  console.log('--- Testing Google ---');
  await testGoogle();
  console.log('--- Testing DuckDuckGo ---');
  await testDDG();
})();
