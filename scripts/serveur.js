'use strict';
/* Petit serveur local, sans dépendance, pour tester la version web et la PWA. */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const racine = path.join(__dirname, '..', 'www');
const port = Number(process.env.PORT) || 8080;
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png' };

http.createServer((req, res) => {
  let chemin;
  try { chemin = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); }
  catch { res.writeHead(400).end(); return; }
  const fichier = path.join(racine, chemin.endsWith('/') ? chemin + 'index.html' : chemin);
  if (!fichier.startsWith(racine + path.sep)) { res.writeHead(403).end(); return; }
  fs.readFile(fichier, (err, data) => {
    if (err) { res.writeHead(404).end('Introuvable'); return; }
    res.writeHead(200, { 'Content-Type': types[path.extname(fichier)] || 'application/octet-stream', 'Cache-Control': 'no-cache' }).end(data);
  });
}).listen(port, '127.0.0.1', () => console.log(`Appli disponible sur http://localhost:${port} (Ctrl+C pour arrêter)`));
