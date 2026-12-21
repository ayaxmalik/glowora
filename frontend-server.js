const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const FRONTEND_DIR = path.join(__dirname, 'frontend');
const ADMIN_DIR = path.join(__dirname, 'admin');

app.get('/config.js', (_req, res) => {
  res.type('application/javascript').send(
    'window.__API_BASE_URL__ = ' + JSON.stringify(process.env.API_BASE_URL || 'https://gloworo-backend-production.up.railway.app') + ';'
  );
});

app.use((req, res, next) => {
  if (req.method !== 'GET' || !(/\\.html?$/.test(req.path) || req.path === '/' || req.path === '/admin' || req.path === '/admin/')) return next();

  const isAdmin = req.path === '/admin' || req.path.startsWith('/admin/');
  const base = isAdmin ? ADMIN_DIR : FRONTEND_DIR;
  let relative = isAdmin ? req.path.slice('/admin'.length) : req.path;
  if (!relative || relative === '/') relative = '/index.html';
  const file = path.resolve(base, '.' + relative);

  if (!file.startsWith(base + path.sep) && file !== path.join(base, 'index.html')) return res.sendStatus(403);
  fs.readFile(file, 'utf8', (err, html) => {
    if (err) return next();
    const configScript = '<script src="/config.js"></script>';
    const output = html.includes('</head>') ? html.replace('</head>', configScript + '</head>') : configScript + html;
    res.type('html').send(output);
  });
});

app.use('/admin', express.static(ADMIN_DIR));
app.use(express.static(FRONTEND_DIR));
app.get('*', (req, res) => {
  if (req.path.startsWith('/admin')) return res.sendFile(path.join(ADMIN_DIR, 'index.html'));
  res.sendFile(path.join(FRONTEND_DIR, 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => console.log('Glow & Bloom frontend listening on port ' + PORT));
