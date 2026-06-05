require('dotenv').config();
const express = require('express');
const cookieParser = require('cookie-parser');
const path = require('path');
const { initDbAsync } = require('./db');

async function startServer() {
  await initDbAsync();
  const app = express();
  const PORT = process.env.PORT || 3000;

  app.use(express.json());
  app.use(cookieParser());
  app.use(express.static(path.join(__dirname, '../public')));
  app.use('/api/auth',     require('./routes-auth'));
  app.use('/api/generate', require('./routes-generate'));

  app.get(/^(?!\/api).*/, (req, res) =>
    res.sendFile(path.join(__dirname, '../public/index.html'))
  );

  app.listen(PORT, () => {
    console.log(`\n🚀 SiteForge AI → http://localhost:${PORT}`);
    console.log(`   Anthropic key: ${process.env.ANTHROPIC_API_KEY ? '✅ set' : '❌ MISSING — add to .env'}\n`);
  });
}

startServer().catch(err => { console.error('Startup failed:', err); process.exit(1); });
