const fs = require('fs');
const path = require('path');
const ts = require('typescript');
const root = path.resolve(__dirname, '..');
const source = ts.createSourceFile('routes.ts', fs.readFileSync(path.join(root,'src/app/app-routing.ts'),'utf8'), ts.ScriptTarget.Latest, true);
const routes = new Map();
function visit(node) {
  if (ts.isObjectLiteralExpression(node)) {
    const property = node.properties.find(item => item.name?.getText(source) === 'path');
    if (property && ts.isStringLiteral(property.initializer)) routes.set(property.initializer.text, node.getText(source));
  }
  ts.forEachChild(node, visit);
}
visit(source);
const html = fs.readFileSync(path.join(root,'src/app/main-sidebar/main-sidebar.component.html'),'utf8').replace(/<!--[\s\S]*?-->/g,'');
const links = [...html.matchAll(/<a\b([^>]*\brouterLink="([^"]+)"[^>]*)>([\s\S]*?)<\/a>/g)];
const issues = [];
for (const [,attributes, url] of links) {
  const route = url.replace(/^\//,'');
  if (!routes.has(route)) issues.push(`Destino inexistente: ${route}`);
  for (const attribute of ['routerLinkActive=', 'ariaCurrentWhenActive=', '[class.disabled]=', '[attr.aria-disabled]=', '[attr.tabindex]=']) {
    if (!attributes.includes(attribute)) issues.push(`${route}: falta ${attribute}`);
  }
}
if (issues.length) { issues.forEach(issue => console.error(issue)); process.exitCode=1; }
else console.log(`Sidebar validado: ${links.length} enlaces, ${new Set(links.map(link=>link[2])).size} destinos y estados activo/deshabilitado accesibles.`);
