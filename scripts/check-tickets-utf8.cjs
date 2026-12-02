const fs = require('fs');
const path = require('path');
const { TextDecoder } = require('util');
const root = path.resolve(__dirname, '..');
const moduleDir = 'src/app/features/tickets';
const files = fs.readdirSync(path.join(root, moduleDir)).map(file => `${moduleDir}/${file}`)
  .filter(file => fs.statSync(path.join(root, file)).isFile());
files.push('src/app/main-sidebar/main-sidebar.component.html', 'src/app/main-sidebar/main-sidebar.component.ts', 'src/app/main-sidebar/main-sidebar.component.css', 'src/index.html', '.editorconfig');
let failures = 0;
for (const file of files) {
  try {
    const text = new TextDecoder('utf-8', { fatal: true }).decode(fs.readFileSync(path.join(root, file)));
    const corrupt = /\ufffd|\u00c3[\u0080-\u00bf]|\u00c2[\u0080-\u00bf]|(?:atenci|asignaci|sesi|operaci)\?n/i;
    if (corrupt.test(text)) throw new Error('Texto corrupto o caracter de reemplazo');
  } catch (error) {
    failures++;
    console.error(`${file}: ${error.message}`);
  }
}
if (failures) process.exitCode = 1;
else console.log(`UTF-8 validado: ${files.length} archivos de Tickets y sidebar.`);
