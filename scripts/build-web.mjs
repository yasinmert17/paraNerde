// Web uygulamasını www/ klasörüne kopyalar; Capacitor (Android/iOS) buradan okur.
import { rmSync, mkdirSync, cpSync } from 'node:fs';

const files = ['index.html', 'manifest.webmanifest', 'sw.js', 'css', 'js', 'fonts', 'icons'];
rmSync('www', { recursive: true, force: true });
mkdirSync('www');
for (const f of files) cpSync(f, `www/${f}`, { recursive: true });
console.log('www/ hazır');
