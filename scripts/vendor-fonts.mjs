// Yazı tiplerini @fontsource paketlerinden fonts/ klasörüne kopyalar ve css/fonts.css üretir.
// Uygulama böylece Google Fonts'a bağlı kalmadan, çevrimdışı da aynı görünür.
// Çalıştırma: node scripts/vendor-fonts.mjs
import { readFileSync, writeFileSync, copyFileSync, mkdirSync } from 'node:fs';

const wanted = [
  ['cormorant-garamond', ['500', '600', '500-italic']],
  ['manrope', ['400', '500', '600', '700']],
];
const subsets = ['latin', 'latin-ext']; // Türkçe karakterler ve ₺ latin-ext'te

mkdirSync('fonts', { recursive: true });
let css = '/* Otomatik üretildi: scripts/vendor-fonts.mjs */\n';

for (const [pkg, variants] of wanted) {
  const dir = `node_modules/@fontsource/${pkg}`;
  for (const v of variants) {
    const src = readFileSync(`${dir}/${v}.css`, 'utf8');
    for (const block of src.split(/\n(?=\/\*)/)) {
      const subset = block.match(new RegExp(`${pkg}-([a-z-]+)-\\d{3}-`))?.[1];
      if (!subsets.includes(subset)) continue;
      const file = block.match(/files\/([\w-]+\.woff2)/)[1];
      copyFileSync(`${dir}/files/${file}`, `fonts/${file}`);
      css += block
        .replace(/src: [^;]+;/, `src: url(../fonts/${file}) format('woff2');`)
        .trim() + '\n\n';
    }
  }
}
writeFileSync('css/fonts.css', css);
console.log('css/fonts.css yazıldı');
