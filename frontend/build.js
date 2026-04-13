// build.js — run from frontend/ directory: node build.js
const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const vite = path.join(__dirname, 'node_modules', 'vite', 'bin', 'vite.js');
const root = __dirname;

console.log('Building FastFood POS frontend...');
try {
  execSync(`node "${vite}" build`, { cwd: root, stdio: 'inherit' });
  console.log('Build complete.');
} catch (e) {
  console.error('Build failed:', e.message);
  process.exit(1);
}
