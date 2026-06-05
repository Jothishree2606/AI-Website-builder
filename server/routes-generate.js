const express = require('express');
const https = require('https');
const { runGetId, all, get } = require('./db');
const { requireAuth } = require('./auth');
const router = express.Router();

const SYSTEM_PROMPT = `You are an expert web designer and frontend developer. Generate a COMPLETE, BEAUTIFUL, single-file HTML website.

REQUIREMENTS:
- Return ONLY valid HTML starting with <!DOCTYPE html> — no markdown, no explanation, no code fences
- Fully self-contained (all CSS and JS inline)
- Use Google Fonts via @import in <style>
- Include realistic placeholder content
- Visually stunning and professional — production quality
- Smooth animations and hover effects
- Fully responsive (mobile + desktop)
- Modern CSS (flexbox, grid, custom properties)
- Navigation header with links + footer
- Interactive JS where appropriate (mobile menu, smooth scroll, etc.)

Start immediately with <!DOCTYPE html> and nothing else.`;

async function callGroq(prompt, style, pageType) {
  const body = JSON.stringify({
    model: 'llama-3.3-70b-versatile',
    max_tokens: 8000,
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: `Create a ${style} ${pageType} website: ${prompt}` }
    ]
  });

  return new Promise((resolve, reject) => {
    const req = https.request({
      hostname: 'api.groq.com',
      path: '/openai/v1/chat/completions',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.GROQ_API_KEY}`,
        'Content-Length': Buffer.byteLength(body)
      }
    }, res => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const json = JSON.parse(data);
          if (json.error) return reject(new Error(json.error.message));
          resolve(json.choices[0].message.content);
        } catch (e) { reject(e); }
      });
    });
    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

router.post('/', requireAuth, async (req, res) => {
  const { prompt, style = 'modern', pageType = 'landing' } = req.body;
  if (!prompt || prompt.trim().length < 5)
    return res.status(400).json({ error: 'Please provide a more detailed prompt' });

  try {
    let html = await callGroq(prompt, style, pageType);
    html = html.replace(/^```html\n?/, '').replace(/\n?```$/, '').trim();
    runGetId(
      'INSERT INTO generations (user_id, prompt, style, page_type, html_output) VALUES (?, ?, ?, ?, ?)',
      [req.user.id, prompt, style, pageType, html]
    );
    res.json({ success: true, html });
  } catch (err) {
    console.error('Generation error:', err);
    res.status(500).json({ error: 'Generation failed: ' + err.message });
  }
});

router.get('/history', requireAuth, (req, res) => {
  const rows = all(
    'SELECT id, prompt, style, page_type, created_at FROM generations WHERE user_id = ? ORDER BY created_at DESC LIMIT 20',
    [req.user.id]
  );
  res.json(rows);
});

router.get('/history/:id', requireAuth, (req, res) => {
  const row = get('SELECT * FROM generations WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
  if (!row) return res.status(404).json({ error: 'Not found' });
  res.json(row);
});

module.exports = router;