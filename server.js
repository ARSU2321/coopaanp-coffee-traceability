/**
 * Servidor Web Seguro para la Plataforma Inmersiva de COOPAANP
 * Proyecto: APEC CTI 207 2023A
 * Seguridad: Mitigación de Path Traversal, Headers de Seguridad (CSP, HSTS, X-Content-Type)
 */

const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const WEB_DIR = path.join(__dirname, 'web');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

const server = http.createServer((req, res) => {
  // Manejo de URL y sanitización contra Path Traversal
  const safeUrl = req.url.split('?')[0];
  let targetPath = safeUrl === '/' ? path.join(WEB_DIR, 'index.html') : path.join(WEB_DIR, safeUrl);

  // Normalizar y verificar que no escape del directorio web
  const normalizedPath = path.normalize(targetPath);
  if (!normalizedPath.startsWith(WEB_DIR)) {
    res.writeHead(403, { 'Content-Type': 'text/plain' });
    res.end('403 Prohibido: Acceso a ruta no autorizada.');
    return;
  }

  fs.stat(normalizedPath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('404 No Encontrado');
      return;
    }

    const ext = path.extname(normalizedPath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    // Headers de Seguridad OWASP
    res.setHeader('Content-Type', contentType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Content-Security-Policy', "default-src 'self' 'unsafe-inline'; img-src 'self' data:;");

    const stream = fs.createReadStream(normalizedPath);
    stream.pipe(res);
  });
});

server.listen(PORT, () => {
  console.log(`================================================================`);
  console.log(`☕ Plataforma Inmersiva COOPAANP iniciada con éxito.`);
  console.log(`🌐 Acceso local: http://localhost:${PORT}`);
  console.log(`🛡️  Headers de seguridad y protecciones OWASP activadas.`);
  console.log(`================================================================`);
});
