'use strict';
/* Dessine les icônes sans dépendance. Lancer : npm run icones
   (Tauri en tire ensuite les icônes Windows et Android.) */
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const VERT = [29, 92, 70];
// Courbe qui monte, en coordonnées 0..1, puis pointe de la flèche
const TRAITS = [[.27, .66, .42, .50], [.42, .50, .53, .59], [.53, .59, .73, .36], [.60, .36, .73, .36], [.73, .36, .73, .49]];
const EPAISSEUR = .038;

function distance(x, y, [x1, y1, x2, y2]) {
  const dx = x2 - x1, dy = y2 - y1;
  const t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - x1 - t * dx, y - y1 - t * dy);
}

function dessiner(taille, arrondi, echelle) {
  const px = Buffer.alloc(taille * taille * 4);
  const couverture = d => Math.max(0, Math.min(1, .5 - d * taille)); // bord adouci sur un pixel
  for (let j = 0; j < taille; j++) for (let i = 0; i < taille; i++) {
    const x = (i + .5) / taille, y = (j + .5) / taille;
    let fond = 1;
    if (arrondi) {
      const r = .22, qx = Math.abs(x - .5) - .5 + r, qy = Math.abs(y - .5) - .5 + r;
      fond = couverture(Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r);
    }
    const u = (x - .5) / echelle + .5, v = (y - .5) / echelle + .5;
    const trait = couverture((Math.min(...TRAITS.map(s => distance(u, v, s))) - EPAISSEUR) * echelle);
    const o = (j * taille + i) * 4;
    for (let c = 0; c < 3; c++) px[o + c] = Math.round(VERT[c] + (255 - VERT[c]) * trait);
    px[o + 3] = Math.round(fond * 255);
  }
  return png(taille, px);
}

function png(taille, px) {
  const bloc = (type, data) => {
    const corps = Buffer.concat([Buffer.from(type), data]);
    const longueur = Buffer.alloc(4), crc = Buffer.alloc(4);
    longueur.writeUInt32BE(data.length);
    crc.writeUInt32BE(zlib.crc32(corps));
    return Buffer.concat([longueur, corps, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(taille, 0);
  ihdr.writeUInt32BE(taille, 4);
  ihdr[8] = 8; // bits par couleur
  ihdr[9] = 6; // RVB + transparence
  const lignes = [];
  for (let j = 0; j < taille; j++) lignes.push(Buffer.from([0]), px.subarray(j * taille * 4, (j + 1) * taille * 4));
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    bloc('IHDR', ihdr),
    bloc('IDAT', zlib.deflateSync(Buffer.concat(lignes), { level: 9 })),
    bloc('IEND', Buffer.alloc(0))
  ]);
}

function ecrire(chemin, data) {
  const f = path.join(__dirname, '..', chemin);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, data);
}

ecrire('www/icons/icon-192.png', dessiner(192, true, 1.2));
ecrire('www/icons/icon-512.png', dessiner(512, true, 1.2));
ecrire('www/icons/icon-maskable-512.png', dessiner(512, false, 1));
ecrire('src-tauri/icons/source.png', dessiner(1024, true, 1.2));
console.log('Icônes générées.');
