import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const configPath = process.argv[2];
const config = JSON.parse(await fs.readFile(path.resolve(root, configPath || 'config.example.json'), 'utf8'));
const permitted = ['appsScriptUrl', 'contractUrl', 'salesManualUrl', 'commercialPanelUrl'];
if (Object.keys(config).some(key => !permitted.includes(key))) {
  throw new Error('La configuración de HTML solo acepta las cuatro URL del ejemplo. Las claves se configuran en Apps Script.');
}
for (const key of permitted) {
  const value = config[key];
  if (typeof value !== 'string' || /[\r\n]/.test(value)) throw new Error(`URL inválida: ${key}`);
  const url = new URL(value);
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) {
    throw new Error(`Usa una URL HTTPS sin credenciales, parámetros ni fragmento: ${key}`);
  }
}
if (!/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(config.appsScriptUrl)) {
  throw new Error('appsScriptUrl debe ser la URL de aplicación web terminada en /exec.');
}
const sourcePath = process.argv[3] ? path.resolve(root, process.argv[3]) : path.join(root, 'web/interfaz.html');
let document = await fs.readFile(sourcePath, 'utf8');
document = document.replace('const APPS_SCRIPT_URL="https://script.google.com/macros/s/CONFIGURAR_IMPLEMENTACION/exec";', () => `const APPS_SCRIPT_URL=${JSON.stringify(config.appsScriptUrl)};`);
for (const [placeholder, key] of [
  ['https://example.invalid/contratos', 'contractUrl'],
  ['https://example.invalid/manual-ventas', 'salesManualUrl'],
  ['https://example.invalid/panel-comercial', 'commercialPanelUrl']
]) document = document.split(placeholder).join(config[key].replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;'));
const escape = value => value.replaceAll('&', '&amp;').replaceAll('"', '&#34;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const shell = await fs.readFile(path.join(root, 'clientify/CLIENTIFY.html'), 'utf8');
const output = shell.replace(/\bsrcdoc="[\s\S]*?" loading=/, () => `srcdoc="${escape(document)}" loading=`);
await fs.mkdir(path.join(root, 'dist'), { recursive: true });
await fs.writeFile(path.join(root, 'dist/CLIENTIFY.html'), output);
await fs.copyFile(path.join(root, 'apps-script/Codigo.gs'), path.join(root, 'dist/Codigo.gs'));
console.log(configPath ? 'Generados dist/CLIENTIFY.html y dist/Codigo.gs con configuración local.' : 'Generados los archivos de plantilla en dist/. Configura las URL antes de publicarlos.');
