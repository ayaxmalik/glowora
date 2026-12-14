const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const output = path.join(root, 'dist');
const backendUrl = String(process.env.BACKEND_URL || '').trim().replace(/\/+$/, '');

if (!backendUrl || !/^https:\/\//i.test(backendUrl)) {
  console.error('BACKEND_URL must be set to the HTTPS URL of the Render backend.');
  process.exit(1);
}

fs.rmSync(output, { recursive: true, force: true });
fs.mkdirSync(output, { recursive: true });
fs.cpSync(path.join(root, 'frontend'), output, { recursive: true });
fs.cpSync(path.join(root, 'admin'), path.join(output, 'admin'), { recursive: true });

// The storefront is published at the site root, not under /frontend.
const adminDashboard = path.join(output, 'admin', 'index.html');
let adminDashboardHtml = fs.readFileSync(adminDashboard, 'utf8');
adminDashboardHtml = adminDashboardHtml.replace(/\.\.\/frontend\/index\.html/g, '../index.html');
fs.writeFileSync(adminDashboard, adminDashboardHtml);

const runtimeConfig = `// Generated during the Netlify build. Do not add secrets here.\nwindow.__API_BASE_URL__ = ${JSON.stringify(backendUrl)};\n`;
fs.writeFileSync(path.join(output, 'js', 'runtime-config.js'), runtimeConfig);
fs.writeFileSync(path.join(output, 'admin', 'js', 'runtime-config.js'), runtimeConfig);

function injectConfig(directory, scriptPath) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const filePath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      injectConfig(filePath, scriptPath);
      continue;
    }
    if (!entry.isFile() || !entry.name.endsWith('.html')) continue;
    let html = fs.readFileSync(filePath, 'utf8');
    const target = scriptPath === 'js/api.js' ? /(<script\s+src=["']js\/api\.js["']\s*>)/i : /(<script\s+src=["']js\/auth\.js["']\s*>)/i;
    if (target.test(html) && !html.includes('js/runtime-config.js')) {
      html = html.replace(target, `<script src="js/runtime-config.js"></script>\n    $1`);
      fs.writeFileSync(filePath, html);
    }
  }
}

injectConfig(output, 'js/api.js');
injectConfig(path.join(output, 'admin'), 'js/auth.js');

console.log(`Netlify site built in ${path.relative(root, output)}; API: ${backendUrl}`);
