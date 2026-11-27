import fs from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
let checks = 0;
function check(condition, message) { assert.ok(condition, message); checks++; }
const backend = await fs.readFile(path.join(root, 'apps-script/Codigo.gs'), 'utf8');
const web = await fs.readFile(path.join(root, 'web/interfaz.html'), 'utf8');
const shell = await fs.readFile(path.join(root, 'clientify/CLIENTIFY.html'), 'utf8');
new vm.Script(backend, { filename: 'Codigo.gs' });
check(!/^\s*</.test(backend), 'Código.gs no puede contener un documento HTML.');
check(!/\|\|=|&&=|\?\?=/.test(backend), 'Sintaxis de asignación incompatible con el editor de Apps Script.');
for (const entry of ['doGet', 'doPost']) check([...backend.matchAll(new RegExp(`function ${entry}\\s*\\(`, 'g'))].length === 1, `Debe existir una sola función ${entry}.`);
const decode = text => text.replace(/&#(?:34|x22);|&quot;/gi, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#(?:39|x27);|&apos;/gi, "'").replace(/&amp;/g, '&');
const inline = shell.match(/\bsrcdoc="([\s\S]*?)" loading=/);
check(Boolean(inline), 'El HTML de Clientify necesita su iframe completo.');
check(decode(inline[1]) === web, 'El HTML empaquetado y la interfaz fuente deben coincidir.');
let scripts = 0;
for (const [tag, attributes, code] of web.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
  if (!code.trim() || /application\/x-actipulse-library/.test(attributes)) continue;
  new vm.Script(code, { filename: `interfaz:script-${++scripts}` });
}
check(scripts === 10, 'Deben conservarse los diez módulos del cliente.');
check(backend.includes("getProperty('SPREADSHEET_ID')"), 'El documento debe configurarse en propiedades privadas.');
check(web.includes('const internalFinancingPlans={};'), 'No se deben distribuir planes financieros reales.');
for (const name of ['seedCatalog_', 'seedPackages_', 'seedFinancing_', 'upsertOctober2026TrackerGoals_', 'migrateCatalogPricesToGross_']) {
  const body = backend.match(new RegExp(`function ${name}\\(sheet\\) \\{([\\s\\S]*?)\\n\\}`));
  check(Boolean(body) && !/setValues|appendRow|setValue/.test(body[1]), `${name} no debe precargar datos comerciales.`);
}
const statusFn = backend.match(/function normalizeDemoStatus_\(value\) \{[\s\S]*?\n\}/)[0];
const normalize = vm.runInNewContext(`${statusFn}; normalizeDemoStatus_`);
for (const status of ['Cancelo', 'Canceló', ' CANCELADA ', 'cancelado']) check(normalize(status) === 'Cancelada', 'Se debe conservar la normalización de demos canceladas.');
const financingFn = web.match(/function syncConfiguredFinancingOptions\(\)\{[\s\S]*?\n\}/)[0];
const selects = Object.fromEntries(['termMonths', 'downPayment', 'layawayDownPayment'].map(id => [id, {
  value: '0',
  markup: '',
  set innerHTML(text) { this.markup = text; this.value = text.match(/value="([^"]+)"/)?.[1] || ''; }
}]));
const financingContext = vm.createContext({
  packages: { basic: { device: 'device-test' } }, activePackage: 'basic',
  internalFinancingPlans: { 'device-test': { '6-25': { total: 100 }, '12-50': { total: 120 } } },
  el: id => selects[id]
});
vm.runInContext(financingFn + '; syncConfiguredFinancingOptions();', financingContext);
check(selects.termMonths.value === '6', 'El plazo debe venir del catálogo configurado.');
check(selects.downPayment.value === '25', 'El enganche debe venir del catálogo configurado.');
selects.downPayment.value = '50';
vm.runInContext('syncConfiguredFinancingOptions()', financingContext);
check(selects.downPayment.value === '50', 'Debe conservar la selección válida al renderizar.');
financingContext.internalFinancingPlans = {};
vm.runInContext('syncConfiguredFinancingOptions()', financingContext);
check(selects.downPayment.value === '0' && selects.downPayment.markup.includes('Configura planes en Sheets'), 'Sin catálogo no debe inventar planes.');
check(web.includes('validationTotal<=0'), 'Una cotización sin importes configurados no debe validarse con total cero.');

async function files(dir) {
  const result = [];
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    if (['.git', 'dist', 'local', 'node_modules'].includes(entry.name) || entry.name === 'config.local.json') continue;
    const location = path.join(dir, entry.name);
    if (entry.isDirectory()) result.push(...await files(location)); else result.push(location);
  }
  return result;
}
for (const file of await files(root)) {
  if (file === fileURLToPath(import.meta.url)) continue;
  const relative = path.relative(root, file);
  check(!/\.(?:xlsx?|csv|tsv|har|pem|key|zip)$/i.test(file), `Archivo de datos o credenciales no permitido: ${relative}`);
  const text = (await fs.readFile(file, 'utf8')).replace(/data:image\/[^;]+;base64,[A-Za-z0-9+/=]+/g, 'IMAGE');
  check(!/https:\/\/script\.google\.com\/macros\/s\/AKfy[\w-]+\/exec/.test(text), `Implementación real en ${relative}`);
  check(!/https:\/\/docs\.google\.com\/spreadsheets\/d\/[A-Za-z0-9_-]{20,}/.test(text), `Documento real en ${relative}`);
  check(!/https:\/\/new\.clientify\.com\/contacts\/details\/\d+/.test(text), `Contacto real en ${relative}`);
  const emails = text.match(/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/g) || [];
  check(emails.every(value => value.endsWith('@example.invalid')), `Correo de una persona o empresa en ${relative}`);
  check(!/['"][a-f0-9]{40}['"]|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/.test(text), `Posible clave incluida en ${relative}`);
}
console.log(`${checks} comprobaciones correctas: sintaxis, empaquetado, configuración y ausencia de datos operativos detectables. No se hicieron llamadas a producción.`);
