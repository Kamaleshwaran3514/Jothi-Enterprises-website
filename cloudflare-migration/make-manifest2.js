const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const root = 'D:/opencode/jothi-enterprises/apps/customer-web/dist/customer-web/browser';
const manifest = {};
function walk(dir, base = '') {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    const rel = base ? base + '/' + entry.name : entry.name;
    if (entry.isDirectory()) walk(full, rel);
    else if (entry.isFile()) {
      const buf = fs.readFileSync(full);
      const ext = path.extname(entry.name).slice(1);
      const hash = crypto.createHash('sha256').update(buf.toString('base64') + 'jothi' + ext).digest('hex').slice(0, 32);
      manifest['/' + rel.replace(/\\/g, '/')] = { hash, size: buf.length };
    }
  }
}
walk(root);
fs.writeFileSync('D:/opencode/jothi-enterprises/cloudflare-migration/manifest2.json', JSON.stringify(manifest, null, 2));
console.log('files', Object.keys(manifest).length);

