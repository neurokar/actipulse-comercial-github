/** Distribución para GitHub sin datos de operación. Configura SPREADSHEET_ID en las propiedades privadas del script. */
/**
 * ACTIPULSE - SERVICIO APPS SCRIPT - API 2026.11.27.2
 * Pega TODO este contenido en Código.gs. Conserva las propiedades privadas.
 * Solo datos e integraciones: la interfaz comercial se publica en Clientify.
 * Interfaz completa recomendada: clientify/CLIENTIFY.html.
 * Activa el procesamiento posterior una vez con activarModoRapido().
 * No pegues esos HTML en Código.gs.
 * Módulos: apps-script-cotizaciones-actipulse.gs, tickets-actipulse.gs, tickets-evidence.gs, tickets-reporting.gs, tickets-service.gs, tickets-panel.gs, tickets-proposal.gs, tickets-sheet-workflow.gs, tracker-actipulse.gs, opportunity-management.gs, commercial-advisor-summary.gs, commercial-guide.gs, commercial-home.gs, commercial-performance.gs, commercial-dashboard.gs
 */

/**
 * Receptor, catálogo y panel comercial del cotizador Actipulse.
 *
 * Instalación:
 * 1. Pega este archivo en Extensiones > Apps Script.
 * 2. Ejecuta setupCotizaciones() una vez.
 * 3. Publica una nueva versión como aplicación web.
 */

const SPREADSHEET_ID = String(PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID') || '').trim();
const QUOTES_SHEET = 'Cotizaciones';
const ITEMS_SHEET = 'Productos cotizados';
const LEGACY_ITEMS_SHEET = 'Partidas';
const HISTORY_SHEET = 'Historial';
const CATALOG_SHEET = 'Catálogo';
const PACKAGES_SHEET = 'Paquetes';
const FINANCING_SHEET = 'Financiamiento';
const PROMOTIONS_SHEET = 'Promociones';
const OPPORTUNITIES_SHEET = 'Negociaciones';
const GOALS_SHEET = 'Metas comerciales';
const PANEL_SHEET = 'Dashboard cotizaciones';
const OPPORTUNITIES_PANEL_SHEET = 'Dashboard negociaciones';
const TRACKER_SHEET = 'Tracker';
const FOLLOW_UP_SHEET = 'Seguimientos';
const ACTIVITY_SHEET = 'Actividad comercial';
const LEGACY_PANEL_SHEET = 'Panel comercial';
const COMMERCIAL_CONFIG_SHEET = 'Configuración comercial';
const ADVISORS_SHEET = 'Asesores';
const DEMOS_SHEET = 'Demos';
const DASHBOARD_LAYOUT_VERSION = '2026.10.08.1';
const TRACKER_LAYOUT_VERSION = '2026.11.17.1';
const DASHBOARD_MAX_DATA_ROW = 5000;
const API_VERSION = '2026.11.27.4';
const WORK_PLAN_SHEET = 'Plan de trabajo';
const WORK_PLAN_HEADERS = [
  'ID', 'Fecha de registro', 'Folio', 'Estado de tarea', 'Contacto', 'Correo', 'Teléfono',
  'Enlace de Clientify', 'ID contacto Clientify', 'Asesor', 'Correo del asesor',
  'Tipo de gestión', 'Resultado', 'Fecha de gestión', 'Etapa de compra', 'Estado del seguimiento',
  'Motivo', 'Detalle del motivo', 'Comentarios', 'Próxima acción', 'Fecha de seguimiento',
  'Hora CDMX', 'Prioridad', 'Canal preferido', 'Horario preferido', 'No desea seguimiento',
  'Fecha de promesa', 'Monto de promesa', 'Moneda', 'Motivo de reprogramación',
  'Última actualización', 'Versión', 'Referencia de guardado', 'ID de tarea origen',
  'Huella', 'Fecha anterior', 'Hora anterior'
];
const WORK_STAGES = ['Investigando', 'Evaluando', 'Cotizando', 'Negociando', 'Promesa de compra', 'Ya compró'];
const WORK_STATUSES = ['Por trabajar', 'En seguimiento', 'A futuro', 'Ganado', 'Perdido', 'Descalificado'];
const WORK_RESULTS = {
  Llamada: ['Contestó', 'No contestó', 'Ocupado', 'Desviado a buzón', 'Número incorrecto', 'Ilocalizable', 'Sin número'],
  WhatsApp: ['Enviado', 'Respondió', 'No se pudo enviar'],
  Correo: ['Enviado', 'Respondió', 'No se pudo enviar']
};
const WORK_REASONS = {
  Perdido: ['Precio o presupuesto', 'Eligió otra opción', 'Financiamiento no viable', 'Condiciones o entrega', 'Canceló el proyecto', 'Otro'],
  Descalificado: ['Fuera del perfil objetivo', 'Datos incorrectos o inexistentes', 'Contacto duplicado', 'Solicitud no comercial', 'Contacto equivocado', 'Otro']
};
const CLIENTIFY_NOTES_SHEET = 'Notas Clientify';
const CLIENTIFY_NOTE_HEADERS = [
  'ID', 'Tipo de registro', 'ID del registro', 'Folio', 'ID de contacto',
  'Enlace de Clientify', 'Título', 'Nota', 'Estado', 'Intentos',
  'Creada', 'Actualizada', 'Detalle', 'Próximo intento', 'Referencia de guardado'
];
const CATALOG_CACHE_KEY = 'actipulse-catalog-' + API_VERSION;
const CATALOG_CACHE_SECONDS = 300;

const QUOTE_HEADERS = [
  'ID', 'Fecha de registro', 'Folio', 'Estado', 'Cliente', 'RFC', 'Contacto',
  'Correo', 'Teléfono', 'Dirección', 'Asesor', 'Correo del asesor', 'Teléfono del asesor',
  'Paquete', 'Método de pago', 'Enganche', 'Plazo (meses)', 'Subtotal', 'Descuento',
  'IVA', 'Total', 'Vigencia (días)', 'Vencimiento', 'Entrega', 'Garantía', 'Notas',
  'Origen', 'Usuario', 'Versión', 'Tipo de cotización', 'Moneda', 'Total de contado',
  'Costo de financiamiento', 'Mensualidad', 'Fecha de cotización', 'Fecha de envío',
  'Próximo seguimiento', 'Nota de seguimiento', 'Requiere autorización', 'Motivo comercial',
  'Autorizado por', 'Referencia de autorización', 'Fecha de autorización', 'Formato PDF',
  'Versión de precios', 'Huella', 'Fecha de creación', 'Promociones aplicadas',
  'Promociones manuales', 'IDs de promociones', 'URL de Clientify',
  'ID de contacto Clientify', 'Creado por nombre', 'Creado por correo',
  'Última sincronización', 'Categoría de producto', 'ID de negociación',
  'Folio de negociación', 'Referencia de guardado'
];

const ITEM_HEADERS = [
  'ID de cotización', 'Folio', 'SKU', 'Producto', 'Categoría', 'Descripción',
  'Cantidad', 'Precio unitario sin IVA', 'Importe sin IVA', 'Incluido sin costo', 'Versión'
];

const HISTORY_HEADERS = [
  'ID', 'Folio', 'Versión', 'Fecha', 'Estado', 'Cliente', 'Paquete', 'Método de pago',
  'Total', 'Moneda', 'Asesor', 'Motivo del cambio', 'Usuario', 'Resumen JSON'
];

const CATALOG_HEADERS = [
  'Activo', 'ID', 'SKU', 'Producto', 'Categoría', 'Descripción', 'Precio final con IVA',
  'Imagen HTTPS', 'Visual local', 'Opción', 'Etiqueta de opción', 'Versión', 'Actualizado'
];

const PACKAGE_HEADERS = [
  'Activo', 'Clave', 'Nombre', 'ID del equipo', 'Precio final con IVA',
  'Composición JSON', 'Características', 'Versión', 'Actualizado'
];

const FINANCING_HEADERS = [
  'Activo', 'ID del equipo', 'Plazo', 'Enganche con IVA incluido', 'Precio total del plan con IVA',
  'Vigente desde', 'Vigente hasta', 'Versión', 'Actualizado'
];

const PROMOTION_HEADERS = [
  'Activo', 'ID', 'Concepto', 'Valor comercial con IVA', 'Detalle o vigencia',
  'Vigente desde', 'Vigente hasta', 'Versión', 'Actualizado', 'Estado',
  'Productos compatibles', 'Métodos de pago', 'Máximo de usos', 'Combinable',
  'Usos registrados'
];

const ADVISOR_HEADERS = [
  'Activo', 'Nombre', 'Correo', 'Teléfono', 'WhatsApp', 'Rol', 'ID interno', 'Actualizado'
];

const OPPORTUNITY_HEADERS = [
  'ID', 'Fecha de registro', 'Folio', 'Estado', 'Lead', 'Correo', 'Teléfono',
  'Fecha estimada de cierre', 'Método de pago', 'Monto', 'Moneda', 'Vendedor',
  'Correo del vendedor', 'Semana de cierre', 'Mes de cierre', 'Origen',
  'Creado por', 'Notas', 'Fecha de actualización', 'Categoría de producto',
  'URL de Clientify', 'ID de contacto Clientify', 'Detalle de producto',
  'Fecha estimada de pago', 'Semana estimada de pago', 'Mes estimado de pago',
  'Ingreso real', 'Fecha del ingreso real', 'Semana del ingreso real',
  'Mes del ingreso real', 'Saldo pendiente', 'Próxima acción',
  'Fecha de próxima acción', 'Cotización relacionada', 'Referencia de guardado',
  'Plan de cobros (sistema)', 'Apartado previsto', 'Fecha prevista del apartado',
  'Cobro final previsto', 'Fecha prevista del cobro final', 'Estado de captura (sistema)'
];

const GOAL_HEADERS = [
  'Activo', 'Mes', 'Alcance', 'Indicador', 'Categoría de producto',
  'Vendedor', 'Correo del vendedor', 'Meta', 'Moneda'
];

const COMMERCIAL_CONFIG_HEADERS = ['Etapa comercial', 'Probabilidad'];

const ACTIVITY_HEADERS = [
  'Fecha', 'Tipo de registro', 'ID', 'Folio', 'Cliente o lead', 'Acción',
  'Estado anterior', 'Estado actual', 'Responsable', 'Detalle', 'Próximo seguimiento'
];

const DEMO_HEADERS = [
  'ID', 'Fecha de registro', 'Folio', 'Estado', 'Contacto', 'Correo', 'Teléfono',
  'Enlace de Clientify', 'ID contacto Clientify', 'Asesor', 'Correo del asesor',
  'Canal de agenda', 'Modalidad', 'Fecha de demo', 'Hora de inicio', 'Hora de fin',
  'Zona horaria', 'Lugar o enlace', 'Notas', 'Creado por', 'Última actualización',
  'Inicio', 'Fin', 'Referencia de guardado'
];
const DEMO_TIME_ZONE = 'America/Mexico_City';
const DEMO_CHANNELS = ['Clientify', 'WhatsApp', 'Teléfono', 'Correo', 'En persona', 'Otro'];
const DEMO_MODALITIES = ['Virtual - Showroom', 'Presencial', 'En consultorio', 'Visita foránea'];

// Read compatibility only: never rewrite the historical status or date in Demos.
function normalizeDemoStatus_(value) {
  const text=String(value||'').trim(),key=text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  if(['cancelo','cancelada','cancelado'].indexOf(key)>=0)return 'Cancelada';
  if(key==='no asistio')return 'No asistió';
  return text;
}

function normalizeDemoModality_(value) {
  return value === 'Virtual' ? 'Virtual - Showroom' : value === 'Presencial en consultorio' ? 'En consultorio' : value;
}

function commercialAppPage_() {
  // Backward-compatible information for old app links. Data routes do not
  // depend on an interface hosted here or on any HTML file in this project.
  return HtmlService.createHtmlOutput('<!doctype html><html lang="es"><head><meta charset="utf-8"></head><body style="margin:24px;font:16px/1.6 system-ui,sans-serif"><main><h1>Herramientas comerciales Actipulse</h1><p>La interfaz se publica en Clientify. Este servicio recibe y consulta los registros.</p><p><a href="https://example.invalid/comercial" target="_blank" rel="noopener noreferrer">Abrir la herramienta</a></p></main></body></html>')
    .setTitle('Gestión comercial Actipulse')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function doGet(e) {
  const requestId = e && e.parameter ? String(e.parameter.request || '') : '';
  const action = e && e.parameter ? String(e.parameter.action || '') : '';
  const callback = e && e.parameter ? String(e.parameter.callback || '') : '';
  const forceRefresh = Boolean(e && e.parameter && String(e.parameter.refresh || '') === '1');
  try {
    if (action === 'app') {
      return commercialAppPage_();
    }
    if (action === 'catalog') {
      const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
      const bundle = readCatalogBundle_(ss, forceRefresh);
      return integrationResponse_({
        ok: true,
        request: requestId,
        catalog: bundle.catalog,
        advisors: bundle.advisors,
        cachedAt: bundle.cachedAt,
        history: [],
        currentUser: '',
        accessMode: 'clientify-public'
      }, 'actipulse-catalog', callback);
    }
    if (action === 'workspace') {
      const access = authorizeRequest_(e.parameter.integration_key || e.parameter.secret);
      const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
      const bundle = readCatalogBundle_(ss, forceRefresh);
      return integrationResponse_({
        ok: true,
        request: requestId,
        catalog: bundle.catalog,
        advisors: bundle.advisors,
        cachedAt: bundle.cachedAt,
        history: readQuoteHistory_(ss, 40),
        activity: readCommercialActivity_(ss, 60),
        currentUser: access.email || '',
        accessMode: access.mode
      }, 'actipulse-catalog', callback);
    }
    if (action === 'clientify-contact') {
      try { authorizeRequest_(e.parameter.integration_key || e.parameter.secret); }
      catch (_) { clientifyFail_('Conecta el acceso del equipo para importar los datos de Clientify. Puedes completar el contacto manualmente mientras tanto.', 'CLIENTIFY_ACCESS_REQUIRED'); }
      return integrationResponse_({ ok: true, request: requestId, contact: fetchClientifyContact_(e.parameter.url) }, 'actipulse-clientify-contact', callback);
    }
    if (action === 'commercial-home' || action === 'commercial-save-status') {
      try { authorizeRequest_(e.parameter.integration_key || e.parameter.secret); }
      catch (_) { const err=new Error('Conecta el acceso del equipo para consultar tu resumen.'); err.trackerCode='HOME_ACCESS_REQUIRED'; throw err; }
      const ss=SpreadsheetApp.openById(SPREADSHEET_ID);
      const result=action==='commercial-home' && typeof commercialCachedRead_ === 'function' ? commercialCachedRead_('home', ticketHash_(String(e.parameter.integration_key || e.parameter.secret || Session.getActiveUser().getEmail() || 'google')), [e.parameter.month,e.parameter.currency,e.parameter.advisor], () => readCommercialHome_(ss,e.parameter)) : action==='commercial-home' ? readCommercialHome_(ss,e.parameter) : readCommercialSaveStatus_(ss,e.parameter);
      return integrationResponse_(Object.assign({ok:true,request:requestId},result),'actipulse-'+action,callback);
    }
    if (action === 'work-plan') {
      authorizeRequest_(e.parameter.integration_key || e.parameter.secret);
      return integrationResponse_(Object.assign({ ok: true, request: requestId }, readWorkPlan_(SpreadsheetApp.openById(SPREADSHEET_ID), e.parameter)), 'actipulse-work-plan', callback);
    }
    if (action === 'tracker-payments' || action === 'tracker-payment-status') {
      try { authorizeRequest_(e.parameter.integration_key || e.parameter.secret); }
      catch (_) { const error = new Error('Conecta el acceso del equipo para consultar y reprogramar los pagos.'); error.trackerCode = 'TRACKER_ACCESS_REQUIRED'; throw error; }
      const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
      const result = action === 'tracker-payments' ? readTrackerPayments_(ss, e.parameter) : readTrackerPaymentStatus_(ss, e.parameter);
      return integrationResponse_(Object.assign({ ok: true, request: requestId }, result), action === 'tracker-payments' ? 'actipulse-tracker-payments' : 'actipulse-tracker-payment-status', callback);
    }
    if (action === 'save-work') {
      const payload = JSON.parse(String(e.parameter.payload || '{}'));
      const access = authorizeWriteRequest_(payload.integrationKey || e.parameter.integration_key);
      return saveWorkPlan_(SpreadsheetApp.openById(SPREADSHEET_ID), payload, access, callback);
    }
    if (action === 'save-demo') {
      const payload = JSON.parse(String(e.parameter.payload || '{}'));
      const access = authorizeWriteRequest_(payload.integrationKey || e.parameter.integration_key);
      return saveDemo_(SpreadsheetApp.openById(SPREADSHEET_ID), payload, access, callback);
    }
    if (action === 'save-opportunity') {
      const payload = JSON.parse(String(e.parameter.payload || '{}'));
      const access = authorizeWriteRequest_(payload.integrationKey || payload.secret || e.parameter.integration_key || e.parameter.secret);
      const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
      return saveOpportunity_(ss, payload, access, callback);
    }
    if (action === 'record-status') {
      const recordType = String(e.parameter.record_type || 'opportunity');
      const recordId = String(e.parameter.id || '').trim();
      if (!recordId) throw new Error('Falta el identificador del registro.');
      const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
      if (['quote', 'opportunity', 'demo', 'work'].indexOf(recordType) < 0) throw new Error('Tipo de registro no válido.');
      const sheetName = recordType === 'work' ? WORK_PLAN_SHEET : recordType === 'quote' ? QUOTES_SHEET : recordType === 'demo' ? DEMOS_SHEET : OPPORTUNITIES_SHEET;
      const sheet = ss.getSheetByName(sheetName);
      const row = sheet ? findQuoteRow_(sheet, recordId) : 0;
      return integrationResponse_({
        ok: true,
        request: requestId,
        id: recordId,
        recordType: recordType,
        found: Boolean(row),
        savedRequest: row ? String(sheet.getRange(row, recordType === 'work' ? 33 : recordType === 'quote' ? 59 : recordType === 'demo' ? 24 : 35).getValue() || '') : '',
        clientifyNote: row ? readClientifyNoteStatus_(ss, recordType, recordId, requestId) : null,
        folio: row ? clean_(sheet.getRange(row, 3).getValue()) : '',
        savedAt: row ? String(sheet.getRange(row, recordType === 'work' ? 31 : recordType === 'quote' ? 55 : recordType === 'demo' ? 21 : 19).getValue() || '') : ''
      }, 'actipulse-record-status', callback);
    }
    if (action === 'health') {
      const access = authorizeRequest_(e.parameter.integration_key || e.parameter.secret);
      return integrationResponse_({ ok: true, request: requestId, currentUser: access.email || '', accessMode: access.mode, timestamp: new Date().toISOString() }, 'actipulse-health', callback);
    }
    return jsonResponse_({ ok: true, service: 'Cotizaciones Actipulse', apiVersion: API_VERSION, timestamp: new Date().toISOString() });
  } catch (error) {
    const source = action === 'record-status' ? 'actipulse-record-status' : action === 'commercial-home' || action === 'commercial-save-status' ? 'actipulse-'+action : action === 'tracker-payments' ? 'actipulse-tracker-payments' : action === 'tracker-payment-status' ? 'actipulse-tracker-payment-status' : action === 'health' ? 'actipulse-health' : action === 'work-plan' ? 'actipulse-work-plan' : action === 'save-work' ? 'actipulse-work' : action === 'clientify-contact'
      ? 'actipulse-clientify-contact'
      : action === 'save-demo'
        ? 'actipulse-demos'
        : action === 'save-opportunity'
        ? 'actipulse-negociaciones'
        : 'actipulse-catalog';
    let failedId = '';
    if (['save-opportunity', 'save-demo', 'save-work'].indexOf(action) >= 0) {
      try { failedId = String(JSON.parse(String(e.parameter.payload || '{}')).id || ''); } catch (_) {}
    }
    return integrationResponse_({ ok: false, request: requestId, id: failedId, code: error.trackerCode || (action === 'health' ? 'INTEGRATION_ACCESS_REQUIRED' : error.clientifyCode || ''), error: String(error.message || error) }, source, callback);
  }
}

function readCatalogBundle_(ss, forceRefresh) {
  const cache = CacheService.getScriptCache();
  if (!forceRefresh) {
    try {
      const cached = cache.get(CATALOG_CACHE_KEY);
      if (cached) return JSON.parse(cached);
    } catch (error) {
      console.warn('No se pudo leer la caché del catálogo: ' + String(error));
    }
  }
  const bundle = {
    catalog: readCatalog_(ss),
    advisors: readAdvisors_(ss),
    cachedAt: new Date().toISOString()
  };
  try {
    cache.put(CATALOG_CACHE_KEY, JSON.stringify(bundle), CATALOG_CACHE_SECONDS);
  } catch (error) {
    console.warn('No se pudo guardar la caché del catálogo: ' + String(error));
  }
  return bundle;
}

function invalidateCatalogCache_() {
  try { CacheService.getScriptCache().remove(CATALOG_CACHE_KEY); }
  catch (error) { console.warn('No se pudo limpiar la caché del catálogo: ' + String(error)); }
}

function configureIntegrationAccess() {
  const ui = SpreadsheetApp.getUi();
  const usersPrompt = ui.prompt(
    'Acceso al cotizador',
    'Escribe los correos autorizados separados por coma. También puedes usar un dominio, por ejemplo example.invalid. Déjalo vacío si usarás únicamente una clave de integración.',
    ui.ButtonSet.OK_CANCEL
  );
  if (usersPrompt.getSelectedButton() !== ui.Button.OK) return;
  const input = String(usersPrompt.getResponseText() || '').trim().toLowerCase();
  const entries = input.split(',').map(value => value.trim()).filter(Boolean);
  const users = entries.filter(value => value.indexOf('@') >= 0);
  const domains = entries.filter(value => value.indexOf('@') < 0).map(value => value.replace(/^@/, ''));
  const properties = PropertiesService.getScriptProperties();
  properties.setProperty('AUTHORIZED_USERS', users.join(','));
  properties.setProperty('AUTHORIZED_DOMAINS', domains.join(','));
  if (!properties.getProperty('INTEGRATION_SECRET')) properties.setProperty('INTEGRATION_SECRET', Utilities.getUuid() + Utilities.getUuid());
  ui.alert('Acceso configurado. La clave de integración quedó guardada de forma privada en las propiedades del script. Vuelve a publicar la aplicación web.');
}

function rotateIntegrationSecret() {
  const secret = Utilities.getUuid() + Utilities.getUuid();
  PropertiesService.getScriptProperties().setProperty('INTEGRATION_SECRET', secret);
  SpreadsheetApp.getUi().alert('Nueva clave de integración:\n\n' + secret + '\n\nCompártela solo con usuarios autorizados y vuelve a publicar la aplicación web.');
  return secret;
}

function authorizeRequest_(providedSecret) {
  const properties = PropertiesService.getScriptProperties();
  const email = String(Session.getActiveUser().getEmail() || '').trim().toLowerCase();
  const users = String(properties.getProperty('AUTHORIZED_USERS') || '').split(',').map(value => value.trim().toLowerCase()).filter(Boolean);
  const domains = String(properties.getProperty('AUTHORIZED_DOMAINS') || '').split(',').map(value => value.trim().toLowerCase().replace(/^@/, '')).filter(Boolean);
  const userAllowed = email && (users.indexOf(email) >= 0 || domains.some(domain => email.endsWith('@' + domain)));
  if (userAllowed) return { email: email, mode: 'google-user' };
  const expected = String(properties.getProperty('INTEGRATION_SECRET') || '').trim();
  if (expected && String(providedSecret || '').trim() === expected) return { email: email, mode: 'integration-key' };
  if (!users.length && !domains.length && email) return { email: email, mode: 'google-user' };
  throw new Error(expected ? 'Acceso no autorizado. Inicia sesión con una cuenta permitida o configura la clave de integración.' : 'Falta configurar el acceso. Ejecuta configureIntegrationAccess() en Apps Script.');
}

function authorizeWriteRequest_(providedSecret) {
  const secret = String(providedSecret || '').trim();
  try {
    return authorizeRequest_(secret);
  } catch (_) {
    // Clientify runs cross-origin, so Google may not expose the active account.
    // Public mode is write-only: payloads are validated and no records are
    // returned to the browser.
    return { email: '', mode: 'clientify-public-write' };
  }
}

function configureClientifyApiKey() {
  const ui = SpreadsheetApp.getUi();
  const response = ui.prompt('Conectar Clientify', 'Pega la API Key de Clientify. Se guardará como una propiedad privada del Apps Script y no dentro del cotizador.', ui.ButtonSet.OK_CANCEL);
  if (response.getSelectedButton() !== ui.Button.OK) return;
  const token = String(response.getResponseText() || '').trim().replace(/^Token\s+/i, '');
  if (!token) throw new Error('No se recibió una API Key.');
  PropertiesService.getScriptProperties().setProperty('CLIENTIFY_API_KEY', token);
  ui.alert('Clientify quedó conectado. Publica una nueva versión de la aplicación web para activar la importación.');
}

function testClientifyConnection() {
  const ui = SpreadsheetApp.getUi();
  const response = ui.prompt(
    'Probar conexión con Clientify',
    'Pega el enlace de una ficha de contacto de Clientify. La prueba solo consultará los datos disponibles.',
    ui.ButtonSet.OK_CANCEL
  );
  if (response.getSelectedButton() !== ui.Button.OK) return;
  try {
    const contact = fetchClientifyContact_(response.getResponseText());
    ui.alert(
      'Conexión correcta',
      [
        'ID: ' + (contact.id || 'No disponible'),
        'Institución: ' + (contact.company || 'No disponible'),
        'Contacto: ' + (contact.name || 'No disponible'),
        'Correo: ' + (contact.email || 'No disponible'),
        'Teléfono: ' + (contact.phone || 'No disponible'),
        'Dirección: ' + (contact.address || 'No disponible')
      ].join('\n'),
      ui.ButtonSet.OK
    );
  } catch (error) {
    ui.alert('No fue posible consultar Clientify', String(error.message || error), ui.ButtonSet.OK);
  }
}

function extractClientifyContactId_(value) {
  let text = String(value || '').trim().replace(/[\u200B-\u200D\uFEFF]/g, '');
  if (/^\d{1,20}$/.test(text)) return text; // Administrator/API callers may supply an ID.
  if (text.length > 2000) clientifyFail_('El enlace de Clientify es demasiado largo.', 'CLIENTIFY_LINK_INVALID');
  try { text = decodeURIComponent(text); } catch (_) { clientifyFail_('Revisa el formato del enlace de Clientify.', 'CLIENTIFY_LINK_INVALID'); }
  const host = text.match(/^https?:\/\/(?:[a-z0-9-]+\.)*clientify\.com(?=\/|$)([^\s]*)$/i);
  if (!host) clientifyFail_('El enlace no pertenece a Clientify.', 'CLIENTIFY_LINK_INVALID');
  const route = host[1].replace(/^\/#\/?/, '/');
  const path = route.match(/^\/(?:contacts?|contactos?)\/(?:details?\/)?(\d{1,20})\/?(?:[?#].*)?$/i);
  if (path) return path[1];
  const query = /^\/(?:contacts?|contactos?)\/?\?/i.test(route) && route.match(/[?&](?:contact_id|contactId|id)=(\d{1,20})(?=&|#|$)/i);
  if (query) return query[1];
  clientifyFail_('Pega el enlace de la ficha del contacto, no el de una negociación o empresa.', 'CLIENTIFY_LINK_INVALID');
}

function clientifyFail_(message, code) {
  const error = new Error(message); error.clientifyCode = code; throw error;
}

function clientifyGet_(path, token, optional) {
  const response = UrlFetchApp.fetch('https://api-plus.clientify.com/v2' + path, {
    method: 'get',
    headers: { Authorization: 'Token ' + token, Accept: 'application/json' },
    muteHttpExceptions: true,
    followRedirects: false
  });
  const status = response.getResponseCode();
  let data, parsed = true;
  try { data = JSON.parse(response.getContentText() || '{}'); }
  catch (_) { parsed = false; data = {}; }
  if (status === 401) clientifyFail_('La clave de API de Clientify no es válida o venció. Administración debe actualizarla en Apps Script.', 'CLIENTIFY_API_KEY_INVALID');
  if (status === 403 && /1010/.test(String(data.title || '') + String(data.type || ''))) clientifyFail_('Clientify bloqueó esta conexión antes de validar la clave. Administración debe comprobar el acceso desde Apps Script.', 'CLIENTIFY_NETWORK_BLOCKED');
  if (status === 403) { if (optional) return []; clientifyFail_('La cuenta conectada no tiene permiso para consultar este contacto en Clientify.', 'CLIENTIFY_CONTACT_FORBIDDEN'); }
  if (status === 404 && optional) return [];
  if (status === 404) clientifyFail_('No se encontró el contacto en Clientify. Revisa el enlace.', 'CLIENTIFY_CONTACT_NOT_FOUND');
  if (status < 200 || status >= 300) {
    if (optional) return [];
    clientifyFail_(status === 429 ? 'Clientify alcanzó su límite de consultas. Espera un momento antes de reintentar.' : 'Clientify no respondió correctamente (' + status + '). Intenta otra vez.', status === 429 ? 'CLIENTIFY_RATE_LIMIT' : 'CLIENTIFY_UNAVAILABLE');
  }
  if (!parsed) { if (optional) return []; clientifyFail_('Clientify devolvió una respuesta que no se puede leer. Intenta otra vez o solicita revisar la conexión.', 'CLIENTIFY_RESPONSE_INVALID'); }
  return data;
}

function clientifyList_(data) {
  if (Array.isArray(data)) return data;
  if (data && Array.isArray(data.results)) return data.results;
  if (data && Array.isArray(data.data)) return data.data;
  return [];
}

function fetchClientifyContact_(clientifyUrl) {
  const token = String(PropertiesService.getScriptProperties().getProperty('CLIENTIFY_API_KEY') || '').trim().replace(/^Token\s+/i, '');
  if (!token) clientifyFail_('Administración debe conectar la clave de API de Clientify en Apps Script. Puedes completar los datos manualmente.', 'CLIENTIFY_API_KEY_MISSING');
  const contactId = extractClientifyContactId_(clientifyUrl);
  const id = encodeURIComponent(contactId);
  // V2 exposes emails, phones and addresses as separate resources. Keep fields
  // on the detail request to the documented contact properties.
  const fields = 'id,first_name,last_name,company_name';
  const response = clientifyGet_('/contacts/' + id + '/?fields=' + encodeURIComponent(fields), token, false);
  const data = response && (response.data || response.contact || response);
  if (!data || typeof data !== 'object' || Array.isArray(data) || !Object.keys(data).length) clientifyFail_('Clientify no devolvió una ficha de contacto válida.', 'CLIENTIFY_RESPONSE_INVALID');
  if (data.id != null && String(data.id) !== contactId) clientifyFail_('La respuesta no corresponde al contacto solicitado. No se importaron datos.', 'CLIENTIFY_RESPONSE_INVALID');
  const emailRows = clientifyList_(clientifyGet_('/contacts/' + id + '/emails/', token, true));
  const phoneRows = clientifyList_(clientifyGet_('/contacts/' + id + '/phones/', token, true));
  const addressRows = clientifyList_(clientifyGet_('/contacts/' + id + '/addresses/', token, true));
  const text = value => typeof value === 'string' || typeof value === 'number' ? String(value).trim() : '';
  const fullName = text(data.full_name) || text(data.name) || [text(data.first_name), text(data.last_name)].filter(Boolean).join(' ');
  const companyValue = data.company_name || data.company || '';
  const company = text(typeof companyValue === 'object' ? companyValue.name || companyValue.company_name || '' : companyValue);
  const emails = (Array.isArray(data.emails) ? data.emails : []).concat(emailRows);
  const phones = (Array.isArray(data.phones) ? data.phones : []).concat(phoneRows);
  const addresses = (Array.isArray(data.addresses) ? data.addresses : []).concat(addressRows);
  const emailItem = emails.find(item => item && Number(item.type) === 4 && (item.email || item.value || item.address)) || emails.find(item => item && (item.email || item.value || item.address)) || {};
  const phoneItem = phones.find(item => item && Number(item.type) === 1 && (item.phone || item.value || item.number)) || phones.find(item => item && (item.phone || item.value || item.number)) || {};
  const addressItem = addresses.find(item => item && typeof item === 'object') || {};
  const email = text(data.email) || text(emailItem.email || emailItem.value || emailItem.address);
  const phone = text(data.phone) || text(phoneItem.phone || phoneItem.value || phoneItem.number);
  const address = [
    addressItem.street || addressItem.address || addressItem.line1,
    addressItem.city,
    addressItem.state || addressItem.province,
    addressItem.postal_code || addressItem.zip_code,
    addressItem.country
  ].filter(Boolean).map(String).join(', ');
  if (!fullName && !company && !email && !phone) clientifyFail_('El contacto no tiene datos disponibles para importar. Completa los campos manualmente.', 'CLIENTIFY_CONTACT_EMPTY');
  return {
    id: contactId,
    name: fullName || company,
    company: company,
    email: email,
    phone: phone,
    address: address
  };
}

// Only explicit registrations create notes. A saved draft is never a CRM activity.
function buildClientifyNote_(payload, type, context) {
  if (String(payload.syncMode || '').toLowerCase() === 'autosave' ||
      (type === 'work' && payload.mode !== 'completed') ||
      (type === 'quote' && (!payload.status || payload.status === 'Borrador'))) return null;
  const link = String((payload.clientify || {}).url || '').trim();
  if (!link) return null;
  if (!/^https:\/\/(?:[a-z0-9-]+\.)*clientify\.com\//i.test(link)) throw new Error('Enlace de contacto no válido.');
  const contactId = extractClientifyContactId_(link);
  const suppliedId = String((payload.clientify || {}).contactId || '').trim();
  if (suppliedId && suppliedId !== contactId) throw new Error('El enlace cambió después de importar el contacto. Vuelve a importarlo.');
  const seller = payload.seller || {};
  const lead = payload.lead || payload.customer || {};
  const commercial = payload.commercial || {};
  const totals = payload.totals || {};
  const currency = String(totals.currency || payload.currency || 'MXN');
  const money = value => number_(value).toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ' + currency;
  const lines = [];
  const add = (label, value) => { if (value !== undefined && value !== null && String(value).trim()) lines.push(label + ': ' + String(value).trim()); };
  const title = (type === 'work' ? 'Gestión comercial · ' + payload.activityType : type === 'demo' ? 'Demo programada' : type === 'opportunity' ? 'Negociación' : 'Cotización') + ' · ' + String(payload.folio || payload.id);
  add('Folio', payload.folio);
  add('Contacto', lead.contact || lead.name);
  add('Asesor', seller.name);
  if (type === 'work') {
    add('Fecha de gestión', payload.activityDate);
    add('Resultado', payload.result);
    add('Etapa de compra', payload.stage);
    add('Estado del seguimiento', payload.followStatus);
    add('Motivo', payload.reason);
    add('Detalle del motivo', payload.reasonDetail);
    if (payload.noContact) add('Preferencia del contacto', 'No desea recibir seguimiento');
    else if (['Ganado', 'Perdido', 'Descalificado'].indexOf(payload.followStatus) < 0) {
      add('Próxima acción', payload.nextAction);
      add('Próximo contacto por', payload.nextType);
      add('Fecha de seguimiento', payload.dueDate);
      add('Hora CDMX', payload.dueTime);
    }
    if (payload.stage === 'Promesa de compra' && payload.promiseDate && number_(payload.promiseAmount) > 0) {
      add('Fecha de promesa', payload.promiseDate);
      add('Monto esperado', money(payload.promiseAmount));
    }
    add('Comentarios', payload.comments);
  } else if (type === 'demo') {
    add('Modalidad', normalizeDemoModality_(payload.modality));
    add('Fecha', payload.date);
    add('Hora de inicio', payload.startTime + ' · Ciudad de México');
    add('Hora de fin', payload.endTime);
    add('Canal de agenda', payload.bookingChannel);
    add('Lugar o enlace', payload.location);
  } else {
    add('Estado', payload.status);
    add('Producto', payload.packageName || [payload.productCategory, payload.productDetail].filter(Boolean).join(' · '));
    add('Monto total', money(type === 'quote' ? totals.total : payload.amount));
    add('Método de pago', commercial.paymentMethod || payload.paymentMethod);
    if (type === 'quote') {
      if (number_(commercial.downPayment) > 0) add('Enganche', money(commercial.downPayment));
      if (number_(commercial.termMonths) > 0) add('Plazo', commercial.termMonths + ' meses');
      if (number_(commercial.monthlyAmount) > 0) add('Mensualidad / aportación', money(commercial.monthlyAmount));
      add('Vigente hasta', commercial.expiryDate);
      add('Entrega', commercial.delivery);
      add('Promociones', (payload.promotions || []).map(p => p.name).filter(Boolean).join(' · '));
      add('Próximo seguimiento', payload.nextFollowUp);
      add('Nota de seguimiento', payload.followUpNotes);
    } else {
      add('Cierre estimado', payload.expectedCloseDate);
      const plan = context?.plan || newCollectionPlan_(payload);
      if(plan?.targetAmount!==undefined)add('Monto final a depositar',money(plan.targetAmount));
      if(plan?.financedBalance)add('Saldo financiado pendiente',money(plan.financedBalance.amount)+' · Cobranza · fuera del Tracker de Ventas');
      if (plan) plan.payments.forEach(p => add(p.label + (p.key === 'liquidacion' ? ' prevista' : ' previsto'), money(p.amount) + ' · ' + p.expectedDate));
      else add('Pago estimado', payload.expectedPaymentDate);
      add('Próxima acción', payload.nextAction);
      add('Fecha de próxima acción', payload.nextActionDate);
    }
  }
  add('Observaciones', payload.notes || commercial.notes);
  add('Registro', type + '/' + payload.id);
  const escape = text => String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const comment = lines.map(escape).join('<br>');
  if (comment.length > 25000) throw new Error('El resumen supera el tamaño permitido.');
  const digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, JSON.stringify([type, payload.id, contactId, title, comment]));
  const key = digest.map(byte => ('0' + (byte & 255).toString(16)).slice(-2)).join('');
  return { key: key, contactId: contactId, url: link, title: title, comment: comment };
}

// A retry is restricted to the exact note acknowledged by the original save.
// It cannot edit a record, select another contact, reset an ambiguous attempt,
// bypass retry backoff or send a previously confirmed note again.
function retrySavedClientifyNote_(payload) {
  if (!ticketOriginAllowed_(String(payload.returnOrigin || ''))) throw new Error('Este sitio no está autorizado para comprobar la nota.');
  if (!/^[A-Za-z0-9_-]{8,100}$/.test(String(payload.request || '')) || !/^[a-f0-9]{64}$/.test(String(payload.reference || '')) || !String(payload.id || '') || String(payload.id).length > 100 || !String(payload.noteRequest || '') || String(payload.noteRequest).length > 100 || ['quote','opportunity','demo','work'].indexOf(payload.sourceRecordType) < 0) throw new Error('Falta la referencia del guardado confirmado.');
  const lock = LockService.getScriptLock(); let owned = false;
  try {
    lock.waitLock(10000); owned = true;
    const sheet = SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName(CLIENTIFY_NOTES_SHEET);
    const index = sheet ? findQuoteRow_(sheet, payload.reference) : 0;
    if (!index) throw new Error('La nota no está disponible. Conserva el folio y solicita su revisión.');
    const row = sheet.getRange(index, 1, 1, CLIENTIFY_NOTE_HEADERS.length).getValues()[0];
    if (row[1] !== payload.sourceRecordType || row[2] !== payload.id || row[14] !== payload.noteRequest) throw new Error('La referencia de la nota cambió. Revisa el último guardado del registro.');
    let result = clientifyNoteResult_(row);
    if (row[8] === 'Pendiente' && (!row[13] || new Date(row[13]).getTime() <= Date.now())) {
      let claimedAt;
      result = sendQueuedClientifyNote_(sheet,index,row,{
        beforeRequest: () => { claimedAt = new Date(row[11]).getTime(); lock.releaseLock(); owned = false; },
        afterResponse: () => {
          lock.waitLock(10000); owned = true;
          const current = sheet.getRange(index,1,1,CLIENTIFY_NOTE_HEADERS.length).getValues()[0];
          if (current[0] !== row[0] || current[8] !== 'Enviando' || new Date(current[11]).getTime() !== claimedAt) throw new Error('La nota cambió durante el envío. Requiere revisión antes de reenviar.');
          // Preserve the request acknowledged by a concurrent, equivalent save.
          row[14] = current[14];
        }
      });
    }
    return { ok:true, request:payload.request, id:payload.id, clientifyNote:result };
  } finally { if(owned)lock.releaseLock(); }
}

function clientifyNoteResult_(row) {
  const statuses = { Enviada: 'sent', Pendiente: 'pending', Enviando: 'review', Revisar: 'review', Bloqueada: 'blocked' };
  return { status: statuses[row[8]] || 'review', reference: String(row[0] || ''), retryAt: row[8] === 'Pendiente' && row[13] && Number.isFinite(new Date(row[13]).getTime()) ? new Date(row[13]).toISOString() : '' };
}

function readClientifyNoteStatus_(ss, type, id, request) {
  try {
    const sheet = ss.getSheetByName(CLIENTIFY_NOTES_SHEET);
    if (!sheet || sheet.getLastRow() < 2 || !request) return null;
    const rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, CLIENTIFY_NOTE_HEADERS.length).getValues();
    const row = rows.reverse().find(r => r[1] === type && r[2] === id && r[14] === request);
    return row ? clientifyNoteResult_(row) : null;
  } catch (_) { return null; }
}

// Call under the script lock, after SpreadsheetApp.flush(). Failures here never undo Sheets.
function syncClientifyNote_(ss, payload, type, context) {
  if (typeof invalidateCommercialReadCache_ === 'function') { try { invalidateCommercialReadCache_(); } catch (_) {} }
  try {
    const note = buildClientifyNote_(payload, type, context);
    if (!note) return { status: 'not_applicable' };
    const sheet = getOrCreateSheet_(ss, CLIENTIFY_NOTES_SHEET, CLIENTIFY_NOTE_HEADERS);
    let index = findQuoteRow_(sheet, note.key);
    let row;
    if (index) {
      row = sheet.getRange(index, 1, 1, CLIENTIFY_NOTE_HEADERS.length).getValues()[0];
      row[14] = clean_(payload.request);
      sheet.getRange(index, 1, 1, row.length).setValues([row]);
      // Never repeat a confirmed or ambiguous POST, including transport fallbacks.
      if (row[8] !== 'Pendiente' || (row[13] && new Date(row[13]).getTime() > Date.now())) return clientifyNoteResult_(row);
    } else {
      const now = new Date();
      row = [note.key, type, clean_(payload.id), clean_(payload.folio), note.contactId,
        clean_(note.url), clean_(note.title), clean_(note.comment), 'Pendiente', 0, now, now, '', '', clean_(payload.request)];
      sheet.appendRow(row);
      index = sheet.getLastRow();
    }
    SpreadsheetApp.flush();
    if (typeof commercialFastEnabled_ === 'function' && commercialFastEnabled_()) return Object.assign(clientifyNoteResult_(row), { queued: true });
    return sendQueuedClientifyNote_(sheet, index, row);
  } catch (_) {
    // This state does not promise a queued retry when the queue itself could not be written.
    return { status: 'review' };
  }
}

function sendQueuedClientifyNote_(sheet, index, row, transport) {
  const persist = () => {
    row[11] = new Date();
    sheet.getRange(index, 1, 1, CLIENTIFY_NOTE_HEADERS.length).setValues([row]);
    SpreadsheetApp.flush();
    return clientifyNoteResult_(row);
  };
  const token = String(PropertiesService.getScriptProperties().getProperty('CLIENTIFY_API_KEY') || '').trim().replace(/^Token\s+/i, '');
  if (!token) {
    row[8] = 'Pendiente'; row[12] = 'Configura CLIENTIFY_API_KEY en las propiedades del script.';
    row[13] = new Date(Date.now() + 5 * 60000);
    return persist();
  }
  if (number_(row[9]) >= 5) {
    row[8] = 'Bloqueada'; row[12] = 'Se agotaron los 5 intentos seguros. Revisa la conexión antes de reactivar.';
    return persist();
  }
  // Persist the attempt BEFORE the HTTP call. An interrupted call is not safe to resend.
  row[8] = 'Enviando'; row[9] = number_(row[9]) + 1; row[12] = ''; row[13] = '';
  persist();
  if (transport) transport.beforeRequest();
  try {
    const response = UrlFetchApp.fetch('https://api-plus.clientify.com/v2/contacts/' + encodeURIComponent(row[4]) + '/note/', {
      method: 'post', contentType: 'application/json',
      headers: { Authorization: 'Token ' + token, Accept: 'application/json' },
      payload: JSON.stringify({ name: row[6], comment: row[7] }),
      muteHttpExceptions: true, followRedirects: false
    });
    const status = response.getResponseCode();
    if (status >= 200 && status < 300) {
      row[8] = 'Enviada'; row[12] = 'Clientify confirmó la creación de la nota.';
    } else if ([401, 403, 429].indexOf(status) >= 0) {
      row[8] = 'Pendiente'; row[12] = 'Clientify rechazó el intento (HTTP ' + status + ').';
      const headers = response.getAllHeaders ? response.getAllHeaders() : {};
      const retry = headers['Retry-After'] || headers['retry-after'];
      const retryMs = /^\d+$/.test(String(retry || '')) ? Number(retry) * 1000 : Math.max(0, Date.parse(retry) - Date.now()) || 0;
      row[13] = new Date(Date.now() + Math.max(retryMs, Math.pow(2, row[9]) * 60000));
    } else if (status >= 400 && status < 500 && status !== 408) {
      row[8] = 'Bloqueada'; row[12] = 'Revisa el contacto y los permisos (HTTP ' + status + ').';
    } else {
      row[8] = 'Revisar'; row[12] = 'Resultado incierto (HTTP ' + status + '). Revisa el contacto antes de reenviar.';
    }
  } catch (_) {
    row[8] = 'Revisar'; row[12] = 'No se confirmó la respuesta. Revisa el contacto antes de reenviar para evitar duplicados.';
  }
  if (transport) transport.afterResponse();
  return persist();
}

function activarNotasClientify() {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  const sheet = getOrCreateSheet_(ss, CLIENTIFY_NOTES_SHEET, CLIENTIFY_NOTE_HEADERS);
  styleSheet_(sheet, CLIENTIFY_NOTE_HEADERS.length);
  sheet.getRange('K:L').setNumberFormat('dd/mm/yyyy hh:mm');
  sheet.getRange('N:N').setNumberFormat('dd/mm/yyyy hh:mm');
  sheet.setColumnWidth(7, 280); sheet.setColumnWidth(8, 420); sheet.setColumnWidth(13, 360);
  if (!ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === 'reintentarNotasClientify')) {
    ScriptApp.newTrigger('reintentarNotasClientify').timeBased().everyMinutes(5).create();
  }
  return 'Notas activadas. Los pendientes seguros se revisarán cada 5 minutos.';
}

function reintentarNotasClientify() {
  if (typeof commercialFastEnabled_ === 'function' && commercialFastEnabled_()) return processClientifyQueueFast_();
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(1000)) return;
  try {
    const sheet = SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName(CLIENTIFY_NOTES_SHEET);
    if (!sheet || sheet.getLastRow() < 2) return;
    const rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, CLIENTIFY_NOTE_HEADERS.length).getValues();
    let processed = 0;
    const deadline = Date.now() + 60000;
    for (let i = 0; i < rows.length && processed < 10 && Date.now() < deadline; i += 1) {
      const row = rows[i];
      if (row[8] === 'Enviando') {
        row[8] = 'Revisar'; row[12] = 'El envío se interrumpió. Revisa el contacto antes de reenviar.'; row[11] = new Date();
        sheet.getRange(i + 2, 1, 1, row.length).setValues([row]);
      } else if (row[8] === 'Pendiente' && (!row[13] || new Date(row[13]).getTime() <= Date.now())) {
        sendQueuedClientifyNote_(sheet, i + 2, row); processed += 1;
      }
    }
  } finally { lock.releaseLock(); }
}

function workToday_() {
  return Utilities.formatDate(new Date(), 'America/Mexico_City', 'yyyy-MM-dd');
}

function workDate_(value, label, optional) {
  const text = String(value || '');
  if (!text && optional) return '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) throw new Error('Revisa ' + label + '.');
  const date = Utilities.parseDate(text + ' 12:00', 'America/Mexico_City', 'yyyy-MM-dd HH:mm');
  if (Utilities.formatDate(date, 'America/Mexico_City', 'yyyy-MM-dd') !== text) throw new Error('Revisa ' + label + '.');
  return date;
}

function workDateText_(value) {
  return value instanceof Date ? Utilities.formatDate(value, 'America/Mexico_City', 'yyyy-MM-dd') : String(value || '').slice(0, 10);
}

function validateWorkPlan_(input) {
  const p = JSON.parse(JSON.stringify(input || {}));
  if (!/^[a-zA-Z0-9_-]{8,90}$/.test(String(p.id || '')) || !/^[a-zA-Z0-9_-]{8,100}$/.test(String(p.request || ''))) throw new Error('El registro necesita identificadores válidos.');
  if (!p.folio || String(p.folio).length > 100) throw new Error('Falta el folio del seguimiento.');
  if (['scheduled', 'completed'].indexOf(p.mode) < 0) throw new Error('Selecciona programar o registrar gestión.');
  const link = String((p.clientify || {}).url || '').trim();
  if (!/^https:\/\/(?:[a-z0-9-]+\.)*clientify\.com\/[^\s]+$/i.test(link)) throw new Error('Agrega el enlace válido del contacto de Clientify.');
  const id = extractClientifyContactId_(link);
  if (p.clientify.contactId && String(p.clientify.contactId) !== id) throw new Error('Vuelve a importar el contacto: el enlace y su ID no coinciden.');
  p.clientify = { url: link, contactId: id };
  if (!p.lead || !String(p.lead.name || '').trim()) throw new Error('Completa el nombre del contacto.');
  if (p.lead.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.lead.email)) throw new Error('Revisa el correo del contacto.');
  if (!p.seller || !String(p.seller.name || '').trim()) throw new Error('Selecciona al asesor responsable.');
  if (!Object.prototype.hasOwnProperty.call(WORK_RESULTS, p.activityType)) throw new Error('Selecciona llamada, WhatsApp o correo.');
  if (WORK_STAGES.indexOf(p.stage) < 0 || WORK_STATUSES.indexOf(p.followStatus) < 0) throw new Error('Selecciona la etapa de compra y el estado del seguimiento.');
  if (['', 'Alta', 'Media', 'Baja'].indexOf(p.priority || '') < 0) throw new Error('Prioridad no válida.');
  if (['', 'Llamada', 'WhatsApp', 'Correo'].indexOf(p.preferredChannel || '') < 0) throw new Error('Canal preferido no válido.');
  p.noContact = p.noContact === true;
  p.comments = String(p.comments || '').trim();
  p.reason = String(p.reason || '').trim();
  p.reasonDetail = String(p.reasonDetail || '').trim();
  const closed = ['Ganado', 'Perdido', 'Descalificado'].indexOf(p.followStatus) >= 0;
  if ((p.stage === 'Ya compró') !== (p.followStatus === 'Ganado')) throw new Error('Ya compró corresponde al estado Ganado.');
  if (WORK_REASONS[p.followStatus]) {
    if (WORK_REASONS[p.followStatus].indexOf(p.reason) < 0) throw new Error('Selecciona el motivo de pérdida o descalificación.');
    if (p.reason === 'Otro' && !p.reasonDetail) throw new Error('Explica el motivo seleccionado.');
  } else { p.reason = ''; p.reasonDetail = ''; }
  if (p.mode === 'scheduled' && (closed || p.noContact)) throw new Error('Un contacto cerrado o que no desea seguimiento no puede tener una tarea nueva.');
  if (p.mode === 'completed') {
    if (WORK_RESULTS[p.activityType].indexOf(p.result) < 0) throw new Error('Selecciona un resultado válido para esta gestión.');
    workDate_(p.activityDate, 'la fecha de gestión');
    if (p.activityDate > workToday_()) throw new Error('Una gestión realizada no puede tener fecha futura.');
  } else { p.result = ''; p.activityDate = ''; p.nextType = p.activityType; }
  if (!closed && !p.noContact) {
    if (!String(p.nextAction || '').trim()) throw new Error('Define la próxima acción.');
    if (!Object.prototype.hasOwnProperty.call(WORK_RESULTS, p.nextType)) throw new Error('Selecciona el canal del próximo contacto.');
    workDate_(p.dueDate, 'la fecha del próximo seguimiento');
    if (p.dueDate < (p.activityDate || workToday_())) throw new Error('El próximo seguimiento no puede quedar antes de la gestión o de hoy.');
    if (p.followStatus === 'A futuro' && p.dueDate <= workToday_()) throw new Error('A futuro necesita una fecha de reactivación posterior a hoy.');
    if (p.followStatus === 'A futuro' && !p.comments) throw new Error('Indica en comentarios por qué se retomará a futuro.');
    if (p.dueTime && !/^([01]\d|2[0-3]):[0-5]\d$/.test(p.dueTime)) throw new Error('Revisa la hora del seguimiento.');
  } else { p.nextAction = ''; p.nextType = p.activityType; p.dueDate = ''; p.dueTime = ''; }
  if (p.stage === 'Promesa de compra' && !closed && !p.noContact) {
    workDate_(p.promiseDate, 'la fecha de promesa');
    if (p.promiseDate < (p.activityDate || workToday_())) throw new Error('La promesa debe tener una fecha vigente.');
    if (!Number.isFinite(Number(p.promiseAmount)) || Number(p.promiseAmount) <= 0) throw new Error('Captura un monto esperado mayor a cero.');
    if (['MXN', 'USD'].indexOf(p.currency) < 0) throw new Error('Selecciona la moneda de la promesa.');
  } else { p.promiseDate = ''; p.promiseAmount = 0; p.currency = ''; }
  if (!Number.isInteger(Number(p.revision || 0)) || Number(p.revision || 0) < 0) throw new Error('La versión del seguimiento no es válida.');
  const values = [p.lead.name, p.lead.email, p.lead.phone, p.seller.name, p.seller.email, p.comments, p.reasonDetail, p.nextAction, p.rescheduleReason, p.preferredTime];
  if (values.some(v => String(v || '').length > 2000)) throw new Error('Uno de los campos supera los 2000 caracteres.');
  return p;
}

function setupWorkPlan_(ss) {
  const sheet = getOrCreateSheet_(ss, WORK_PLAN_SHEET, WORK_PLAN_HEADERS);
  sheet.setFrozenRows(1);
  sheet.getRange(1, 1, 1, WORK_PLAN_HEADERS.length).setBackground('#173e57').setFontColor('#ffffff').setFontWeight('bold').setWrap(true);
  ['B:B', 'AE:AE'].forEach(range => sheet.getRange(range).setNumberFormat('dd/mm/yyyy hh:mm'));
  ['N:N', 'U:U', 'AA:AA', 'AJ:AJ'].forEach(range => sheet.getRange(range).setNumberFormat('dd/mm/yyyy'));
  sheet.getRange('G:G').setNumberFormat('@');
  sheet.getRange('AB:AB').setNumberFormat('#,##0.00');
  sheet.setColumnWidth(5, 220); sheet.setColumnWidth(8, 300); sheet.setColumnWidth(19, 360); sheet.setColumnWidth(20, 260);
  return sheet;
}

function workRow_(p, now, created, version, parentId, fingerprint, oldDate, oldTime) {
  return [clean_(p.id), created, clean_(p.folio), p.mode === 'completed' ? 'Realizada' : 'Pendiente',
    clean_(p.lead.name), clean_(p.lead.email), clean_(p.lead.phone), clean_(p.clientify.url), clean_(p.clientify.contactId),
    clean_(p.seller.name), clean_(p.seller.email), clean_(p.activityType), clean_(p.result), workDate_(p.activityDate, 'la gestión', true),
    clean_(p.stage), clean_(p.followStatus), clean_(p.reason), clean_(p.reasonDetail), clean_(p.comments), clean_(p.nextAction),
    workDate_(p.dueDate, 'el seguimiento', true), clean_(p.dueTime), clean_(p.priority), clean_(p.preferredChannel), clean_(p.preferredTime),
    Boolean(p.noContact), workDate_(p.promiseDate, 'la promesa', true), number_(p.promiseAmount), clean_(p.currency), clean_(p.rescheduleReason),
    now, version, '', clean_(parentId), fingerprint, oldDate || '', oldTime || ''];
}

function saveWorkPlan_(ss, input, access, callback, alreadyLocked) {
  const p = validateWorkPlan_(input);
  const lock = alreadyLocked ? null : LockService.getScriptLock();
  if (lock) lock.waitLock(20000);
  try {
    const sheet = ss.getSheetByName(WORK_PLAN_SHEET) || setupWorkPlan_(ss);
    ensureHeaders_(sheet, WORK_PLAN_HEADERS);
    const contactRows = sheet.getLastRow() > 1 ? sheet.getRange(2, 1, Math.min(sheet.getLastRow() - 1, 5000), WORK_PLAN_HEADERS.length).getValues() : [];
    if (!p.noContact && contactRows.some(r => String(r[8]) === p.clientify.contactId && r[25] === true)) {
      throw new Error('El contacto indicó que no desea seguimiento. Administración debe revisar su autorización antes de programar otro contacto.');
    }
    const index = findQuoteRow_(sheet, p.id);
    const old = index ? sheet.getRange(index, 1, 1, WORK_PLAN_HEADERS.length).getValues()[0] : null;
    const fingerprint = fingerprintPayload_(p);
    const replay = old && (String(old[32]) === p.request || String(old[34]) === fingerprint);
    if (old && String(old[32]) === p.request && String(old[34]) !== fingerprint) throw new Error('La solicitud cambió: vuelve a abrir el seguimiento antes de guardar.');
    if (old && !replay && old[3] === 'Realizada') throw new Error('Esta gestión ya se registró. Actualiza la agenda para continuar.');
    if (old && !replay && Number(p.revision || 0) !== number_(old[31])) throw new Error('Otro asesor actualizó este seguimiento. Recarga la agenda antes de guardar.');
    const rescheduled = old && p.mode === 'scheduled' && (workDateText_(old[20]) !== p.dueDate || String(old[21] || '') !== String(p.dueTime || ''));
    if (rescheduled && !replay && !String(p.rescheduleReason || '').trim()) throw new Error('Indica el motivo de reprogramación.');
    const now = new Date();
    const version = old ? number_(old[31]) + (replay ? 0 : 1) : 1;
    const row = workRow_(p, now, old ? old[1] : now, version, old ? old[33] : '', fingerprint,
      rescheduled && !replay ? old[20] : old && old[35], rescheduled && !replay ? old[21] : old && old[36]);
    if (old && replay) { row[1] = old[1]; row[35] = old[35]; row[36] = old[36]; }
    if (index) sheet.getRange(index, 1, 1, WORK_PLAN_HEADERS.length).setValues([row]);
    else sheet.appendRow(row);
    const savedRow = index || sheet.getLastRow();
    if (p.noContact) {
      contactRows.forEach((previous, offset) => {
        if (previous[0] !== p.id && String(previous[8]) === p.clientify.contactId && previous[3] === 'Pendiente') {
          previous[3] = 'Detenida'; previous[25] = true; previous[30] = now; previous[31] = number_(previous[31]) + 1;
          previous[18] = clean_([previous[18], 'Seguimiento detenido: el contacto no desea recibir nuevos contactos.'].filter(Boolean).join('\n'));
          sheet.getRange(offset + 2, 1, 1, previous.length).setValues([previous]);
        }
      });
    }
    let nextTaskId = '';
    if (p.mode === 'completed' && p.dueDate) {
      nextTaskId = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, p.id + '-next').map(byte => ('0' + (byte & 255).toString(16)).slice(-2)).join('');
      if (!findQuoteRow_(sheet, nextTaskId)) {
        const next = Object.assign({}, p, { id: nextTaskId, folio: 'PT-' + nextTaskId.slice(-12).toUpperCase(), mode: 'scheduled',
          activityType: p.nextType, result: '', activityDate: '', request: p.request + '-next', revision: 0, rescheduleReason: '' });
        sheet.appendRow(workRow_(next, now, now, 1, p.id, fingerprintPayload_(next), '', ''));
      }
    }
    SpreadsheetApp.flush();
    const clientifyNote = syncClientifyNote_(ss, p, 'work');
    sheet.getRange(savedRow, 33).setValue(clean_(p.request));
    SpreadsheetApp.flush();
    return integrationResponse_({ ok: true, recordType: 'work', id: p.id, request: p.request, folio: p.folio,
      mode: p.mode, revision: version, nextTaskId: nextTaskId, savedAt: now.toISOString(), clientifyNote: clientifyNote }, 'actipulse-work', callback);
  } finally { if (lock) lock.releaseLock(); }
}

function workCard_(row) {
  return { id: String(row[0]), folio: String(row[2]), mode: row[3] === 'Realizada' ? 'completed' : 'scheduled',
    lead: { name: String(row[4] || ''), email: String(row[5] || ''), phone: String(row[6] || '') },
    clientify: { url: String(row[7] || ''), contactId: String(row[8] || '') },
    seller: { name: String(row[9] || ''), email: String(row[10] || '') }, activityType: String(row[11] || ''), result: String(row[12] || ''),
    activityDate: workDateText_(row[13]), stage: String(row[14] || ''), followStatus: String(row[15] || ''), reason: String(row[16] || ''),
    reasonDetail: String(row[17] || ''), comments: String(row[18] || ''), nextAction: String(row[19] || ''), dueDate: workDateText_(row[20]),
    dueTime: String(row[21] || ''), priority: String(row[22] || ''), preferredChannel: String(row[23] || ''), preferredTime: String(row[24] || ''),
    noContact: row[25] === true, promiseDate: workDateText_(row[26]), promiseAmount: number_(row[27]), currency: String(row[28] || ''),
    revision: number_(row[31]), parentId: String(row[33] || ''), previousDate: workDateText_(row[35]) };
}

function readWorkPlan_(ss, params) {
  const today = workToday_();
  if (params.id && (typeof params.id !== 'string' || params.id.length > 100)) throw new Error('Revisa la referencia del seguimiento.');
  const view = ['today', 'overdue', 'upcoming', 'completed'].indexOf(params.view) >= 0 ? params.view : 'today';
  const sheet = ss.getSheetByName(WORK_PLAN_SHEET);
  const totalRows = sheet ? Math.max(0, sheet.getLastRow() - 1) : 0;
  const limitRows = Math.min(totalRows, 5000);
  let cards = limitRows ? sheet.getRange(2, 1, limitRows, WORK_PLAN_HEADERS.length).getValues().filter(r => r[0] && ['Pendiente', 'Realizada'].indexOf(r[3]) >= 0).map(workCard_) : [];
  if (params.advisor) cards = cards.filter(c => c.seller.name === String(params.advisor));
  if (params.priority) cards = cards.filter(c => c.priority === String(params.priority));
  const bucket = card => card.mode === 'completed' ? 'completed' : card.dueDate < today ? 'overdue' : card.dueDate === today ? 'today' : 'upcoming';
  const counts = { today: 0, overdue: 0, upcoming: 0, completed: 0 };
  cards.forEach(c => { counts[bucket(c)] += 1; });
  const selected = cards.filter(c => params.id ? c.id === params.id : bucket(c) === view).sort((a, b) => {
    const dateOrder = (view === 'completed' ? b.activityDate.localeCompare(a.activityDate) : a.dueDate.localeCompare(b.dueDate));
    return dateOrder || a.dueTime.localeCompare(b.dueTime) || a.id.localeCompare(b.id);
  });
  const offset = Math.max(0, Math.floor(number_(params.offset)));
  const limit = Math.max(1, Math.min(50, Math.floor(number_(params.limit)) || 12));
  const safeOffset = selected.length && offset >= selected.length ? Math.floor((selected.length - 1) / limit) * limit : offset;
  return { cards: selected.slice(safeOffset, safeOffset + limit), counts: counts, total: selected.length,
    offset: safeOffset, hasMore: safeOffset + limit < selected.length, truncated: totalRows > 5000, today: today, view: view };
}

function activarPlanDeTrabajo() {
  const sheet = setupWorkPlan_(SpreadsheetApp.openById(SPREADSHEET_ID));
  return sheet.getName() + ' está listo. Publica la nueva versión del Apps Script y el HTML.';
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  let payload = {}, ownsWriteLock = false;
  try {
    payload = parsePayload_(e);
    const readOnlyTicket = payload.recordType === 'ticket' && ['receipt', 'report-config', 'report-contact', 'import-contact', 'list', 'related', 'detail', 'monthly', 'monthly-export', 'evidence'].indexOf(payload.op) >= 0;
    const readOnlyDashboard = payload.recordType === 'commercial-dashboard';
    const readOnlyBusiness = payload.recordType === 'opportunity-manage' && ['find','detail','status'].includes(payload.op);
    if (payload.recordType === 'clientify-note-retry') return postMessageResponse_(retrySavedClientifyNote_(payload), 'actipulse-clientify-note-retry');
    if (!readOnlyTicket && !readOnlyDashboard && !readOnlyBusiness) { lock.waitLock(20000); ownsWriteLock = true; }
    if (payload.recordType === 'opportunity-manage') {
      let privateAccess;
      try { privateAccess=authorizeRequest_(payload.integrationKey||payload.secret); }
      catch (_){const error=new Error('Conecta el acceso del equipo para consultar o editar negocios registrados. Crear un negocio sigue disponible sin conexión privada.');error.trackerCode='OPPORTUNITY_ACCESS_REQUIRED';throw error;}
      return postMessageResponse_(Object.assign({ok:true,request:payload.request},opportunityManagementApi_(SpreadsheetApp.openById(SPREADSHEET_ID),payload,privateAccess)),'actipulse-opportunity-manage');
    }
    if (readOnlyDashboard) return commercialDashboardResponse_(commercialDashboardApi_(payload), payload);
    // Ticket identities and roles are verified independently of public commercial writes.
    if (payload.recordType === 'ticket') return ticketResponse_(ticketApi_(SpreadsheetApp.openById(SPREADSHEET_ID), payload), payload);
    if (payload.recordType === 'payment-reschedule' || payload.recordType === 'payment-receipt') {
      let privateAccess;
      try { privateAccess = authorizeRequest_(payload.integrationKey || payload.secret); }
      catch (_) { const error = new Error('Conecta el acceso del equipo antes de reprogramar el pago.'); error.trackerCode = 'TRACKER_ACCESS_REQUIRED'; throw error; }
      const context = { ss: SpreadsheetApp.openById(SPREADSHEET_ID), actor: privateAccess.email || 'Equipo comercial (acceso de integración)' };
      return postMessageResponse_(payload.recordType === 'payment-receipt' ? confirmCollectionPayment_(context, payload, true) : rescheduleTrackerPayment_(context, payload, true), 'actipulse-tracker-payment');
    }
    const access = authorizeWriteRequest_(payload && (payload.integrationKey || payload.secret));

    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    if (payload.recordType === 'work') return saveWorkPlan_(ss, payload, access, undefined, true);
    if (payload.recordType === 'demo') return saveDemo_(ss, payload, access, undefined, true);
    if (payload.recordType === 'opportunity') return saveOpportunity_(ss, payload, access, undefined, true);
    validatePayload_(payload);
    const quotes = getOrCreateSheet_(ss, QUOTES_SHEET, QUOTE_HEADERS);
    const items = getOrCreateSheet_(ss, ITEMS_SHEET, ITEM_HEADERS);
    const history = getOrCreateSheet_(ss, HISTORY_SHEET, HISTORY_HEADERS);
    setupPromotionSheet_(getOrCreateSheet_(ss, PROMOTIONS_SHEET, PROMOTION_HEADERS));
    const validatedPromotionIds = validatePromotions_(ss, quotes, payload);

    const now = new Date();
    const totals = payload.totals || {};
    const customer = payload.customer || {};
    const seller = payload.seller || {};
    const commercial = payload.commercial || {};
    const appliedPromotions = Array.isArray(payload.promotions) ? payload.promotions : [];
    const promotionNames = appliedPromotions.map(promotion => clean_(promotion.name)).filter(Boolean);
    const manualPromotionNames = appliedPromotions.filter(promotion => String(promotion.source || '').toLowerCase() === 'manual').map(promotion => clean_(promotion.name)).filter(Boolean);
    const fingerprint = fingerprintPayload_(payload);
    const isAutosave = String(payload.syncMode || '').toLowerCase() === 'autosave';
    const existingRow = findQuoteRow_(quotes, payload.id);
    const previousQuoteStatus = existingRow ? clean_(quotes.getRange(existingRow, 4).getValue()) : '';
    const existingFingerprint = existingRow ? String(quotes.getRange(existingRow, 46).getValue() || '') : '';
    const previousVersion = existingRow ? number_(quotes.getRange(existingRow, 29).getValue()) || 1 : 0;
    const hasFormalHistory = existingRow ? Boolean(findQuoteRow_(history, payload.id)) : false;
    const changed = !existingRow || fingerprint !== existingFingerprint;
    const version = !existingRow
      ? 1
      : isAutosave || !hasFormalHistory
        ? Math.max(1, previousVersion)
        : changed ? previousVersion + 1 : previousVersion;
    const createdAt = existingRow ? quotes.getRange(existingRow, 47).getValue() || now : now;
    const creator = payload.creator || {};
    const user = access.email || clean_(creator.email) || clean_(creator.name) || clean_(seller.name) || clean_(seller.email) || 'Usuario no identificado';
    const changeReason = clean_(payload.changeReason || commercial.specialPriceReason || '');
    const clientify = payload.clientify || {};

    const quoteRow = [
      clean_(payload.id), now, clean_(payload.folio), clean_(payload.status || 'Borrador'),
      clean_(customer.name), clean_(customer.rfc), clean_(customer.contact), clean_(customer.email),
      clean_(customer.phone), clean_(customer.address), clean_(seller.name), clean_(seller.email),
      clean_(seller.phone), clean_(payload.packageName), clean_(commercial.paymentMethod),
      number_(commercial.downPayment), number_(commercial.termMonths), number_(totals.subtotal),
      number_(totals.discount), number_(totals.tax), number_(totals.total),
      number_(commercial.validityDays), parseDate_(commercial.expiryDate), clean_(commercial.delivery),
      clean_(commercial.warranty), clean_(commercial.notes), clean_(payload.origin || 'Clientify'),
      clean_(user), version, clean_(payload.quoteType), clean_(totals.currency),
      number_(totals.cashTotal), number_(totals.financingCost), number_(commercial.monthlyAmount),
      parseDate_(payload.quoteDate), parseDate_(payload.sentDate), parseDate_(payload.nextFollowUp),
      clean_(payload.followUpNotes), false, changeReason,
      '', '', '',
      clean_(payload.pdfFormat), clean_(payload.pricingVersion), fingerprint, createdAt,
      clean_(promotionNames.join(' | ')), clean_(manualPromotionNames.join(' | ')),
      clean_(validatedPromotionIds.join(' | ')), clean_(clientify.url), clean_(clientify.contactId),
      clean_(creator.name || seller.name), clean_(creator.email || access.email || seller.email), now,
      quoteProductCategory_(payload), clean_(payload.relatedOpportunityId), clean_(payload.relatedOpportunityFolio), ''
    ];

    if (existingRow) quotes.getRange(existingRow, 1, 1, QUOTE_HEADERS.length).setValues([quoteRow]);
    else quotes.appendRow(quoteRow);
    const savedQuoteRow = existingRow || quotes.getLastRow();

    if (payload.relatedOpportunityId) {
      const opportunities = getOrCreateSheet_(ss, OPPORTUNITIES_SHEET, OPPORTUNITY_HEADERS);
      const opportunityRow = findQuoteRow_(opportunities, payload.relatedOpportunityId);
      if (opportunityRow) opportunities.getRange(opportunityRow, 34).setValue(clean_(payload.folio));
    }

    if (changed) {
      if (existingRow) deleteQuoteItems_(items, payload.id);
      const itemRows = (payload.items || []).map(item => [
        clean_(payload.id), clean_(payload.folio), clean_(item.sku), clean_(item.name),
        clean_(item.category), clean_(item.description), number_(item.quantity),
        number_(item.unitPrice), number_(item.amount), Boolean(item.includedFree), version
      ]);
      if (itemRows.length) items.getRange(items.getLastRow() + 1, 1, itemRows.length, ITEM_HEADERS.length).setValues(itemRows);

    }

    if (!isAutosave && (!hasFormalHistory || changed)) {
      const historyPayload = JSON.parse(JSON.stringify(payload));
      delete historyPayload.secret;
      delete historyPayload.integrationKey;
      delete historyPayload.syncMode;
      historyPayload.version = version;
      history.appendRow([
        clean_(payload.id), clean_(payload.folio), version, now, clean_(payload.status),
        clean_(customer.name), clean_(payload.packageName), clean_(commercial.paymentMethod),
        number_(totals.total), clean_(totals.currency), clean_(seller.name),
        changeReason, clean_(user),
        clean_(JSON.stringify(historyPayload))
      ]);
    }

    if (!isAutosave) {
      appendCommercialActivity_(ss, {
        date: now,
        type: 'Cotización',
        id: payload.id,
        folio: payload.folio,
        customer: customer.name,
        action: existingRow ? 'Cotización actualizada' : 'Cotización creada',
        previousStatus: previousQuoteStatus,
        currentStatus: payload.status || 'Borrador',
        owner: seller.name || user,
        detail: changeReason || payload.followUpNotes || commercial.notes || '',
        nextFollowUp: payload.nextFollowUp
      });
    }

    if (!isAutosave) { if (typeof refreshCommercialAfterSave_ === 'function') refreshCommercialAfterSave_(ss); else setupPanel_(ss, false); }
    invalidateCatalogCache_();
    SpreadsheetApp.flush();
    const clientifyNote = syncClientifyNote_(ss, payload, 'quote');
    quotes.getRange(savedQuoteRow, 59).setValue(clean_(payload.request));
    SpreadsheetApp.flush();
    return postMessageResponse_({
      ok: true, updated: Boolean(existingRow), unchanged: !changed, version: version,
      id: payload.id, folio: payload.folio, savedItems: (payload.items || []).length,
      savedAt: now.toISOString(), request: payload.request, clientifyNote: clientifyNote
    }, 'actipulse-cotizaciones');
  } catch (error) {
    if (payload && payload.recordType === 'commercial-dashboard') return commercialDashboardResponse_({ ok: false, request: payload.request || '', code: error.dashboardCode || 'DASHBOARD_ERROR', error: String(error.message || error) }, payload);
    if (payload && payload.recordType === 'ticket') return ticketResponse_({ ok: false, request: payload.request || '', code: error.ticketCode || 'TICKET_ERROR', error: String(error.message || error) }, payload);
    console.error(error);
    return postMessageResponse_({
      ok: false,
      id: payload && payload.id ? String(payload.id) : '',
      request: payload && payload.request ? String(payload.request) : '',
      code: error.trackerCode || '',
      error: String(error.message || error)
    }, payload && payload.recordType === 'opportunity-manage' ? 'actipulse-opportunity-manage' : payload && payload.recordType === 'clientify-note-retry' ? 'actipulse-clientify-note-retry' : payload && ['payment-reschedule','payment-receipt'].indexOf(payload.recordType) >= 0 ? 'actipulse-tracker-payment' : payload && payload.recordType === 'work' ? 'actipulse-work' : payload && payload.recordType === 'demo' ? 'actipulse-demos' : payload && payload.recordType === 'opportunity' ? 'actipulse-negociaciones' : 'actipulse-cotizaciones');
  } finally {
    if (ownsWriteLock) { try { lock.releaseLock(); } catch (_) {} }
  }
}

function validateDemoPayload_(payload) {
  const lead = payload.lead || {};
  const seller = payload.seller || {};
  if (payload.recordType !== 'demo' || !/^[A-Za-z0-9_-]{1,100}$/.test(String(payload.id || '')) || !payload.folio) throw new Error('La demo necesita ID y folio válidos.');
  if (!String(lead.name || '').trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(lead.email || '')) || !String(lead.phone || '').trim()) throw new Error('Completa nombre, correo y teléfono del contacto.');
  if (!String(seller.name || '').trim()) throw new Error('Selecciona al asesor responsable.');
  if (DEMO_CHANNELS.indexOf(payload.bookingChannel) < 0) throw new Error('Selecciona cómo se agendó la demo.');
  const modality = normalizeDemoModality_(payload.modality);
  if (DEMO_MODALITIES.indexOf(modality) < 0) throw new Error('Selecciona una modalidad válida.');
  if (!payload.clientify || !/^https:\/\/(?:[a-z0-9-]+\.)*clientify\.com\/[^\s]+$/i.test(String(payload.clientify.url || ''))) throw new Error('Agrega el enlace del contacto en Clientify.');
  if (payload.timeZone !== DEMO_TIME_ZONE) throw new Error('La zona horaria de la demo debe ser Ciudad de México.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(payload.date || '')) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(String(payload.startTime || '')) || (payload.endTime && !/^([01]\d|2[0-3]):[0-5]\d$/.test(String(payload.endTime)))) throw new Error('Completa una fecha y un horario válidos.');
  const start = Utilities.parseDate(payload.date + ' ' + payload.startTime, DEMO_TIME_ZONE, 'yyyy-MM-dd HH:mm');
  const end = payload.endTime ? Utilities.parseDate(payload.date + ' ' + payload.endTime, DEMO_TIME_ZONE, 'yyyy-MM-dd HH:mm') : '';
  if (Utilities.formatDate(start, DEMO_TIME_ZONE, 'yyyy-MM-dd HH:mm') !== payload.date + ' ' + payload.startTime || (end && end <= start)) throw new Error('La hora de fin debe ser posterior al inicio, dentro del mismo día.');
  if (modality === 'Virtual - Showroom' && payload.location && !/^https:\/\/[^\s]+$/i.test(String(payload.location))) throw new Error('El enlace de la videollamada debe comenzar con https://.');
  [lead.name, lead.email, lead.phone, seller.name, seller.email, payload.folio, payload.location, payload.clientify.url].forEach(value => {
    if (String(value || '').length > 2000) throw new Error('Uno de los campos supera el tamaño permitido.');
  });
  if (String(payload.notes || '').length > 5000) throw new Error('Las notas no deben superar 5000 caracteres.');
  return { start: start, end: end };
}

function setupDemoSheet_(ss) {
  const sheet = getOrCreateSheet_(ss, DEMOS_SHEET, DEMO_HEADERS);
  sheet.setFrozenRows(1);
  sheet.getRange(1, 1, 1, DEMO_HEADERS.length).setBackground('#173e57').setFontColor('#ffffff').setFontWeight('bold').setWrap(true);
  sheet.getRange('B:B').setNumberFormat('dd/mm/yyyy hh:mm');
  sheet.getRange('N:N').setNumberFormat('dd/mm/yyyy');
  sheet.getRange('U:W').setNumberFormat('dd/mm/yyyy hh:mm');
  sheet.setColumnWidth(5, 210);
  sheet.setColumnWidth(18, 280);
  sheet.getRange('R:S').setWrap(true);
  return sheet;
}

function saveDemo_(ss, payload, access, callback, alreadyLocked) {
  const dates = validateDemoPayload_(payload);
  const lock = alreadyLocked ? null : LockService.getScriptLock();
  if (lock) lock.waitLock(20000);
  try {
    const sheet = ss.getSheetByName(DEMOS_SHEET) || setupDemoSheet_(ss);
    ensureHeaders_(sheet, DEMO_HEADERS);
    const existingRow = findQuoteRow_(sheet, payload.id);
    const now = new Date();
    const createdAt = existingRow ? sheet.getRange(existingRow, 2).getValue() : now;
    const creator = existingRow ? sheet.getRange(existingRow, 20).getValue() : access.email || payload.seller.email || payload.seller.name;
    const status = existingRow ? sheet.getRange(existingRow, 4).getValue() : 'Programada';
    const row = [
      clean_(payload.id), createdAt, clean_(payload.folio), status,
      clean_(payload.lead.name), clean_(payload.lead.email), clean_(payload.lead.phone),
      clean_(payload.clientify.url), clean_(payload.clientify.contactId),
      clean_(payload.seller.name), clean_(payload.seller.email), clean_(payload.bookingChannel),
      clean_(normalizeDemoModality_(payload.modality)), dates.start, clean_(payload.startTime), clean_(payload.endTime), DEMO_TIME_ZONE,
      clean_(payload.location), clean_(payload.notes), clean_(creator), now, dates.start, dates.end, ''
    ];
    if (existingRow) sheet.getRange(existingRow, 1, 1, DEMO_HEADERS.length).setValues([row]);
    else sheet.appendRow(row);
    SpreadsheetApp.flush();
    const clientifyNote = syncClientifyNote_(ss, payload, 'demo');
    sheet.getRange(existingRow || sheet.getLastRow(), 24).setValue(clean_(payload.request));
    SpreadsheetApp.flush();
    const response = { ok: true, recordType: 'demo', id: payload.id, request: payload.request, folio: payload.folio, updated: Boolean(existingRow), savedAt: now.toISOString(), clientifyNote: clientifyNote };
    return typeof callback === 'string' ? integrationResponse_(response, 'actipulse-demos', callback) : postMessageResponse_(response, 'actipulse-demos');
  } finally {
    if (lock) lock.releaseLock();
  }
}

// One collection schedule belongs to one negotiation. Dates are estimates until explicitly confirmed.
function collectionCents_(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0 || n > 1000000000 || Math.abs(n * 100 - Math.round(n * 100)) > 0.00001) throw new Error('Revisa el monto; usa como máximo dos decimales.');
  return Math.round(n * 100);
}
function collectionDate_(value, label) {
  const text = String(value || '');
  workDate_(text, label);
  if (text < '2000-01-01' || text > '2100-12-31') throw new Error('Revisa el año de ' + label + '.');
  return text;
}
function withFinancedBalance_(plan,payload) {
  const target=collectionCents_(plan.targetAmount),deal=collectionCents_(payload.amount);
  if(['Financiamiento interno','Financiamiento aliado'].indexOf(payload.paymentMethod)>=0&&target<deal)
    plan.financedBalance={amount:(deal-target)/100,responsible:'Cobranza',status:'Pendiente',salesFollowUp:false};
  return plan;
}
function collectionBalanceBase_(amount,plan) {
  return plan?.financedBalance ? number_(amount) : plan?.targetAmount ?? number_(amount);
}
function newCollectionPlan_(payload) {
  if (!payload.collectionPlan || payload.collectionPlan.mode === 'single') return null;
  const spec=payload.collectionPlan, scoped=Object.prototype.hasOwnProperty.call(spec,'targetAmount');
  if (['deposit','downpayment'].indexOf(spec.mode)<0 || spec.mode==='downpayment'&&!scoped) throw new Error('Selecciona pago total, enganche o apartado con complemento.');
  const deal=collectionCents_(payload.amount),total=scoped?collectionCents_(spec.targetAmount):deal;
  if (!total || total>deal) throw new Error('El monto a depositar debe ser mayor a cero y no superar el valor de la negociación.');
  if(spec.mode==='downpayment')return withFinancedBalance_({version:1,targetAmount:total/100,payments:[{key:'enganche',label:'Enganche',amount:total/100,expectedDate:collectionDate_(payload.expectedPaymentDate,'la fecha prevista del enganche'),receivedDate:''}]},payload);
  const deposit = collectionCents_(spec.depositAmount);
  if (!deposit || deposit >= total) throw new Error('El apartado debe ser mayor a cero y menor que el monto a depositar.');
  const first = collectionDate_(payload.collectionPlan.depositDate, 'la fecha prevista del apartado');
  const last = collectionDate_(payload.expectedPaymentDate, scoped?'la fecha para completar el depósito':'la fecha prevista de liquidación');
  if (last < first) throw new Error(scoped?'El complemento no puede quedar antes del apartado.':'La liquidación no puede quedar antes del apartado.');
  const plan=Object.assign({ version: 1, payments: [
    { key: 'apartado', label: 'Apartado', amount: deposit / 100, expectedDate: first, receivedDate: '' },
    { key: scoped?'complemento':'liquidacion', label: scoped?'Complemento del monto a depositar':'Liquidación', amount: (total - deposit) / 100, expectedDate: last, receivedDate: '' }
  ] },scoped?{targetAmount:total/100}:{});
  return scoped?withFinancedBalance_(plan,payload):plan;
}
function readCollectionPlan_(row) {
  if (!row[35]) return null;
  let plan;
  try { plan = JSON.parse(String(row[35])); } catch (_) { throw new Error('El plan de cobros del negocio no es válido. Solicita su revisión.'); }
  if (plan.version !== 1 || !Array.isArray(plan.payments) || !plan.payments.length || plan.payments.length > 3) throw new Error('Revisa el plan de cobros del negocio.');
  const keys = new Set(), receiptIds = new Set(); let sum = 0;
  plan.payments.forEach(p => {
    if (!['apartado', 'liquidacion', 'total', 'previo', 'enganche', 'complemento'].includes(p.key) || keys.has(p.key)) throw new Error('El plan contiene un pago inválido o duplicado.');
    keys.add(p.key);sum += collectionCents_(p.amount);
    if (p.expectedDate) collectionDate_(p.expectedDate, 'la fecha prevista');
    else if (p.key !== 'previo') throw new Error('Falta la fecha prevista de un pago.');
    if (p.receivedDate) collectionDate_(p.receivedDate, 'la fecha real de cobro');
    const receipts = collectionPaymentReceipts_(p), paid = receipts.reduce((n,r)=>n+collectionCents_(r.amount),0);
    if (paid > collectionCents_(p.amount)) throw new Error('Los abonos superan el importe del cobro.');
    receipts.forEach(r=>{if(r.request){if(receiptIds.has(r.request))throw new Error('Hay un abono duplicado en el plan.');receiptIds.add(r.request);}});
    if (p.receipts && Boolean(p.receivedDate) !== (paid === collectionCents_(p.amount))) throw new Error('El estado del cobro no coincide con sus abonos.');
  });
  const dealCents=collectionCents_(row[9]),totalCents=Object.prototype.hasOwnProperty.call(plan,'targetAmount')?collectionCents_(plan.targetAmount):dealCents;
  if(!totalCents||totalCents>dealCents)throw new Error('El monto a depositar no coincide con el valor del negocio.');
  if(plan.financedBalance){
    const b=plan.financedBalance;
    if(plan.targetAmount===undefined||totalCents>=dealCents||collectionCents_(b.amount)!==dealCents-totalCents||b.responsible!=='Cobranza'||b.status!=='Pendiente'||b.salesFollowUp!==false||['Financiamiento interno','Financiamiento aliado'].indexOf(String(row[8]))<0){
      const error=new Error('Negocio '+String(row[2]||row[0]||'sin folio')+': el plan de cobros no coincide con el saldo a cargo de Cobranza. Valor del negocio: '+(dealCents/100).toFixed(2)+'; monto a depositar a Comercial: '+(totalCents/100).toFixed(2)+'; saldo registrado para Cobranza: '+Number(b.amount).toFixed(2)+' '+String(row[10]||'')+'. Revisa los importes y el método de pago en Negociaciones; no se modificaron los importes.');
      error.collectionCode='COLLECTION_PLAN_MISMATCH';
      throw error;
    }
  }
  if (sum !== totalCents) {
    const error = new Error('Negocio ' + String(row[2] || row[0] || 'sin folio') + ': el plan de cobros suma ' + (sum / 100).toFixed(2) + ', pero el '+(plan.targetAmount===undefined?'monto del negocio':'monto a depositar')+' es ' + (totalCents / 100).toFixed(2) + ' ' + String(row[10] || '') + '. Revisa el apartado y el saldo; no se modificaron los importes.');
    error.collectionCode = 'COLLECTION_PLAN_MISMATCH';
    throw error;
  }
  const a = plan.payments.find(p => p.key === 'apartado'), b = plan.payments.find(p => p.key === 'liquidacion'||p.key==='complemento');
  if (a && b && a.expectedDate > b.expectedDate) throw new Error('La liquidación no puede quedar antes del apartado.');
  return plan;
}
function collectionPlanColumns_(plan) {
  if (!plan) return ['', '', '', '', ''];
  const a = plan.payments.find(p => p.key === 'apartado'), b = plan.payments.find(p => ['liquidacion','complemento','enganche'].includes(p.key));
  return [JSON.stringify(plan), a ? a.amount : '', a ? parseDate_(a.expectedDate) : '', b ? b.amount : '', b ? parseDate_(b.expectedDate) : ''];
}
// A negotiation summary and its payment rows represent the same money.
function collectionPaymentReceipts_(payment) {
  if (!Object.prototype.hasOwnProperty.call(payment,'receipts')) return payment.receivedDate ? [Object.assign({},payment.receipt||{},{amount:payment.amount,date:payment.receivedDate})] : [];
  if (!Array.isArray(payment.receipts) || payment.receipts.length > 100) throw new Error('Revisa el historial de abonos del cobro.');
  return payment.receipts.map(r=>{
    if (!r || !collectionCents_(r.amount)) throw new Error('El importe de cada abono debe ser mayor a cero.');
    collectionDate_(r.date,'la fecha real del abono');return r;
  });
}
function collectionIncomeSummary_(plan) {
  const receipts=plan.payments.reduce((a,p)=>a.concat(collectionPaymentReceipts_(p)),[]);
  return {income:receipts.reduce((n,r)=>n+collectionCents_(r.amount),0)/100,date:receipts.map(r=>r.date).sort().pop()||''};
}
function collectionRequireLinkedIncome_(row,plan) {
  const summary=collectionIncomeSummary_(plan);
  if(collectionCents_(row[26]||0)>collectionCents_(summary.income))throw new Error('Negocio '+String(row[2]||row[0])+': hay ingresos históricos sin vincular a sus cobros. Revisa su conciliación antes de confirmar otro pago; no registres nuevamente el apartado.');
  return summary;
}
function collectionFinancialRows_(rows) {
  const result = [], ids = new Set();
  rows.filter(r => r[0]).forEach(row => {
    const id = String(row[0]);
    if (ids.has(id)) throw new Error('Hay un negocio con ID duplicado. Revisa el archivo antes de mostrar los cobros.');
    ids.add(id);
    const plan = readCollectionPlan_(row);
    if (!plan) { result.push(row.slice(0, 35)); return; }
    plan.payments.forEach(p => {
      const receipts=collectionPaymentReceipts_(p), paid=receipts.reduce((n,x)=>n+collectionCents_(x.amount),0), balance=(collectionCents_(p.amount)-paid)/100;
      const add=(amount,receipt)=>{
        const r=row.slice(0,35), actual=receipt?receipt.date:'';
        r[8]=String(row[8]||'')+' · '+(receipt?.concept||p.label);r[9]=amount;r[23]=p.expectedDate?parseDate_(p.expectedDate):'';r[24]=isoWeekLabel_(r[23]);r[25]=(p.expectedDate||'').slice(0,7);
        r[26]=receipt?amount:0;r[27]=actual?parseDate_(actual):'';r[28]=isoWeekLabel_(r[27]);r[29]=actual.slice(0,7);r[30]=receipt?0:amount;
        r[35]=p.key;r[36]=p.label;r[37]=p.amount;r[38]=paid/100;r[39]=receipt?.concept||'';result.push(r);
      };
      receipts.forEach(receipt=>add(receipt.amount,receipt));
      if(balance>0)add(balance,null);
    });
  });
  return result;
}
function refreshCollectionProjection_(ss) {
  const source = ss.getSheetByName(OPPORTUNITIES_SHEET);
  if (!source) return;
  const count = Math.max(0, source.getLastRow() - 1);
  if (count >= DASHBOARD_MAX_DATA_ROW) throw new Error('Amplía el límite de filas antes de actualizar los cobros.');
  const rows = count ? source.getRange(2, 1, count, Math.min(OPPORTUNITY_HEADERS.length,source.getMaxColumns())).getValues() : [];
  const flow = collectionFinancialRows_(rows);
  if (flow.length >= DASHBOARD_MAX_DATA_ROW) throw new Error('El calendario de cobros supera el límite del Tracker. Solicita ampliar el rango.');
  const headers = OPPORTUNITY_HEADERS.slice(0,35);headers[8]='Método y concepto';headers[9]='Monto del cobro';headers[23]='Fecha prevista del cobro';headers[26]='Importe recibido';headers[27]='Fecha real de recepción';headers[30]='Pendiente del cobro';
  const view = getOrCreateSheet_(ss, 'Cobros tracker', headers);
  if (typeof view.getMaxRows === 'function' && view.getMaxRows() < DASHBOARD_MAX_DATA_ROW) view.insertRowsAfter(view.getMaxRows(),DASHBOARD_MAX_DATA_ROW-view.getMaxRows());
  if (typeof view.setFrozenRows === 'function') {view.setFrozenRows(1);view.getRange(1,1,1,35).setBackground('#173e57').setFontColor('#ffffff').setFontWeight('bold');}
  const previous = Math.max(0, view.getLastRow() - 1), size = Math.max(previous, flow.length);
  if (size) view.getRange(2, 1, size, 35).setValues(Array.from({ length: size }, (_, i) => flow[i] ? flow[i].slice(0, 35) : Array(35).fill('')));
  view.getRange('A1').setNote('Vista automática de los mismos pagos resumidos en Negociaciones; no es un ingreso adicional y no se suman ambas hojas. No captures pagos aquí: confirma una sola vez en Tracker de pagos. El apartado se descuenta del total; la liquidación es únicamente el saldo restante.');
  view.getRange('J2:J' + Math.max(2, size + 1)).setNumberFormat('$#,##0.00');
  view.getRange('X2:X' + Math.max(2, size + 1)).setNumberFormat('dd/mm/yyyy');
  view.getRange('AA2:AA' + Math.max(2, size + 1)).setNumberFormat('$#,##0.00');
  view.getRange('AB2:AB' + Math.max(2, size + 1)).setNumberFormat('dd/mm/yyyy');
  view.getRange('AE2:AE' + Math.max(2, size + 1)).setNumberFormat('$#,##0.00');
}

function saveOpportunity_(ss, payload, access, callback, alreadyLocked) {
  const lock = alreadyLocked ? null : LockService.getScriptLock();
  if (lock) lock.waitLock(20000);
  try {
    return saveOpportunityLocked_(ss, payload, access, callback);
  } finally {
    if (lock) lock.releaseLock();
  }
}

function saveOpportunityLocked_(ss, payload, access, callback) {
  validateOpportunityPayload_(payload);
  const sheet = getOrCreateSheet_(ss, OPPORTUNITIES_SHEET, OPPORTUNITY_HEADERS);
  const isAutosave = String(payload.syncMode || '').toLowerCase() === 'autosave';
  const now = new Date();
  const lead = payload.lead || {};
  const seller = payload.seller || {};
  const clientify = payload.clientify || {};
  const closeDate = parseDate_(payload.expectedCloseDate);
  const expectedPaymentDate = parseDate_(payload.expectedPaymentDate || payload.expectedCloseDate);
  const opportunityAmount = Math.max(0, number_(payload.amount));
  const existingRow = findQuoteRow_(sheet, payload.id);
  const oldOpportunity = existingRow ? sheet.getRange(existingRow, 1, 1, OPPORTUNITY_HEADERS.length).getValues()[0] : null;
  const existingPlan = oldOpportunity ? readCollectionPlan_(oldOpportunity) : null;
  // Only a server-marked initial capture may change its proposed schedule. Legacy
  // rows and confirmed negotiations remain protected from stale draft updates.
  const editableCapture = oldOpportunity && oldOpportunity[40] === 'Captura en curso'
    && !number_(oldOpportunity[26]) && !oldOpportunity[27]
    && !/^REPROG:/.test(String(oldOpportunity[34] || ''))
    && (!existingPlan || !existingPlan.payments.some(p => p.receivedDate || p.receipt || p.reschedule));
  if(typeof guardOpportunityRegistration_==='function'){
    const replay=guardOpportunityRegistration_(ss,payload,oldOpportunity,editableCapture);
    if(replay)return typeof callback==='string'?integrationResponse_(replay,'actipulse-negociaciones',callback):postMessageResponse_(replay,'actipulse-negociaciones');
  }
  if (existingRow && !editableCapture && workDateText_(oldOpportunity[23]) !== workDateText_(expectedPaymentDate)) {
    throw new Error('Este negocio ya está registrado y su fecha de pago es distinta a la del formulario. Para cambiarla, abre Tracker de pagos y usa Reprogramar pago; después actualiza la fecha del formulario.');
  }
  const requestedPlan = newCollectionPlan_(payload);
  if (existingPlan && !editableCapture) {
    if (collectionCents_(payload.amount) !== collectionCents_(oldOpportunity[9])) throw new Error('Este negocio ya tiene cobros programados. No cambies el total desde un borrador.');
    if (Object.prototype.hasOwnProperty.call(payload, 'actualIncome')) throw new Error('Confirma cada pago desde Tracker de pagos.');
    if (requestedPlan && JSON.stringify(requestedPlan.payments.map(p => [p.key,p.amount,p.expectedDate])) !== JSON.stringify(existingPlan.payments.map(p => [p.key,p.amount,p.expectedDate]))) throw new Error('La programación cambió. Revisa los cobros desde Tracker de pagos.');
  } else if (requestedPlan && oldOpportunity && number_(oldOpportunity[26]) > 0) throw new Error('El negocio ya tiene ingresos históricos. Revisa su distribución antes de agregar un apartado.');
  if (requestedPlan && Object.prototype.hasOwnProperty.call(payload, 'actualIncome')) throw new Error('El apartado se registra como previsto. Confirma el ingreso desde Tracker de pagos.');
  const collectionPlan = editableCapture ? requestedPlan : existingPlan || requestedPlan;
  const previousOpportunityStatus = existingRow ? clean_(sheet.getRange(existingRow, 4).getValue()) : '';
  const tracksActualIncome = Object.prototype.hasOwnProperty.call(payload, 'actualIncome');
  const existingActualIncome = existingRow ? number_(sheet.getRange(existingRow, 27).getValue()) : 0;
  const existingActualPaymentDate = existingRow ? sheet.getRange(existingRow, 28).getValue() : '';
  const paymentSummary = collectionPlan ? (oldOpportunity && existingPlan ? collectionRequireLinkedIncome_(oldOpportunity,collectionPlan) : collectionIncomeSummary_(collectionPlan)) : null;
  const actualIncome = paymentSummary ? paymentSummary.income : tracksActualIncome ? Math.max(0, number_(payload.actualIncome)) : existingActualIncome;
  const actualPaymentDate = paymentSummary ? (paymentSummary.date ? parseDate_(paymentSummary.date) : '') : tracksActualIncome && actualIncome > 0 ? parseDate_(payload.actualPaymentDate) : existingActualPaymentDate;
  const createdAt = existingRow ? sheet.getRange(existingRow, 2).getValue() || now : now;
  const creator = payload.creator || {};
  const user = oldOpportunity ? oldOpportunity[16] : access.email || clean_(creator.email) || clean_(creator.name) || clean_(seller.name) || clean_(seller.email) || 'Usuario no identificado';
  const row = [
    clean_(payload.id), createdAt, clean_(payload.folio), clean_(payload.status || 'Abierta'),
    clean_(lead.name), clean_(lead.email), clean_(lead.phone), closeDate,
    clean_(payload.paymentMethod || 'Por definir'), opportunityAmount, clean_(payload.currency || 'MXN'),
    clean_(seller.name), clean_(seller.email), isoWeekLabel_(closeDate), monthLabel_(closeDate),
    clean_(payload.origin || 'Clientify'), clean_(user), clean_(payload.notes), now,
    clean_(payload.productCategory), clean_(clientify.url), clean_(clientify.contactId), clean_(payload.productDetail),
    expectedPaymentDate, isoWeekLabel_(expectedPaymentDate), monthLabel_(expectedPaymentDate),
    actualIncome, actualPaymentDate, isoWeekLabel_(actualPaymentDate), monthLabel_(actualPaymentDate),
    Math.max(0, collectionBalanceBase_(opportunityAmount,collectionPlan) - actualIncome), clean_(payload.nextAction || 'Contactar'),
    parseDate_(payload.nextActionDate), clean_(payload.relatedQuoteFolio), '', ...collectionPlanColumns_(collectionPlan),
    isAutosave && (!existingRow || editableCapture) ? 'Captura en curso' : 'Registrado'
  ];

  let savedRow = existingRow;
  if (existingRow) sheet.getRange(existingRow, 1, 1, OPPORTUNITY_HEADERS.length).setValues([row]);
  else {
    sheet.appendRow(row);
    savedRow = sheet.getLastRow();
  }
  setOpportunityTrackerFormulas_(sheet, savedRow, 1);
  if (!isAutosave || !existingRow) styleOpportunitySheet_(sheet);
  if (!isAutosave) {
    appendCommercialActivity_(ss, {
      date: now,
      type: 'Negociación',
      id: payload.id,
      folio: payload.folio,
      customer: lead.name,
      action: existingRow ? 'Negociación actualizada' : 'Negociación creada',
      previousStatus: previousOpportunityStatus,
      currentStatus: payload.status || 'Abierta',
      owner: seller.name || user,
      detail: [payload.nextAction, payload.notes, (!oldOpportunity||editableCapture)&&payload.newSale?.confirmed ? 'Otra venta: '+String(payload.newSale.reason||'').slice(0,240) : ''].filter(Boolean).join(' · '),
      nextFollowUp: payload.nextActionDate
    });
  }
  const financeColumns = [3,4,9,10,11,19,22,23,26,27,35];
  const financeChanged = !oldOpportunity || financeColumns.some(i => String(row[i]) !== String(oldOpportunity[i]));
  // Confirm the source and the CRM note independently of workbook-wide views.
  // Another business may need reconciliation; it must not reject this save.
  SpreadsheetApp.flush();
  const clientifyNote = syncClientifyNote_(ss, payload, 'opportunity');
  sheet.getRange(savedRow, 35).setValue(clean_(payload.request));
  SpreadsheetApp.flush();
  const reports = refreshOpportunityReports_(ss, {
    panels: !isAutosave,
    collections: Boolean(financeChanged && (collectionPlan || ss.getSheetByName('Cobros tracker')))
  });
  const response = {
    ok: true,
    id: clean_(payload.id),
    folio: clean_(payload.folio),
    updated: Boolean(existingRow),
    savedAt: now.toISOString(), request: payload.request, clientifyNote: clientifyNote,
    projectionPending: reports.projectionPending, pendingReports: reports.pendingReports
  };
  if(typeof recordOpportunityRegistration_==='function')recordOpportunityRegistration_(ss,payload,response);
  if (typeof callback === 'string') return integrationResponse_(response, 'actipulse-negociaciones', callback);
  return postMessageResponse_(response, 'actipulse-negociaciones');
}

function refreshOpportunityReports_(ss, changes) {
  const pending = [];
  const run = (kind, update) => {
    try {
      if (typeof deferCommercialReport_ === 'function' && deferCommercialReport_(kind)) {
        pending.push(kind);
        return;
      }
      update();
    } catch (error) {
      pending.push(kind);
      // Preserve a durable retry marker when the worker is available. The
      // marker itself is best effort; the already confirmed source stays saved.
      try { PropertiesService.getScriptProperties().setProperty('COMMERCIAL_DIRTY_' + kind, Utilities.getUuid()); } catch (_) {}
      if (typeof console !== 'undefined' && typeof console.warn === 'function') console.warn('Actualización pendiente de ' + kind + ': ' + String(error.message || error));
    }
  };
  if (changes.collections) run('COLLECTIONS', () => refreshCollectionProjection_(ss));
  if (changes.panels) run('PANELS', () => {
    if (typeof refreshCommercialAfterSave_ === 'function') refreshCommercialAfterSave_(ss);
    else setupPanel_(ss, false);
  });
  return { projectionPending: pending.length > 0, pendingReports: pending };
}

function appendCommercialActivity_(ss, event) {
  const sheet = getOrCreateSheet_(ss, ACTIVITY_SHEET, ACTIVITY_HEADERS);
  const nextFollowUp = parseDate_(event.nextFollowUp);
  const row = [
    event.date instanceof Date ? event.date : new Date(), clean_(event.type), clean_(event.id),
    clean_(event.folio), clean_(event.customer), clean_(event.action), clean_(event.previousStatus),
    clean_(event.currentStatus), clean_(event.owner), clean_(event.detail), nextFollowUp
  ];

  // Browser fallbacks can submit the same payload more than once. Keep one event.
  const lastRow = sheet.getLastRow();
  if (lastRow >= 2) {
    const startRow = Math.max(2, lastRow - 19);
    const recent = sheet.getRange(startRow, 1, lastRow - startRow + 1, ACTIVITY_HEADERS.length).getValues();
    const duplicateIndex = recent.findIndex(existing =>
      clean_(existing[2]) === clean_(event.id) &&
      clean_(existing[5]) === clean_(event.action) &&
      clean_(existing[7]) === clean_(event.currentStatus) &&
      clean_(existing[9]) === clean_(event.detail)
    );
    if (duplicateIndex >= 0) {
      sheet.getRange(startRow + duplicateIndex, 1, 1, ACTIVITY_HEADERS.length).setValues([row]);
      return;
    }
  }
  sheet.appendRow(row);
}

function readCommercialActivity_(ss, limit) {
  const sheet = getOrCreateSheet_(ss, ACTIVITY_SHEET, ACTIVITY_HEADERS);
  return sheetRows_(sheet, ACTIVITY_HEADERS.length).slice().sort((a, b) => {
    const left = a[0] instanceof Date ? a[0].getTime() : new Date(a[0] || 0).getTime();
    const right = b[0] instanceof Date ? b[0].getTime() : new Date(b[0] || 0).getTime();
    return right - left;
  }).slice(0, Math.max(1, Number(limit) || 60)).map(row => ({
    date: row[0] instanceof Date ? row[0].toISOString() : String(row[0] || ''),
    type: String(row[1] || ''), id: String(row[2] || ''), folio: String(row[3] || ''),
    customer: String(row[4] || ''), action: String(row[5] || ''), previousStatus: String(row[6] || ''),
    currentStatus: String(row[7] || ''), owner: String(row[8] || ''), detail: String(row[9] || ''),
    nextFollowUp: row[10] instanceof Date ? row[10].toISOString() : String(row[10] || '')
  }));
}

function validateOpportunityPayload_(payload) {
  newCollectionPlan_(payload);
  const lead = payload.lead || {};
  const seller = payload.seller || {};
  if (!payload.id || !payload.folio) throw new Error('La negociación necesita ID y folio.');
  if (!lead.name || !lead.email || !lead.phone) throw new Error('Completa el nombre, correo y teléfono del lead.');
  if (!payload.expectedCloseDate) throw new Error('Define la fecha estimada de cierre.');
  if (!payload.expectedPaymentDate && !payload.expectedCloseDate) throw new Error('Define la fecha estimada de pago.');
  const paymentDateText = String(payload.expectedPaymentDate || payload.expectedCloseDate);
  workDate_(paymentDateText, 'la fecha estimada de pago');
  if (paymentDateText < '2000-01-01' || paymentDateText > '2100-12-31') throw new Error('Revisa el año de la fecha estimada de pago.');
  if (!payload.status) throw new Error('Selecciona la etapa comercial.');
  if (!payload.productCategory) throw new Error('Selecciona la categoría de producto.');
  if (!payload.paymentMethod) throw new Error('Selecciona el método de pago estimado.');
  if (number_(payload.amount) <= 0) throw new Error('El monto de la negociación debe ser mayor a cero.');
  if (!payload.nextAction) throw new Error('Define la próxima acción comercial.');
  if (!payload.nextActionDate) throw new Error('Define la fecha de la próxima acción.');
  if (Object.prototype.hasOwnProperty.call(payload, 'actualIncome')) {
    if (number_(payload.actualIncome) < 0) throw new Error('El ingreso registrado no puede ser negativo.');
    if (number_(payload.actualIncome) > number_(payload.amount)) throw new Error('El ingreso registrado no puede superar el monto de la negociación.');
    if (number_(payload.actualIncome) > 0 && !payload.actualPaymentDate) throw new Error('Captura la fecha del ingreso registrado.');
  }
  if (!seller.name) throw new Error('Define al vendedor responsable.');
}

function isoWeekLabel_(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return '';
  const utc = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  utc.setUTCDate(utc.getUTCDate() + 4 - (utc.getUTCDay() || 7));
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const week = Math.ceil((((utc - yearStart) / 86400000) + 1) / 7);
  return 'Semana ' + String(week).padStart(2, '0');
}

function monthLabel_(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return '';
  return Utilities.formatDate(date, Session.getScriptTimeZone(), 'yyyy-MM');
}

function styleOpportunitySheet_(sheet) {
  styleSheet_(sheet, OPPORTUNITY_HEADERS.length);
  sheet.getRange('X1').setNote('Fecha prevista para recibir el pago. Define el mes y la semana del pronóstico en Tracker.');
  sheet.getRange('Y1:Z1').setNotes([['Cálculo automático a partir de la fecha estimada de pago.', 'Cálculo automático a partir de la fecha estimada de pago.']]);
  sheet.getRange('AA1').setNote('Resumen acumulado de los mismos pagos de Cobros tracker: no se suma a esa hoja. Si hay plan de cobros, confirma cada pago únicamente en Tracker de pagos; el apartado forma parte del total. Los ingresos históricos sin plan conservan su registro original.');
  sheet.getRange('AB1').setNote('Última fecha de recepción del acumulado. Para distribuir ingresos por mes se usa cada pago confirmado del plan, nunca todo este acumulado en la última fecha.');
  sheet.getRange('AC1:AE1').setNotes([['Cálculo automático a partir de la fecha del ingreso real.', 'Cálculo automático a partir de la fecha del ingreso real.', 'En planes con saldo financiado a cargo de Cobranza: valor total del negocio menos ingreso recibido; las mensualidades siguen pendientes pero no se proyectan en el Tracker de Ventas. En otros planes con monto acordado: monto del plan menos abonos. Los planes históricos mantienen su alcance original.']]);
  sheet.getRange('AF1:AH1').setNotes([['Siguiente actividad que debe realizar el asesor.', 'Fecha comprometida para la siguiente actividad.', 'Folio de la cotización creada desde esta negociación.']]);
  sheet.getRange('B:B').setNumberFormat('dd/mm/yyyy hh:mm');
  sheet.getRange('H:H').setNumberFormat('dd/mm/yyyy');
  sheet.getRange('J:J').setNumberFormat('$#,##0.00');
  sheet.getRange('S:S').setNumberFormat('dd/mm/yyyy hh:mm');
  sheet.getRange('X:X').setNumberFormat('dd/mm/yyyy');
  sheet.getRange('AA:AA').setNumberFormat('$#,##0.00');
  sheet.getRange('AB:AB').setNumberFormat('dd/mm/yyyy');
  sheet.getRange('AE:AE').setNumberFormat('$#,##0.00');
  sheet.getRange('AG:AG').setNumberFormat('dd/mm/yyyy');
  sheet.getRange('X2:X5000').setDataValidation(SpreadsheetApp.newDataValidation().requireDateBetween(workDate_('2000-01-01', 'la fecha mínima'), workDate_('2100-12-31', 'la fecha máxima')).setAllowInvalid(false).build());
  sheet.getRange('AA2:AA5000').setDataValidation(SpreadsheetApp.newDataValidation().requireNumberGreaterThanOrEqualTo(0).setAllowInvalid(false).build());
  sheet.getRange('AB2:AB5000').setDataValidation(SpreadsheetApp.newDataValidation().requireDate().setAllowInvalid(true).build());
  sheet.getRange('AG2:AG5000').setDataValidation(SpreadsheetApp.newDataValidation().requireDate().setAllowInvalid(false).build());
  sheet.setColumnWidth(5, 220);
  sheet.setColumnWidth(6, 190);
  sheet.setColumnWidth(12, 170);
  sheet.setColumnWidth(18, 300);
  sheet.setColumnWidth(20, 170);
  sheet.setColumnWidth(21, 320);
  sheet.setColumnWidth(23, 170);
  sheet.setColumnWidth(24, 155);
  sheet.setColumnWidth(25, 150);
  sheet.setColumnWidth(26, 135);
  sheet.setColumnWidth(27, 130);
  sheet.setColumnWidth(28, 145);
  sheet.setColumnWidth(29, 145);
  sheet.setColumnWidth(30, 130);
  sheet.setColumnWidth(31, 130);
  sheet.setColumnWidth(32, 180);
  sheet.setColumnWidth(33, 145);
  sheet.setColumnWidth(34, 170);
}

function opportunityExpectedPaymentFormulas_(row) {
  const valid = 'AND(ISNUMBER(X' + row + '),X' + row + '>=DATE(2000,1,1),X' + row + '<=DATE(2100,12,31))';
  return [
    '=IF(X' + row + '="","",IF(' + valid + ',"Semana "&TEXT(ISOWEEKNUM(X' + row + '),"00"),"Revisar fecha"))',
    '=IF(X' + row + '="","",IF(' + valid + ',TEXT(X' + row + ',"yyyy-mm"),"Revisar fecha"))'
  ];
}

function setOpportunityTrackerFormulas_(sheet, startRow, rowCount) {
  if (!startRow || rowCount < 1) return;
  const expectedFormulas = [];
  const actualFormulas = [];
  const balanceFormulas = [];
  const plans=sheet.getMaxColumns()>=36?sheet.getRange(startRow,36,rowCount,1).getValues():[];
  for (let offset = 0; offset < rowCount; offset += 1) {
    const row = startRow + offset;
    expectedFormulas.push(opportunityExpectedPaymentFormulas_(row));
    actualFormulas.push([
      '=IF(AB' + row + '="","","Semana "&TEXT(ISOWEEKNUM(AB' + row + '),"00"))',
      '=IF(AB' + row + '="","",TEXT(AB' + row + ',"yyyy-mm"))'
    ]);
    const plan=plans[offset]?.[0]?JSON.parse(String(plans[offset][0])):null;
    const target=plan?.targetAmount!==undefined&&!plan.financedBalance?collectionCents_(plan.targetAmount)/100:'J'+row;
    balanceFormulas.push(['=MAX(' + target + '-AA' + row + ',0)']);
  }
  sheet.getRange(startRow, 25, rowCount, 2).setFormulas(expectedFormulas);
  sheet.getRange(startRow, 29, rowCount, 2).setFormulas(actualFormulas);
  sheet.getRange(startRow, 31, rowCount, 1).setFormulas(balanceFormulas);
}

function setupCotizaciones() {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  migrateItemsSheet_(ss);
  const sheets = [
    getOrCreateSheet_(ss, QUOTES_SHEET, QUOTE_HEADERS),
    getOrCreateSheet_(ss, ITEMS_SHEET, ITEM_HEADERS),
    getOrCreateSheet_(ss, HISTORY_SHEET, HISTORY_HEADERS),
    getOrCreateSheet_(ss, OPPORTUNITIES_SHEET, OPPORTUNITY_HEADERS)
  ];
  const activity = getOrCreateSheet_(ss, ACTIVITY_SHEET, ACTIVITY_HEADERS);
  setupCatalogSheets_(ss);
  setupAdvisorsSheet_(ss);
  sheets.forEach(sheet => styleSheet_(sheet, sheet.getLastColumn()));
  styleSheet_(activity, ACTIVITY_HEADERS.length);
  activity.getRange('A:A').setNumberFormat('dd/mm/yyyy hh:mm');
  activity.getRange('K:K').setNumberFormat('dd/mm/yyyy');
  activity.setFrozenRows(1);
  sheets[0].hideColumns(39, 5);
  sheets[1].getRange('A1').setNote('Cada fila representa un producto, accesorio o servicio incluido en una cotización. Esta hoja se llena automáticamente.');
  styleOpportunitySheet_(sheets[3]);
  migrateOpportunityCategories_(sheets[3]);
  migrateOpportunityTrackerFields_(sheets[3]);
  migrateQuoteCategories_(sheets[0], sheets[1]);
  setupDemoSheet_(ss);
  setupWorkPlan_(ss);
  setupTickets_(ss);
  setupGoalsSheet_(ss);
  setupCommercialConfig_(ss);
  setupPanel_(ss, true);
  invalidateCatalogCache_();
  return ss.getUrl();
}

function migrateItemsSheet_(ss) {
  const legacy = ss.getSheetByName(LEGACY_ITEMS_SHEET);
  if (legacy && !ss.getSheetByName(ITEMS_SHEET)) legacy.setName(ITEMS_SHEET);
}

function migrateOpportunityCategories_(sheet) {
  if (sheet.getLastRow() < 2) return;
  const range = sheet.getRange(2, 20, sheet.getLastRow() - 1, 4);
  const values = range.getValues();
  let changed = false;
  values.forEach(row => {
    const original = String(row[0] || '').trim();
    const lower = original.toLowerCase();
    if (original === 'PRO2') {
      row[0] = 'PRO';
      changed = true;
    } else if (original === 'Academy') {
      row[0] = 'Otros';
      row[3] = row[3] || 'Academy';
      changed = true;
    } else if (lower.indexOf('postventa') === 0) {
      const detail = original.split('·').slice(1).join('·').trim();
      row[0] = detail === 'Actualización' ? 'Upgrade' : 'Otros';
      row[3] = row[3] || detail || 'Postventa';
      changed = true;
    }
  });
  if (changed) range.setValues(values);
}

function migrateOpportunityTrackerFields_(sheet) {
  ensureHeaders_(sheet, OPPORTUNITY_HEADERS);
  if (sheet.getLastRow() < 2) return;
  const rowCount = sheet.getLastRow() - 1;
  const values = sheet.getRange(2, 1, rowCount, OPPORTUNITY_HEADERS.length).getValues();
  let changed = false;
  values.forEach(row => {
    const expectedPaymentDate = row[23] instanceof Date && !Number.isNaN(row[23].getTime()) ? row[23] : row[7];
    if (expectedPaymentDate instanceof Date && !Number.isNaN(expectedPaymentDate.getTime())) {
      if (!(row[23] instanceof Date) || Number.isNaN(row[23].getTime())) { row[23] = expectedPaymentDate; changed = true; }
      const expectedWeek = isoWeekLabel_(expectedPaymentDate);
      const expectedMonth = monthLabel_(expectedPaymentDate);
      if (row[24] !== expectedWeek) { row[24] = expectedWeek; changed = true; }
      if (row[25] !== expectedMonth) { row[25] = expectedMonth; changed = true; }
    }
    const actualIncome = Math.max(0, number_(row[26]));
    if (row[26] !== actualIncome) { row[26] = actualIncome; changed = true; }
    const actualPaymentDate = row[27];
    const actualWeek = actualPaymentDate instanceof Date && !Number.isNaN(actualPaymentDate.getTime()) ? isoWeekLabel_(actualPaymentDate) : '';
    const actualMonth = actualPaymentDate instanceof Date && !Number.isNaN(actualPaymentDate.getTime()) ? monthLabel_(actualPaymentDate) : '';
    if (row[28] !== actualWeek) { row[28] = actualWeek; changed = true; }
    if (row[29] !== actualMonth) { row[29] = actualMonth; changed = true; }
    const pending = Math.max(0, number_(row[9]) - actualIncome);
    if (number_(row[30]) !== pending) { row[30] = pending; changed = true; }
  });
  if (changed) sheet.getRange(2, 1, rowCount, OPPORTUNITY_HEADERS.length).setValues(values);
  setOpportunityTrackerFormulas_(sheet, 2, rowCount);
}

function quoteProductCategory_(payload) {
  const saleScope = normalizeRuleValue_(payload && payload.saleScope);
  const items = payload && Array.isArray(payload.items) ? payload.items : [];
  const text = normalizeRuleValue_([
    payload && payload.packageName,
    saleScope,
    items.map(item => [item.sku, item.name, item.category].join(' ')).join(' ')
  ].join(' '));
  if (text.indexOf('rehab') >= 0) return 'Rehab';
  if (saleScope === 'accessories' || /upgrade|actualiz|accesorio|servicio|postventa/.test(text)) return 'Upgrade';
  if (/pro2|pro 2|pro2s|\bpro\b/.test(text)) return 'PRO';
  return 'Otros';
}

function migrateQuoteCategories_(quotes, items) {
  ensureHeaders_(quotes, QUOTE_HEADERS);
  if (quotes.getLastRow() < 2) return;
  const itemTextByQuote = {};
  if (items && items.getLastRow() >= 2) {
    items.getRange(2, 1, items.getLastRow() - 1, ITEM_HEADERS.length).getValues().forEach(row => {
      const id = String(row[0] || '');
      if (!id) return;
      itemTextByQuote[id] = [itemTextByQuote[id], row[2], row[3], row[4]].filter(Boolean).join(' ');
    });
  }
  const rowCount = quotes.getLastRow() - 1;
  const values = quotes.getRange(2, 1, rowCount, QUOTE_HEADERS.length).getValues();
  let changed = false;
  values.forEach(row => {
    if (String(row[55] || '').trim()) return;
    row[55] = quoteProductCategory_({
      packageName: row[13],
      saleScope: /accesorio|upgrade/i.test(String(row[13] || '')) ? 'accessories' : 'package',
      items: [{ name: itemTextByQuote[String(row[0] || '')] || '' }]
    });
    changed = true;
  });
  if (changed) quotes.getRange(2, 1, rowCount, QUOTE_HEADERS.length).setValues(values);
}

function setupCommercialConfig_(ss) {
  const sheet = ss.getSheetByName(COMMERCIAL_CONFIG_SHEET) || ss.insertSheet(COMMERCIAL_CONFIG_SHEET);
  ensureHeaders_(sheet, COMMERCIAL_CONFIG_HEADERS);
  if (sheet.getLastRow() < 2) {
    sheet.getRange(2, 1, 6, 2).setValues([
      ['Abierta', 0.20],
      ['En seguimiento', 0.40],
      ['Cotización enviada', 0.70],
      ['Ganada', 1.00],
      ['Perdida', 0.00],
      ['Pausada', 0.10]
    ]);
  }
  styleSheet_(sheet, COMMERCIAL_CONFIG_HEADERS.length);
  sheet.getRange('B2:B100').setNumberFormat('0%')
    .setDataValidation(SpreadsheetApp.newDataValidation().requireNumberBetween(0, 1).setAllowInvalid(false).build());
  sheet.getRange('A1').setNote('Las probabilidades alimentan el pipeline ponderado del Dashboard de negociaciones.');
  sheet.getRange('B1').setNote('Usa valores entre 0% y 100%. Puedes modificar estas probabilidades según el proceso comercial de Actipulse.');
  sheet.setColumnWidth(1, 210);
  sheet.setColumnWidth(2, 130);
  return sheet;
}

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Actipulse comercial')
    .addItem('Instrucciones y control de metas', 'openCommercialGuide')
    .addItem('Abrir dashboard de cotizaciones', 'openQuotesDashboard')
    .addItem('Abrir dashboard de negociaciones', 'openOpportunitiesDashboard')
    .addItem('Abrir Tracker', 'openTracker')
    .addItem('Actividad por asesor: demos, negocios y cotizaciones', 'openAdvisorActivity')
    .addItem('Reprogramar pago de un negocio', 'openTrackerPaymentReschedule')
    .addItem('Abrir Seguimientos', 'openFollowUps')
    .addSeparator()
    .addItem('Activar guardado rápido', 'activarModoRapido')
    .addItem('Actualizar dashboards', 'refreshCommercialDashboards')
    .addItem('Verificar dashboards', 'verifyCommercialDashboards')
    .addSeparator()
    .addItem('Configurar acceso', 'configureIntegrationAccess')
    .addItem('Conectar Clientify', 'configureClientifyApiKey')
    .addItem('Activar notas de Clientify', 'activarNotasClientify')
    .addItem('Activar Plan de trabajo', 'activarPlanDeTrabajo')
    .addItem('Activar tickets e incidencias', 'activarTickets')
    .addItem('Actualizar panel de tickets', 'actualizarPanelTickets')
    .addItem('Dar seguimiento a ticket', 'abrirSeguimientoTicket')
    .addItem('Activar seguimiento en Sheets', 'activarSeguimientoTickets')
    .addItem('Aplicar permisos de tickets', 'publicarPermisosTickets')
    .addToUi();
}

function onEdit(e) {
  const sheet = e && e.range ? e.range.getSheet() : null;
  if (!sheet) return;
  if (typeof invalidateCommercialReadCache_ === 'function') invalidateCommercialReadCache_();
  if (sheet.getName() === 'Panel tickets' && ((e.range.getRow() <= 2 && e.range.getLastRow() >= 2 && e.range.getColumn() <= 12 && e.range.getLastColumn() >= 12)||(e.range.getRow()<=6&&e.range.getLastRow()>=5))) {
    const lock = LockService.getScriptLock();
    lock.waitLock(30000);
    try { ticketRefreshDashboard_(e.source); } finally { lock.releaseLock(); }
    return;
  }
  const catalogSheets = [CATALOG_SHEET, PACKAGES_SHEET, FINANCING_SHEET, PROMOTIONS_SHEET, ADVISORS_SHEET];
  if (catalogSheets.indexOf(sheet.getName()) >= 0) invalidateCatalogCache_();
  if (sheet.getName() === 'Cobros tracker') {
    const lock=LockService.getScriptLock();lock.waitLock(20000);
    try { refreshCollectionProjection_(e.source);if(e.source.toast)e.source.toast('Esta hoja es automática. Confirma el pago una sola vez desde Tracker de pagos; no lo captures en ambas hojas.','Cobros sin duplicados',10); } finally {lock.releaseLock();}
    return;
  }
  if (sheet.getName() === OPPORTUNITIES_SHEET && typeof refreshCollectionProjection_ === 'function') refreshCollectionProjection_(e.source);
}

function openQuotesDashboard() {
  return activateDashboard_(PANEL_SHEET);
}

function openOpportunitiesDashboard() {
  return activateDashboard_(OPPORTUNITIES_PANEL_SHEET);
}

function openTracker() {
  return activateDashboard_(TRACKER_SHEET);
}

function openFollowUps() {
  return activateDashboard_(FOLLOW_UP_SHEET);
}

function activateDashboard_(sheetName) {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  setupPanel_(ss, false);
  const sheet = ss.getSheetByName(sheetName);
  if (!sheet) throw new Error('No se encontró el dashboard solicitado. Ejecuta Actualizar dashboards.');
  ss.setActiveSheet(sheet);
  sheet.getRange('A1').activate();
  return ss.getUrl() + '#gid=' + sheet.getSheetId();
}

function actualizarCobrosTracker() {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  getOrCreateSheet_(ss, OPPORTUNITIES_SHEET, OPPORTUNITY_HEADERS);
  refreshCollectionProjection_(ss);
  setupPanel_(ss, false);
  return 'Calendario de cobros y Tracker actualizados. Las metas y los importes históricos se conservan.';
}

function refreshCommercialDashboards() {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  migrateItemsSheet_(ss);
  const quotes = getOrCreateSheet_(ss, QUOTES_SHEET, QUOTE_HEADERS);
  const items = getOrCreateSheet_(ss, ITEMS_SHEET, ITEM_HEADERS);
  const opportunities = getOrCreateSheet_(ss, OPPORTUNITIES_SHEET, OPPORTUNITY_HEADERS);
  setupGoalsSheet_(ss);
  setupCommercialConfig_(ss);
  migrateOpportunityTrackerFields_(opportunities);
  migrateQuoteCategories_(quotes, items);
  setupPanel_(ss, true);
  SpreadsheetApp.flush();
  return ss.getUrl();
}

function verifyCommercialDashboards() {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  setupPanel_(ss, false);
  SpreadsheetApp.flush();
  const checks = [
    [PANEL_SHEET, 'Dashboard de cotizaciones', 2],
    [OPPORTUNITIES_PANEL_SHEET, 'Dashboard de negociaciones', 2],
    [TRACKER_SHEET, 'Tracker', 2]
  ];
  const errors = [];
  checks.forEach(check => {
    const sheet = ss.getSheetByName(check[0]);
    if (!sheet) {
      errors.push('Falta la hoja "' + check[0] + '".');
      return;
    }
    if (String(sheet.getRange('A1').getValue()) !== check[1]) errors.push('El encabezado de "' + check[0] + '" no coincide.');
    if (sheet.getRange('B6').getFormula() === '') errors.push('Los indicadores de "' + check[0] + '" no tienen fórmulas.');
    if (sheet.getCharts().length < check[2]) errors.push('Faltan gráficas en "' + check[0] + '".');
    const type = check[0] === PANEL_SHEET ? 'quotes' : check[0] === OPPORTUNITIES_PANEL_SHEET ? 'opportunities' : 'tracker';
    if (dashboardNeedsBuild_(sheet, type)) errors.push('"' + check[0] + '" requiere actualización.');
  });
  const followUps = ss.getSheetByName(FOLLOW_UP_SHEET);
  if (!followUps) errors.push('Falta la hoja "Seguimientos".');
  else if (followUps.getRange('A1').getNote() !== dashboardVersionNote_('followups')) errors.push('"Seguimientos" requiere actualización.');
  const message = errors.length
    ? 'Se encontraron pendientes:\n\n• ' + errors.join('\n• ') + '\n\nEjecuta “Actualizar dashboards” y vuelve a verificar.'
    : 'Todo está listo. Los dashboards, el Tracker y el centro de Seguimientos están actualizados.';
  SpreadsheetApp.getUi().alert('Verificación del panel comercial', message, SpreadsheetApp.getUi().ButtonSet.OK);
  return { ok: errors.length === 0, errors: errors };
}

function goalCurrencyValidationRuns_(indicators) {
  const runs = [];
  indicators.forEach((row, index) => {
    const type = row[0];
    if (type !== 'Ingresos' && type !== 'Unidades vendidas') return;
    const startRow = index + 2, previous = runs[runs.length - 1];
    if (previous && previous.type === type && previous.startRow + previous.count === startRow) previous.count++;
    else runs.push({ startRow: startRow, count: 1, type: type, options: type === 'Ingresos' ? ['MXN', 'USD'] : ['N/A'] });
  });
  return runs;
}

function setupGoalsSheet_(ss) {
  const sheet = ss.getSheetByName(GOALS_SHEET) || ss.insertSheet(GOALS_SHEET);
  const previousHeaders = sheet.getLastColumn() >= 7
    ? sheet.getRange(1, 1, 1, Math.min(sheet.getLastColumn(), 9)).getValues()[0]
    : [];
  if (previousHeaders[2] === 'Tipo' && previousHeaders[5] === 'Monto' && sheet.getLastRow() >= 2) {
    const legacyRows = sheet.getRange(2, 1, sheet.getLastRow() - 1, 7).getValues();
    const migratedRows = legacyRows.map(row => [
      row[0], row[1], row[2] === 'Cuota individual' ? 'Vendedor' : 'Equipo comercial',
      'Ingresos', 'Todos', row[3], row[4], row[5], row[6]
    ]);
    sheet.clearContents();
    ensureHeaders_(sheet, GOAL_HEADERS);
    if (migratedRows.length) sheet.getRange(2, 1, migratedRows.length, GOAL_HEADERS.length).setValues(migratedRows);
  } else {
    ensureHeaders_(sheet, GOAL_HEADERS);
  }
  if (sheet.getLastRow() < 2) {
    const month = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
    sheet.getRange(2, 1, 10, GOAL_HEADERS.length).setValues([
      [true, month, 'Equipo comercial', 'Ingresos', 'Todos', '', '', '', 'MXN'],
      [true, month, 'Equipo comercial', 'Ingresos', 'Rehab', '', '', '', 'MXN'],
      [true, month, 'Equipo comercial', 'Ingresos', 'PRO', '', '', '', 'MXN'],
      [true, month, 'Equipo comercial', 'Ingresos', 'Upgrade', '', '', '', 'MXN'],
      [true, month, 'Equipo comercial', 'Ingresos', 'Otros', '', '', '', 'MXN'],
      [true, month, 'Equipo comercial', 'Unidades vendidas', 'Rehab', '', '', '', 'N/A'],
      [true, month, 'Equipo comercial', 'Unidades vendidas', 'PRO', '', '', '', 'N/A'],
      [true, month, 'Equipo comercial', 'Unidades vendidas', 'Upgrade', '', '', '', 'N/A'],
      [true, month, 'Equipo comercial', 'Unidades vendidas', 'Otros', '', '', '', 'N/A'],
      [true, month, 'Vendedor', 'Ingresos', 'Todos', '', '', '', 'MXN']
    ]);
  }
  upsertOctober2026TrackerGoals_(sheet);
  styleSheet_(sheet, GOAL_HEADERS.length);
  sheet.getRange('A2:I1000').clearDataValidations();
  sheet.getRange('A2:A1000').setDataValidation(SpreadsheetApp.newDataValidation().requireCheckbox().build());
  sheet.getRange('B2:B1000').setDataValidation(SpreadsheetApp.newDataValidation().requireDate().setAllowInvalid(false).build()).setNumberFormat('mmmm yyyy');
  sheet.getRange('C2:C1000').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['Equipo comercial', 'Vendedor'], true).setAllowInvalid(false).build());
  sheet.getRange('D2:D1000').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['Ingresos', 'Unidades vendidas'], true).setAllowInvalid(false).build());
  sheet.getRange('E2:E1000').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['Todos', 'PRO', 'Rehab', 'Upgrade', 'Academy', 'Otros'], true).setAllowInvalid(false).build());
  sheet.getRange('H2:H1000').setNumberFormat('#,##0.00');
  sheet.getRange('I2:I1000').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['MXN', 'USD', 'N/A'], true).setAllowInvalid(false).build());
  const indicatorRows = sheet.getRange(2, 4, Math.min(sheet.getLastRow(), 1000) - 1, 1).getValues();
  goalCurrencyValidationRuns_(indicatorRows).forEach(run => {
    sheet.getRange(run.startRow, 9, run.count, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(run.options, true).setAllowInvalid(false).build());
  });
  sheet.getRange('A1').setNote('Desmarca una fila para excluirla del panel sin borrarla.');
  sheet.getRange('B1').setNote('Captura cualquier fecha del mes. El panel agrupa por mes completo.');
  sheet.getRange('C1').setNote('Equipo comercial mide la meta general. Vendedor mide una cuota individual.');
  sheet.getRange('D1').setNote('Ingresos usa un monto y moneda. Unidades vendidas cuenta negociaciones ganadas.');
  sheet.getRange('E1').setNote('Todos sirve para la meta general; las demás opciones permiten medir cada línea de producto.');
  sheet.getRange('F1').setNote('Obligatorio únicamente cuando el alcance sea Vendedor. Usa el mismo nombre registrado en Negociaciones.');
  sheet.getRange('H1').setNote('Captura el monto objetivo para Ingresos o la cantidad objetivo para Unidades vendidas.');
  sheet.getRange('I1').setNote('Ingresos requiere MXN o USD. N/A se utiliza únicamente para Unidades vendidas.');
  sheet.setColumnWidth(2, 125);
  sheet.setColumnWidth(3, 150);
  sheet.setColumnWidth(4, 150);
  sheet.setColumnWidth(5, 155);
  sheet.setColumnWidth(6, 190);
  sheet.setColumnWidth(7, 210);
  sheet.setColumnWidth(8, 130);
  sheet.setColumnWidth(9, 95);
  return sheet;
}

function upsertOctober2026TrackerGoals_(sheet) {
  // Distribución limpia: los datos se administran exclusivamente en Sheets.
  return;
}

function setupCatalogSheets_(ss) {
  getOrCreateSheet_(ss, QUOTES_SHEET, QUOTE_HEADERS);
  const existingCatalog = ss.getSheetByName(CATALOG_SHEET);
  const migrateNetCatalog = Boolean(existingCatalog && String(existingCatalog.getRange(1, 7).getValue()).trim() === 'Precio sin IVA');
  const catalog = getOrCreateSheet_(ss, CATALOG_SHEET, CATALOG_HEADERS);
  const packages = getOrCreateSheet_(ss, PACKAGES_SHEET, PACKAGE_HEADERS);
  const financing = getOrCreateSheet_(ss, FINANCING_SHEET, FINANCING_HEADERS);
  const promotions = getOrCreateSheet_(ss, PROMOTIONS_SHEET, PROMOTION_HEADERS);
  seedCatalog_(catalog);
  if (migrateNetCatalog) migrateCatalogPricesToGross_(catalog);
  seedPackages_(packages);
  seedFinancing_(financing);
  [catalog, packages, financing, promotions].forEach(sheet => {
    styleSheet_(sheet, sheet.getLastColumn());
    sheet.getRange(2, 1, Math.max(1, sheet.getMaxRows() - 1), 1)
      .setDataValidation(SpreadsheetApp.newDataValidation().requireCheckbox().build());
  });
  setupPromotionSheet_(promotions);
}

function setupPromotionSheet_(sheet) {
  ensureHeaders_(sheet, PROMOTION_HEADERS);
  sheet.getRange('J2').setFormula('=ARRAYFORMULA(IF(B2:B="","",IF(A2:A<>TRUE,"Inactiva",IF((F2:F<>"")*(F2:F>TODAY()),"Programada",IF((G2:G<>"")*(G2:G<TODAY()),"Vencida","Vigente")))))');
  sheet.getRange('O2').setFormula('=MAP(B2:B,LAMBDA(id,IF(id="","",COUNTIF(Cotizaciones!AX2:AX,"*"&id&"*"))))');
  sheet.getRange('D:D').setNumberFormat('$#,##0.00');
  sheet.getRange('F:G').setNumberFormat('dd/mm/yyyy');
  sheet.getRange('I:I').setNumberFormat('dd/mm/yyyy hh:mm');
  sheet.getRange('M:M').setNumberFormat('0');
  sheet.getRange('N2:N1000').setDataValidation(SpreadsheetApp.newDataValidation().requireCheckbox().build());
  sheet.setColumnWidth(3, 220);
  sheet.setColumnWidth(5, 320);
  sheet.setColumnWidth(6, 110);
  sheet.setColumnWidth(7, 110);
  sheet.setColumnWidth(10, 110);
  sheet.setColumnWidth(11, 210);
  sheet.setColumnWidth(12, 210);
  sheet.setColumnWidth(13, 115);
  sheet.setColumnWidth(14, 100);
  sheet.setColumnWidth(15, 115);
  sheet.getRange('A1:O1').setNotes([[
    'Activa la promoción para publicarla en el cotizador.',
    'Identificador único; no lo reutilices en otra promoción.',
    'Nombre que verá el asesor y el cliente.',
    'Valor comercial de referencia con IVA incluido; no modifica el total.',
    'Condición, alcance o vigencia que aparecerá en la cotización.',
    'Primer día en que podrá seleccionarse. Déjalo vacío para aplicar de inmediato.',
    'Último día en que podrá seleccionarse. Déjalo vacío para vigencia indefinida.',
    'Versión del catálogo de promociones.',
    'Fecha y hora de la última actualización.',
    'Estado calculado automáticamente con base en Activo y las fechas.',
    'Escribe Todos o valores separados por coma: PRO2S Básico, PRO2S Extendido, PRO2S Full, Solo dispositivo, Accesorios.',
    'Escribe Todos o métodos separados por coma: Contado, Financiamiento interno, Financiamiento con aliado, Apartado, Autofinanciamiento.',
    'Cantidad máxima de cotizaciones que pueden usarla. Déjalo vacío o en cero para uso ilimitado.',
    'Activa esta casilla si la promoción puede combinarse con otras promociones publicadas.',
    'Uso calculado a partir de las cotizaciones registradas; no se edita manualmente.'
  ]]);
}

function setupAdvisorsSheet_(ss) {
  const sheet = getOrCreateSheet_(ss, ADVISORS_SHEET, ADVISOR_HEADERS);
  // El directorio de asesores se carga únicamente desde la hoja privada.
  styleSheet_(sheet, ADVISOR_HEADERS.length);
  sheet.getRange('A2:A1000').setDataValidation(SpreadsheetApp.newDataValidation().requireCheckbox().build());
  sheet.getRange('H:H').setNumberFormat('dd/mm/yyyy hh:mm');
  sheet.setColumnWidth(2, 190);
  sheet.setColumnWidth(3, 220);
  sheet.setColumnWidth(4, 130);
  sheet.setColumnWidth(5, 130);
  sheet.setColumnWidth(6, 155);
  return sheet;
}

function migrateCatalogPricesToGross_(sheet) {
  // Distribución limpia: los datos se administran exclusivamente en Sheets.
  return;
}

function seedCatalog_(sheet) {
  // Distribución limpia: los datos se administran exclusivamente en Sheets.
  return;
}

function seedPackages_(sheet) {
  // Distribución limpia: los datos se administran exclusivamente en Sheets.
  return;
}

function seedFinancing_(sheet) {
  // Distribución limpia: los datos se administran exclusivamente en Sheets.
  return;
}

function readCatalog_(ss) {
  const productRows = sheetRows_(ss.getSheetByName(CATALOG_SHEET), CATALOG_HEADERS.length);
  const packageRows = sheetRows_(ss.getSheetByName(PACKAGES_SHEET), PACKAGE_HEADERS.length);
  const financingRows = sheetRows_(ss.getSheetByName(FINANCING_SHEET), FINANCING_HEADERS.length);
  const promotionRows = sheetRows_(ss.getSheetByName(PROMOTIONS_SHEET), PROMOTION_HEADERS.length);
  const today = new Date();

  const products = productRows.filter(row => active_(row[0])).map(row => ({
    active: true, id: String(row[1]), code: String(row[2]), name: String(row[3]),
    category: String(row[4]), description: String(row[5]), price: number_(row[6]), priceIncludesTax: true,
    image: String(row[7] || ''), visual: String(row[8] || ''), option: String(row[9] || ''),
    optionLabel: String(row[10] || '')
  }));
  const packages = packageRows.filter(row => active_(row[0])).map(row => ({
    active: true, key: String(row[1]), name: String(row[2]), device: String(row[3]),
    cashTotal: number_(row[4]), quantities: parseJson_(row[5], {}), features: String(row[6] || '')
  }));
  const financing = financingRows.filter(row => active_(row[0]) && dateIsActive_(row[5], row[6], today)).map(row => ({
    active: true, deviceId: String(row[1]), term: number_(row[2]),
    downPayment: number_(row[3]), total: number_(row[4])
  }));
  const promotions = promotionRows.filter(row => active_(row[0]) && dateIsActive_(row[5], row[6], today)).map(row => ({
    active: true,
    id: String(row[1]),
    name: String(row[2]),
    value: number_(row[3]),
    detail: String(row[4] || ''),
    products: csvList_(row[10]),
    paymentMethods: csvList_(row[11]),
    maxUses: number_(row[12]),
    combinable: active_(row[13]),
    uses: number_(row[14]),
    remainingUses: number_(row[12]) > 0 ? Math.max(0, number_(row[12]) - number_(row[14])) : null
  }));
  const versions = productRows.map(row => String(row[11] || ''))
    .concat(packageRows.map(row => String(row[7] || '')))
    .concat(financingRows.map(row => String(row[7] || '')))
    .concat(promotionRows.map(row => String(row[7] || '')))
    .filter(Boolean).sort();
  return { version: versions.pop() || 'Sin versión', products: products, packages: packages, financing: financing, promotions: promotions };
}

function readAdvisors_(ss) {
  const sheet = ss.getSheetByName(ADVISORS_SHEET);
  if (!sheet) return [];
  return sheetRows_(sheet, ADVISOR_HEADERS.length).filter(row => active_(row[0])).map(row => ({
    name: String(row[1] || ''),
    email: String(row[2] || ''),
    phone: String(row[3] || ''),
    whatsapp: String(row[4] || ''),
    role: String(row[5] || ''),
    id: String(row[6] || '')
  })).filter(advisor => advisor.name);
}

function readQuoteHistory_(ss, limit) {
  const history = getOrCreateSheet_(ss, HISTORY_SHEET, HISTORY_HEADERS);
  const rows = sheetRows_(history, HISTORY_HEADERS.length);
  return rows.slice().sort((a, b) => {
    const left = a[3] instanceof Date ? a[3].getTime() : new Date(a[3] || 0).getTime();
    const right = b[3] instanceof Date ? b[3].getTime() : new Date(b[3] || 0).getTime();
    return right - left;
  }).slice(0, Math.max(1, Number(limit) || 40)).map(row => {
    const payload = parseJson_(row[13], {});
    return {
      id: String(row[0] || ''),
      folio: String(row[1] || ''),
      version: number_(row[2]) || 1,
      date: row[3] instanceof Date ? row[3].toISOString() : String(row[3] || ''),
      status: String(row[4] || ''),
      client: String(row[5] || ''),
      packageName: String(row[6] || ''),
      paymentMethod: String(row[7] || ''),
      total: number_(row[8]),
      currency: String(row[9] || 'MXN'),
      seller: String(row[10] || ''),
      changeReason: String(row[11] || ''),
      user: String(row[12] || ''),
      editorState: payload.editorState || null
    };
  });
}

function validatePromotions_(ss, quotes, payload) {
  const applied = Array.isArray(payload.promotions) ? payload.promotions : [];
  if (!applied.length) return [];
  const manual = applied.filter(promotion => String(promotion.source || '').toLowerCase() === 'manual');
  if (manual.length && String(payload.quoteType || '').toLowerCase().indexOf('especial') !== 0) {
    throw new Error('Las promociones manuales solo pueden usarse en una cotización especial.');
  }
  const promotionRows = sheetRows_(getOrCreateSheet_(ss, PROMOTIONS_SHEET, PROMOTION_HEADERS), PROMOTION_HEADERS.length);
  const today = new Date();
  const published = {};
  promotionRows.forEach(row => { published[String(row[1] || '')] = row; });
  const selectedPublished = applied.filter(promotion => String(promotion.source || '').toLowerCase() !== 'manual');
  if (selectedPublished.length > 1) {
    const nonCombinable = selectedPublished.find(promotion => {
      const row = published[String(promotion.id || '')];
      return row && !active_(row[13]);
    });
    if (nonCombinable) throw new Error('La promoción "' + clean_(nonCombinable.name) + '" no puede combinarse con otra promoción publicada.');
  }
  const productCandidates = [payload.packageName, payload.saleScope]
    .concat((payload.items || []).reduce((all, item) => all.concat([item.sku, item.name, item.category]), []))
    .map(normalizeRuleValue_).filter(Boolean);
  const paymentCandidate = normalizeRuleValue_((payload.commercial || {}).paymentMethod);
  const ids = [];
  selectedPublished.forEach(promotion => {
    const id = String(promotion.id || '').trim();
    const row = published[id];
    if (!id || !row || !active_(row[0]) || !dateIsActive_(row[5], row[6], today)) throw new Error('La promoción "' + clean_(promotion.name) + '" ya no está vigente.');
    const products = csvList_(row[10]).map(normalizeRuleValue_);
    const methods = csvList_(row[11]).map(normalizeRuleValue_);
    const allProducts = !products.length || products.indexOf('todos') >= 0;
    const allMethods = !methods.length || methods.indexOf('todos') >= 0;
    if (!allProducts && !products.some(rule => productCandidates.some(candidate => candidate.indexOf(rule) >= 0 || rule.indexOf(candidate) >= 0))) {
      throw new Error('La promoción "' + clean_(promotion.name) + '" no es compatible con los productos seleccionados.');
    }
    if (!allMethods && methods.indexOf(paymentCandidate) < 0) throw new Error('La promoción "' + clean_(promotion.name) + '" no aplica al método de pago seleccionado.');
    const maxUses = number_(row[12]);
    if (maxUses > 0 && quotePromotionUsage_(quotes, id, payload.id) >= maxUses) throw new Error('La promoción "' + clean_(promotion.name) + '" alcanzó su límite de usos.');
    ids.push(id);
  });
  return ids;
}

function quotePromotionUsage_(quotes, promotionId, excludedQuoteId) {
  if (!quotes || quotes.getLastRow() < 2 || quotes.getLastColumn() < 50) return 0;
  const values = quotes.getRange(2, 1, quotes.getLastRow() - 1, 50).getValues();
  return values.filter(row => String(row[0] || '') !== String(excludedQuoteId || '') && String(row[3] || '') !== 'Cancelada' && csvList_(row[49]).indexOf(String(promotionId)) >= 0).length;
}

function csvList_(value) {
  return String(value || '').split(/[|,;\n]/).map(item => item.trim()).filter(Boolean);
}

function normalizeRuleValue_(value) {
  return String(value || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function setupPanel_(ss, force) {
  getOrCreateSheet_(ss, QUOTES_SHEET, QUOTE_HEADERS);
  const opportunities = getOrCreateSheet_(ss, OPPORTUNITIES_SHEET, OPPORTUNITY_HEADERS);
  getOrCreateSheet_(ss, ACTIVITY_SHEET, ACTIVITY_HEADERS);
  if (force || !ss.getSheetByName(GOALS_SHEET)) setupGoalsSheet_(ss);
  if (force || !ss.getSheetByName(COMMERCIAL_CONFIG_SHEET)) setupCommercialConfig_(ss);
  if (force) migrateOpportunityTrackerFields_(opportunities);

  let quotesPanel = ss.getSheetByName(PANEL_SHEET);
  if (!quotesPanel) {
    const legacy = ss.getSheetByName(LEGACY_PANEL_SHEET);
    quotesPanel = legacy ? legacy.setName(PANEL_SHEET) : ss.insertSheet(PANEL_SHEET);
  }
  const opportunitiesPanel = ss.getSheetByName(OPPORTUNITIES_PANEL_SHEET) || ss.insertSheet(OPPORTUNITIES_PANEL_SHEET);
  const trackerPanel = ss.getSheetByName(TRACKER_SHEET) || ss.insertSheet(TRACKER_SHEET);
  const followUpPanel = ss.getSheetByName(FOLLOW_UP_SHEET) || ss.insertSheet(FOLLOW_UP_SHEET);
  const quoteControls = readDashboardControls_(quotesPanel, ['Todos', 'Borrador', 'Enviada', 'Aceptada', 'Vencida', 'Cancelada']);
  const opportunityControls = readDashboardControls_(opportunitiesPanel, ['Todos', 'Abierta', 'En seguimiento', 'Cotización enviada', 'Ganada', 'Perdida', 'Pausada']);
  const trackerControls = readDashboardControls_(trackerPanel, ['Todos', 'Abierta', 'En seguimiento', 'Cotización enviada', 'Ganada', 'Perdida', 'Pausada']);

  if (force || dashboardNeedsBuild_(quotesPanel, 'quotes')) buildQuotesDashboard_(ss, quotesPanel, opportunitiesPanel, trackerPanel, quoteControls);
  if (force || dashboardNeedsBuild_(opportunitiesPanel, 'opportunities')) buildOpportunitiesDashboard_(ss, opportunitiesPanel, quotesPanel, trackerPanel, opportunityControls);
  if (force || dashboardNeedsBuild_(trackerPanel, 'tracker')) buildTracker_(ss, trackerPanel, quotesPanel, opportunitiesPanel, trackerControls);
  buildFollowUpCenter_(ss, followUpPanel);
  setupAdvisorActivity_(ss);
  setupCommercialGuide_(ss);
}

function dashboardNeedsBuild_(sheet, type) {
  return sheet.getRange('A1').getNote() !== dashboardVersionNote_(type);
}

function dashboardVersionNote_(type) {
  return 'ACTIPULSE_DASHBOARD:' + type + ':' + (type === 'tracker' ? TRACKER_LAYOUT_VERSION : DASHBOARD_LAYOUT_VERSION);
}

function readDashboardControls_(sheet, validStatuses) {
  const month = sheet.getRange('B3').getValue();
  const currency = String(sheet.getRange('D3').getValue() || '').toUpperCase();
  const seller = String(sheet.getRange('F3').getValue() || 'Todos');
  const product = String(sheet.getRange('H3').getValue() || 'Todos');
  const status = String(sheet.getRange('J3').getValue() || 'Todos');
  return {
    month: month instanceof Date && !Number.isNaN(month.getTime()) ? new Date(month.getFullYear(), month.getMonth(), 1) : new Date(new Date().getFullYear(), new Date().getMonth(), 1),
    currency: ['MXN', 'USD'].indexOf(currency) >= 0 ? currency : 'MXN',
    seller: seller || 'Todos',
    product: ['Todos', 'PRO', 'Rehab', 'Upgrade', 'Academy', 'Otros'].indexOf(product) >= 0 ? product : 'Todos',
    status: validStatuses.indexOf(status) >= 0 ? status : 'Todos'
  };
}

function dashboardAdvisorOptions_(ss) {
  const names = ['Todos'];
  const add = value => {
    const name = String(value || '').trim();
    if (name && names.indexOf(name) < 0) names.push(name);
  };
  const advisors = ss.getSheetByName(ADVISORS_SHEET);
  if (advisors && advisors.getLastRow() >= 2) advisors.getRange(2, 2, advisors.getLastRow() - 1, 1).getValues().forEach(row => add(row[0]));
  const quotes = ss.getSheetByName(QUOTES_SHEET);
  if (quotes && quotes.getLastRow() >= 2) quotes.getRange(2, 11, quotes.getLastRow() - 1, 1).getValues().forEach(row => add(row[0]));
  const opportunities = ss.getSheetByName(OPPORTUNITIES_SHEET);
  if (opportunities && opportunities.getLastRow() >= 2) opportunities.getRange(2, 12, opportunities.getLastRow() - 1, 1).getValues().forEach(row => add(row[0]));
  const goals = ss.getSheetByName(GOALS_SHEET);
  if (goals && goals.getLastRow() >= 2) goals.getRange(2, 6, goals.getLastRow() - 1, 1).getValues().forEach(row => add(row[0]));
  return names.sort((a, b) => a === 'Todos' ? -1 : b === 'Todos' ? 1 : a.localeCompare(b));
}

function prepareDashboardSheet_(sheet, title, subtitle, controls, statusOptions, advisorOptions, relatedDashboards, productOptions) {
  if (sheet.getMaxColumns() < 12) sheet.insertColumnsAfter(sheet.getMaxColumns(), 12 - sheet.getMaxColumns());
  sheet.getRange(1, 1, sheet.getMaxRows(), sheet.getMaxColumns()).breakApart();
  sheet.clear();
  sheet.getCharts().forEach(chart => sheet.removeChart(chart));
  sheet.setHiddenGridlines(true);
  sheet.setFrozenRows(3);
  sheet.setTabColor('#18a9d5');
  sheet.showColumns(1, Math.min(12, sheet.getMaxColumns()));
  if (sheet.getMaxColumns() > 12) sheet.hideColumns(13, sheet.getMaxColumns() - 12);
  sheet.setColumnWidths(1, 12, 118);
  sheet.setColumnWidth(2, 145);
  sheet.setColumnWidth(6, 150);
  sheet.setColumnWidth(8, 135);
  sheet.setColumnWidth(10, 145);
  sheet.setColumnWidth(12, 165);
  sheet.setRowHeight(1, 42);
  sheet.setRowHeight(2, 32);
  sheet.setRowHeight(3, 34);

  sheet.getRange('A1:L1').merge().setValue(title).setBackground('#173e57').setFontColor('#ffffff').setFontWeight('bold').setFontSize(18).setVerticalAlignment('middle');
  const dashboardType = title === 'Tracker' ? 'tracker' : title.indexOf('cotizaciones') >= 0 ? 'quotes' : 'opportunities';
  sheet.getRange('A1').setNote(dashboardVersionNote_(dashboardType));
  sheet.getRange('A2:L2').merge().setValue(subtitle).setBackground('#f4f7f8').setFontColor('#5c6570').setFontSize(10).setVerticalAlignment('middle');
  sheet.getRange('A3:J3').setValues([['Mes', controls.month, 'Moneda', controls.currency, 'Asesor', controls.seller, 'Producto', controls.product, 'Estado (tabla)', controls.status]]);
  ['A3', 'C3', 'E3', 'G3', 'I3'].forEach(address => sheet.getRange(address).setFontWeight('bold').setFontColor('#173e57').setBackground('#ffffff'));
  ['B3', 'D3', 'F3', 'H3', 'J3'].forEach(address => sheet.getRange(address).setFontWeight('bold').setBackground('#edf7f9').setBorder(true, true, true, true, false, false, '#c8d9df', SpreadsheetApp.BorderStyle.SOLID));
  sheet.getRange('B3').setNumberFormat('mmmm yyyy').setDataValidation(SpreadsheetApp.newDataValidation().requireDate().setAllowInvalid(false).build()).setNote('Captura cualquier fecha del mes; el dashboard usará el mes completo.');
  sheet.getRange('D3').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['MXN', 'USD'], true).setAllowInvalid(false).build());
  sheet.getRange('F3').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(advisorOptions, true).setAllowInvalid(false).build());
  sheet.getRange('H3').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(productOptions || ['Todos', 'PRO', 'Rehab', 'Upgrade', 'Otros'], true).setAllowInvalid(false).build());
  sheet.getRange('J3').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(statusOptions, true).setAllowInvalid(false).build()).setNote('Este filtro se aplica únicamente a la tabla de seguimiento. Los KPIs mantienen la lectura completa del periodo.');
  const dashboardLinks = (Array.isArray(relatedDashboards) ? relatedDashboards : [relatedDashboards]).filter(Boolean).slice(0, 2);
  dashboardLinks.forEach((dashboard, index) => {
    sheet.getRange(3, 11 + index).setFormula('=HYPERLINK("#gid=' + dashboard.getSheetId() + '","' + dashboard.getName().replace('Dashboard ', '') + ' →")')
      .setBackground(index ? '#6f5186' : '#12678c').setFontColor('#ffffff').setFontWeight('bold').setFontSize(9).setHorizontalAlignment('center');
  });
  sheet.getRange('A1:L100').setVerticalAlignment('middle');
}

function setDashboardKpis_(sheet, labelRow, valueRow, labels, formulas) {
  const pairs = [['A', 'B'], ['C', 'D'], ['E', 'F'], ['G', 'H'], ['I', 'J'], ['K', 'L']];
  pairs.forEach((pair, index) => {
    const labelRange = sheet.getRange(pair[0] + labelRow + ':' + pair[1] + labelRow).merge().setValue(labels[index]);
    const valueRange = sheet.getRange(pair[0] + valueRow + ':' + pair[1] + valueRow).merge().setFormula(formulas[index]);
    labelRange.setBackground('#edf7f9').setFontColor('#173e57').setFontWeight('bold').setFontSize(9).setHorizontalAlignment('center');
    valueRange.setBackground('#ffffff').setFontColor('#201a26').setFontWeight('bold').setFontSize(16).setHorizontalAlignment('center')
      .setBorder(false, true, true, true, false, false, '#d8e1e5', SpreadsheetApp.BorderStyle.SOLID);
  });
  sheet.setRowHeight(labelRow, 24);
  sheet.setRowHeight(valueRow, 38);
}

function dashboardSection_(sheet, range, title) {
  sheet.getRange(range).merge().setValue(title).setBackground('#173e57').setFontColor('#ffffff').setFontWeight('bold').setFontSize(10);
}

function buildFollowUpCenter_(ss, sheet) {
  const quotes = getOrCreateSheet_(ss, QUOTES_SHEET, QUOTE_HEADERS);
  const opportunities = getOrCreateSheet_(ss, OPPORTUNITIES_SHEET, OPPORTUNITY_HEADERS);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const rows = [];
  const addRow = (type, folio, customer, owner, status, dateValue, action, amount, currency) => {
    const date = dateValue instanceof Date ? new Date(dateValue) : new Date(dateValue || '');
    if (Number.isNaN(date.getTime())) return;
    date.setHours(0, 0, 0, 0);
    const days = Math.round((date.getTime() - today.getTime()) / 86400000);
    const priority = days < 0 ? 'Vencido' : days === 0 ? 'Hoy' : days <= 7 ? 'Próximo' : 'Programado';
    rows.push([clean_(type), clean_(folio), clean_(customer), clean_(owner), clean_(status), date, clean_(action), number_(amount), clean_(currency || 'MXN'), priority]);
  };

  if (quotes.getLastRow() >= 2) {
    quotes.getRange(2, 1, quotes.getLastRow() - 1, QUOTE_HEADERS.length).getValues().forEach(row => {
      const status = clean_(row[3]);
      if (['Aceptada', 'Cancelada'].indexOf(status) >= 0) return;
      const followUp = row[37];
      const expiry = row[22];
      const date = followUp || (['Enviada', 'En revisión'].indexOf(status) >= 0 ? expiry : '');
      const action = followUp ? clean_(row[38]) || 'Dar seguimiento a la cotización' : 'Revisar vigencia de la cotización';
      addRow('Cotización', row[2], row[4], row[10], status, date, action, row[20], row[30]);
    });
  }

  if (opportunities.getLastRow() >= 2) {
    opportunities.getRange(2, 1, opportunities.getLastRow() - 1, OPPORTUNITY_HEADERS.length).getValues().forEach(row => {
      const status = clean_(row[3]);
      if (['Ganada', 'Perdida'].indexOf(status) >= 0) return;
      addRow('Negociación', row[2], row[4], row[11], status, row[32], row[31] || 'Dar seguimiento a la negociación', row[9], row[10]);
    });
  }

  rows.sort((a, b) => a[5].getTime() - b[5].getTime());
  const overdue = rows.filter(row => row[9] === 'Vencido').length;
  const dueToday = rows.filter(row => row[9] === 'Hoy').length;
  const nextSeven = rows.filter(row => row[9] === 'Próximo').length;
  const quoteCount = rows.filter(row => row[0] === 'Cotización').length;
  const opportunityCount = rows.filter(row => row[0] === 'Negociación').length;

  if (sheet.getFilter()) sheet.getFilter().remove();
  if (sheet.getMaxColumns() < 10) sheet.insertColumnsAfter(sheet.getMaxColumns(), 10 - sheet.getMaxColumns());
  sheet.getRange(1, 1, sheet.getMaxRows(), sheet.getMaxColumns()).breakApart();
  sheet.clear();
  sheet.setHiddenGridlines(true);
  sheet.setFrozenRows(7);
  sheet.setTabColor('#f1a23a');
  sheet.getRange('A1:J1').merge().setValue('Seguimientos').setBackground('#173e57').setFontColor('#ffffff').setFontWeight('bold').setFontSize(18);
  sheet.getRange('A1').setNote(dashboardVersionNote_('followups'));
  sheet.getRange('A2:J2').merge().setValue('Pendientes de cotizaciones y negociaciones ordenados por la siguiente fecha de acción.').setBackground('#f4f7f8').setFontColor('#5c6570').setFontSize(10);
  const labels = ['Vencidos', 'Para hoy', 'Próximos 7 días', 'Cotizaciones', 'Negociaciones'];
  const values = [overdue, dueToday, nextSeven, quoteCount, opportunityCount];
  [['A','B'],['C','D'],['E','F'],['G','H'],['I','J']].forEach((pair, index) => {
    sheet.getRange(pair[0] + '3:' + pair[1] + '3').merge().setValue(labels[index]).setBackground('#edf7f9').setFontColor('#173e57').setFontWeight('bold').setHorizontalAlignment('center');
    sheet.getRange(pair[0] + '4:' + pair[1] + '4').merge().setValue(values[index]).setBackground('#ffffff').setFontColor('#201a26').setFontWeight('bold').setFontSize(17).setHorizontalAlignment('center').setBorder(false, true, true, true, false, false, '#d8e1e5', SpreadsheetApp.BorderStyle.SOLID);
  });
  sheet.getRange('A6:J6').merge().setValue('Agenda comercial').setBackground('#173e57').setFontColor('#ffffff').setFontWeight('bold');
  sheet.getRange('A7:J7').setValues([['Tipo', 'Folio', 'Cliente o lead', 'Responsable', 'Estado', 'Fecha', 'Próxima acción', 'Monto', 'Moneda', 'Prioridad']]).setBackground('#dff3f7').setFontColor('#173e57').setFontWeight('bold');
  if (rows.length) sheet.getRange(8, 1, rows.length, 10).setValues(rows);
  sheet.getRange('F8:F' + Math.max(8, rows.length + 7)).setNumberFormat('dd/mm/yyyy');
  sheet.getRange('H8:H' + Math.max(8, rows.length + 7)).setNumberFormat('$#,##0.00');
  sheet.getRange('A7:J' + Math.max(8, rows.length + 7)).setWrap(true).setVerticalAlignment('middle');
  sheet.getRange(7, 1, Math.max(2, rows.length + 1), 10).createFilter();
  sheet.setColumnWidths(1, 10, 115);
  sheet.setColumnWidth(2, 165);
  sheet.setColumnWidth(3, 220);
  sheet.setColumnWidth(4, 180);
  sheet.setColumnWidth(7, 280);
  sheet.setConditionalFormatRules([
    SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo('Vencido').setBackground('#fde7e9').setFontColor('#a33a46').setRanges([sheet.getRange('J8:J1000')]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo('Hoy').setBackground('#fff3d6').setFontColor('#8a5b00').setRanges([sheet.getRange('J8:J1000')]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo('Próximo').setBackground('#e8f4f8').setFontColor('#12678c').setRanges([sheet.getRange('J8:J1000')]).build()
  ]);
}

function filteredCountFormula_(idRange, conditions) {
  return '=IFERROR(ROWS(FILTER(' + idRange + ',' + conditions.join(',') + ')),0)';
}

function filteredSumFormula_(valueRange, conditions) {
  return '=IFERROR(SUM(FILTER(' + valueRange + ',' + conditions.join(',') + ')),0)';
}

function filteredMaxFormula_(valueRange, conditions) {
  return '=IFERROR(MAX(FILTER(' + valueRange + ',' + conditions.join(',') + ')),"")';
}

function quoteDashboardConditions_(extra) {
  const end = DASHBOARD_MAX_DATA_ROW;
  const conditions = [
    'Cotizaciones!$AI$2:$AI$' + end + '>=EOMONTH($B$3,-1)+1',
    'Cotizaciones!$AI$2:$AI$' + end + '<EOMONTH($B$3,0)+1',
    'Cotizaciones!$AE$2:$AE$' + end + '=$D$3',
    'IF($F$3="Todos",Cotizaciones!$A$2:$A$' + end + '<>"",Cotizaciones!$K$2:$K$' + end + '=$F$3)',
    'IF($H$3="Todos",Cotizaciones!$A$2:$A$' + end + '<>"",Cotizaciones!$BD$2:$BD$' + end + '=$H$3)'
  ];
  return conditions.concat(extra || []);
}

function opportunityDashboardConditions_(extra) {
  const end = DASHBOARD_MAX_DATA_ROW;
  const conditions = [
    'Negociaciones!$H$2:$H$' + end + '>=EOMONTH($B$3,-1)+1',
    'Negociaciones!$H$2:$H$' + end + '<EOMONTH($B$3,0)+1',
    'Negociaciones!$K$2:$K$' + end + '=$D$3',
    'IF($F$3="Todos",Negociaciones!$A$2:$A$' + end + '<>"",Negociaciones!$L$2:$L$' + end + '=$F$3)',
    'IF($H$3="Todos",Negociaciones!$A$2:$A$' + end + '<>"",Negociaciones!$T$2:$T$' + end + '=$H$3)'
  ];
  return conditions.concat(extra || []);
}

function buildQuotesDashboard_(ss, panel, opportunitiesPanel, trackerPanel, controls) {
  prepareDashboardSheet_(
    panel,
    'Dashboard de cotizaciones',
    'Seguimiento de propuestas, monto cotizado, aceptación, vencimientos y actividad por asesor y producto.',
    controls,
    ['Todos', 'Borrador', 'Enviada', 'Aceptada', 'Vencida', 'Cancelada'],
    dashboardAdvisorOptions_(ss),
    [opportunitiesPanel, trackerPanel]
  );
  const end = DASHBOARD_MAX_DATA_ROW;
  const base = quoteDashboardConditions_();
  const accepted = quoteDashboardConditions_(['Cotizaciones!$D$2:$D$' + end + '="Aceptada"']);
  const sent = quoteDashboardConditions_(['Cotizaciones!$D$2:$D$' + end + '="Enviada"']);
  const expired = quoteDashboardConditions_([
    'Cotizaciones!$W$2:$W$' + end + '<TODAY()', 'Cotizaciones!$W$2:$W$' + end + '>0',
    'Cotizaciones!$D$2:$D$' + end + '<>"Aceptada"', 'Cotizaciones!$D$2:$D$' + end + '<>"Cancelada"'
  ]);
  const followUps = quoteDashboardConditions_([
    'Cotizaciones!$AK$2:$AK$' + end + '<=TODAY()', 'Cotizaciones!$AK$2:$AK$' + end + '>0',
    'Cotizaciones!$D$2:$D$' + end + '<>"Aceptada"', 'Cotizaciones!$D$2:$D$' + end + '<>"Cancelada"'
  ]);
  const expiring = quoteDashboardConditions_([
    'Cotizaciones!$W$2:$W$' + end + '>=TODAY()', 'Cotizaciones!$W$2:$W$' + end + '<=TODAY()+3',
    'Cotizaciones!$D$2:$D$' + end + '<>"Aceptada"', 'Cotizaciones!$D$2:$D$' + end + '<>"Cancelada"'
  ]);
  const special = quoteDashboardConditions_(['Cotizaciones!$AD$2:$AD$' + end + '="Especial"']);

  setDashboardKpis_(panel, 5, 6,
    ['Cotizaciones', 'Valor cotizado', 'Ticket promedio', 'Enviadas', 'Aceptadas', 'Vencidas'],
    [
      filteredCountFormula_('Cotizaciones!$A$2:$A$' + end, base),
      filteredSumFormula_('Cotizaciones!$U$2:$U$' + end, base),
      '=IF(A6=0,0,C6/A6)',
      filteredCountFormula_('Cotizaciones!$A$2:$A$' + end, sent),
      filteredCountFormula_('Cotizaciones!$A$2:$A$' + end, accepted),
      filteredCountFormula_('Cotizaciones!$A$2:$A$' + end, expired)
    ]
  );
  setDashboardKpis_(panel, 8, 9,
    ['Monto aceptado', 'Tasa de aceptación', 'Seguimientos vencidos', 'Vencen en 3 días', 'Cotizaciones especiales', 'Última sincronización'],
    [
      filteredSumFormula_('Cotizaciones!$U$2:$U$' + end, accepted),
      '=IF(A6=0,0,I6/A6)',
      filteredCountFormula_('Cotizaciones!$A$2:$A$' + end, followUps),
      filteredCountFormula_('Cotizaciones!$A$2:$A$' + end, expiring),
      filteredCountFormula_('Cotizaciones!$A$2:$A$' + end, special),
      filteredMaxFormula_('Cotizaciones!$BC$2:$BC$' + end, base)
    ]
  );
  panel.getRange('C6:F6').setNumberFormat('$#,##0.00');
  panel.getRange('A9:B9').setNumberFormat('$#,##0.00');
  panel.getRange('C9:D9').setNumberFormat('0.0%');
  panel.getRange('K9:L9').setNumberFormat('dd/mm/yyyy hh:mm');

  dashboardSection_(panel, 'A25:C25', 'Cotización por asesor');
  dashboardSection_(panel, 'E25:G25', 'Cotización por producto');
  dashboardSection_(panel, 'I25:K25', 'Distribución por estado');
  panel.getRange('A26').setFormula('=QUERY(Cotizaciones!A1:BD' + end + ',"select K,count(A),sum(U) where AI >= date \'"&TEXT(EOMONTH($B$3,-1)+1,"yyyy-mm-dd")&"\' and AI < date \'"&TEXT(EOMONTH($B$3,0)+1,"yyyy-mm-dd")&"\' and AE = \'"&$D$3&"\' and K is not null"&IF($F$3="Todos",""," and K = \'"&SUBSTITUTE($F$3,"\'","\'\'")&"\'")&IF($H$3="Todos",""," and BD = \'"&$H$3&"\'")&" group by K order by sum(U) desc label K \'Asesor\',count(A) \'Cotizaciones\',sum(U) \'Monto\'",1)');
  panel.getRange('E26:G26').setValues([['Producto', 'Cotizaciones', 'Monto']]).setFontWeight('bold').setBackground('#edf7f9');
  panel.getRange('E27:E30').setValues([['PRO'], ['Rehab'], ['Upgrade'], ['Otros']]).setFontWeight('bold');
  [27, 28, 29, 30].forEach(row => {
    const categoryConditions = quoteDashboardConditions_(['Cotizaciones!$BD$2:$BD$' + end + '=$E' + row]);
    panel.getRange('F' + row).setFormula(filteredCountFormula_('Cotizaciones!$A$2:$A$' + end, categoryConditions));
    panel.getRange('G' + row).setFormula(filteredSumFormula_('Cotizaciones!$U$2:$U$' + end, categoryConditions));
  });
  panel.getRange('I26:K26').setValues([['Estado', 'Cotizaciones', 'Monto']]).setFontWeight('bold').setBackground('#edf7f9');
  panel.getRange('I27:I31').setValues([['Borrador'], ['Enviada'], ['Aceptada'], ['Vencida'], ['Cancelada']]).setFontWeight('bold');
  [27, 28, 29, 30, 31].forEach(row => {
    const status = '= $I' + row;
    const statusConditions = row === 30 ? expired : quoteDashboardConditions_(['Cotizaciones!$D$2:$D$' + end + status]);
    panel.getRange('J' + row).setFormula(filteredCountFormula_('Cotizaciones!$A$2:$A$' + end, statusConditions));
    panel.getRange('K' + row).setFormula(filteredSumFormula_('Cotizaciones!$U$2:$U$' + end, statusConditions));
  });
  panel.getRange('C26:C40').setNumberFormat('$#,##0.00');
  panel.getRange('G27:G30').setNumberFormat('$#,##0.00');
  panel.getRange('K27:K31').setNumberFormat('$#,##0.00');

  dashboardSection_(panel, 'A34:J34', 'Seguimiento de cotizaciones');
  panel.getRange('A35').setFormula('=QUERY(Cotizaciones!A1:BD' + end + ',"select C,E,K,BD,D,U,W,AK,BA,AY where AI >= date \'"&TEXT(EOMONTH($B$3,-1)+1,"yyyy-mm-dd")&"\' and AI < date \'"&TEXT(EOMONTH($B$3,0)+1,"yyyy-mm-dd")&"\' and AE = \'"&$D$3&"\'"&IF($F$3="Todos",""," and K = \'"&SUBSTITUTE($F$3,"\'","\'\'")&"\'")&IF($H$3="Todos",""," and BD = \'"&$H$3&"\'")&IF($J$3="Todos",""," and D = \'"&$J$3&"\'")&" order by AK asc,W asc label C \'Folio\',E \'Cliente\',K \'Asesor\',BD \'Producto\',D \'Estado\',U \'Total\',W \'Vencimiento\',AK \'Seguimiento\',BA \'Creado por\',AY \'Clientify\'",1)');
  panel.getRange('F36:F1000').setNumberFormat('$#,##0.00');
  panel.getRange('G36:H1000').setNumberFormat('dd/mm/yyyy');
  panel.getRange('A35:J1000').setWrap(true);

  const statusChart = panel.newChart().setChartType(Charts.ChartType.COLUMN).addRange(panel.getRange('I26:J31')).setPosition(11, 1, 0, 0)
    .setOption('title', 'Cotizaciones por estado').setOption('legend', { position: 'none' }).setOption('colors', ['#18a9d5'])
    .setOption('backgroundColor', '#ffffff').setOption('height', 280).setOption('width', 620).build();
  const productChart = panel.newChart().setChartType(Charts.ChartType.BAR).addRange(panel.getRange('E26:E30')).addRange(panel.getRange('G26:G30')).setPosition(11, 7, 0, 0)
    .setOption('title', 'Monto cotizado por producto').setOption('legend', { position: 'none' }).setOption('colors', ['#6f5186'])
    .setOption('backgroundColor', '#ffffff').setOption('height', 280).setOption('width', 620).build();
  panel.insertChart(statusChart);
  panel.insertChart(productChart);

  panel.setConditionalFormatRules([
    SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo('Aceptada').setBackground('#e6f4ea').setFontColor('#246b45').setRanges([panel.getRange('E36:E1000')]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo('Enviada').setBackground('#e8f4f8').setFontColor('#12678c').setRanges([panel.getRange('E36:E1000')]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo('Vencida').setBackground('#fde7e9').setFontColor('#a33a46').setRanges([panel.getRange('E36:E1000')]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied('=AND($G36<TODAY(),$G36<>"",$E36<>"Aceptada",$E36<>"Cancelada")').setBackground('#fde7e9').setRanges([panel.getRange('G36:G1000')]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied('=AND($H36<=TODAY(),$H36<>"",$E36<>"Aceptada",$E36<>"Cancelada")').setBackground('#fff3d6').setRanges([panel.getRange('H36:H1000')]).build()
  ]);
}

function opportunityGoalFormula_() {
  const common = `'Metas comerciales'!A2:A,TRUE,'Metas comerciales'!B2:B,">="&EOMONTH($B$3,-1)+1,'Metas comerciales'!B2:B,"<"&EOMONTH($B$3,0)+1,'Metas comerciales'!D2:D,"Ingresos",'Metas comerciales'!I2:I,$D$3`;
  const teamTotal = `SUMIFS('Metas comerciales'!H2:H,${common},'Metas comerciales'!C2:C,"Equipo comercial",'Metas comerciales'!E2:E,"Todos")`;
  const teamProduct = `SUMIFS('Metas comerciales'!H2:H,${common},'Metas comerciales'!C2:C,"Equipo comercial",'Metas comerciales'!E2:E,$H$3)`;
  const sellerSelected = `SUMIFS('Metas comerciales'!H2:H,${common},'Metas comerciales'!C2:C,"Vendedor",'Metas comerciales'!F2:F,$F$3,'Metas comerciales'!E2:E,IF($H$3="Todos","Todos",$H$3))`;
  const sellerTotal = `SUMIFS('Metas comerciales'!H2:H,${common},'Metas comerciales'!C2:C,"Vendedor",'Metas comerciales'!F2:F,$F$3,'Metas comerciales'!E2:E,"Todos")`;
  const products = `SUM(SUMIFS('Metas comerciales'!H2:H,${common},'Metas comerciales'!C2:C,"Equipo comercial",'Metas comerciales'!E2:E,{"PRO","Rehab","Upgrade","Academy","Otros"}))`;
  return '=IF($F$3="Todos",IF($H$3="Todos",IF(' + teamTotal + '>0,' + teamTotal + ',' + products + '),' + teamProduct + '),IF(' + sellerSelected + '>0,' + sellerSelected + ',' + sellerTotal + '))';
}

function opportunityWeightedPipelineFormula_(conditions) {
  const end = DASHBOARD_MAX_DATA_ROW;
  const weightedAmount = 'Negociaciones!$J$2:$J$' + end + '*IFNA(VLOOKUP(Negociaciones!$D$2:$D$' + end + ',\'' + COMMERCIAL_CONFIG_SHEET + '\'!$A$2:$B$20,2,FALSE),0)';
  return '=IFERROR(SUM(FILTER(' + weightedAmount + ',' + conditions.join(',') + ')),0)';
}

function buildOpportunitiesDashboard_(ss, panel, quotesPanel, trackerPanel, controls) {
  prepareDashboardSheet_(
    panel,
    'Dashboard de negociaciones',
    'Pipeline comercial, cierres previstos, resultados por asesor, metas y prioridades de seguimiento.',
    controls,
    ['Todos', 'Abierta', 'En seguimiento', 'Cotización enviada', 'Ganada', 'Perdida', 'Pausada'],
    dashboardAdvisorOptions_(ss),
    [quotesPanel, trackerPanel]
  );
  const end = DASHBOARD_MAX_DATA_ROW;
  const base = opportunityDashboardConditions_();
  const open = opportunityDashboardConditions_([
    'Negociaciones!$D$2:$D$' + end + '<>"Ganada"', 'Negociaciones!$D$2:$D$' + end + '<>"Perdida"'
  ]);
  const won = opportunityDashboardConditions_(['Negociaciones!$D$2:$D$' + end + '="Ganada"']);
  const lost = opportunityDashboardConditions_(['Negociaciones!$D$2:$D$' + end + '="Perdida"']);
  const nextSevenDays = opportunityDashboardConditions_([
    'Negociaciones!$H$2:$H$' + end + '>=TODAY()', 'Negociaciones!$H$2:$H$' + end + '<=TODAY()+7',
    'Negociaciones!$D$2:$D$' + end + '<>"Ganada"', 'Negociaciones!$D$2:$D$' + end + '<>"Perdida"'
  ]);
  const stale = opportunityDashboardConditions_([
    'Negociaciones!$S$2:$S$' + end + '<TODAY()-7', 'Negociaciones!$S$2:$S$' + end + '>0',
    'Negociaciones!$D$2:$D$' + end + '<>"Ganada"', 'Negociaciones!$D$2:$D$' + end + '<>"Perdida"'
  ]);

  setDashboardKpis_(panel, 5, 6,
    ['Negociaciones abiertas', 'Pipeline abierto', 'Pipeline ponderado', 'Monto ganado', 'Conversión', 'Avance de meta'],
    [
      filteredCountFormula_('Negociaciones!$A$2:$A$' + end, open),
      filteredSumFormula_('Negociaciones!$J$2:$J$' + end, open),
      opportunityWeightedPipelineFormula_(open),
      filteredSumFormula_('Negociaciones!$J$2:$J$' + end, won),
      '=IF(' + filteredCountFormula_('Negociaciones!$A$2:$A$' + end, won).slice(1) + '+' + filteredCountFormula_('Negociaciones!$A$2:$A$' + end, lost).slice(1) + '=0,0,' + filteredCountFormula_('Negociaciones!$A$2:$A$' + end, won).slice(1) + '/(' + filteredCountFormula_('Negociaciones!$A$2:$A$' + end, won).slice(1) + '+' + filteredCountFormula_('Negociaciones!$A$2:$A$' + end, lost).slice(1) + '))',
      '=IF(A9=0,0,G6/A9)'
    ]
  );
  setDashboardKpis_(panel, 8, 9,
    ['Meta mensual', 'Brecha por cubrir', 'Cierres próximos 7 días', 'Sin actualizar 7 días', 'Negociaciones ganadas', 'Última actualización'],
    [
      opportunityGoalFormula_(),
      '=MAX(A9-G6,0)',
      filteredCountFormula_('Negociaciones!$A$2:$A$' + end, nextSevenDays),
      filteredCountFormula_('Negociaciones!$A$2:$A$' + end, stale),
      filteredCountFormula_('Negociaciones!$A$2:$A$' + end, won),
      filteredMaxFormula_('Negociaciones!$S$2:$S$' + end, base)
    ]
  );
  panel.getRange('C6:H6').setNumberFormat('$#,##0.00');
  panel.getRange('I6:L6').setNumberFormat('0.0%');
  panel.getRange('A9:D9').setNumberFormat('$#,##0.00');
  panel.getRange('K9:L9').setNumberFormat('dd/mm/yyyy hh:mm');

  dashboardSection_(panel, 'A25:C25', 'Pipeline por etapa');
  dashboardSection_(panel, 'E25:G25', 'Cierres previstos por semana');
  panel.getRange('A26:C26').setValues([['Etapa', 'Negociaciones', 'Monto']]).setFontWeight('bold').setBackground('#edf7f9');
  panel.getRange('A27:A32').setValues([['Abierta'], ['En seguimiento'], ['Cotización enviada'], ['Ganada'], ['Perdida'], ['Pausada']]).setFontWeight('bold');
  [27, 28, 29, 30, 31, 32].forEach(row => {
    const stageConditions = opportunityDashboardConditions_(['Negociaciones!$D$2:$D$' + end + '=$A' + row]);
    panel.getRange('B' + row).setFormula(filteredCountFormula_('Negociaciones!$A$2:$A$' + end, stageConditions));
    panel.getRange('C' + row).setFormula(filteredSumFormula_('Negociaciones!$J$2:$J$' + end, stageConditions));
  });
  panel.getRange('E26').setFormula('=QUERY(Negociaciones!A1:W' + end + ',"select N,count(A),sum(J) where H >= date \'"&TEXT(EOMONTH($B$3,-1)+1,"yyyy-mm-dd")&"\' and H < date \'"&TEXT(EOMONTH($B$3,0)+1,"yyyy-mm-dd")&"\' and K = \'"&$D$3&"\' and D <> \'Perdida\'"&IF($F$3="Todos",""," and L = \'"&SUBSTITUTE($F$3,"\'","\'\'")&"\'")&IF($H$3="Todos",""," and T = \'"&$H$3&"\'")&" group by N order by N label N \'Semana\',count(A) \'Negociaciones\',sum(J) \'Monto\'",1)');
  panel.getRange('C27:C32').setNumberFormat('$#,##0.00');
  panel.getRange('G26:G40').setNumberFormat('$#,##0.00');

  dashboardSection_(panel, 'A35:E35', 'Desempeño por vendedor');
  panel.getRange('A36').setFormula('=QUERY(Negociaciones!A1:W' + end + ',"select L where H >= date \'"&TEXT(EOMONTH($B$3,-1)+1,"yyyy-mm-dd")&"\' and H < date \'"&TEXT(EOMONTH($B$3,0)+1,"yyyy-mm-dd")&"\' and K = \'"&$D$3&"\' and L is not null"&IF($F$3="Todos",""," and L = \'"&SUBSTITUTE($F$3,"\'","\'\'")&"\'")&IF($H$3="Todos",""," and T = \'"&$H$3&"\'")&" group by L order by L label L \'Vendedor\'",1)');
  panel.getRange('B36').setFormula('={"Pipeline abierto";MAP(A37:A60,LAMBDA(vendedor,IF(vendedor="","",SUMIFS(Negociaciones!J2:J,Negociaciones!L2:L,vendedor,Negociaciones!H2:H,">="&EOMONTH($B$3,-1)+1,Negociaciones!H2:H,"<"&EOMONTH($B$3,0)+1,Negociaciones!K2:K,$D$3,Negociaciones!D2:D,"<>Ganada",Negociaciones!D2:D,"<>Perdida",Negociaciones!T2:T,IF($H$3="Todos","*",$H$3)))))}');
  panel.getRange('C36').setFormula('={"Monto ganado";MAP(A37:A60,LAMBDA(vendedor,IF(vendedor="","",SUMIFS(Negociaciones!J2:J,Negociaciones!L2:L,vendedor,Negociaciones!H2:H,">="&EOMONTH($B$3,-1)+1,Negociaciones!H2:H,"<"&EOMONTH($B$3,0)+1,Negociaciones!K2:K,$D$3,Negociaciones!D2:D,"Ganada",Negociaciones!T2:T,IF($H$3="Todos","*",$H$3)))))}');
  panel.getRange('D36').setFormula('={"Cuota";MAP(A37:A60,LAMBDA(vendedor,IF(vendedor="","",SUMIFS(\'Metas comerciales\'!H2:H,\'Metas comerciales\'!A2:A,TRUE,\'Metas comerciales\'!B2:B,">="&EOMONTH($B$3,-1)+1,\'Metas comerciales\'!B2:B,"<"&EOMONTH($B$3,0)+1,\'Metas comerciales\'!C2:C,"Vendedor",\'Metas comerciales\'!D2:D,"Ingresos",\'Metas comerciales\'!F2:F,vendedor,\'Metas comerciales\'!I2:I,$D$3,\'Metas comerciales\'!E2:E,"Todos"))))}');
  panel.getRange('E36').setFormula('={"Avance";ARRAYFORMULA(IF(A37:A60="","",IF(D37:D60=0,"",C37:C60/D37:D60)))}');
  panel.getRange('B37:D60').setNumberFormat('$#,##0.00');
  panel.getRange('E37:E60').setNumberFormat('0.0%');

  dashboardSection_(panel, 'A47:L47', 'Negociaciones del periodo');
  panel.getRange('A48').setFormula('=QUERY(Negociaciones!A1:W' + end + ',"select C,E,T,D,H,N,I,J,K,L,S,U where H >= date \'"&TEXT(EOMONTH($B$3,-1)+1,"yyyy-mm-dd")&"\' and H < date \'"&TEXT(EOMONTH($B$3,0)+1,"yyyy-mm-dd")&"\' and K = \'"&$D$3&"\'"&IF($F$3="Todos",""," and L = \'"&SUBSTITUTE($F$3,"\'","\'\'")&"\'")&IF($H$3="Todos",""," and T = \'"&$H$3&"\'")&IF($J$3="Todos",""," and D = \'"&$J$3&"\'")&" order by H asc label C \'Folio\',E \'Lead\',T \'Producto\',D \'Etapa\',H \'Cierre\',N \'Semana\',I \'Pago\',J \'Monto\',K \'Moneda\',L \'Asesor\',S \'Actualización\',U \'Clientify\'",1)');
  panel.getRange('H49:H1000').setNumberFormat('$#,##0.00');
  panel.getRange('E49:E1000').setNumberFormat('dd/mm/yyyy');
  panel.getRange('K49:K1000').setNumberFormat('dd/mm/yyyy hh:mm');
  panel.getRange('A48:L1000').setWrap(true);

  const stageChart = panel.newChart().setChartType(Charts.ChartType.BAR).addRange(panel.getRange('A26:B32')).setPosition(11, 1, 0, 0)
    .setOption('title', 'Negociaciones por etapa').setOption('legend', { position: 'none' }).setOption('colors', ['#18a9d5'])
    .setOption('backgroundColor', '#ffffff').setOption('height', 280).setOption('width', 620).build();
  const weekChart = panel.newChart().setChartType(Charts.ChartType.COLUMN).addRange(panel.getRange('E26:F40')).setPosition(11, 7, 0, 0)
    .setOption('title', 'Cierres previstos por semana').setOption('legend', { position: 'none' }).setOption('colors', ['#6f5186'])
    .setOption('backgroundColor', '#ffffff').setOption('height', 280).setOption('width', 620).build();
  panel.insertChart(stageChart);
  panel.insertChart(weekChart);

  panel.setConditionalFormatRules([
    SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo('Ganada').setBackground('#e6f4ea').setFontColor('#246b45').setRanges([panel.getRange('D49:D1000')]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo('Perdida').setBackground('#fde7e9').setFontColor('#a33a46').setRanges([panel.getRange('D49:D1000')]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo('Cotización enviada').setBackground('#e8f4f8').setFontColor('#12678c').setRanges([panel.getRange('D49:D1000')]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied('=AND($E49<TODAY(),$E49<>"",$D49<>"Ganada",$D49<>"Perdida")').setBackground('#fff3d6').setRanges([panel.getRange('E49:E1000')]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenNumberGreaterThanOrEqualTo(1).setBackground('#e6f4ea').setFontColor('#246b45').setRanges([panel.getRange('E37:E60')]).build()
  ]);
}

function trackerExpectedConditions_(extra) {
  const end = DASHBOARD_MAX_DATA_ROW;
  const conditions = [
    'Negociaciones!$X$2:$X$' + end + '>=EOMONTH($B$3,-1)+1',
    'Negociaciones!$X$2:$X$' + end + '<EOMONTH($B$3,0)+1',
    'Negociaciones!$K$2:$K$' + end + '=$D$3',
    'IF($F$3="Todos",Negociaciones!$A$2:$A$' + end + '<>"",Negociaciones!$L$2:$L$' + end + '=$F$3)',
    trackerProductArrayCondition_(end)
  ];
  return conditions.concat(extra || []);
}

function trackerActualConditions_(extra) {
  const end = DASHBOARD_MAX_DATA_ROW;
  const conditions = [
    'Negociaciones!$AB$2:$AB$' + end + '>=EOMONTH($B$3,-1)+1',
    'Negociaciones!$AB$2:$AB$' + end + '<EOMONTH($B$3,0)+1',
    'Negociaciones!$K$2:$K$' + end + '=$D$3',
    'IF($F$3="Todos",Negociaciones!$A$2:$A$' + end + '<>"",Negociaciones!$L$2:$L$' + end + '=$F$3)',
    trackerProductArrayCondition_(end)
  ];
  return conditions.concat(extra || []);
}

function trackerProductArrayCondition_(end) {
  return 'IF($H$3="Todos",Negociaciones!$A$2:$A$' + end + '<>"",IF($H$3="Academy",(Negociaciones!$T$2:$T$' + end + '="Otros")*(Negociaciones!$W$2:$W$' + end + '="Academy"),IF($H$3="Otros",(Negociaciones!$T$2:$T$' + end + '="Otros")*(Negociaciones!$W$2:$W$' + end + '<>"Academy"),Negociaciones!$T$2:$T$' + end + '=$H$3)))';
}

function buildTracker_(ss, panel, quotesPanel, opportunitiesPanel, controls) {
  prepareDashboardSheet_(
    panel,
    'Tracker',
    'Metas mensuales, cuotas por asesor, cobros esperados, ingreso real y unidades cerradas por producto.',
    controls,
    ['Todos', 'Abierta', 'En seguimiento', 'Cotización enviada', 'Ganada', 'Perdida', 'Pausada'],
    dashboardAdvisorOptions_(ss),
    [opportunitiesPanel, quotesPanel],
    ['Todos', 'PRO', 'Rehab', 'Upgrade', 'Academy', 'Otros']
  );
  const end = DASHBOARD_MAX_DATA_ROW;
  const productQuery = '&IF($H$3="Todos","",IF($H$3="Academy"," and T = \'Otros\' and W = \'Academy\'",IF($H$3="Otros"," and T = \'Otros\' and (W <> \'Academy\' or W is null)"," and T = \'"&$H$3&"\'")))';
  const selectedProductFilter = trackerProductArrayCondition_(end);
  const expected = trackerExpectedConditions_(['Negociaciones!$D$2:$D$' + end + '<>"Perdida"']);
  const actual = trackerActualConditions_(['Negociaciones!$AA$2:$AA$' + end + '>0']);
  const overdue = trackerExpectedConditions_([
    'Negociaciones!$D$2:$D$' + end + '<>"Perdida"',
    'Negociaciones!$X$2:$X$' + end + '<TODAY()',
    'Negociaciones!$AE$2:$AE$' + end + '>0'
  ]);
  const nextSevenDays = trackerExpectedConditions_([
    'Negociaciones!$D$2:$D$' + end + '<>"Perdida"',
    'Negociaciones!$X$2:$X$' + end + '>=TODAY()',
    'Negociaciones!$X$2:$X$' + end + '<=TODAY()+7',
    'Negociaciones!$AE$2:$AE$' + end + '>0'
  ]);

  setDashboardKpis_(panel, 5, 6,
    ['Meta mensual', 'Monto negociado', 'Ingreso real', 'Cumplimiento', 'Brecha de meta', 'Saldo por cobrar'],
    [
      opportunityGoalFormula_(),
      filteredSumFormula_('Negociaciones!$J$2:$J$' + end, expected),
      filteredSumFormula_('Negociaciones!$AA$2:$AA$' + end, actual),
      '=IF(A6=0,0,E6/A6)',
      '=MAX(A6-E6,0)',
      filteredSumFormula_('Negociaciones!$AE$2:$AE$' + end, expected)
    ]
  );
  setDashboardKpis_(panel, 8, 9,
    ['Cobros esperados', 'Pagos registrados', 'Vencidos con saldo', 'Cobros próximos 7 días', 'Ticket promedio', 'Última actualización'],
    [
      filteredCountFormula_('Negociaciones!$A$2:$A$' + end, expected),
      filteredCountFormula_('Negociaciones!$A$2:$A$' + end, actual),
      filteredCountFormula_('Negociaciones!$A$2:$A$' + end, overdue),
      filteredCountFormula_('Negociaciones!$A$2:$A$' + end, nextSevenDays),
      '=IF(A9=0,0,C6/A9)',
      filteredMaxFormula_('Negociaciones!$S$2:$S$' + end, expected)
    ]
  );
  panel.getRange('A6:F6').setNumberFormat('$#,##0.00');
  panel.getRange('G6:H6').setNumberFormat('0.0%');
  panel.getRange('I6:L6').setNumberFormat('$#,##0.00');
  panel.getRange('A9:H9').setNumberFormat('0');
  panel.getRange('I9:J9').setNumberFormat('$#,##0.00');
  panel.getRange('K9:L9').setNumberFormat('dd/mm/yyyy hh:mm');

  dashboardSection_(panel, 'A25:D25', 'Cobro esperado por semana');
  dashboardSection_(panel, 'E25:H25', 'Ingreso real por semana');
  panel.getRange('A26').setFormula('=IFERROR(QUERY(Negociaciones!A1:AE' + end + ',"select Y,sum(J),sum(AE) where X >= date \'"&TEXT(EOMONTH($B$3,-1)+1,"yyyy-mm-dd")&"\' and X < date \'"&TEXT(EOMONTH($B$3,0)+1,"yyyy-mm-dd")&"\' and K = \'"&$D$3&"\' and D <> \'Perdida\'"&IF($F$3="Todos",""," and L = \'"&SUBSTITUTE($F$3,"\'","\'\'")&"\'")' + productQuery + '&" group by Y order by Y label Y \'Semana\',sum(J) \'Monto negociado\',sum(AE) \'Saldo pendiente\'",1),{"Semana","Monto negociado","Saldo pendiente"})');
  panel.getRange('D26').setFormula('={"Estado";MAP(A27:A34,B27:B34,LAMBDA(semana,esperado,IF(semana="","",LET(real,IFNA(VLOOKUP(semana,$E$27:$G$34,3,FALSE),0),IF(real>=esperado,"Cumplido",IF(real>0,"Parcial","Pendiente"))))))}');
  panel.getRange('E26').setFormula('=IFERROR(QUERY(Negociaciones!A1:AE' + end + ',"select AC,count(A),sum(AA) where AB >= date \'"&TEXT(EOMONTH($B$3,-1)+1,"yyyy-mm-dd")&"\' and AB < date \'"&TEXT(EOMONTH($B$3,0)+1,"yyyy-mm-dd")&"\' and K = \'"&$D$3&"\' and AA > 0"&IF($F$3="Todos",""," and L = \'"&SUBSTITUTE($F$3,"\'","\'\'")&"\'")' + productQuery + '&" group by AC order by AC label AC \'Semana\',count(A) \'Pagos\',sum(AA) \'Ingreso real\'",1),{"Semana","Pagos","Ingreso real"})');
  panel.getRange('B26:C40').setNumberFormat('$#,##0.00');
  panel.getRange('G26:G40').setNumberFormat('$#,##0.00');

  dashboardSection_(panel, 'A35:I35', 'Cumplimiento por asesor');
  // Include actual activity even when no monthly goal has been configured.
  panel.getRange('A36').setFormula(trackerAdvisorListFormula_());
  panel.getRange('B36').setFormula('={"Cuota unidades";MAP(A37:A60,LAMBDA(asesor,IF(asesor="","",SUMIFS(\'Metas comerciales\'!H2:H,\'Metas comerciales\'!A2:A,TRUE,\'Metas comerciales\'!B2:B,">="&EOMONTH($B$3,-1)+1,\'Metas comerciales\'!B2:B,"<"&EOMONTH($B$3,0)+1,\'Metas comerciales\'!C2:C,"Vendedor",\'Metas comerciales\'!D2:D,"Unidades vendidas",\'Metas comerciales\'!F2:F,asesor,\'Metas comerciales\'!E2:E,IF($H$3="Todos","*",$H$3)))))}');
  panel.getRange('C36').setFormula('={"Unidades cerradas";MAP(A37:A60,LAMBDA(asesor,IF(asesor="","",IFERROR(ROWS(FILTER(Negociaciones!A2:A' + end + ',Negociaciones!A2:A' + end + '<>"",Negociaciones!L2:L' + end + '=asesor,Negociaciones!D2:D' + end + '="Ganada",Negociaciones!H2:H' + end + '>=EOMONTH($B$3,-1)+1,Negociaciones!H2:H' + end + '<EOMONTH($B$3,0)+1,Negociaciones!K2:K' + end + '=$D$3,' + selectedProductFilter + ')),0))))}');
  panel.getRange('D36').setFormula('={"Avance unidades";ARRAYFORMULA(IF(A37:A60="","",IF(B37:B60=0,"",C37:C60/B37:B60)))}');
  panel.getRange('E36').setFormula('={"Monto negociado";MAP(A37:A60,LAMBDA(asesor,IF(asesor="","",IFERROR(SUM(FILTER(Negociaciones!J2:J' + end + ',Negociaciones!L2:L' + end + '=asesor,Negociaciones!X2:X' + end + '>=EOMONTH($B$3,-1)+1,Negociaciones!X2:X' + end + '<EOMONTH($B$3,0)+1,Negociaciones!K2:K' + end + '=$D$3,Negociaciones!D2:D' + end + '<>"Perdida",' + selectedProductFilter + ')),0))))}');
  panel.getRange('F36').setFormula('={"Ingreso real";MAP(A37:A60,LAMBDA(asesor,IF(asesor="","",IFERROR(SUM(FILTER(Negociaciones!AA2:AA' + end + ',Negociaciones!L2:L' + end + '=asesor,Negociaciones!AB2:AB' + end + '>=EOMONTH($B$3,-1)+1,Negociaciones!AB2:AB' + end + '<EOMONTH($B$3,0)+1,Negociaciones!K2:K' + end + '=$D$3,' + selectedProductFilter + ')),0))))}');
  panel.getRange('G36').setFormula('={"Saldo pendiente";MAP(A37:A60,LAMBDA(asesor,IF(asesor="","",IFERROR(SUM(FILTER(Negociaciones!AE2:AE' + end + ',Negociaciones!L2:L' + end + '=asesor,Negociaciones!X2:X' + end + '>=EOMONTH($B$3,-1)+1,Negociaciones!X2:X' + end + '<EOMONTH($B$3,0)+1,Negociaciones!K2:K' + end + '=$D$3,Negociaciones!D2:D' + end + '<>"Perdida",' + selectedProductFilter + ')),0))))}');
  panel.getRange('H36').setFormula('={"Negociaciones";MAP(A37:A60,LAMBDA(asesor,IF(asesor="","",IFERROR(ROWS(FILTER(Negociaciones!A2:A' + end + ',Negociaciones!A2:A' + end + '<>"",Negociaciones!L2:L' + end + '=asesor,Negociaciones!X2:X' + end + '>=EOMONTH($B$3,-1)+1,Negociaciones!X2:X' + end + '<EOMONTH($B$3,0)+1,Negociaciones!K2:K' + end + '=$D$3,Negociaciones!D2:D' + end + '<>"Perdida",' + selectedProductFilter + ')),0))))}');
  panel.getRange('I36').setFormula('={"Estado";MAP(B37:B60,C37:C60,LAMBDA(cuota,real,IF(cuota="","",IF(cuota=0,"Sin cuota",IF(real>=cuota,"Cumplido",IF(real>0,"Parcial","Pendiente"))))))}');
  panel.getRange('B37:C60').setNumberFormat('0');
  panel.getRange('D37:D60').setNumberFormat('0.0%');
  panel.getRange('E37:G60').setNumberFormat('$#,##0.00');
  panel.getRange('H37:H60').setNumberFormat('0');

  dashboardSection_(panel, 'A63:H63', 'Metas y resultados por producto');
  panel.getRange('A64:H64').setValues([['Producto', 'Meta ingresos', 'Monto negociado', 'Ingreso real', 'Avance ingresos', 'Meta unidades', 'Unidades cerradas', 'Avance unidades']]).setFontWeight('bold').setBackground('#edf7f9');
  panel.getRange('A65:A69').setValues([['PRO'], ['Rehab'], ['Upgrade'], ['Academy'], ['Otros']]).setFontWeight('bold');
  [65, 66, 67, 68, 69].forEach(row => {
    const category = '$A' + row;
    const teamIncomeGoal = 'SUMIFS(\'Metas comerciales\'!H:H,\'Metas comerciales\'!A:A,TRUE,\'Metas comerciales\'!B:B,">="&EOMONTH($B$3,-1)+1,\'Metas comerciales\'!B:B,"<"&EOMONTH($B$3,0)+1,\'Metas comerciales\'!C:C,"Equipo comercial",\'Metas comerciales\'!D:D,"Ingresos",\'Metas comerciales\'!E:E,' + category + ',\'Metas comerciales\'!I:I,$D$3)';
    const sellerIncomeGoal = 'SUMIFS(\'Metas comerciales\'!H:H,\'Metas comerciales\'!A:A,TRUE,\'Metas comerciales\'!B:B,">="&EOMONTH($B$3,-1)+1,\'Metas comerciales\'!B:B,"<"&EOMONTH($B$3,0)+1,\'Metas comerciales\'!C:C,"Vendedor",\'Metas comerciales\'!D:D,"Ingresos",\'Metas comerciales\'!E:E,' + category + ',\'Metas comerciales\'!F:F,$F$3,\'Metas comerciales\'!I:I,$D$3)';
    const negotiatedBase = 'Negociaciones!X:X,">="&EOMONTH($B$3,-1)+1,Negociaciones!X:X,"<"&EOMONTH($B$3,0)+1,Negociaciones!K:K,$D$3,Negociaciones!D:D,"<>Perdida",Negociaciones!L:L,IF($F$3="Todos","*",$F$3)';
    const actualBase = 'Negociaciones!AB:AB,">="&EOMONTH($B$3,-1)+1,Negociaciones!AB:AB,"<"&EOMONTH($B$3,0)+1,Negociaciones!K:K,$D$3,Negociaciones!L:L,IF($F$3="Todos","*",$F$3)';
    const closedBase = 'Negociaciones!D:D,"Ganada",Negociaciones!H:H,">="&EOMONTH($B$3,-1)+1,Negociaciones!H:H,"<"&EOMONTH($B$3,0)+1,Negociaciones!K:K,$D$3,Negociaciones!L:L,IF($F$3="Todos","*",$F$3)';
    panel.getRange('B' + row).setFormula('=IF($F$3="Todos",' + teamIncomeGoal + ',' + sellerIncomeGoal + ')');
    panel.getRange('C' + row).setFormula('=IF(' + category + '="Academy",SUMIFS(Negociaciones!J:J,' + negotiatedBase + ',Negociaciones!T:T,"Otros",Negociaciones!W:W,"Academy"),IF(' + category + '="Otros",SUMIFS(Negociaciones!J:J,' + negotiatedBase + ',Negociaciones!T:T,"Otros",Negociaciones!W:W,"<>Academy"),SUMIFS(Negociaciones!J:J,' + negotiatedBase + ',Negociaciones!T:T,' + category + ')))');
    panel.getRange('D' + row).setFormula('=IF(' + category + '="Academy",SUMIFS(Negociaciones!AA:AA,' + actualBase + ',Negociaciones!T:T,"Otros",Negociaciones!W:W,"Academy"),IF(' + category + '="Otros",SUMIFS(Negociaciones!AA:AA,' + actualBase + ',Negociaciones!T:T,"Otros",Negociaciones!W:W,"<>Academy"),SUMIFS(Negociaciones!AA:AA,' + actualBase + ',Negociaciones!T:T,' + category + ')))');
    panel.getRange('E' + row).setFormula('=IF(B' + row + '=0,"",D' + row + '/B' + row + ')');
    const teamUnitGoal = 'SUMIFS(\'Metas comerciales\'!H:H,\'Metas comerciales\'!A:A,TRUE,\'Metas comerciales\'!B:B,">="&EOMONTH($B$3,-1)+1,\'Metas comerciales\'!B:B,"<"&EOMONTH($B$3,0)+1,\'Metas comerciales\'!C:C,"Equipo comercial",\'Metas comerciales\'!D:D,"Unidades vendidas",\'Metas comerciales\'!E:E,' + category + ')';
    const sellerUnitGoal = 'SUMIFS(\'Metas comerciales\'!H:H,\'Metas comerciales\'!A:A,TRUE,\'Metas comerciales\'!B:B,">="&EOMONTH($B$3,-1)+1,\'Metas comerciales\'!B:B,"<"&EOMONTH($B$3,0)+1,\'Metas comerciales\'!C:C,"Vendedor",\'Metas comerciales\'!D:D,"Unidades vendidas",\'Metas comerciales\'!E:E,' + category + ',\'Metas comerciales\'!F:F,$F$3)';
    panel.getRange('F' + row).setFormula('=IF($F$3="Todos",' + teamUnitGoal + ',' + sellerUnitGoal + ')');
    panel.getRange('G' + row).setFormula('=IF(' + category + '="Academy",COUNTIFS(' + closedBase + ',Negociaciones!T:T,"Otros",Negociaciones!W:W,"Academy"),IF(' + category + '="Otros",COUNTIFS(' + closedBase + ',Negociaciones!T:T,"Otros",Negociaciones!W:W,"<>Academy"),COUNTIFS(' + closedBase + ',Negociaciones!T:T,' + category + ')))');
    panel.getRange('H' + row).setFormula('=IF(F' + row + '=0,"",G' + row + '/F' + row + ')');
  });
  panel.getRange('B65:D69').setNumberFormat('$#,##0.00');
  panel.getRange('E65:E69').setNumberFormat('0.0%');
  panel.getRange('F65:G69').setNumberFormat('0');
  panel.getRange('H65:H69').setNumberFormat('0.0%');

  dashboardSection_(panel, 'A73:L73', 'Detalle de cobros y negociaciones');
  panel.getRange('A74').setFormula('=QUERY(Negociaciones!A1:AE' + end + ',"select C,E,L,T,D,X,Y,J,AB,AA,AE,I where ((X >= date \'"&TEXT(EOMONTH($B$3,-1)+1,"yyyy-mm-dd")&"\' and X < date \'"&TEXT(EOMONTH($B$3,0)+1,"yyyy-mm-dd")&"\') or (AB >= date \'"&TEXT(EOMONTH($B$3,-1)+1,"yyyy-mm-dd")&"\' and AB < date \'"&TEXT(EOMONTH($B$3,0)+1,"yyyy-mm-dd")&"\')) and K = \'"&$D$3&"\'"&IF($F$3="Todos",""," and L = \'"&SUBSTITUTE($F$3,"\'","\'\'")&"\'")' + productQuery + '&IF($J$3="Todos",""," and D = \'"&$J$3&"\'")&" order by X asc label C \'Folio\',E \'Lead\',L \'Asesor\',T \'Producto\',D \'Etapa\',X \'Pago esperado\',Y \'Semana\',J \'Monto negociado\',AB \'Fecha ingreso\',AA \'Ingreso real\',AE \'Saldo pendiente\',I \'Método de pago\'",1)');
  panel.getRange('F75:F1000').setNumberFormat('dd/mm/yyyy');
  panel.getRange('H75:H1000').setNumberFormat('$#,##0.00');
  panel.getRange('I75:I1000').setNumberFormat('dd/mm/yyyy');
  panel.getRange('J75:K1000').setNumberFormat('$#,##0.00');
  panel.getRange('A74:L1000').setWrap(true);

  applyTrackerPaymentImprovements_(panel);
  applyTrackerProjection_(panel);
  applyTrackerAdvisorFinance_(panel);

  refreshCollectionProjection_(ss);
  applyCollectionTrackerFormulas_(panel);
  buildTrackerCharts_(panel);

  panel.setConditionalFormatRules([
    SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo('Cumplido').setBackground('#e6f4ea').setFontColor('#246b45').setRanges([panel.getRange('D27:D40'), panel.getRange('I37:I60')]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo('Parcial').setBackground('#fff3d6').setFontColor('#8a5b00').setRanges([panel.getRange('D27:D40'), panel.getRange('I37:I60')]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo('Pendiente').setBackground('#fde7e9').setFontColor('#a33a46').setRanges([panel.getRange('D27:D40'), panel.getRange('I37:I60')]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenNumberGreaterThanOrEqualTo(1).setBackground('#e6f4ea').setFontColor('#246b45').setRanges([panel.getRange('D37:D60'), panel.getRange('E65:E69'), panel.getRange('H65:H69')]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo('Perdida').setBackground('#fde7e9').setFontColor('#a33a46').setRanges([panel.getRange('E75:E1000')]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied('=AND($F75<TODAY(),$F75<>"",$K75>0,$E75<>"Perdida")').setBackground('#fff3d6').setRanges([panel.getRange('F75:F1000')]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenNumberGreaterThan(0).setBackground('#e6f4ea').setFontColor('#246b45').setRanges([panel.getRange('J75:J1000')]).build()
  ]);
}

function parsePayload_(e) {
  if (!e) throw new Error('Solicitud vacía.');
  const raw = e.parameter && e.parameter.payload ? e.parameter.payload : (e.postData && e.postData.contents);
  if (!raw) throw new Error('No se recibió la cotización.');
  return JSON.parse(raw);
}

function validatePayload_(payload) {
  if (!payload) throw new Error('No se recibió la cotización.');
  if (!payload.id || !payload.folio) throw new Error('La cotización necesita ID y folio.');
  if (!payload.customer || !payload.customer.name) throw new Error('Falta el cliente.');
  if (!Array.isArray(payload.items) || !payload.items.length) throw new Error('La cotización no contiene productos ni servicios.');
}

function getOrCreateSheet_(ss, name, headers) {
  const sheet = ss.getSheetByName(name) || ss.insertSheet(name);
  ensureHeaders_(sheet, headers);
  return sheet;
}

function ensureHeaders_(sheet, headers) {
  if (sheet.getMaxColumns() < headers.length) sheet.insertColumnsAfter(sheet.getMaxColumns(), headers.length - sheet.getMaxColumns());
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
}

function styleSheet_(sheet, columns) {
  sheet.setFrozenRows(1);
  sheet.getRange(1, 1, 1, columns)
    .setBackground('#201a26').setFontColor('#ffffff').setFontWeight('bold')
    .setWrap(true).setVerticalAlignment('middle');
  sheet.setRowHeight(1, 36);
  sheet.getDataRange().setVerticalAlignment('middle');
  sheet.autoResizeColumns(1, columns);
}

function findQuoteRow_(sheet, id) {
  if (sheet.getLastRow() < 2) return false;
  const match = sheet.getRange(2, 1, sheet.getLastRow() - 1, 1)
    .createTextFinder(String(id)).matchEntireCell(true).findNext();
  return match ? match.getRow() : false;
}

function deleteQuoteItems_(sheet, id) {
  if (sheet.getLastRow() < 2) return;
  const matches = sheet.getRange(2, 1, sheet.getLastRow() - 1, 1)
    .createTextFinder(String(id)).matchEntireCell(true).findAll();
  matches.sort((a, b) => b.getRow() - a.getRow()).forEach(match => sheet.deleteRow(match.getRow()));
}

function sheetRows_(sheet, columns) {
  if (!sheet || sheet.getLastRow() < 2) return [];
  return sheet.getRange(2, 1, sheet.getLastRow() - 1, columns).getValues();
}

function active_(value) {
  return value === true || String(value).toLowerCase() === 'true' || String(value).toLowerCase() === 'sí' || String(value).toLowerCase() === 'si';
}

function dateIsActive_(from, to, date) {
  const start = from instanceof Date ? from : from ? new Date(from) : null;
  const end = to instanceof Date ? to : to ? new Date(to) : null;
  return (!start || start <= date) && (!end || end >= date);
}

function parseJson_(value, fallback) {
  try { return value ? JSON.parse(String(value)) : fallback; } catch (_) { return fallback; }
}

function fingerprintPayload_(payload) {
  const snapshot = JSON.parse(JSON.stringify(payload));
  delete snapshot.secret;
  delete snapshot.integrationKey;
  delete snapshot.version;
  delete snapshot.editorState;
  delete snapshot.syncMode;
  delete snapshot.request;
  const digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, JSON.stringify(snapshot));
  return digest.map(byte => ('0' + (byte & 255).toString(16)).slice(-2)).join('');
}

function clean_(value) {
  const text = value == null ? '' : String(value).trim();
  return /^[=+\-@]/.test(text) ? "'" + text : text;
}

function number_(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function parseDate_(value) {
  const date = value ? new Date(String(value).slice(0, 10) + 'T12:00:00') : null;
  return date && !Number.isNaN(date.getTime()) ? date : '';
}

function jsonResponse_(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}

function integrationResponse_(data, source, callback) {
  const message = Object.assign({ source: source || 'actipulse-cotizaciones', apiVersion: API_VERSION }, data);
  const callbackName = String(callback || '').trim();
  if (callbackName && /^[A-Za-z_$][0-9A-Za-z_$]*$/.test(callbackName)) {
    const payload = JSON.stringify(message).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
    return ContentService
      .createTextOutput(callbackName + '(' + payload + ');')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return postMessageResponse_(data, source);
}

function postMessageResponse_(data, source) {
  return HtmlService.createHtmlOutput(integrationMessageHtml_(Object.assign({ source: source || 'actipulse-cotizaciones', apiVersion: API_VERSION }, data), '*'))
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function integrationMessageHtml_(message, targetOrigin) {
  const payload = JSON.stringify(message).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
  const target = JSON.stringify(targetOrigin);
  // HtmlService adds two Google frames. An inline Clientify document adds
  // another ancestor between those frames and top; a fixed list skips it.
  // Bound traversal and keep each caller's original target-origin policy.
  return '<!doctype html><meta charset="utf-8"><script>(function(){var message=' + payload + ',origin=' + target + ',current=window;for(var hops=0;hops<12;hops++){var parent;try{parent=current.parent;}catch(error){break;}if(!parent||parent===current)break;try{parent.postMessage(message,origin);}catch(error){}current=parent;}})();<\/script>';
}


/** Tickets MVP. Build concatenates this file into PEGAR-EN-CODIGO-GS.txt. */
const TICKET_CATEGORIES = {
  'Atención y Servicio': ['Falla en el equipo', 'Entrega del dispositivo', 'Capacitación', 'Acceso a cursos', 'Fallas en plataforma', 'Accesorios', 'Chat sin atención', 'Retraso en seguimiento', 'Quejas e inconformidades', 'Solicitudes generales'],
  'App / Sistema': ['Error de acceso', 'Fallas en plataforma', 'Actualizaciones', 'Errores de funcionamiento'],
  'Duda científica': ['Evidencia científica', 'Bibliografía'],
  'Duda clínica': ['Protocolos', 'Uso del equipo', 'Asesoría clínica'],
  'Finanzas': ['Facturas', 'Pagos', 'Reembolsos', 'Comprobantes'],
  'Soporte técnico': ['Falla en el equipo', 'Accesorios', 'Conexión', 'Software', 'Mantenimiento', 'Cambio de accesorios', 'Actualización de PRO2S'],
  'Otro': ['Solicitudes no clasificadas'],
  'Garantía': ['Solicitud', 'Cobertura', 'Reparación', 'Reemplazo'],
  'Academy / Capacitación': ['Acceso a cursos', 'Inscripciones', 'Cursos y contenidos', 'Certificados', 'Pagos', 'Capacitación'],
  'Colaboraciones': ['Capacitación', 'Asesoría virtual', 'Diplomado'],
  'Atención': ['Contenido', 'Seguimiento', 'Diplomado', 'Clínica', 'Científica', 'Otro']
};
// Older reports retain their classification; do not offer the combined category for new cases.
const TICKET_LEGACY_CATEGORIES = { 'Duda científica / clínica': ['Evidencia científica', 'Protocolos', 'Uso del equipo', 'Asesoría clínica'] };
// Historical labels remain valid for existing tickets and older published clients.
const TICKET_LEGACY_TYPES = { 'App / Sistema': ['Fallas de plataforma'], 'Academy / Capacitación': ['Problemas de acceso'], 'Soporte técnico': ['Falla de PRO2 / PRO2S', 'Bobinas y accesorios'] };
// Shared intake schema: classification is the owner of conditional fields.
const TICKET_INTAKE_CONFIG = {"clinicalCategories":["Duda clínica","Duda científica"],"profiles":{"Duda clínica":{"Protocolos":[{"key":"topic","label":"Protocolo o tema a revisar","required":true},{"key":"reference","label":"Manual, documento o enlace de referencia","required":false},{"key":"context","label":"Contexto general de la consulta","required":false}],"Uso del equipo":[{"key":"topic","label":"Función o uso que necesitas aclarar","required":true},{"key":"reference","label":"Manual o material consultado","required":false},{"key":"context","label":"Contexto general de uso","required":false}],"Asesoría clínica":[{"key":"topic","label":"Tema de la consulta","required":true},{"key":"context","label":"Contexto general, sin datos de pacientes","required":false},{"key":"reference","label":"Material de referencia, si existe","required":false}]},"Duda científica":{"Evidencia científica":[{"key":"topic","label":"Tema de investigación","required":true},{"key":"reference","label":"Artículo, DOI o enlace de referencia","required":false},{"key":"context","label":"Qué información te gustaría contrastar","required":false}],"Bibliografía":[{"key":"topic","label":"Tema de la búsqueda","required":true},{"key":"reference","label":"Artículo o autor de referencia","required":false},{"key":"context","label":"Tipo de material que necesitas","required":false}]},"App / Sistema":{"*":[{"key":"context","label":"Pantalla o función afectada","required":false},{"key":"reference","label":"Mensaje de error, si aparece","required":false},{"key":"since","label":"Desde cuándo ocurre","required":false}]},"Soporte técnico":{"*":[{"key":"context","label":"Componente o función afectada","required":false},{"key":"since","label":"Desde cuándo ocurre","required":false}]},"Academy / Capacitación":{"*":[{"key":"topic","label":"Curso o contenido relacionado","required":false},{"key":"reference","label":"Mensaje o referencia, si existe","required":false}]},"Garantía":{"*":[{"key":"context","label":"Equipo o accesorio relacionado","required":false},{"key":"since","label":"Desde cuándo ocurre","required":false}]},"Finanzas":{"*":[{"key":"reference","label":"Folio de factura o referencia de la solicitud","required":false}]},"Atención y Servicio":{"Entrega del dispositivo":[{"key":"reference","label":"Folio o referencia de entrega","required":false}],"Falla en el equipo":[{"key":"context","label":"Componente o función afectada","required":false},{"key":"since","label":"Desde cuándo ocurre","required":false}],"Acceso a cursos":[{"key":"topic","label":"Curso o contenido relacionado","required":false}],"Fallas en plataforma":[{"key":"context","label":"Pantalla o función afectada","required":false},{"key":"reference","label":"Mensaje de error, si aparece","required":false}],"Capacitación":[{"key":"topic","label":"Tema de capacitación","required":false}]},"Colaboraciones":{"*":[{"key":"topic","label":"Tema de la colaboración","required":false}]},"Atención":{"Contenido":[{"key":"topic","label":"Contenido o material relacionado","required":true},{"key":"reference","label":"Enlace o referencia del contenido","required":false},{"key":"context","label":"Qué necesitas revisar o actualizar","required":false}],"Seguimiento":[{"key":"topic","label":"Tema al que necesitas dar seguimiento","required":true},{"key":"reference","label":"Folio o referencia de la solicitud","required":false},{"key":"context","label":"Qué quedó pendiente","required":false}],"Diplomado":[{"key":"topic","label":"Nombre del diplomado","required":true},{"key":"reference","label":"Módulo o sesión relacionados","required":false},{"key":"context","label":"Qué necesitas resolver","required":false}],"Clínica":[{"key":"topic","label":"Tema clínico o protocolo a revisar","required":true},{"key":"reference","label":"Manual o material consultado","required":false},{"key":"context","label":"Contexto general, sin datos de pacientes","required":false}],"Científica":[{"key":"topic","label":"Tema científico o de investigación","required":true},{"key":"reference","label":"Artículo, DOI o enlace de referencia","required":false},{"key":"context","label":"Qué información te gustaría contrastar","required":false}],"Otro":[{"key":"topic","label":"Tema de la solicitud","required":true},{"key":"context","label":"Contexto general de la solicitud","required":false},{"key":"reference","label":"Referencia, si existe","required":false}]}},"attentionCategory":"Atención"};
const TICKET_OPERATIONAL_STATES = ["En atención", "En espera de cliente", "En espera interna", "Resuelto"];
const TICKET_TRANSITIONS = {
  "Nuevo": ["En revisión", "Asignado", "En atención", "En espera de cliente", "En espera interna", "Resuelto", "Validación con cliente", "Cerrado"],
  "En revisión": ["Nuevo", "Asignado", "En atención", "En espera de cliente", "En espera interna", "Resuelto", "Validación con cliente", "Cerrado"],
  "Asignado": ["Nuevo", "En revisión", "En atención", "En espera de cliente", "En espera interna", "Resuelto", "Validación con cliente", "Cerrado"],
  "En atención": ["Nuevo", "En revisión", "Asignado", "En espera de cliente", "En espera interna", "Resuelto", "Validación con cliente", "Cerrado"],
  "En espera de cliente": ["Nuevo", "En revisión", "Asignado", "En atención", "En espera interna", "Resuelto", "Validación con cliente", "Cerrado"],
  "En espera interna": ["Nuevo", "En revisión", "Asignado", "En atención", "En espera de cliente", "Resuelto", "Validación con cliente", "Cerrado"],
  "Resuelto": ["Nuevo", "En revisión", "Asignado", "En atención", "En espera de cliente", "En espera interna", "Validación con cliente", "Cerrado"],
  "Validación con cliente": ["Nuevo", "En revisión", "Asignado", "En atención", "En espera de cliente", "En espera interna", "Resuelto", "Cerrado"],
  "Cerrado": ["Nuevo", "En revisión", "Asignado", "En atención", "En espera de cliente", "En espera interna", "Resuelto", "Validación con cliente"]
};
const TICKET_REOPEN_CATEGORIES = ['El problema persiste', 'El problema volvió a ocurrir', 'Solución incompleta', 'Información nueva del cliente', 'Cierre incorrecto', 'Otro'];
const TICKET_PRIORITIES = ['Baja', 'Media', 'Alta', 'Crítica'];
const TICKET_HEADERS = ['ID', 'Fecha de registro', 'Folio', 'Estado', 'Asunto', 'Descripción', 'Cliente', 'Enlace Clientify', 'Categoría', 'Tipo de incidencia', 'Prioridad', 'Correo responsable', 'Responsable', 'Creado por correo', 'Creado por', 'Última actualización', 'Versión', 'Solución', 'Validación cliente', 'Fecha validación', 'Canal validación', 'Detalle validación', 'Seguridad de equipo', 'Serie del equipo', 'Motivo reapertura', 'Impacto', 'Siguiente acción', 'Próximo seguimiento', 'Evidencias', 'Fecha de resolución', 'Fecha de cierre', 'Reaperturas', 'Correo del contacto', 'Teléfono del contacto', 'Modelo del equipo'].concat(ticketProposalHeaders_(), ['Motivo de reapertura (categoría)', 'Cerrado por', 'Correo de quien cierra', 'Identidad del cierre', 'Tipo de atención', 'Contexto de la solicitud (JSON)', 'Nombre del grupo','Responsable del plan de mejora','Fecha compromiso de mejora','Estado del plan de mejora','Motivo de incidencia distinta']);
const TICKET_EVENT_HEADERS = ['ID evento', 'ID ticket', 'Fecha y hora', 'Usuario', 'Correo', 'Acción', 'Cambios', 'Comentario interno', 'Referencia de guardado', 'Huella', 'Registro JSON', 'Versión'];
const TICKET_USER_HEADERS = ['Activo', 'Nombre', 'Correo', 'Rol'];
const TICKET_QUALITY_HEADERS = ['ID escalación', 'ID ticket', 'Folio', 'Fecha y hora', 'Motivo', 'Prioridad', 'Estado de escalación'];

function ticketFail_(message, code) { const error = new Error(message); error.ticketCode = code || 'VALIDATION'; throw error; }
function ticketText_(value, max, required, label) {
  if (value != null && typeof value !== 'string') ticketFail_('Revisa ' + label + '.');
  const text = String(value || '').trim();
  if ((required && !text) || text.length > max) ticketFail_('Completa ' + label + ' (máximo ' + max + ' caracteres).');
  return text;
}
function ticketEmail_(value) { return String(value || '').trim().toLowerCase(); }
function ticketHash_(value) { return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(value)).map(b => ('0' + (b & 255).toString(16)).slice(-2)).join(''); }
function ticketOriginAllowed_(origin) {
  const extras = String(PropertiesService.getScriptProperties().getProperty('TICKETS_ALLOWED_ORIGINS') || '').split(',').map(s => s.trim());
  return ['https://app.example.invalid', 'https://example.invalid', 'https://script.google.com'].concat(extras).indexOf(origin) >= 0 || /^https:\/\/[a-z0-9-]+\.googleusercontent\.com$/i.test(origin);
}
function ticketResponse_(data, input) {
  const origin = String(input.returnOrigin || '');
  if (!ticketOriginAllowed_(origin)) return HtmlService.createHtmlOutput('Origen no autorizado para tickets.').setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  return HtmlService.createHtmlOutput(integrationMessageHtml_(Object.assign({ source: 'actipulse-tickets', apiVersion: API_VERSION }, data), origin))
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}
function ticketSheet_(ss, name) {
  const sheet = ss.getSheetByName(name);
  if (!sheet) ticketFail_('Tickets todavía no está activado. Administración debe ejecutar activarTickets y publicar la nueva versión.', 'SETUP');
  return sheet;
}
function ticketIntakeEvents_(ss, input, actor) {
  const history = ss.getSheetByName('Historial tickets');
  if (input.op !== 'create' || actor.role !== 'Reportante') return ticketEvents_(ss);
  if (!history || history.getLastRow() < 2) {
    // Never recreate a missing history over existing records: that requires recovery.
    ['Tickets', 'Escalaciones Calidad'].forEach(name => {
      const sheet = ss.getSheetByName(name);
      if (sheet && sheet.getLastRow() > 1) ticketFail_('Hay registros de tickets sin su historial. Administración debe recuperar la bitácora antes de registrar otro ticket.', 'DATA');
    });
    if (!history) return [];
  }
  return ticketEvents_(ss);
}
function ticketPrepareIntakeSheets_(ss) {
  // doPost owns the script lock. Only validated public creation calls this helper.
  // No user policies, access grants, protections, Drive folders or financial sheets.
  [['Tickets', TICKET_HEADERS], ['Historial tickets', TICKET_EVENT_HEADERS], ['Escalaciones Calidad', TICKET_QUALITY_HEADERS]].forEach(pair => {
    const sheet = getOrCreateSheet_(ss, pair[0], pair[1]); sheet.setFrozenRows(1);
  });
}
function ticketUserRows_(ss) {
  const sheet = ticketSheet_(ss, 'Usuarios tickets');
  if (sheet.getLastRow() < 2) return [];
  const users = sheet.getRange(2, 1, sheet.getLastRow() - 1, 4).getValues().filter(r => r[0] === true && r[1] && r[2]).map(r => ({ name: String(r[1]).trim(), email: ticketEmail_(r[2]), role: String(r[3]).trim() }));
  const seen = {};
  users.forEach(u => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(u.email) || ['CX', 'Responsable', 'Calidad'].indexOf(u.role) < 0 || seen[u.email]) ticketFail_('Revisa los correos únicos y roles de Usuarios tickets.', 'SETUP');
    seen[u.email] = true;
  });
  return users;
}
function ticketUsers_(ss) {
  const raw = PropertiesService.getScriptProperties().getProperty('TICKETS_USERS_POLICY');
  if (!raw) ticketFail_('Administración debe activar tickets y aplicar sus permisos.', 'SETUP');
  const policy = JSON.parse(raw), active = ticketUserRows_(ss);
  // Editing a shared spreadsheet cannot grant a new role. Activation is admin-only.
  return policy.filter(u => active.some(row => row.email === u.email));
}
function ticketActor_(ss, input) {
  let email = '', identity = null;
  if (input.session) {
    const stored = CacheService.getScriptCache().get('ticket-session-' + ticketHash_(input.session));
    const session = stored ? JSON.parse(stored) : null;
    if (!session || session.expires <= Date.now()) ticketFail_('Tu sesión de tickets venció. Vuelve a entrar; tu captura se conserva.', 'AUTH');
    email = session.email; identity = session;
  } else {
    try { email = ticketEmail_(Session.getActiveUser().getEmail()); } catch (_) {}
  }
  const user = ticketUsers_(ss).find(u => u.email === email);
  if (!user) ticketFail_('Entra con tu acceso personal autorizado para tickets.', 'AUTH');
  return identity && identity.identitySource === 'team-selection' ? Object.assign({}, user, { verified: false, identitySource: 'team-selection' }) : user;
}
function ticketManagementUsers_(ss) {
  // A name identifies the operator; it is not an authentication credential.
  // This directory grants no record access. Team authentication is checked at login.
  try { return ticketUsers_(ss).map(u => ({ name: u.name, email: u.email })); }
  catch (_) { return []; }
}
function ticketLogin_(ss, input) {
  const requested = ticketEmail_(input.email), key = String(input.accessKey || '');
  let actor;
  if (input.identityMode === 'team') {
    let access;
    try { access = authorizeRequest_(input.integrationKey); }
    catch (_) { ticketFail_('No se pudo verificar la conexión del equipo. Tu captura se conserva; administración puede revisar la conexión existente.', 'TEAM_ACCESS'); }
    const user = ticketUsers_(ss).find(u => u.email === requested);
    if (!user) ticketFail_('Selecciona una persona activa para registrar quién da seguimiento.', 'IDENTITY');
    if (access.mode === 'google-user' && access.email !== user.email) ticketFail_('Selecciona tu cuenta de Google activa para continuar.', 'IDENTITY');
    actor = Object.assign({}, user, { verified: access.mode === 'google-user', identitySource: access.mode === 'google-user' ? 'google' : 'team-selection' });
  } else if (!key) {
    actor = ticketActor_(ss, {});
    if (requested && requested !== actor.email) ticketFail_('El correo no corresponde a la cuenta de Google activa.', 'AUTH');
  } else {
    const cache = CacheService.getScriptCache(), rateKey = 'ticket-login-' + ticketHash_(requested);
    const tries = Number(cache.get(rateKey) || 0);
    if (tries >= 5) ticketFail_('Hubo varios intentos. Espera diez minutos antes de volver a entrar.', 'AUTH');
    const expected = PropertiesService.getScriptProperties().getProperty('TICKET_KEY_' + ticketHash_(requested));
    actor = ticketUsers_(ss).find(u => u.email === requested);
    if (!actor || !expected || expected !== ticketHash_(requested + ':' + key)) {
      cache.put(rateKey, String(tries + 1), 600); ticketFail_('Revisa tu correo y tu clave personal de tickets.', 'AUTH');
    }
    cache.remove(rateKey);
  }
  const token = Utilities.getUuid() + Utilities.getUuid(), expires = Date.now() + 3600000;
  CacheService.getScriptCache().put('ticket-session-' + ticketHash_(token), JSON.stringify({ email: actor.email, expires: expires, verified: actor.verified !== false, identitySource: actor.identitySource || 'personal-access' }), 3600);
  return { actor: actor, session: token, expires: expires, categories: TICKET_CATEGORIES, legacyCategories: TICKET_LEGACY_CATEGORIES, legacyTypes: TICKET_LEGACY_TYPES, transitions: ticketRoleTransitions_(actor), users: ticketUsers_(ss), proposalOptions: ticketProposalConfig_() };
}
function ticketEvents_(ss) {
  const sheet = ticketSheet_(ss, 'Historial tickets'), count = sheet.getLastRow() - 1;
  if (count > 10000) ticketFail_('La bitácora supera el límite del MVP. Administración debe ampliar el módulo antes de continuar.', 'CAPACITY');
  if (count < 1) return [];
  return sheet.getRange(2, 1, count, TICKET_EVENT_HEADERS.length).getValues().map(row => {
    let snapshot;
    try { snapshot = ticketProposalDefaults_(JSON.parse(row[10])); } catch (_) { ticketFail_('No se pudo leer un registro del historial. Solicita revisión a administración.', 'DATA'); }
    return { id: String(row[0]), ticketId: String(row[1]), date: String(row[2]), actor: String(row[3]), email: String(row[4]), action: String(row[5]), changes: String(row[6]), comment: String(row[7]), request: String(row[8]), fingerprint: String(row[9]), snapshot: snapshot, revision: Number(row[11]) };
  });
}
function ticketRecords_(events) { const map = {}; events.forEach(e => { map[e.ticketId] = e.snapshot; }); return map; }
function ticketCanRead_(actor, ticket) { return actor.role === 'CX' || ticket.createdBy.email === actor.email || ticket.ownerEmail === actor.email || (actor.role === 'Calidad' && ticket.safety); }
function ticketCanAttend_(actor, ticket) { return actor.role === 'CX' || ticket.ownerEmail === actor.email; }
function ticketRoleTransitions_(actor) {
  return Object.fromEntries(Object.entries(TICKET_TRANSITIONS).map(([stage,targets])=>[stage,actor.role==='CX'?targets.slice():stage==='Cerrado'?[]:targets.filter(next=>TICKET_OPERATIONAL_STATES.includes(next))]));
}
function ticketProjection_(ss, ticket) {
  const sheet = ticketSheet_(ss, 'Tickets'), found = findQuoteRow_(sheet, ticket.id);
  ensureHeaders_(sheet, TICKET_HEADERS);
  const row = [ticket.id, ticket.createdAt, ticket.folio, ticket.status, ticket.title, ticket.description, ticket.client, ticket.clientifyUrl, ticket.category, ticket.subcategory, ticket.priority, ticket.ownerEmail, ticket.ownerName, ticket.createdBy.email, ticket.createdBy.name, ticket.updatedAt, ticket.revision, ticket.solution, ticket.validation.result, ticket.validation.date, ticket.validation.channel, ticket.validation.note, ticket.safety, ticket.serial, ticket.reopenReason, ticket.impact || '', ticket.nextAction || '', ticket.nextFollowUp || '', (ticket.attachments || []).map(a => a.name + ': ' + a.url).join('\n'), ticket.resolvedAt || '', ticket.closedAt || '', ticket.reopenCount || 0, ticket.clientEmail || '', ticket.clientPhone || '', ticket.model || ''].concat(ticketProposalRow_(ticket), [ticket.reopenCategory || '', ticket.closedBy ? ticket.closedBy.name : '', ticket.closedBy ? ticket.closedBy.email : '', ticket.closedBy ? (ticket.closedBy.verified === false ? 'Nombre seleccionado' : 'Cuenta verificada') : '', ticketIntakeType_(ticket.category), JSON.stringify(ticket.requestDetails || {}), ticket.requestDetails && ticket.requestDetails.groupName || '',ticket.actionOwner||'',ticket.actionDue||'',ticket.actionStatus||'',ticket.distinctIssueReason||'']);
  sheet.getRange(found || sheet.getLastRow() + 1, 1, 1, row.length).setValues([row.map(v => typeof v === 'string' ? clean_(v) : v)]);
}
function ticketQuality_(ss, ticket, eventId) {
  const sheet = ticketSheet_(ss, 'Escalaciones Calidad');
  if (!findQuoteRow_(sheet, eventId)) sheet.appendRow([eventId, ticket.id, ticket.folio, ticket.updatedAt, clean_('Seguridad de equipo: ' + ticket.title), 'Crítica', 'Pendiente de revisión de Calidad']);
}
function ticketSyncReports_(ss, ticket, preserveManualStage) {
  let pending = Boolean(preserveManualStage);
  if (!preserveManualStage) { try { ticketProjection_(ss, ticket); } catch (_) { pending = true; } }
  if (ticket.lastEscalationEvent) { try { ticketQuality_(ss, ticket, ticket.lastEscalationEvent); } catch (_) { pending = true; } }
  return pending;
}
function ticketHistoryValue_(key, value, users) {
  if (key === 'attachments') return (value || []).map(a => a.name).join(', ') || 'Sin evidencia';
  if (key === 'impact') return ({ blocked: 'Impide el uso', partial: 'Dificulta el uso', question: 'Duda o solicitud' })[value] || 'Sin especificar';
  if (key === 'requestDetails') return JSON.stringify(value || {});
  if (key === 'safety') return value ? 'Sí' : 'No';
  if (key === 'ownerEmail') { const user = users.find(u => u.email === value); return user ? user.name : value || 'Sin asignar'; }
  if (key === 'validation') return value && value.result ? [value.result, value.date, value.channel, value.note].filter(Boolean).join(' · ') : 'Sin validar';
  return value ? String(value) : 'Sin registrar';
}
function ticketCheckClassification_(ticket) {
  const types = TICKET_CATEGORIES[ticket.category] || TICKET_LEGACY_CATEGORIES[ticket.category];
  if (!types || types.concat(TICKET_LEGACY_TYPES[ticket.category] || []).indexOf(ticket.subcategory) < 0) ticketFail_('Selecciona una categoría principal y una subcategoría compatibles.');
}
function ticketPublic_(ticket) { const copy = ticketProposalDefaults_(JSON.parse(JSON.stringify(ticket))); delete copy.lastEscalationEvent; return copy; }
function ticketMutation_(ss, input, actor) {
  if (!/^[A-Za-z0-9_-]{8,100}$/.test(String(input.id || '')) || !/^[A-Za-z0-9_-]{8,100}$/.test(String(input.request || ''))) ticketFail_('Falta una referencia válida del ticket.');
  const events = ticketIntakeEvents_(ss, input, actor), records = ticketRecords_(events), old = records[input.id];
  const evidence = ticketValidateEvidence_(input.attachments || []);
  const fingerprint = ticketHash_(JSON.stringify(Object.assign({ op: input.op, id: input.id, changes: input.changes, comment: input.comment, reason: input.reason, revision: input.revision }, input.reopenCategory ? { reopenCategory: input.reopenCategory } : {}, input.distinctIssue ? {distinctIssue:input.distinctIssue}: {}, actor.role === 'Reportante' ? { reporter: actor.name } : {}, evidence.length ? { attachments: evidence.map(a => ({ hash: a.hash, name: a.name, mimeType: a.mimeType, size: a.size })) } : {})));
  const previous = events.find(e => e.request === input.request);
  if (previous) {
    if (previous.email !== actor.email || previous.ticketId !== input.id || previous.fingerprint !== fingerprint) ticketFail_('La referencia de guardado ya corresponde a otra operación.', 'CONFLICT');
    const current = records[input.id];
    // An idempotent replay must not erase an unaudited manual stage change.
    const projectionConflict = typeof ticketProjectionConflict_ === 'function' ? ticketProjectionConflict_(ss, current) : null;
    const projectionPending = ticketSyncReports_(ss, current, projectionConflict);
    const clientifyNote = input.op === 'create' ? ticketCreationNote_(ss, previous.snapshot, input.request, events) : null;
    let dashboardPending=false;
    if (typeof refreshTicketsAfterSave_ === 'function') dashboardPending = refreshTicketsAfterSave_(ss, events).pending;
    else { try { ticketRefreshDashboard_(ss, events); } catch (_) { dashboardPending=true; } }
    return { ticket: ticketPublic_(current), savedRequest: input.request, unchanged: true, projectionPending: projectionPending, clientifyNote: clientifyNote, dashboardPending: dashboardPending };
  }
  if (events.length >= 10000) ticketFail_('La bitácora alcanzó el límite del MVP. Solicita ampliación a administración.', 'CAPACITY');
  const now = new Date().toISOString(), changes = input.changes || {}, comment = ticketText_(input.comment, 2000, false, 'el comentario interno');
  const sheetConflict = old && typeof ticketProjectionConflict_ === 'function' ? ticketProjectionConflict_(ss, old) : null;
  if (!changes || typeof changes !== 'object' || Array.isArray(changes)) ticketFail_('Revisa los cambios del ticket.');
  const allowed = ['title', 'description', 'client', 'clientifyUrl', 'category', 'subcategory', 'priority', 'ownerEmail', 'status', 'solution', 'validation', 'safety', 'serial', 'impact', 'nextAction', 'nextFollowUp', 'clientEmail', 'clientPhone', 'model', 'requestType', 'requestDetails'].concat(ticketProposalEditableFields_());
  Object.keys(changes).forEach(key => { if (allowed.indexOf(key) < 0) ticketFail_('El campo no se puede modificar: ' + key); });
  let ticket, action;
  if (input.op === 'create') {
    ticketProposalCheckCreate_(changes, actor);
    if (old) ticketFail_('Este ticket ya existe. Ábrelo antes de actualizar.', 'CONFLICT');
    if (changes.status && changes.status !== 'Nuevo') ticketFail_('Todo ticket comienza en Nuevo.');
    if (changes.ownerEmail || changes.solution || changes.validation) ticketFail_('Primero registra el ticket; CX realizará la asignación.');
    ticket = { id: input.id, folio: 'TKT-' + Utilities.formatDate(new Date(now), 'America/Mexico_City', 'yyyy-MM-dd').replace(/-/g, '') + '-' + Utilities.getUuid().replace(/-/g, '').slice(-8).toUpperCase(), createdAt: now, createdBy: actor, status: 'Nuevo', ownerEmail: '', ownerName: '', priority: 'Media', solution: '', validation: { result: '', date: '', channel: '', note: '' }, safety: false, serial: '', reopenReason: '', revision: 0, impact: '', nextAction: '', nextFollowUp: '', attachments: [], reopenCount: 0, resolvedAt: '', closedAt: '', clientEmail: '', clientPhone: '', model: '' };
    action = 'Ticket creado';
  } else {
    if (evidence.length) ticketFail_('La evidencia se adjunta al crear el ticket.');
    if (!old || !ticketCanRead_(actor, old)) ticketFail_('No tienes acceso a este ticket.', 'FORBIDDEN');
    if (Number(input.revision) !== old.revision) ticketFail_('Otra persona actualizó el ticket. Actualiza la bandeja y revisa los cambios antes de guardar.', 'CONFLICT');
    ticket = JSON.parse(JSON.stringify(old)); action = input.op === 'reopen' ? 'Ticket reabierto' : 'Ticket actualizado';
    if(input.op==='improve'){
      const keys=['rootCause','recurring','correctiveAction','actionOwner','actionDue','actionStatus'];
      if(actor.role!=='CX'||Object.keys(changes).some(k=>!keys.includes(k)))ticketFail_('Solo CX actualiza el plan de mejora; no cambia etapas ni responsables del ticket.','FORBIDDEN');
      action='Plan de mejora actualizado';
    } else if (input.op === 'reopen') {
      if (actor.role !== 'CX' || old.status !== 'Cerrado') ticketFail_('Solo CX puede reabrir un ticket cerrado.', 'FORBIDDEN');
      ticket.reopenCategory = input.reopenCategory ? ticketText_(input.reopenCategory, 100, true, 'el motivo de reapertura') : 'Sin clasificar';
      if (ticket.reopenCategory !== 'Sin clasificar' && TICKET_REOPEN_CATEGORIES.indexOf(ticket.reopenCategory) < 0) ticketFail_('Selecciona un motivo de reapertura válido.');
      ticket.reopenReason = ticketText_(input.reason, 2000, true, 'el motivo de reapertura');
      ticket.reopenCount = (ticket.reopenCount || 0) + 1; ticket.closedAt = ''; ticket.closedBy = null; ticket.resolvedAt = ''; ticket.nextAction = ''; ticket.nextFollowUp = '';
      const target=changes.status||'En revisión';
      if(!TICKET_TRANSITIONS.Cerrado.includes(target))ticketFail_('Elige una etapa abierta para reabrir el ticket.');
      ticket.status=target; if(!changes.status){ticket.ownerEmail='';ticket.ownerName='';} ticket.solution='';ticket.validation={result:'',date:'',channel:'',note:''};
    } else {
      if (input.op !== 'update' || old.status === 'Cerrado') ticketFail_('El ticket está cerrado. CX puede reabrirlo si el problema persiste.', 'FORBIDDEN');
      if (actor.role !== 'CX') {
        const attendee = ticketCanAttend_(actor, old);
        Object.keys(changes).forEach(key => {
          if (!attendee || ['status', 'solution', 'safety', 'serial', 'model', 'nextAction', 'nextFollowUp'].concat(ticketProposalAttendeeFields_()).indexOf(key) < 0) ticketFail_('CX administra la clasificación, asignación, prioridad y cierre.', 'FORBIDDEN');
        });
      }
    }
  }
  ticket = ticketProposalDefaults_(ticket);
  const proposalFields = ticketProposalFields_();
  Object.keys(changes).forEach(key => {
    if (key === 'requestDetails') { ticket[key] = changes[key]; return; }
    if (key !== 'validation') ticket[key] = key === 'safety' ? changes[key] === true : ticketText_(changes[key], proposalFields[key] ? proposalFields[key].max : key === 'description' || key === 'solution' ? 4000 : key === 'clientifyUrl' ? 2000 : key === 'nextAction' ? 1000 : key === 'clientEmail' ? 254 : key === 'clientPhone' ? 60 : key === 'model' ? 120 : 200, false, key);
  });
  if (ticket.impact && ['blocked', 'partial', 'question'].indexOf(ticket.impact) < 0) ticketFail_('Selecciona un impacto válido.');
  ['title', 'description', 'client', 'category', 'subcategory'].forEach(key => { if (!ticket[key]) ticketFail_('Completa el asunto, descripción, cliente y clasificación del ticket.'); });
  if (ticket.clientEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(ticket.clientEmail)) ticketFail_('Revisa el correo electrónico del contacto.');
  ticketCheckClassification_(ticket);
  ticketIntakeValidate_(ticket, changes, old);
  if (ticket.clientifyUrl && !/^https:\/\/(?:[a-z0-9-]+\.)*clientify\.com\/contacts\/details\/\d+\/?(?:[?#].*)?$/i.test(ticket.clientifyUrl)) ticketFail_('Agrega un enlace válido del contacto en Clientify o deja el campo vacío.');
  if (TICKET_PRIORITIES.indexOf(ticket.priority) < 0) ticketFail_('Selecciona una prioridad válida.');
  // Risk can be raised by anyone attending; it cannot be erased by later edits.
  ticket.safety = Boolean(ticket.safety || (old && old.safety) || /sobrecalent|humo\b|quemadur|descarga el[eé]ctrica|riesgo de seguridad/i.test(ticket.title + ' ' + ticket.description));
  if (ticket.safety) ticket.priority = 'Crítica';
  else if (!old && ticket.impact === 'blocked') ticket.priority = 'Alta';
  const users = actor.role === 'Reportante' ? [] : ticketUsers_(ss);
  if (ticket.ownerEmail) {
    ticket.ownerEmail = ticketEmail_(ticket.ownerEmail);
    const owner = users.find(u => u.email === ticket.ownerEmail);
    if (!owner) ticketFail_('El responsable debe estar activo en Usuarios tickets.');
    ticket.ownerName = owner.name;
  } else ticket.ownerName = '';
  if (old && input.op !== 'reopen' && old.status !== ticket.status) {
    if ((TICKET_TRANSITIONS[old.status] || []).indexOf(ticket.status) < 0) ticketFail_('Ese cambio de estado no está permitido.');
    if (!ticketCanAttend_(actor,old)) ticketFail_('Solo el responsable asignado o CX puede actualizar la atención.','FORBIDDEN');
    if (!ticketRoleTransitions_(actor)[old.status].includes(ticket.status)) ticketFail_('Este cambio de estado corresponde a CX.','FORBIDDEN');
    if (['En espera de cliente', 'En espera interna'].indexOf(ticket.status) >= 0 && !comment) ticketFail_('Explica en un comentario qué se está esperando.');
    if (!['Resuelto','Validación con cliente','Cerrado'].includes(ticket.status) && ['Resuelto', 'Validación con cliente'].indexOf(old.status) >= 0 && !comment) ticketFail_('Explica por qué el problema requiere más atención.');
    if (!['Resuelto','Validación con cliente','Cerrado'].includes(ticket.status)) {ticket.validation={result:'',date:'',channel:'',note:''};ticket.resolvedAt='';}
  }
  if (['Asignado', 'En atención', 'En espera de cliente', 'En espera interna', 'Resuelto', 'Validación con cliente', 'Cerrado'].indexOf(ticket.status) >= 0 && !ticket.ownerEmail) ticketFail_('Selecciona un responsable antes de continuar.');
  if (['Resuelto', 'Validación con cliente', 'Cerrado'].indexOf(ticket.status) >= 0 && !ticket.solution.trim()) ticketFail_('Registra la descripción de la solución antes de resolver, validar o cerrar el ticket.');
  if (changes.validation) {
    if (actor.role !== 'CX' || !['Resuelto','Validación con cliente','Cerrado'].includes(ticket.status)) ticketFail_('La validación se registra por CX al resolver, validar o cerrar el ticket.','FORBIDDEN');
    const v = changes.validation;
    ticket.validation = { result: ticketText_(v.result, 50, true, 'el resultado de validación'), date: ticketText_(v.date, 10, true, 'la fecha de validación'), channel: ticketText_(v.channel, 40, true, 'el canal de validación'), note: ticketText_(v.note, 2000, true, 'el detalle de validación y los intentos de contacto') };
    const day = new Date(v.date + 'T12:00:00Z');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v.date) || isNaN(day.getTime()) || day.toISOString().slice(0,10) !== v.date || v.date > Utilities.formatDate(new Date(), 'America/Mexico_City', 'yyyy-MM-dd') || v.date < Utilities.formatDate(new Date(ticket.createdAt), 'America/Mexico_City', 'yyyy-MM-dd')) ticketFail_('Revisa la fecha de validación; debe estar entre el registro del ticket y hoy.');
    if (['Confirmado', 'Sin respuesta', 'No conforme'].indexOf(v.result) < 0 || ['Llamada', 'WhatsApp', 'Correo', 'Otro'].indexOf(v.channel) < 0) ticketFail_('Selecciona un resultado y un canal válidos para la validación.');
  }
  if (ticket.status === 'Cerrado' && ticket.validation.result === 'No conforme') ticketFail_('El cliente está No conforme. Regresa el ticket a En atención antes de continuar.');
  if (ticket.status === 'Cerrado' && (!old || old.status !== 'Cerrado') && (!ticket.validation.result || !ticket.validation.date || !ticket.validation.channel || !ticket.validation.note)) ticketFail_('Para cerrar, registra la validación del cliente, incluso si no respondió.');
  const today = Utilities.formatDate(new Date(), 'America/Mexico_City', 'yyyy-MM-dd');
  if (ticket.nextFollowUp) {
    const date = new Date(ticket.nextFollowUp + 'T12:00:00Z');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(ticket.nextFollowUp) || isNaN(date.getTime()) || date.toISOString().slice(0,10) !== ticket.nextFollowUp) ticketFail_('Revisa la fecha del próximo seguimiento.');
    if (Object.prototype.hasOwnProperty.call(changes, 'nextFollowUp') && ticket.nextFollowUp < today) ticketFail_('El próximo seguimiento debe ser hoy o una fecha posterior.');
  }
  // Existing records remain editable; attending a case requires a concrete next step.
  if (old && ['En atención', 'En espera de cliente', 'En espera interna'].indexOf(ticket.status) >= 0 && (!ticket.nextAction || !ticket.nextFollowUp)) ticketFail_('Registra la siguiente acción y su fecha de seguimiento.');
  if (ticket.status === 'Resuelto' && (!old || old.status !== 'Resuelto')) ticket.resolvedAt = now;
  if (['Validación con cliente','Cerrado'].includes(ticket.status) && !ticket.resolvedAt) ticket.resolvedAt=now;
  if (ticket.status === 'Cerrado' && old && old.status !== 'Cerrado') {
    ticket.closedAt = now;
    ticket.closedBy = { name: actor.name, email: actor.email, verified: actor.verified !== false, identitySource: actor.identitySource || 'verified-access' };
  }
  if (ticket.status === 'En atención' && old && ['Resuelto', 'Validación con cliente'].indexOf(old.status) >= 0) ticket.resolvedAt = '';
  if (['Resuelto', 'Validación con cliente', 'Cerrado'].indexOf(ticket.status) >= 0) { ticket.nextAction = ''; ticket.nextFollowUp = ''; }
  ticketProposalValidate_(ticket, changes, old, now);
  if(input.op==='create'&&typeof ticketServiceDuplicateGuard_==='function')ticketServiceDuplicateGuard_(records,ticket,input);
  if (evidence.length) ticket.attachments = ticketStoreEvidence_(ss, ticket.id, evidence);
  const tracked = ['requestType', 'requestDetails', 'reopenCategory', 'status', 'ownerEmail', 'priority', 'category', 'subcategory', 'solution', 'validation', 'title', 'description', 'client', 'clientifyUrl', 'safety', 'serial', 'impact', 'nextAction', 'nextFollowUp', 'attachments', 'clientEmail', 'clientPhone', 'model'].concat(Object.keys(proposalFields));
  const labels = { requestType: 'Tipo de atención', requestDetails: 'Contexto de la solicitud', reopenCategory: 'Motivo de reapertura (categoría)', status: 'Estado', ownerEmail: 'Responsable', priority: 'Prioridad', category: 'Categoría', subcategory: 'Tipo', solution: 'Solución', validation: 'Validación', title: 'Asunto', description: 'Descripción', client: 'Cliente', clientifyUrl: 'Clientify', safety: 'Seguridad', serial: 'Serie', impact: 'Impacto', nextAction: 'Siguiente acción', nextFollowUp: 'Próximo seguimiento', attachments: 'Evidencia', clientEmail: 'Correo del contacto', clientPhone: 'Teléfono del contacto', model: 'Modelo del equipo' };
  Object.keys(proposalFields).forEach(key => { labels[key] = proposalFields[key].label; });
  const diffs = tracked.filter(key => old ? JSON.stringify(old[key]) !== JSON.stringify(ticket[key]) : key === 'validation' ? Boolean(ticket.validation.result) : Boolean(ticket[key])).map(key => labels[key] + ': ' + ticketHistoryValue_(key, old && old[key], users) + ' → ' + ticketHistoryValue_(key, ticket[key], users));
  if (old && !diffs.length && !comment && input.op !== 'reopen') ticketFail_('Agrega un comentario o realiza un cambio antes de guardar.');
  ticket.updatedAt = now; ticket.revision = (old ? old.revision : 0) + 1;
  const eventId = 'EVT-' + Utilities.getUuid();
  const escalate = ticket.safety && (!old || !old.safety || input.op === 'reopen');
  if (escalate) ticket.lastEscalationEvent = eventId;
  const snapshot = JSON.stringify(ticket);
  if (snapshot.length > 40000 || diffs.join('\n').length > 40000) ticketFail_('El contenido del ticket excede el límite del MVP. Resume la información.');
  if (input.op === 'create' && actor.role === 'Reportante') ticketPrepareIntakeSheets_(ss);
  const auditedComment = (input.op==='reopen'?[ticket.reopenReason,comment].filter(Boolean).join('\n'):comment) + (sheetConflict ? '\nEtapa escrita en Sheets antes de validar: «' + sheetConflict.entered + '». Etapa confirmada anterior: «' + sheetConflict.confirmed + '».' : '');
  ticketSheet_(ss, 'Historial tickets').appendRow([eventId, ticket.id, now, clean_(actor.name), actor.email, action, clean_(diffs.join('\n')), clean_(auditedComment), input.request, fingerprint, snapshot, ticket.revision]);
  SpreadsheetApp.flush(); // Confirm the audit write before any CRM note or reuse.
  // Reuse only the history read under this mutation's lock, plus the successfully
  // appended event. No cross-request cache and no extra read for note/dashboard.
  const confirmedEvents=events.concat([{id:eventId,ticketId:ticket.id,date:now,actor:actor.name,email:actor.email,action:action,request:input.request,snapshot:JSON.parse(snapshot),revision:ticket.revision}]);
  // The event is authoritative. A failed report projection must not lose a confirmed ticket.
  const projectionPending = ticketSyncReports_(ss, ticket);
  const clientifyNote = input.op === 'create' ? ticketCreationNote_(ss, ticket, input.request, confirmedEvents) : null;
  let dashboardPending = false;
  if (typeof refreshTicketsAfterSave_ === 'function') dashboardPending = refreshTicketsAfterSave_(ss, confirmedEvents).pending;
  else { try { ticketRefreshDashboard_(ss, confirmedEvents); } catch (_) { dashboardPending = true; } }
  return { ticket: ticketPublic_(ticket), savedRequest: input.request, projectionPending: projectionPending, clientifyNote: clientifyNote, dashboardPending: dashboardPending };
}
function ticketApi_(ss, input) {
  if (!ticketOriginAllowed_(String(input.returnOrigin || ''))) ticketFail_('Este sitio no está autorizado para abrir tickets.', 'ORIGIN');
  if (!/^[A-Za-z0-9_-]{8,100}$/.test(String(input.request || ''))) ticketFail_('Falta la referencia de solicitud.');
  let result;
  if (input.op === 'report-config') result = { categories: TICKET_CATEGORIES, legacyCategories: TICKET_LEGACY_CATEGORIES, legacyTypes: TICKET_LEGACY_TYPES, managementUsers: ticketManagementUsers_(ss), reporters: readAdvisors_(ss).map(u => u.name).filter((n,i,a) => a.indexOf(n) === i), proposalOptions: ticketProposalConfig_() };
  else if (input.op === 'receipt') result=ticketServiceReceipt_(ss,input);
  else if (input.op === 'report-contact') {
    // Full contact details require the same private commercial access as Sales.
    // Anonymous ticket intake keeps the existing name-only response.
    if (input.integrationKey) {
      try { authorizeRequest_(input.integrationKey); }
      catch (_) { ticketFail_('No se validó el acceso del equipo. Revisa la clave de integración o completa el contacto manualmente.', 'CLIENTIFY_ACCESS_REQUIRED'); }
    }
    const contact = fetchClientifyContact_(input.url);
    result = { contact: input.integrationKey ? contact : { id: contact.id, name: contact.name } };
  }
  else if (input.op === 'submit-report') {
    // Public intake grants no read, assignment, update or CX permissions.
    const name = ticketText_(input.reporterName, 120, true, 'tu nombre');
    const actor = { name: name, email: 'report-' + ticketHash_(String(input.id || '')).slice(0,32) + '@tickets.invalid', role: 'Reportante', verified: false };
    if (input.changes != null && (typeof input.changes !== 'object' || Array.isArray(input.changes))) ticketFail_('Revisa los cambios del ticket.');
    const changes = Object.assign({}, input.changes || {});
    if (!changes.title && changes.description) changes.title = String(changes.description).split(/\r?\n/)[0].slice(0,120);
    if (!changes.category && !changes.subcategory) { changes.category = 'Otro'; changes.subcategory = 'Solicitudes no clasificadas'; }
    const saved = ticketMutation_(ss, Object.assign({}, input, { changes: changes, op: 'create', revision: 0 }), actor);
    result = { savedRequest: saved.savedRequest, projectionPending: saved.projectionPending, clientifyNote: saved.clientifyNote,
      ticket: { id: saved.ticket.id, folio: saved.ticket.folio, status: saved.ticket.status, safety: saved.ticket.safety } };
  }
  else if (input.op === 'login') result = ticketLogin_(ss, input);
  else {
    const actor = ticketActor_(ss, input);
    const readKey = typeof ticketReadCacheKey_ === 'function' ? ticketReadCacheKey_(actor, input) : '';
    if (readKey) { try { const hit = CacheService.getScriptCache().get(readKey); if (hit) return Object.assign({ ok: true, request: input.request }, JSON.parse(hit)); } catch (_) {} }
    if (input.op === 'logout') { if (input.session) CacheService.getScriptCache().remove('ticket-session-' + ticketHash_(input.session)); result = {}; }
    else if (input.op === 'import-contact') result = { contact: fetchClientifyContact_(input.url) };
    else if (['create', 'update', 'reopen', 'improve'].indexOf(input.op) >= 0) result = ticketMutation_(ss, input, actor);
    else {
      const events = ticketEvents_(ss), records = ticketRecords_(events);
      if (input.op === 'related') {
        const contactId=input.url?extractClientifyContactId_(input.url):'', email=String(input.email||'').trim().toLowerCase(),phone=String(input.phone||'').replace(/\D/g,''),group=String(input.groupName||'').trim();
        if (!contactId && phone.length<7&&!group&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) ticketFail_('Selecciona un contacto válido.');
        const related=Object.keys(records).map(id=>records[id]).filter(t=>t.status!=='Cerrado' && ticketCanRead_(actor,t) && (typeof ticketServiceContact_==='function'?ticketServiceContact_(t,{clientifyUrl:input.url,clientEmail:email,clientPhone:phone,category:input.category,requestDetails:{groupName:group}}):(contactId ? ticketRelatedContactId_(t.clientifyUrl)===contactId : String(t.clientEmail||'').trim().toLowerCase()===email)));
        related.sort((a,b)=>(Number(b.category===input.category)-Number(a.category===input.category)) || b.updatedAt.localeCompare(a.updatedAt));
        result={total:related.length,cards:related.slice(0,5).map(t=>({id:t.id,folio:t.folio,title:t.title,status:t.status,category:t.category}))};
      } else if (input.op === 'detail') {
        const record = records[String(input.id || '')];
        if (!record || !ticketCanRead_(actor, record)) ticketFail_('No tienes acceso a este ticket.', 'FORBIDDEN');
        result = { service:typeof ticketServiceState_==='function'?ticketServiceState_(record,events,new Date()):null,ticket: ticketPublic_(record), history: events.filter(e => e.ticketId === record.id).map(e => ({ date: e.date, actor: e.actor, action: e.action, changes: e.changes, comment: e.comment })) };
      } else if (input.op === 'evidence') {
        const record = records[String(input.id || '')];
        if (!record || !ticketCanRead_(actor, record)) ticketFail_('No tienes acceso a este ticket.', 'FORBIDDEN');
        const attachment = (record.attachments || []).find(a => a.id === input.fileId);
        if (!attachment) ticketFail_('La evidencia no pertenece a este ticket.', 'FORBIDDEN');
        result = { file: ticketReadEvidence_(attachment) };
      } else if (input.op === 'monthly-export') {
        const readable = ticketReportingRecords_(events).filter(t => ticketCanRead_(actor, t));
        const ids = new Set(readable.map(t => t.id));
        const selectedEvents=events.filter(e=>ids.has(e.ticketId)),report=input.serviceVersion==='2026.11.25.3'?ticketServiceMonthly_(readable,selectedEvents,String(input.month||''),new Date(),input.filters).report:ticketMonthlyReport_(readable,selectedEvents,String(input.month||''),new Date());
        const content = ticketMonthlyCsv_(report);
        if (content.length > 1500000) ticketFail_('El reporte excede el tamaño de descarga. Descárgalo desde Panel tickets en Sheets.', 'CAPACITY');
        result = { file: { name: 'Tickets-' + report.month + '.csv', mimeType: 'text/csv;charset=utf-8', content: content }, month: report.month };
      } else if (input.op === 'monthly') {
        const readable = ticketReportingRecords_(events).filter(t => ticketCanRead_(actor, t));
        const allowedIds = new Set(readable.map(t => t.id));
        const selectedEvents=events.filter(e=>allowedIds.has(e.ticketId)),report=input.serviceVersion==='2026.11.25.3'?ticketServiceMonthly_(readable,selectedEvents,String(input.month||''),new Date(),input.filters).report:ticketMonthlyReport_(readable,selectedEvents,String(input.month||''),new Date());
        if(report.operational){report.operational.rowTotal=report.operational.rows.length;report.operational.improvementTotal=report.operational.improvements.length;report.operational.rows=report.operational.rows.slice(0,20);report.operational.improvements=report.operational.improvements.slice(0,20);}
        const offset = Math.max(0, Math.floor(Number(input.offset) || 0)), limit = 20;
        const details = report.details;
        report.details = details.slice(offset, offset + limit);
        delete report.throughputDetails; // No unbounded solution/history payload in the monthly UI.
        result = { report: report, total: details.length, offset: offset, hasMore: offset + limit < details.length };
      } else if (input.op === 'list') {
        let cards = Object.keys(records).map(id => records[id]).filter(t => ticketCanRead_(actor, t));
        const daily = ticketDailyReport_(cards, new Date());
        const todayIds = new Set(daily.items.map(t => t.id));
        const counts = { today: daily.total, all: cards.length, open: cards.filter(t => t.status !== 'Cerrado').length, process: cards.filter(t => t.status !== 'Nuevo' && t.status !== 'Cerrado').length, mine: cards.filter(t => t.ownerEmail === actor.email && t.status !== 'Cerrado').length, quality: cards.filter(t => t.safety && t.status !== 'Cerrado').length, closed: cards.filter(t => t.status === 'Cerrado').length };
        const today = Utilities.formatDate(new Date(), 'America/Mexico_City', 'yyyy-MM-dd');
        counts.unassigned=cards.filter(t=>t.status!=='Cerrado'&&!t.ownerEmail).length;
        counts.overdue=cards.filter(t=>t.status!=='Cerrado'&&t.nextFollowUp&&t.nextFollowUp<today).length;
        counts.validation=cards.filter(t=>['Resuelto','Validación con cliente'].indexOf(t.status)>=0).length;
        const view = input.view || 'open';
        if (['open', 'process', 'mine', 'quality', 'closed', 'unassigned', 'overdue', 'validation', 'all', 'today'].indexOf(view) < 0) ticketFail_('Selecciona una vista válida.');
        cards = cards.filter(t => view === 'today' ? todayIds.has(t.id) : view === 'all' ? true : view === 'unassigned' ? t.status!=='Cerrado'&&!t.ownerEmail : view === 'overdue' ? t.status!=='Cerrado'&&t.nextFollowUp&&t.nextFollowUp<today : view === 'validation' ? ['Resuelto','Validación con cliente'].indexOf(t.status)>=0 : view === 'closed' ? t.status === 'Cerrado' : view === 'process' ? t.status !== 'Nuevo' && t.status !== 'Cerrado' : view === 'mine' ? t.status !== 'Cerrado' && t.ownerEmail === actor.email : view === 'quality' ? t.status !== 'Cerrado' && t.safety : t.status !== 'Cerrado');
        if (input.status) cards = cards.filter(t => t.status === input.status);
        if (input.category) cards = cards.filter(t => t.category === input.category);
        if (input.owner) cards = cards.filter(t => input.owner === 'unassigned' ? !t.ownerEmail : t.ownerEmail === input.owner);
        const now = Date.now();
        if (input.ageDays && [7,14,30].indexOf(Number(input.ageDays)) < 0) ticketFail_('Selecciona una antigüedad válida.');
        if (input.ageDays) cards = cards.filter(t => now - new Date(t.createdAt).getTime() >= Number(input.ageDays) * 86400000);
        if (input.attention === 'overdue') cards = cards.filter(t => t.status !== 'Cerrado' && t.nextFollowUp && t.nextFollowUp < today);
        else if (input.attention === 'stale') cards = cards.filter(t => t.status !== 'Cerrado' && now - new Date(t.updatedAt).getTime() >= 7 * 86400000);
        else if (input.attention === 'sla') cards = cards.filter(t => t.status !== 'Cerrado' && t.resolutionDue && t.resolutionDue < today);
        else if (input.attention && input.attention !== 'all') ticketFail_('Selecciona un filtro de atención válido.');
        const query = String(input.query || '').trim().toLocaleLowerCase('es-MX').slice(0,200);
        if (query) cards = cards.filter(t => [t.folio, t.title, t.client].join(' ').toLocaleLowerCase('es-MX').indexOf(query) >= 0);
        const todayRank = new Map(daily.items.map((t,i) => [t.id,i]));
        if (view === 'today') cards.sort((a,b) => todayRank.get(a.id) - todayRank.get(b.id));
        else cards.sort((a,b) => Number(Boolean(b.safety))-Number(Boolean(a.safety)) || Number(ticketDeadline_(b,today).state==='late')-Number(ticketDeadline_(a,today).state==='late') || (TICKET_PRIORITIES.indexOf(b.priority) - TICKET_PRIORITIES.indexOf(a.priority)) || b.updatedAt.localeCompare(a.updatedAt));
        const offset = Math.max(0, Math.floor(Number(input.offset) || 0)), limit = 12;
        result = { cards: cards.slice(offset, offset + limit).map(t=>ticketListCard_(t,today)), total: cards.length, offset: offset, hasMore: offset + limit < cards.length, counts: counts, daily: { day: daily.day, total: daily.total, counts: daily.counts, reasons: Object.fromEntries(daily.items.map(t => [t.id, t.reasons])) }, attentionSummary: ticketAttentionSummary_(Object.keys(records).map(id=>records[id]).filter(t=>ticketCanRead_(actor,t)),events,new Date()), stats: ticketStats_(Object.keys(records).map(id => records[id]).filter(t => ticketCanRead_(actor,t)), new Date()) };
      } else ticketFail_('Acción de tickets no disponible.');
    }
    if (readKey && result) { const encoded = JSON.stringify(result); if (encoded.length < 70000) { try { CacheService.getScriptCache().put(readKey, encoded, 15); } catch (_) {} } }
  }
  return Object.assign({ ok: true, request: input.request }, result);
}
function setupTickets_(ss) {
  [['Tickets', TICKET_HEADERS], ['Historial tickets', TICKET_EVENT_HEADERS], ['Usuarios tickets', TICKET_USER_HEADERS], ['Escalaciones Calidad', TICKET_QUALITY_HEADERS]].forEach(pair => {
    const sheet = getOrCreateSheet_(ss, pair[0], pair[1]);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, pair[1].length).setBackground('#173e57').setFontColor('#ffffff').setFontWeight('bold').setWrap(true);
  });
  const users = ss.getSheetByName('Usuarios tickets');
  if (users.getLastRow() < 2) {
    const advisors = ss.getSheetByName(ADVISORS_SHEET), seen = {};
    const rows = advisors && advisors.getLastRow() > 1 ? advisors.getRange(2, 1, advisors.getLastRow() - 1, 3).getValues().filter(r => r[0] === true && r[1] && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(ticketEmail_(r[2]))).filter(r => { const e = ticketEmail_(r[2]); if (seen[e]) return false; seen[e] = true; return true; }).map(r => [true, String(r[1]).trim(), ticketEmail_(r[2]), 'Responsable']) : [];
    if (rows.length) users.getRange(2, 1, rows.length, 4).setValues(rows);
  }
  if (SpreadsheetApp.newDataValidation) {
    users.getRange('A2:A1000').setDataValidation(SpreadsheetApp.newDataValidation().requireCheckbox().build());
    users.getRange('D2:D1000').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['CX', 'Responsable', 'Calidad'], true).setAllowInvalid(false).build());
  }
  return 'Tickets, historial, usuarios y escalaciones están listos.';
}
function ticketRequireAdmin_() {
  const active = ticketEmail_(Session.getActiveUser().getEmail()), effective = ticketEmail_(Session.getEffectiveUser().getEmail());
  if (!active || active !== effective) throw new Error('Ejecuta esta configuración desde Apps Script con la cuenta administradora de la implementación.');
}
function publicarPermisosTickets() {
  ticketRequireAdmin_();
  const users = ticketUserRows_(SpreadsheetApp.openById(SPREADSHEET_ID));
  if (!users.some(u => u.role === 'CX')) throw new Error('Debe existir al menos una persona activa con rol CX.');
  PropertiesService.getScriptProperties().setProperty('TICKETS_USERS_POLICY', JSON.stringify(users));
  return 'Permisos de tickets aplicados. Desactivar una persona en Usuarios tickets revoca su acceso de inmediato.';
}
function activarTickets() {
  ticketRequireAdmin_();
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID), result = setupTickets_(ss);
  ticketEvidenceRoot_();
  ticketRefreshDashboard_(ss);
  // New module data is app-managed. Do not change protection on commercial sheets.
  ['Tickets', 'Historial tickets', 'Usuarios tickets', 'Escalaciones Calidad'].forEach(name => {
    const sheet = ss.getSheetByName(name), description = 'Actipulse tickets: administración';
    const existing = sheet.getProtections(SpreadsheetApp.ProtectionType.SHEET).find(p => p.getDescription() === description);
    const protection = existing || sheet.protect().setDescription(description);
    protection.setWarningOnly(false);
    const email = Session.getEffectiveUser().getEmail(); protection.addEditor(email);
    const others = protection.getEditors().map(u => u.getEmail()).filter(e => e !== email);
    if (others.length) protection.removeEditors(others);
    if (protection.canDomainEdit()) protection.setDomainEdit(false);
  });
  publicarPermisosTickets();
  return result + ' Publica la nueva versión y el HTML. Calidad se supervisa en la bandeja del MVP; no se envían correos automáticos.';
}
function configurarAccesoTickets() {
  ticketRequireAdmin_();
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID), ui = SpreadsheetApp.getUi();
  const answer = ui.prompt('Acceso personal a tickets', 'Correo de una persona activa en Usuarios tickets. Esta acción renueva su clave personal.', ui.ButtonSet.OK_CANCEL);
  if (answer.getSelectedButton() !== ui.Button.OK) return;
  const email = ticketEmail_(answer.getResponseText());
  if (!ticketUsers_(ss).some(u => u.email === email)) throw new Error('Primero activa a esa persona y configura su rol en Usuarios tickets.');
  const secret = Utilities.getUuid() + Utilities.getUuid();
  PropertiesService.getScriptProperties().setProperty('TICKET_KEY_' + ticketHash_(email), ticketHash_(email + ':' + secret));
  ui.alert('Clave personal de ' + email + '\n\n' + secret + '\n\nCompártela en privado. No la pegues en el HTML ni en una celda compartida.');
}

// Exact contact matching only; malformed historical links never match another contact.
function ticketRelatedContactId_(url) { try { return url?extractClientifyContactId_(url):''; } catch (_) { return ''; } }
function ticketDeadline_(ticket,today) {
  if (['Resuelto','Validación con cliente','Cerrado'].indexOf(ticket.status)>=0) return {state:'resolved',label:ticket.status==='Cerrado'?'Cerrado':'Solución registrada'};
  if (!ticket.resolutionDue) return {state:'none',label:'Sin plazo acordado'};
  return ticket.resolutionDue<today?{state:'late',label:'Plazo vencido'}:ticket.resolutionDue===today?{state:'today',label:'Vence hoy'}:{state:'on-time',label:'Dentro del plazo'};
}
function ticketAttentionSummary_(records,events,now) {
  const ids=new Set(records.map(t=>t.id)), areas={};let hours=0,count=0;
  records.forEach(t=>{const name=t.responsibleArea||'Sin área';(areas[name]||(areas[name]=[])).push(t);});
  const created=new Map(records.map(t=>[t.id,new Date(t.createdAt).getTime()])), first=new Map();
  events.forEach(e=>{if(!ids.has(e.ticketId))return;const n=ticketFirstContactInstant_((e.snapshot||{}).lastContactAt);if(Number.isFinite(n)&&n>=created.get(e.ticketId)&&n<=now.getTime()&&(!first.has(e.ticketId)||n<first.get(e.ticketId)))first.set(e.ticketId,n);});
  first.forEach((n,id)=>{hours+=(n-created.get(id))/3600000;count++;});
  return {firstContactHours:count?hours/count:null,firstContactCount:count,byArea:Object.keys(areas).sort().map(name=>{const stats=ticketStats_(areas[name],now);return {area:name,open:stats.open,unassigned:stats.unassigned,overdue:stats.overdue,avgResolutionHours:stats.avgResolutionHours};})};
}

function ticketFirstContactInstant_(value) {
  if (typeof value==='string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) {
    try {const local=value.replace('T',' '),zone='America/Mexico_City',format='yyyy-MM-dd HH:mm',date=Utilities.parseDate(local,zone,format);return Utilities.formatDate(date,zone,format)===local?date.getTime():NaN;}catch(_){return NaN;}
  }
  const time=ticketReportingInstant_(value);return time===null?NaN:time;
}

// List payload owns only the visible row; detail/evidence remain separate reads.
function ticketListCard_(ticket,today) {
  const card={};
  ['id','folio','title','client','ownerName','nextAction','nextFollowUp','status','safety','priority','updatedAt','resolutionDue','category','serviceTarget'].forEach(key=>{card[key]=ticket[key]===undefined?'':ticket[key];});
  card.deadline=ticketDeadline_(ticket,today);return card;
}


/**
 * Private ticket evidence. No endpoint, permission changes, or Sheet writes.
 *
 * Upload contract: [{name, mimeType, base64, size?}], standard padded base64
 * without a data: URL. JPEG (.jpg/.jpeg), PNG and PDF only. Limits use binary
 * bytes: 3 entries, 2 MiB each, 5 MiB altogether (including duplicate entries).
 * ticketValidateEvidence_ is side-effect-free and returns the same shape plus
 * computed size/hash. Its base64 is TRANSIENT: never persist this return value.
 * ticketStoreEvidence_ accepts either raw uploads or that validated result and
 * returns ONLY [{id,name,url,mimeType,size,hash}] for the authoritative snapshot.
 *
 * Integration order: validate evidence -> fingerprint its metadata -> complete
 * ALL ticket/auth/business/size validation -> store -> append authoritative
 * event. Keep the caller's script lock through the event. Store also serializes
 * standalone calls, without releasing a lock already held by the caller. Failed
 * events/partial Drive failures leave private files for deterministic retry;
 * nothing here deletes files, including user-moved or duplicate files.
 *
 * During admin-only activarTickets, call ticketEvidenceRoot_() once to obtain
 * Drive authorization and prepare the folder (returns a Drive Folder). Web app
 * must execute as its script owner. TICKETS_EVIDENCE_FOLDER_ID is a Script
 * Property; a configured but invalid/inaccessible/shared folder is an ERROR,
 * never a reason to fall back to another folder. No sharing mutations are used.
 *
 * ticketReadEvidence_(attachment) accepts ONLY an attachment selected from the
 * authoritative snapshot AFTER main authenticates the actor, checks
 * ticketCanRead_, and matches requested fileId to that ticket's attachments.
 * A raw public file ID/URL is NOT authorization. Returns {name,mimeType,base64}
 * for the authenticated POST download. Public receipts must omit attachments
 * (including IDs, URLs and any attachments in historical snapshots).
 *
 * Test doubles needed in addition to the ticket fixture:
 * ss.getId(); Lock.hasLock()/waitLock()/releaseLock(); Session effective email;
 * Utilities.base64Decode/base64Encode/newBlob, byte[] SHA_256 computeDigest;
 * DriveApp.Access.PRIVATE/getRootFolder/getFolderById/getFileById;
 * Folder.getFoldersByName/createFolder/getFilesByName/createFile;
 * Folder/File.getId/getName/getParents/getOwner/isTrashed/getSharingAccess/
 * getEditors/getViewers; File.getMimeType/getSize/getBlob().getBytes();
 * iterators.hasNext/next and User.getEmail. Only permission READS are needed.
 */

function ticketEvidenceFail_(message, code) {
  const error = new Error(message);
  error.ticketCode = code || 'EVIDENCE_VALIDATION';
  throw error;
}

function ticketEvidenceHash_(bytesOrText) {
  // Hash bytes directly; ticketHash_ stringifies its input and is not a byte hash.
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, bytesOrText)
    .map(b => ('0' + (b & 255).toString(16)).slice(-2)).join('');
}

function ticketEvidenceName_(value, mimeType) {
  if (typeof value !== 'string' || !value.trim() || value.length > 512) {
    ticketEvidenceFail_('Revisa el nombre de la evidencia.');
  }
  const basename = value.normalize('NFC').trim().split(/[\\/]/).pop();
  const match = /^(.*)\.([a-zA-Z0-9]+)$/.exec(basename);
  const extensions = { 'image/jpeg': ['jpg', 'jpeg'], 'image/png': ['png'], 'application/pdf': ['pdf'] };
  if (!match || typeof mimeType !== 'string' || !Object.prototype.hasOwnProperty.call(extensions, mimeType) ||
      extensions[mimeType].indexOf(match[2].toLowerCase()) < 0) {
    ticketEvidenceFail_('El nombre y el tipo de evidencia deben coincidir: JPG, PNG o PDF.');
  }
  let stem = match[1].replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g, '')
    .replace(/[^A-Za-z0-9À-ÖØ-öø-ÿ _()+=@-]/g, '_').replace(/\s+/g, ' ').trim();
  if (/^[=+@-]/.test(stem)) stem = '_' + stem;
  return (stem.slice(0, 110) || 'evidencia') + '.' + match[2].toLowerCase();
}

function ticketEvidenceMagic_(bytes, mimeType) {
  const signatures = {
    'image/jpeg': [255, 216, 255],
    'image/png': [137, 80, 78, 71, 13, 10, 26, 10],
    'application/pdf': [37, 80, 68, 70, 45]
  };
  const signature = signatures[mimeType];
  if (!signature || bytes.length < signature.length || !signature.every((b, i) => (bytes[i] & 255) === b)) {
    ticketEvidenceFail_('El contenido de la evidencia no corresponde a su tipo JPG, PNG o PDF.');
  }
}

function ticketValidateEvidence_(attachments) {
  if (attachments == null) return [];
  if (!Array.isArray(attachments) || attachments.length > 3) {
    ticketEvidenceFail_('Adjunta como máximo 3 evidencias.');
  }
  let total = 0;
  // Do not touch Drive, Properties, locks, or base64 utilities for [].
  return Array.from(attachments, attachment => {
    if (!attachment || typeof attachment !== 'object' || Array.isArray(attachment) ||
        Object.keys(attachment).some(key => ['name', 'mimeType', 'base64', 'size', 'hash'].indexOf(key) < 0)) {
      ticketEvidenceFail_('Adjunta archivos nuevos; no se aceptan enlaces ni IDs de otros archivos.');
    }
    const mimeType = typeof attachment.mimeType === 'string' ? attachment.mimeType.trim().toLowerCase() : '';
    const name = ticketEvidenceName_(attachment.name, mimeType), encoded = attachment.base64;
    if (typeof encoded !== 'string' || !encoded.length || encoded.length % 4 ||
        /[^A-Za-z0-9+/=]/.test(encoded)) {
      ticketEvidenceFail_('La evidencia no contiene base64 válido. Vuelve a seleccionarla.');
    }
    const padding = encoded.endsWith('==') ? 2 : encoded.endsWith('=') ? 1 : 0;
    const bodyLength = encoded.length - padding;
    if (encoded.indexOf('=') >= 0 && encoded.indexOf('=') !== bodyLength) {
      ticketEvidenceFail_('La evidencia no contiene base64 válido. Vuelve a seleccionarla.');
    }
    // Bound decoding/memory before accepting the payload; never trust client size.
    const expectedSize = encoded.length / 4 * 3 - padding;
    if (expectedSize > 2 * 1024 * 1024) ticketEvidenceFail_('Cada evidencia debe pesar como máximo 2 MB.');
    total += expectedSize;
    if (total > 5 * 1024 * 1024) ticketEvidenceFail_('Las evidencias deben pesar como máximo 5 MB en total.');
    let bytes;
    try {
      bytes = Utilities.base64Decode(encoded);
      if (bytes.length !== expectedSize || Utilities.base64Encode(bytes) !== encoded) throw new Error('base64');
    } catch (_) { ticketEvidenceFail_('La evidencia no contiene base64 válido. Vuelve a seleccionarla.'); }
    if (attachment.size !== undefined && (!Number.isSafeInteger(attachment.size) || attachment.size !== bytes.length)) {
      ticketEvidenceFail_('El tamaño de la evidencia no coincide con su contenido.');
    }
    ticketEvidenceMagic_(bytes, mimeType);
    const hash = ticketEvidenceHash_(bytes);
    if (attachment.hash !== undefined && attachment.hash !== hash) {
      ticketEvidenceFail_('La huella de la evidencia no coincide con su contenido.');
    }
    return { name: name, mimeType: mimeType, size: bytes.length, hash: hash, base64: encoded };
  });
}

function ticketEvidenceWithLock_(work) {
  let lock, acquired = false;
  try {
    lock = LockService.getScriptLock();
    if (!lock.hasLock()) { lock.waitLock(30000); acquired = true; }
    return work();
  } catch (error) {
    if (error && error.ticketCode) throw error;
    ticketEvidenceFail_('No se pudo acceder al almacenamiento privado de evidencias. Revisa permisos de Drive y TICKETS_EVIDENCE_FOLDER_ID; vuelve a intentar.', 'EVIDENCE_STORAGE');
  } finally {
    if (acquired) lock.releaseLock();
  }
}

function ticketEvidenceOwner_() {
  const email = String(Session.getEffectiveUser().getEmail() || '').trim().toLowerCase();
  if (!email) ticketEvidenceFail_('No se pudo verificar al propietario del almacenamiento de evidencias.', 'EVIDENCE_STORAGE');
  return email;
}

function ticketEvidencePrivate_(item, owner) {
  const user = item.getOwner();
  if (item.isTrashed() || !user || String(user.getEmail()).trim().toLowerCase() !== owner ||
      item.getSharingAccess() !== DriveApp.Access.PRIVATE || item.getEditors().length || item.getViewers().length) {
    ticketEvidenceFail_('La evidencia requiere archivos y carpetas privados, sin colaboradores y propiedad de la cuenta que ejecuta el script. Revisa TICKETS_EVIDENCE_FOLDER_ID.', 'EVIDENCE_STORAGE');
  }
}

function ticketEvidencePrivateTree_(folder, owner, seen) {
  seen = seen || [];
  if (seen.indexOf(folder.getId()) >= 0 || seen.length >= 50) {
    ticketEvidenceFail_('No se pudo verificar la carpeta privada de evidencias.', 'EVIDENCE_STORAGE');
  }
  ticketEvidencePrivate_(folder, owner);
  const parents = folder.getParents(), branch = seen.concat([folder.getId()]);
  while (parents.hasNext()) ticketEvidencePrivateTree_(parents.next(), owner, branch);
}

function ticketEvidenceOnly_(iterator) {
  if (!iterator.hasNext()) return null;
  const item = iterator.next();
  if (iterator.hasNext()) ticketEvidenceFail_('Hay nombres duplicados en el almacenamiento de evidencias. Administración debe revisarlos; no se borró ningún archivo.', 'EVIDENCE_STORAGE');
  return item;
}

function ticketEvidenceRootUnlocked_(create) {
  const properties = PropertiesService.getScriptProperties();
  const id = properties.getProperty('TICKETS_EVIDENCE_FOLDER_ID'), owner = ticketEvidenceOwner_();
  let root;
  if (id != null) {
    if (typeof id !== 'string' || !/^[A-Za-z0-9_-]{10,200}$/.test(id)) {
      ticketEvidenceFail_('TICKETS_EVIDENCE_FOLDER_ID no contiene un ID de carpeta válido.', 'EVIDENCE_STORAGE');
    }
    // Any failure here propagates. Never create a replacement for a bad property.
    root = DriveApp.getFolderById(id);
  } else {
    if (!create) ticketEvidenceFail_('Falta configurar TICKETS_EVIDENCE_FOLDER_ID.', 'EVIDENCE_STORAGE');
    const driveRoot = DriveApp.getRootFolder(), name = 'Actipulse Tickets - Evidencias privadas';
    ticketEvidencePrivateTree_(driveRoot, owner);
    // Recover even a root whose creation succeeded before setProperty failed.
    root = ticketEvidenceOnly_(driveRoot.getFoldersByName(name)) || driveRoot.createFolder(name);
  }
  ticketEvidencePrivateTree_(root, owner);
  if (id == null) properties.setProperty('TICKETS_EVIDENCE_FOLDER_ID', root.getId());
  return root;
}

function ticketEvidenceRoot_() {
  return ticketEvidenceWithLock_(() => ticketEvidenceRootUnlocked_(true));
}

function ticketEvidenceFolderName_(ss, ticketId) {
  if (!ss || typeof ss.getId !== 'function' || typeof ss.getId() !== 'string' || !ss.getId() ||
      typeof ticketId !== 'string' || !/^[A-Za-z0-9_-]{8,100}$/.test(ticketId)) {
    ticketEvidenceFail_('Falta una referencia válida del ticket para guardar evidencias.');
  }
  // Namespace by spreadsheet as well as ticket; never use contact names in Drive.
  return 'ticket-' + ticketEvidenceHash_(ss.getId() + ':' + ticketId);
}

function ticketEvidenceFileName_(hash, mimeType) {
  return hash + ({ 'image/jpeg': '.jpg', 'image/png': '.png', 'application/pdf': '.pdf' }[mimeType]);
}

function ticketEvidenceParent_(item, expectedId) {
  const parents = item.getParents();
  if (!parents.hasNext()) ticketEvidenceFail_('La evidencia no está en la carpeta privada esperada.', 'EVIDENCE_STORAGE');
  const parent = parents.next();
  if ((expectedId && parent.getId() !== expectedId) || parents.hasNext()) {
    ticketEvidenceFail_('La evidencia no está en la carpeta privada esperada.', 'EVIDENCE_STORAGE');
  }
  return parent;
}

function ticketEvidenceFileBytes_(file, attachment, owner, folderId) {
  ticketEvidencePrivate_(file, owner);
  ticketEvidenceParent_(file, folderId);
  if (file.getName() !== ticketEvidenceFileName_(attachment.hash, attachment.mimeType) ||
      file.getMimeType() !== attachment.mimeType || file.getSize() !== attachment.size ||
      file.getSize() > 2 * 1024 * 1024) {
    ticketEvidenceFail_('El archivo de evidencia cambió; no coincide con el registro del ticket.', 'EVIDENCE_STORAGE');
  }
  const bytes = file.getBlob().getBytes();
  if (bytes.length !== attachment.size || bytes.length > 2 * 1024 * 1024 || ticketEvidenceHash_(bytes) !== attachment.hash) {
    ticketEvidenceFail_('El contenido de la evidencia cambió; no coincide con su huella.', 'EVIDENCE_STORAGE');
  }
  ticketEvidenceMagic_(bytes, attachment.mimeType);
  return bytes;
}

function ticketEvidenceReference_(attachment) {
  if (!attachment || typeof attachment.id !== 'string' || !/^[A-Za-z0-9_-]{10,200}$/.test(attachment.id) ||
      typeof attachment.hash !== 'string' || !/^[a-f0-9]{64}$/.test(attachment.hash) ||
      !Number.isSafeInteger(attachment.size) || attachment.size < 1 || attachment.size > 2 * 1024 * 1024) {
    ticketEvidenceFail_('La referencia de evidencia del ticket no es válida.', 'EVIDENCE_REFERENCE');
  }
  const name = ticketEvidenceName_(attachment.name, attachment.mimeType);
  // Derive URL from the verified ID, ignoring any caller-provided link.
  return { id: attachment.id, name: name, url: 'https://drive.google.com/file/d/' + attachment.id + '/view',
    mimeType: attachment.mimeType, size: attachment.size, hash: attachment.hash };
}

function ticketStoreEvidence_(ss, ticketId, attachments) {
  // Revalidate normalized objects too: callers cannot bypass validation with a hash.
  const evidence = ticketValidateEvidence_(attachments);
  if (!evidence.length) return [];
  const folderName = ticketEvidenceFolderName_(ss, ticketId);
  return ticketEvidenceWithLock_(() => {
    const root = ticketEvidenceRootUnlocked_(true), owner = ticketEvidenceOwner_();
    const folder = ticketEvidenceOnly_(root.getFoldersByName(folderName)) || root.createFolder(folderName);
    ticketEvidencePrivateTree_(folder, owner);
    ticketEvidenceParent_(folder, root.getId());
    const stored = [], hashes = {};
    evidence.forEach(attachment => {
      if (hashes[attachment.hash]) return;
      const name = ticketEvidenceFileName_(attachment.hash, attachment.mimeType);
      const file = ticketEvidenceOnly_(folder.getFilesByName(name)) ||
        folder.createFile(Utilities.newBlob(Utilities.base64Decode(attachment.base64), attachment.mimeType, name));
      ticketEvidenceFileBytes_(file, attachment, owner, folder.getId());
      stored.push(ticketEvidenceReference_({ id: file.getId(), name: attachment.name, mimeType: attachment.mimeType,
        size: attachment.size, hash: attachment.hash }));
      hashes[attachment.hash] = true;
    });
    return stored;
  });
}

function ticketReadEvidence_(attachment) {
  // This server-private helper is not an authorization boundary; see contract above.
  const reference = ticketEvidenceReference_(attachment);
  return ticketEvidenceWithLock_(() => {
    const root = ticketEvidenceRootUnlocked_(false), owner = ticketEvidenceOwner_();
    const file = DriveApp.getFileById(reference.id), folder = ticketEvidenceParent_(file);
    if (!/^ticket-[a-f0-9]{64}$/.test(folder.getName())) {
      ticketEvidenceFail_('La evidencia no pertenece al almacenamiento de tickets.', 'EVIDENCE_REFERENCE');
    }
    ticketEvidenceParent_(folder, root.getId());
    ticketEvidencePrivateTree_(folder, owner);
    const bytes = ticketEvidenceFileBytes_(file, reference, owner, folder.getId());
    return { name: reference.name, mimeType: reference.mimeType, base64: Utilities.base64Encode(bytes) };
  });
}


/** Standalone Tickets reporting. Mutations call these helpers under their existing script lock. */
const TICKET_REPORTING_TIME_ZONE = 'America/Mexico_City';
const TICKET_DASHBOARD_SHEET = 'Panel tickets';

// Safe after a confirmed event: a CRM/queue failure must never reject the ticket.
// pending + queued:false means persistence was NOT confirmed; it promises no automatic retry.
function ticketCreationNote_(ss, ticket, request, confirmedEvents) {
  try { return ticketQueueCreationNote_(ss, ticket, request, confirmedEvents); }
  catch (_) { return { status: 'pending', queued: false, reason: 'queue_unconfirmed' }; }
}

function ticketQueueCreationNote_(ss, ticket, request, confirmedEvents) {
  if (!ticket || !ticket.id || !request) return { status: 'pending', queued: false, reason: 'creation_unconfirmed' };
  const creation = (confirmedEvents || ticketEvents_(ss)).find(e => e.ticketId === ticket.id && e.action === 'Ticket creado' && e.request === request);
  if (!creation) return { status: 'pending', queued: false, reason: 'creation_unconfirmed' };
  // Always use the immutable creation, including after a later edit or a transport replay.
  const original = creation.snapshot;
  const link = String(original.clientifyUrl || '').trim();
  if (!link) return { status: 'not_applicable', queued: false };
  let contactId;
  try {
    if (!/^https:\/\/(?:[a-z0-9-]+\.)*clientify\.com\/contacts\/details\/\d+\/?(?:[?#].*)?$/i.test(link)) throw new Error('contact');
    contactId = extractClientifyContactId_(link);
    const suppliedId = String(original.clientifyContactId || (original.clientify || {}).contactId || '').trim();
    if (suppliedId && suppliedId !== contactId) throw new Error('contact');
  } catch (_) { return { status: 'review', queued: false, reason: 'invalid_contact' }; }

  // One key per ticket, independent of edited content, destination or request references.
  const key = ticketHash_(JSON.stringify(['ticket', 'creation', original.id]));
  const sheet = getOrCreateSheet_(ss, CLIENTIFY_NOTES_SHEET, CLIENTIFY_NOTE_HEADERS);
  let index = findQuoteRow_(sheet, key), row;
  if (index) {
    row = sheet.getRange(index, 1, 1, CLIENTIFY_NOTE_HEADERS.length).getValues()[0];
    if (row[8] !== 'Pendiente' || (row[13] && new Date(row[13]).getTime() > Date.now())) {
      return Object.assign(clientifyNoteResult_(row), { queued: true });
    }
  } else {
    const note = ticketCreationNoteContent_(original), now = new Date();
    row = [key, 'ticket', clean_(original.id), clean_(original.folio), contactId,
      clean_(link), clean_(note.title), clean_(note.comment), 'Pendiente', 0,
      now, now, '', '', clean_(request)];
    sheet.appendRow(row);
    index = sheet.getLastRow();
  }
  SpreadsheetApp.flush();
  if (typeof commercialFastEnabled_ === 'function' && commercialFastEnabled_()) return Object.assign(clientifyNoteResult_(row), { queued: true });
  try {
    // The shared sender persists Enviando BEFORE HTTP, respects backoff and never
    // automatically retries ambiguous outcomes. The existing trigger reads this same row.
    return Object.assign(sendQueuedClientifyNote_(sheet, index, row), { queued: true });
  } catch (_) {
    // A sender/persistence interruption can follow an accepted POST. Never call it retryable.
    return { status: 'review', queued: true, reference: key, reason: 'send_unconfirmed' };
  }
}

function ticketCreationNoteContent_(ticket) {
  // Deliberate allowlist: no internal comments, description, solution, evidence,
  // attachments, follow-up notes, or email (public intake uses @tickets.invalid).
  const text = value => String(value == null ? '' : value)
    .replace(/\b(?:https?:\/\/|www\.)[^\s<>"']+/gi, '[enlace omitido]').trim();
  const escape = value => text(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const lines = [], add = (label, value) => { if (text(value)) lines.push(escape(label) + ': ' + escape(value)); };
  const actor = ticket.createdBy || {};
  add('Folio', ticket.folio);
  add('Fecha de registro (Ciudad de México)', Utilities.formatDate(new Date(ticket.createdAt), TICKET_REPORTING_TIME_ZONE, 'yyyy-MM-dd HH:mm'));
  add(actor.role === 'Reportante' || actor.verified === false ? 'Reportado por (nombre declarado, no verificado)' : 'Registrado por', actor.name);
  add('Cliente', ticket.client);
  add('Asunto', ticket.title);
  add('Modelo del equipo', ticket.model);
  add('Tipo de atención', ticketIntakeType_(ticket.category));
  add('Categoría', ticket.category);
  add('Tipo de incidencia', ticket.subcategory);
  add('Prioridad inicial', ticket.priority);
  add('Estado inicial', ticket.status);
  add('Impacto', { blocked: 'No puede continuar', partial: 'Puede continuar parcialmente', question: 'Consulta' }[ticket.impact]);
  if (ticket.safety) add('Seguridad de equipo', 'Marcado para revisión de Calidad');
  const comment = lines.join('<br>');
  if (comment.length > 25000) throw new Error('El resumen del ticket excede el límite de la nota.');
  return { title: 'Ticket creado · ' + text(ticket.folio || ticket.id), comment: comment };
}

// No services or implicit clock: this helper is also safe for authorized UI snapshots.
// reopened counts TICKETS ever reopened, not the number of reopening events.
// Resolution = createdAt -> latest resolvedAt, only while Resuelto/Validación/Cerrado.
function ticketStats_(records, now) {
  const list = Array.isArray(records) ? records : Object.keys(records || {}).map(id => records[id]);
  const milliseconds = ticketReportingInstant_(now);
  if (milliseconds === null) throw new Error('Falta una fecha válida para los indicadores de tickets.');
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: TICKET_REPORTING_TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' })
    .formatToParts(new Date(milliseconds));
  const part = type => parts.find(p => p.type === type).value;
  const today = part('year') + '-' + part('month') + '-' + part('day');
  const empty = () => ({ total: 0, open: 0, process: 0, closed: 0, unassigned: 0, overdue: 0, reopened: 0, resolutionCount: 0, avgResolutionHours: null });
  const total = empty(), categories = new Map(), responsible = new Map(), durations = new Map();
  function add(group, ticket) {
    const closed = ticket.status === 'Cerrado';
    group.total++;
    if (closed) group.closed++;
    else {
      group.open++;
      if (ticket.status !== 'Nuevo') group.process++;
      if (!String(ticket.ownerEmail || '').trim()) group.unassigned++;
      if (ticketReportingDay_(ticket.nextFollowUp) && ticket.nextFollowUp < today) group.overdue++;
    }
    if (Number(ticket.reopenCount) > 0 || String(ticket.reopenReason || '').trim()) group.reopened++;
    if (['Resuelto', 'Validación con cliente', 'Cerrado'].indexOf(ticket.status) >= 0) {
      const created = ticketReportingInstant_(ticket.createdAt), resolved = ticketReportingInstant_(ticket.resolvedAt);
      if (created !== null && resolved !== null && resolved >= created && resolved <= milliseconds) {
        group.resolutionCount++;
        const duration = (durations.get(group) || 0) + (resolved - created) / 3600000;
        durations.set(group, duration);
        group.avgResolutionHours = duration / group.resolutionCount;
      }
    }
  }
  list.forEach(ticket => {
    if (!ticket || typeof ticket !== 'object') return;
    const category = String(ticket.category || '').trim() || 'Sin categoría';
    const email = String(ticket.ownerEmail || '').trim().toLowerCase();
    if (!categories.has(category)) categories.set(category, Object.assign({ category: category }, empty()));
    if (!responsible.has(email)) responsible.set(email, Object.assign({ ownerEmail: email, ownerName: email ? String(ticket.ownerName || '').trim() || email : 'Sin asignar' }, empty()));
    add(total, ticket); add(categories.get(category), ticket); add(responsible.get(email), ticket);
  });
  return Object.assign(total, {
    byCategory: Array.from(categories.values()).sort((a,b) => a.category.localeCompare(b.category, 'es')),
    byResponsible: Array.from(responsible.values()).sort((a,b) => a.ownerName.localeCompare(b.ownerName, 'es') || a.ownerEmail.localeCompare(b.ownerEmail))
  });
}

function ticketReportingDay_(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T12:00:00Z');
  return !isNaN(date.getTime()) && date.toISOString().slice(0,10) === value;
}

function ticketReportingInstant_(value) {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value === 'string' && (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(value) || !ticketReportingDay_(value.slice(0,10)))) return null;
  const milliseconds = typeof value === 'number' ? value : new Date(value).getTime();
  return Number.isFinite(milliseconds) ? milliseconds : null;
}

function ticketReportingMonth_(instant) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: TICKET_REPORTING_TIME_ZONE, year: 'numeric', month: '2-digit' }).formatToParts(new Date(instant));
  return parts.find(p => p.type === 'year').value + '-' + parts.find(p => p.type === 'month').value;
}

// Pure, JSON-safe report. The caller MUST authorize records before calling and
// before exposing solutions/validation notes. Events cannot expand that scope.
// summary/groups describe CURRENT state of the creation cohort, not month-end
// state. throughput describes immutable events (unique tickets, including older
// cohorts and subsequently reopened cases). resolutionRate is a fraction or null.
function ticketMonthlyReport_(records, events, month, now) {
  const milliseconds = ticketReportingInstant_(now);
  if (milliseconds === null) throw new Error('Falta una fecha válida para el reporte mensual de tickets.');
  if (month === undefined) month = ticketReportingMonth_(milliseconds);
  if (typeof month !== 'string' || !/^(?!0000)\d{4}-(?:0[1-9]|1[0-2])$/.test(month)) throw new Error('Selecciona un mes válido con formato YYYY-MM.');
  const text = value => String(value == null ? '' : value).trim();
  const list = Array.isArray(records) ? records : Object.keys(records || {}).map(id => records[id]);
  const scoped = new Map();
  list.forEach(record => { if (record && text(record.id)) scoped.set(text(record.id), record); });
  const history = (events || []).map((event, index) => ({ event: event, index: index, instant: ticketReportingInstant_(event.date) }))
    .filter(item => scoped.has(text(item.event.ticketId)) && item.instant !== null && item.instant <= milliseconds)
    .sort((a, b) => a.instant - b.instant || a.index - b.index).map(item => item.event);
  const projected = new Map(ticketReportingRecords_(history).map(record => [text(record.id), record]));
  const current = new Map();
  scoped.forEach((record, id) => {
    const ticket = projected.get(id) || record, created = ticketReportingInstant_(ticket.createdAt);
    if (created !== null && created <= milliseconds) current.set(id, ticket);
  });
  const resolvedStates = ['Resuelto', 'Validación con cliente', 'Cerrado'];
  const validDate = (value, ticket) => {
    const instant = ticketReportingInstant_(value), created = ticketReportingInstant_(ticket.createdAt);
    return instant !== null && created !== null && instant >= created && instant <= milliseconds ? new Date(instant).toISOString() : '';
  };
  const inMonth = value => !!value && ticketReportingMonth_(ticketReportingInstant_(value)) === month;
  const resolvedEvents = new Map(), closedEvents = new Map(), previous = new Map();
  function remember(target, id, value, snapshot) {
    const date = validDate(value, snapshot);
    if (inMonth(date) && (!target.has(id) || date >= target.get(id).date)) target.set(id, { date: date, snapshot: snapshot });
  }
  history.forEach(event => {
    const id = text(event.ticketId), ticket = event.snapshot, old = previous.get(id);
    if (!current.has(id)) return;
    // Initial legacy snapshots may already be in validation/closed. Only an
    // explicit resolution date or an observed entry into a resolved state is evidence.
    if (!old && resolvedStates.indexOf(ticket.status) >= 0 && validDate(ticket.resolvedAt, ticket)) {
      remember(resolvedEvents, id, ticket.resolvedAt, ticket);
    } else if (ticket.status === 'Resuelto' && (!old || old.status !== 'Resuelto') || old && resolvedStates.indexOf(ticket.status)>=0 && resolvedStates.indexOf(old.status)<0) {
      remember(resolvedEvents, id, event.date, ticket);
    }
    if (ticket.status === 'Cerrado' && (!old || old.status !== 'Cerrado')) {
      remember(closedEvents, id, !old && validDate(ticket.closedAt, ticket) ? ticket.closedAt : event.date, ticket);
    }
    previous.set(id, ticket);
  });
  const empty = () => ({ entered: 0, resolved: 0, closed: 0, pending: 0, resolutionRate: null });
  const summary = empty(), categories = new Map(), responsible = new Map(), stages = new Map(), details = [];
  function detail(ticket) {
    const email = text(ticket.ownerEmail).toLowerCase(), validation = ticket.validation || {};
    return { id: text(ticket.id), folio: text(ticket.folio), client: text(ticket.client), title: text(ticket.title),
      category: text(ticket.category) || 'Sin categoría', ownerEmail: email, ownerName: email ? text(ticket.ownerName) || email : 'Sin asignar',
      status: text(ticket.status), stage: text(ticket.status) || 'Sin estado', createdAt: validDate(ticket.createdAt, ticket),
      solution: text(ticket.solution), closedBy: ticket.closedBy || null, resolutionType: text(ticket.resolutionType), reopenCategory: text(ticket.reopenCategory), reopenCount: Number(ticket.reopenCount)||0,
      resolvedAt: resolvedStates.indexOf(ticket.status) >= 0 ? validDate(ticket.resolvedAt, ticket) : '',
      validation: { result: text(validation.result), date: text(validation.date), channel: text(validation.channel), note: text(validation.note) } };
  }
  function add(group, ticket) {
    group.entered++;
    if (resolvedStates.indexOf(ticket.status) >= 0) group.resolved++; else group.pending++;
    if (ticket.status === 'Cerrado') group.closed++;
    group.resolutionRate = group.resolved / group.entered;
  }
  current.forEach(ticket => {
    if (!inMonth(validDate(ticket.createdAt, ticket))) return;
    const row = detail(ticket);
    if (!categories.has(row.category)) categories.set(row.category, Object.assign({ category: row.category }, empty()));
    if (!responsible.has(row.ownerEmail)) responsible.set(row.ownerEmail, Object.assign({ ownerEmail: row.ownerEmail, ownerName: row.ownerName }, empty()));
    add(summary, ticket); add(categories.get(row.category), ticket); add(responsible.get(row.ownerEmail), ticket);
    stages.set(row.stage, (stages.get(row.stage) || 0) + 1); details.push(row);
  });
  details.sort((a, b) => b.createdAt.localeCompare(a.createdAt) || a.id.localeCompare(b.id));
  const throughputDetails = Array.from(new Set(Array.from(resolvedEvents.keys()).concat(Array.from(closedEvents.keys())))).map(id => {
    const resolution = resolvedEvents.get(id), closure = closedEvents.get(id), evidence = resolution || closure;
    return Object.assign(detail(Object.assign({}, evidence.snapshot, { resolvedAt: resolution ? resolution.date : evidence.snapshot.resolvedAt })), {
      inCohort: inMonth(validDate(current.get(id).createdAt, current.get(id))), resolvedInMonth: !!resolution, closedInMonth: !!closure,
      resolutionAt: resolution ? resolution.date : '', closureAt: closure ? closure.date : '', closedBy: closure ? closure.snapshot.closedBy || null : null
    });
  }).sort((a, b) => (b.resolutionAt || b.closureAt).localeCompare(a.resolutionAt || a.closureAt) || a.id.localeCompare(b.id));
  const reopenReasons = new Map(), reopenedIds = new Set(); let reopenEvents = 0;
  history.forEach(event=>{
    if(event.action !== 'Ticket reabierto' || !inMonth(event.date))return;
    const id=text(event.ticketId), reason=text(event.snapshot.reopenCategory)||'Sin clasificar';
    if(!reopenReasons.has(reason))reopenReasons.set(reason,{reason:reason,ids:new Set(),events:0});
    const group=reopenReasons.get(reason);group.ids.add(id);group.events++;reopenedIds.add(id);reopenEvents++;
  });
  const reopenings={tickets:reopenedIds.size,events:reopenEvents,byReason:Array.from(reopenReasons.values()).map(g=>({reason:g.reason,tickets:g.ids.size,events:g.events})).sort((a,b)=>b.events-a.events||a.reason.localeCompare(b.reason,'es'))};
  return { month: month, timeZone: TICKET_REPORTING_TIME_ZONE, generatedAt: new Date(milliseconds).toISOString(), summary: summary,
    throughput: { resolved: resolvedEvents.size, closed: closedEvents.size },
    byCategory: Array.from(categories.values()).sort((a, b) => a.category.localeCompare(b.category, 'es')),
    byResponsible: Array.from(responsible.values()).sort((a, b) => a.ownerName.localeCompare(b.ownerName, 'es') || a.ownerEmail.localeCompare(b.ownerEmail)),
    byStage: Array.from(stages, ([stage, count]) => ({ stage: stage, count: count })).sort((a, b) => a.stage.localeCompare(b.stage, 'es')),
    details: details, throughputDetails: throughputDetails, reopenings: reopenings };
}

// Rebuild historical dates from event transitions for older snapshots without the
// new dates. Never infer a resolution from updatedAt or customer-validation dates.
function ticketReportingRecords_(events) {
  const records = new Map();
  events.forEach(event => {
    const snapshot = event.snapshot;
    if (!snapshot || typeof snapshot !== 'object') throw new Error('El historial contiene un registro de ticket inválido.');
    const previous = records.get(event.ticketId), record = Object.assign({}, snapshot);
    record.reopenCount = Math.max(Number(snapshot.reopenCount) || 0, previous ? previous.reopenCount : 0);
    if (event.action === 'Ticket reabierto') record.reopenCount = Math.max(record.reopenCount, (previous ? previous.reopenCount : 0) + 1);
    record.resolvedAt = previous ? previous.resolvedAt : snapshot.resolvedAt || '';
    record.closedAt = previous ? previous.closedAt : snapshot.closedAt || '';
    if (record.status === 'Resuelto' && (!previous || previous.status !== 'Resuelto')) record.resolvedAt = (!previous && snapshot.resolvedAt) || event.date;
    else if (previous && ['Validación con cliente','Cerrado'].includes(record.status) && !['Resuelto','Validación con cliente','Cerrado'].includes(previous.status)) record.resolvedAt=event.date;
    if (record.status === 'Cerrado' && (!previous || previous.status !== 'Cerrado')) record.closedAt = (!previous && snapshot.closedAt) || event.date;
    if (['Resuelto', 'Validación con cliente', 'Cerrado'].indexOf(record.status) < 0) record.resolvedAt = '';
    if (record.status !== 'Cerrado') record.closedAt = '';
    records.set(event.ticketId, record);
  });
  return Array.from(records.values());
}

// Does not acquire a nested lock. The mutation already owns it; manual admin use
// below acquires it. Errors propagate so a best-effort caller can mark dashboardPending.
function ticketRefreshDashboard_(ss, confirmedEvents) {
  const now = new Date(), events = confirmedEvents || ticketEvents_(ss), records = ticketReportingRecords_(events), stats = ticketStats_(records, now);
  // L2 remains the single text month control for the unified report.
  // Validate before writing anything; an invalid selection must never reset to now.
  const existingSheet = ss.getSheetByName(TICKET_DASHBOARD_SHEET);
  const selectedMonth = existingSheet && existingSheet.getMaxColumns() >= 12 ? existingSheet.getRange(2, 12).getValue() : '';
  let monthly=ticketMonthlyReport_(records,events,selectedMonth===''?undefined:selectedMonth,now),panelRecords=records,panelStats=stats;
  if(typeof ticketServiceReport_==='function'){
    const service=ticketServiceMonthly_(records,events,monthly.month,now,ticketServiceReadFilters_(existingSheet));
    monthly=service.report;panelRecords=service.records;panelStats=service.stats;
  }
  ticketRenderPanel_(ss,panelRecords,panelStats,monthly,now);
  ticketRefreshServiceReports_(ss, records, monthly, now,events);
  ticketRefreshStageReview_(ss, records);
  SpreadsheetApp.flush();
  return { status: 'updated', sheet: TICKET_DASHBOARD_SHEET, updatedAt: now.toISOString(), stats: stats, monthly: monthly };
}

function ticketRefreshDashboardSafe_(ss) {
  try { return ticketRefreshDashboard_(ss); }
  catch (_) { return { status: 'pending', sheet: TICKET_DASHBOARD_SHEET }; }
}

function actualizarPanelTickets() {
  ticketRequireAdmin_();
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const ss=SpreadsheetApp.openById(SPREADSHEET_ID), source=ss.getSheetByName('Tickets');
    if(source && typeof TICKET_HEADERS !== 'undefined')ensureHeaders_(source,TICKET_HEADERS);
    if (typeof invalidateCommercialPanelLayout_ === 'function') invalidateCommercialPanelLayout_(ss);
    return ticketRefreshDashboard_(ss);
  }
  finally { lock.releaseLock(); }
}

// Same operational attention definition for HTML and the Sheets attention report.
// Reasons overlap: total is unique tickets and must not be summed from counters.
function ticketDailyReport_(records, now) {
  const instant = ticketReportingInstant_(now);
  if (instant === null) throw new Error('Falta una fecha válida para la atención de tickets.');
  const day = new Intl.DateTimeFormat('en-CA', { timeZone: TICKET_REPORTING_TIME_ZONE, year:'numeric',month:'2-digit',day:'2-digit' }).format(new Date(instant));
  const counts = { safety:0, overdue:0, dueToday:0, unassigned:0, validation:0, stale:0, review:0 };
  const list = Array.isArray(records) ? records : Object.keys(records || {}).map(id=>records[id]);
  const unique = new Map(); list.forEach(t=>{if(t&&t.id)unique.set(t.id,t);});
  const items = [];
  unique.forEach(t=>{
    if (t.status === 'Cerrado') return;
    const reasons=[], ranks=[];
    const add=(key,label,rank)=>{counts[key]++;reasons.push(label);ranks.push(rank);};
    if (t.safety || t.priority === 'Crítica') add('safety','Prioridad crítica / seguridad',0);
    const resolved = ['Resuelto','Validación con cliente'].indexOf(t.status)>=0;
    const due = String(t.nextFollowUp||'');
    if(!resolved && !due && ['En atención','En espera de cliente','En espera interna'].indexOf(t.status)>=0) add('review','Sin fecha de seguimiento',2);
    else if(!resolved && due && !ticketReportingDay_(due)) add('review','Fecha de seguimiento por revisar',2);
    else if(!resolved && due && due<day) add('overdue','Seguimiento vencido',1);
    else if(!resolved && due===day) add('dueToday','Seguimiento para hoy',2);
    if(!String(t.ownerEmail||'').trim()) add('unassigned','Sin responsable',3);
    if(resolved) add('validation','Solución pendiente de validación / cierre',4);
    const updated=ticketReportingInstant_(t.updatedAt);
    if(!resolved && updated!==null && updated<=instant-7*86400000) add('stale','Sin actualización en 7 días',5);
    if(!reasons.length)return;
    items.push({id:t.id,folio:String(t.folio||''),client:String(t.client||''),title:String(t.title||''),status:String(t.status||''),category:String(t.category||''),ownerName:String(t.ownerName||'Sin asignar'),ownerEmail:String(t.ownerEmail||''),priority:String(t.priority||''),nextAction:String(t.nextAction||''),nextFollowUp:due,updatedAt:String(t.updatedAt||''),solution:String(t.solution||''),reasons:reasons,rank:Math.min.apply(null,ranks)});
  });
  items.sort((a,b)=>a.rank-b.rank || a.nextFollowUp.localeCompare(b.nextFollowUp) || a.updatedAt.localeCompare(b.updatedAt) || a.id.localeCompare(b.id));
  return {day:day,total:items.length,counts:counts,items:items};
}

function ticketMonthlyExportRows_(report) {
  const local = value => ticketReportingInstant_(value) === null ? '' : Utilities.formatDate(new Date(value),TICKET_REPORTING_TIME_ZONE,'yyyy-MM-dd HH:mm');
  const rows=[['Reporte mensual de tickets',report.month],['Actualizado (CDMX)',local(report.generatedAt)],['Criterio','Ingresados: fecha de creación. Estados actuales al actualizar. Resueltos incluye cerrados.'],
    ['Ingresados',report.summary.entered],['Resueltos actuales del grupo',report.summary.resolved],['Pendientes del grupo',report.summary.pending],['Cerrados del grupo',report.summary.closed],['Proporción resuelta',report.summary.resolutionRate===null?'':report.summary.resolutionRate],
    ['Tickets resueltos durante el mes',report.throughput.resolved],['Tickets cerrados durante el mes',report.throughput.closed],['Actividad del mes','Tickets únicos; incluye meses anteriores. Resueltos y cerrados no se suman.'],[],['Por categoría'],['Categoría','Ingresados','Resueltos actuales','Pendientes','Cerrados']];
  report.byCategory.forEach(g=>rows.push([g.category,g.entered,g.resolved,g.pending,g.closed]));
  rows.push([],['Por responsable actual'],['Responsable','Correo','Ingresados','Resueltos actuales','Pendientes','Cerrados']);
  report.byResponsible.forEach(g=>rows.push([g.ownerName,g.ownerEmail,g.entered,g.resolved,g.pending,g.closed]));
  rows.push([],['Por etapa actual'],['Etapa','Tickets']);report.byStage.forEach(g=>rows.push([g.stage,g.count]));
  rows.push([],['Reaperturas durante el mes'],['Motivo','Tickets únicos por motivo','Eventos']);
  (report.reopenings||{byReason:[]}).byReason.forEach(g=>rows.push([g.reason,g.tickets,g.events]));
  const addDetails=(title,items,event)=>{
    rows.push([], [title], ['Folio','Cliente','Asunto','Etapa','Categoría','Responsable','Tipo de resolución','Solución','Validación','Fecha de creación','Fecha de resolución','Fecha de cierre en el mes','Reaperturas acumuladas','Último motivo de reapertura','Cerrado por','Correo de quien cierra']);
    items.forEach(t=>rows.push([t.folio,t.client,t.title,t.status,t.category,t.ownerName,t.resolutionType,t.solution,t.validation.result,local(t.createdAt),local(event?t.resolutionAt:t.resolvedAt),local(event?t.closureAt:''),t.reopenCount||0,t.reopenCategory||'',t.closedBy ? t.closedBy.name : '',t.closedBy ? t.closedBy.email : '']));
    if(!items.length)rows.push(['Sin tickets']);
  };
  addDetails('Tickets ingresados en el mes · estado actual',report.details,false);
  addDetails('Resoluciones y cierres del mes · datos del evento',report.throughputDetails||[],true);
  if(report.operational){const o=report.operational;rows.push([],['Flujo del periodo al corte',o.cutoff],['Pendientes anteriores',o.summary.opening],['Ingresados',o.summary.entered],['Resueltos durante el periodo',o.summary.resolved],['Cerrados durante el periodo',o.summary.closed],['Pendientes al corte',o.summary.pending],['Mediana de resolución (horas)',o.times.resolutionMedianHours??'Sin datos'],[],['Plan de mejora'],['Folio','Acción','Responsable','Fecha','Estado']);o.improvements.forEach(t=>rows.push([t.folio,t.action,t.owner,t.due,t.status]));}
  return rows;
}

function ticketMonthlyCsv_(report) {
  const cell = value => {
    let text = String(value===null||value===undefined?'':value);
    // Guard formula execution when Excel/Sheets opens a text field, including leading whitespace.
    if(typeof value==='string' && /^[\s\u0000-\u001f]*[=+@-]/.test(text))text="'"+text;
    return '"'+text.replace(/"/g,'""')+'"';
  };
  return ticketMonthlyExportRows_(report).map(row=>row.map(cell).join(',')).join('\r\n');
}

function ticketWriteServiceSheet_(ss,name,rows) {
  const sheet=ss.getSheetByName(name)||ss.insertSheet(name),width=Math.max.apply(null,rows.map(r=>r.length)),height=Math.max(rows.length,sheet.getLastRow());
  if(sheet.getMaxRows()<height)sheet.insertRowsAfter(sheet.getMaxRows(),height-sheet.getMaxRows());
  if(sheet.getMaxColumns()<width)sheet.insertColumnsAfter(sheet.getMaxColumns(),width-sheet.getMaxColumns());
  const values=Array.from({length:height},(_,i)=>Array.from({length:width},(_,j)=>{const value=(rows[i]||[])[j];return typeof value==='string'?clean_(value):value===undefined?'':value;}));
  sheet.getRange(1,1,height,width).setValues(values).setWrap(true).setVerticalAlignment('middle');
  sheet.setFrozenRows(3);sheet.setColumnWidth(1,240);
  if(name==='Atención tickets'){
    const top=sheet.getRange(1,1,2,width);if(typeof top.breakApart==='function')top.breakApart();sheet.getRange(2,3,1,width-2).mergeAcross();
    if(typeof sheet.setRowHeights==='function'){sheet.setRowHeights(1,1,38);sheet.setRowHeights(2,1,38);sheet.setRowHeights(3,1,44);rows.slice(3).forEach((r,i)=>{const text=[String(r[1]||''),String(r[2]||''),String(r[3]||''),String(r[7]||'')];const lines=Math.max(...text.map(v=>Math.ceil(v.length/30)));sheet.setRowHeights(i+4,1,Math.min(180,Math.max(64,16*lines+14)));});}
  }
  rows.forEach((r,i)=>{if(i===0||(r.length===1&&r[0]))sheet.getRange(i+1,1,1,width).setBackground('#173e57').setFontColor('#ffffff').setFontWeight('bold');});
  return sheet;
}

function ticketRefreshServiceReports_(ss,records,monthly,now,confirmedEvents) {
  const daily=ticketDailyReport_(records,now);
  const rows=[['Atención de tickets · '+daily.day],['Actualización (CDMX)',Utilities.formatDate(new Date(now),TICKET_REPORTING_TIME_ZONE,'yyyy-MM-dd HH:mm'),'Guía de comentarios: acción realizada, resultado confirmado, pendiente y quién continúa. Actualiza cada ticket desde Dar seguimiento en el HTML.'],['Folio','Cliente','Asunto','Motivo de atención','Responsable','Etapa','Prioridad','Siguiente acción','Fecha de seguimiento','Solución'],
    ...daily.items.map(t=>[t.folio,t.client,t.title,t.reasons.join(' · '),t.ownerName,t.status,t.priority,t.nextAction,t.nextFollowUp,t.solution])];
  if(!daily.total)rows.push(['Sin tickets que requieran atención hoy']);
  const improved=typeof ticketServiceAttentionRows_==='function'?ticketServiceAttentionRows_(records,confirmedEvents||[],now):null;
  const attention=ticketWriteServiceSheet_(ss,'Atención tickets',improved?improved.rows:rows);
  if(typeof attention.showSheet==='function')attention.showSheet();
  if(typeof attention.setFrozenColumns==='function')attention.setFrozenColumns(1);
  if(typeof ticketServiceAttentionProtection_==='function')ticketServiceAttentionProtection_(attention);
  if(typeof attention.getRange(4,6).clearDataValidations==='function'&&attention.getLastRow()>3)attention.getRange(4,6,attention.getLastRow()-3,1).clearDataValidations();
  if(typeof attention.getFilter==='function'&&typeof attention.getRange(3,1,Math.max(1,attention.getLastRow()-2),14).createFilter==='function'){const previous=attention.getFilter();if(previous)previous.remove();attention.getRange(3,1,Math.max(1,attention.getLastRow()-2),improved?14:10).createFilter();}
  if(typeof attention.setHiddenGridlines==='function')attention.setHiddenGridlines(true);
  [210,180,240,220,170,170,100,280,130,260,130,130,220,170].forEach((w,i)=>{if(improved)attention.setColumnWidth(i+1,w);});
  // Keep legacy references recoverable, but only Panel tickets is current.
  const legacy = ss.getSheetByName('Reporte tickets');
  if (legacy) { legacy.getRange(1, 1).setValues([['Archivo anterior · consulta Panel tickets']]); if (typeof legacy.hideSheet === 'function') legacy.hideSheet(); }
  return daily;
}


/** Ticket operations/reporting, derived exclusively from confirmed events. */
const TICKET_SERVICE_FILTERS = ['type','category','subcategory','area','owner'];
function ticketServiceText_(v){return String(v==null?'':v).trim();}
function ticketServiceContact_(a,b){
  const ai=ticketRelatedContactId_(a.clientifyUrl),bi=ticketRelatedContactId_(b.clientifyUrl);
  if(ai&&bi)return ai===bi;
  const email=t=>ticketServiceText_(t.clientEmail).toLowerCase(),phone=t=>ticketServiceText_(t.clientPhone).replace(/\D/g,'');
  if(email(a)&&email(a)===email(b)||phone(a).length>=7&&phone(a)===phone(b))return true;
  const group=t=>ticketServiceText_(t.requestDetails?.groupName).toLocaleLowerCase('es-MX');
  return ticketIntakeType_(a.category)==='Atención'&&ticketIntakeType_(b.category)==='Atención'&&Boolean(group(a))&&group(a)===group(b);
}
function ticketServiceDuplicateGuard_(records,ticket,input){
  if(input.intakeVersion!=='2026.11.25.3')return;
  const matches=Object.values(records).filter(t=>t.id!==ticket.id&&t.status!=='Cerrado'&&t.category===ticket.category&&t.subcategory===ticket.subcategory&&ticketServiceContact_(t,ticket));
  if(matches.length&&!ticket.safety&&!(input.distinctIssue?.confirmed===true&&ticketServiceText_(input.distinctIssue.reason).length>=5))ticketFail_('Hay una incidencia abierta relacionada con este contacto o grupo y clasificación. Continúa su seguimiento o confirma que es otra incidencia. Tu captura se conserva.','RELATED_TICKET');
  if(input.distinctIssue?.confirmed===true)ticket.distinctIssueReason=ticketText_(input.distinctIssue.reason,240,true,'qué distingue esta incidencia');
}
function ticketServiceReceipt_(ss,input){
  const id=ticketText_(input.id,100,true,'el ID'),ref=ticketText_(input.originalRequest,100,true,'la referencia original');
  if(!/^[A-Za-z0-9_-]{8,100}$/.test(id)||!/^[A-Za-z0-9_-]{8,100}$/.test(ref))ticketFail_('Revisa la referencia original.');
  const events=ticketEvents_(ss),event=events.find(e=>e.ticketId===id&&e.request===ref);
  if(!event)return {confirmed:false,id:id,originalRequest:ref};
  if(event.action!=='Ticket creado'){const actor=ticketActor_(ss,input);if(!ticketCanRead_(actor,event.snapshot))ticketFail_('No tienes acceso a ese ticket.','FORBIDDEN');}
  return {confirmed:true,id:id,originalRequest:ref,savedRequest:ref,folio:event.snapshot.folio,status:event.snapshot.status,savedAt:event.date,clientifyNote:event.action==='Ticket creado'?readClientifyNoteStatus_(ss,'ticket',id,ref):{status:'not_applicable'}};
}
function ticketServiceFilters_(input){return Object.fromEntries(TICKET_SERVICE_FILTERS.map(k=>[k,ticketServiceText_(input?.[k])==='Todos'?'':ticketServiceText_(input?.[k])]));}
function ticketServiceMatches_(t,f){return (!f.type||ticketIntakeType_(t.category)===f.type)&&(!f.category||t.category===f.category)&&(!f.subcategory||t.subcategory===f.subcategory)&&(!f.area||t.responsibleArea===f.area)&&(!f.owner||(f.owner==='Sin asignar'?!t.ownerEmail:f.owner===t.ownerEmail||f.owner===t.ownerName));}
function ticketServiceMedian_(values){if(!values.length)return null;const s=values.slice().sort((a,b)=>a-b),n=s.length;return n%2?s[(n-1)/2]:(s[n/2-1]+s[n/2])/2;}
function ticketServicePeriod_(month,now){
  if(!/^(?!0000)\d{4}-(0[1-9]|1[0-2])$/.test(month))ticketFail_('Selecciona un mes válido YYYY-MM.');
  const [year,m]=month.split('-').map(Number),next=m===12?`${year+1}-01`:`${year}-${String(m+1).padStart(2,'0')}`;
  const parse=x=>Utilities.parseDate(x+'-01 00:00','America/Mexico_City','yyyy-MM-dd HH:mm').getTime();
  return {start:parse(month),end:parse(next),cutoff:Math.min(new Date(now).getTime(),parse(next)-1)};
}
function ticketServiceHistory_(records,events,cutoff){
  const ids=new Set(records.map(t=>t.id)),snapshots=new Map(),stageSince=new Map(),firstAttention=new Map(),before=new Map();
  const history=(events||[]).map((e,i)=>({e,i,at:ticketReportingInstant_(e.date)})).filter(x=>ids.has(x.e.ticketId)&&x.at!==null&&x.at<=cutoff).sort((a,b)=>a.at-b.at||a.i-b.i);
  history.forEach(({e,at})=>{const t=e.snapshot;if(!t||!t.id)return;const old=snapshots.get(t.id);
    if(!old||old.status!==t.status)stageSince.set(t.id,at);
    if(t.status==='En atención'&&!firstAttention.has(t.id)&&(!old?ticketReportingInstant_(t.createdAt)===at:old.status!=='En atención'))firstAttention.set(t.id,at);
    snapshots.set(t.id,t);
  });
  records.forEach(t=>{const created=ticketReportingInstant_(t.createdAt),updated=ticketReportingInstant_(t.updatedAt||t.createdAt);if(!snapshots.has(t.id)&&created!==null&&created<=cutoff&&updated!==null&&updated<=cutoff)snapshots.set(t.id,t);});
  return {history,snapshots,stageSince,firstAttention};
}
function ticketServiceReport_(records,events,month,now,filters){
  const f=ticketServiceFilters_(filters),p=ticketServicePeriod_(month,now),data=ticketServiceHistory_(records,events,p.cutoff<p.start?NaN:p.cutoff),all=[...data.snapshots.values()],selected=all.filter(t=>ticketServiceMatches_(t,f)),ids=new Set(selected.map(t=>t.id));
  const opening=ticketServiceHistory_(records,events,p.start-1),entered=selected.filter(t=>ticketReportingInstant_(t.createdAt)>=p.start),before=[...opening.snapshots.values()].filter(t=>ids.has(t.id)&&t.status!=='Cerrado');
  const resolved=new Map(),closed=new Set(),reopened=new Set(),prior=new Map();
  data.history.forEach(({e,at})=>{const t=e.snapshot,old=prior.get(t.id);if(ids.has(t.id)&&at>=p.start){
    if(t.status==='Resuelto'&&(!old||old.status!=='Resuelto')||old&&['Validación con cliente','Cerrado'].includes(t.status)&&!['Resuelto','Validación con cliente','Cerrado'].includes(old.status)){const stamp=old?at:ticketReportingInstant_(t.resolvedAt);if(stamp!==null&&stamp>=p.start&&stamp<=p.cutoff&&stamp>=ticketReportingInstant_(t.createdAt))resolved.set(t.id,stamp);}
    if(t.status==='Cerrado'&&(!old||old.status!=='Cerrado')){const stamp=old?at:ticketReportingInstant_(t.closedAt);if(stamp!==null&&stamp>=p.start&&stamp<=p.cutoff&&stamp>=ticketReportingInstant_(t.createdAt))closed.add(t.id);}
    if(e.action==='Ticket reabierto')reopened.add(t.id);
  }prior.set(t.id,t);});
  selected.forEach(t=>{const at=ticketReportingInstant_(t.resolvedAt),created=ticketReportingInstant_(t.createdAt);if(!resolved.has(t.id)&&['Resuelto','Validación con cliente','Cerrado'].includes(t.status)&&at!==null&&created!==null&&at>=created&&at>=p.start&&at<=p.cutoff)resolved.set(t.id,at);});
  const durations=[],first=[],open=selected.filter(t=>t.status!=='Cerrado'),buckets=[{label:'0–2 días',count:0},{label:'3–7 días',count:0},{label:'8–14 días',count:0},{label:'15 días o más',count:0}];
  const rows=open.map(t=>{
    const created=ticketReportingInstant_(t.createdAt),updated=ticketReportingInstant_(t.updatedAt),since=data.stageSince.get(t.id),age=created===null?null:Math.max(0,Math.floor((p.cutoff-created)/86400000));
    if(age!==null)buckets[age<=2?0:age<=7?1:age<=14?2:3].count++;
    return {id:t.id,folio:t.folio,client:t.client,title:t.title,status:t.status,category:t.category,subcategory:t.subcategory,ownerName:t.ownerName||'Sin asignar',ownerEmail:t.ownerEmail||'',area:t.responsibleArea||'Sin área',nextAction:t.nextAction||'Por definir',nextFollowUp:t.nextFollowUp||'',ageDays:age,staleDays:updated===null?null:Math.max(0,Math.floor((p.cutoff-updated)/86400000)),stageHours:since===undefined?null:Math.max(0,(p.cutoff-since)/3600000),waiting:['En espera de cliente','En espera interna'].includes(t.status)};
  }).sort((a,b)=>(b.ageDays??-1)-(a.ageDays??-1)||a.folio.localeCompare(b.folio));
  selected.forEach(t=>{const created=ticketReportingInstant_(t.createdAt),at=data.firstAttention.get(t.id);if(at!==undefined&&at>=p.start&&created!==null&&at>=created)first.push((at-created)/3600000);const done=resolved.get(t.id);if(done!==undefined&&created!==null&&done>=created)durations.push((done-created)/3600000);});
  const sub=new Map(),causes=new Map();entered.forEach(t=>{const label=t.category+' · '+t.subcategory;sub.set(label,(sub.get(label)||0)+1);if(t.rootCause)causes.set(t.rootCause,(causes.get(t.rootCause)||0)+1);});
  const improvements=selected.filter(t=>ticketServiceText_(t.correctiveAction)).map(t=>({id:t.id,folio:t.folio,category:t.category,cause:t.rootCause||'Sin clasificar',recurring:t.recurring||'Sin especificar',action:t.correctiveAction,owner:t.actionOwner||'Sin responsable',due:t.actionDue||'',status:t.actionStatus||'Pendiente'}));
  const options={};TICKET_SERVICE_FILTERS.forEach(key=>{const value=t=>({type:ticketIntakeType_(t.category),category:t.category,subcategory:t.subcategory,area:t.responsibleArea,owner:t.ownerName||'Sin asignar'})[key];options[key]=[...new Set(all.map(value).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'es'));});
  return {month,filters:f,options,cutoff:new Date(p.cutoff).toISOString(),summary:{opening:before.length,entered:entered.length,resolved:resolved.size,closed:closed.size,pending:open.length,reopened:reopened.size,waiting:rows.filter(t=>t.waiting).length,stale:rows.filter(t=>t.staleDays>=7).length,unassigned:open.filter(t=>!t.ownerEmail).length},times:{resolutionMedianHours:ticketServiceMedian_(durations),resolutionMeanHours:durations.length?durations.reduce((a,b)=>a+b,0)/durations.length:null,resolutionSample:durations.length,firstAttentionMedianHours:ticketServiceMedian_(first),firstAttentionSample:first.length},aging:buckets,subcategories:[...sub].map(([label,count])=>({label,count})).sort((a,b)=>b.count-a.count||a.label.localeCompare(b.label)),causes:[...causes].map(([label,count])=>({label,count})),improvements,rows,missingHistory:records.filter(t=>ticketReportingInstant_(t.createdAt)<=p.cutoff&&!data.snapshots.has(t.id)).length};
}
function ticketServiceTrend_(records,events,month,now,filters){const [year,m]=month.split('-').map(Number);return Array.from({length:6},(_,i)=>{const d=new Date(Date.UTC(year,m-6+i,1)),key=d.toISOString().slice(0,7),r=ticketServiceReport_(records,events,key,now,filters);return {month:key,entered:r.summary.entered,resolved:r.summary.resolved};});}
function ticketServiceState_(ticket,events,now){const d=ticketServiceHistory_([ticket],events,new Date(now).getTime()),since=d.stageSince.get(ticket.id);return {stageHours:since===undefined?null:Math.max(0,(new Date(now)-since)/3600000),staleDays:Math.max(0,Math.floor((new Date(now)-new Date(ticket.updatedAt))/86400000)),waiting:['En espera de cliente','En espera interna'].includes(ticket.status)};}
function ticketServiceReadFilters_(sheet){
  if(!sheet||sheet.getRange(4,1).getValue()!=='Tipo de atención')return ticketServiceFilters_({});
  return ticketServiceFilters_({type:sheet.getRange(5,1).getValue(),category:sheet.getRange(5,4).getValue(),subcategory:sheet.getRange(5,7).getValue(),area:sheet.getRange(5,10).getValue(),owner:sheet.getRange(6,4).getValue()});
}
function ticketServicePanelModel_(base,op,conflicts,now){
  const rows=[],merges=[],styles=[],heights=[],charts=[],auxiliaryTables=[];
  const put=(r,c,v)=>{if(!rows[r-1])rows[r-1]=[];rows[r-1][c-1]=v;},merge=(r,c,n=1,w=12)=>merges.push({r,c,nr:n,nc:w}),line=(r,label)=>{put(r,1,label);merge(r,1);styles.push({r,c:1,nr:1,nc:12,bold:true,color:'#173e57',size:13});};
  const service=[],sm=[],ss=[],sh=[],sc=[],putS=(r,c,v)=>{if(!service[r-1])service[r-1]=[];service[r-1][c-1]=v;};
  const section=(r,title)=>{putS(r,1,title);sm.push({r,c:1,nr:1,nc:12});ss.push({r,c:1,nr:1,nc:12,bold:true,color:'#173e57',size:13});};
  section(1,'Flujo del periodo · '+op.month+' · corte '+Utilities.formatDate(new Date(op.cutoff),'America/Mexico_City','yyyy-MM-dd HH:mm'));
  [['Pendientes anteriores',op.summary.opening],['Ingresados',op.summary.entered],['Resueltos en el periodo',op.summary.resolved],['Cerrados en el periodo',op.summary.closed],['Pendientes al corte',op.summary.pending],['Reabiertos',op.summary.reopened]].forEach(([label,value],i)=>{const c=1+i*2;putS(2,c,label);putS(3,c,value);sm.push({r:2,c,nr:1,nc:2},{r:3,c,nr:1,nc:2});ss.push({r:2,c,nr:1,nc:2,color:'#52627d',size:10},{r:3,c,nr:1,nc:2,size:18,bold:true,number:'0'});});
  section(5,'Tiempo de atención · horas naturales, incluidas las esperas');
  const hour=v=>v===null?'Sin datos':Math.round(v*10)/10;
  [['Mediana hasta primera atención',op.times.firstAttentionMedianHours],['Mediana de resolución',op.times.resolutionMedianHours],['Promedio de resolución',op.times.resolutionMeanHours]].forEach(([label,value],i)=>{const c=1+i*4;putS(6,c,label);putS(7,c,hour(value));sm.push({r:6,c,nr:1,nc:4},{r:7,c,nr:1,nc:4});ss.push({r:6,c,nr:1,nc:4,color:'#52627d',size:10},{r:7,c,nr:1,nc:4,bold:true,number:'0.0',size:18});});
  section(8,`Muestra: ${op.times.firstAttentionSample} inicios de atención y ${op.times.resolutionSample} resoluciones. Resueltos y cerrados no se suman.`);
  sc.push({title:'Ingresados y resueltos · Actipulse',row:10,column:1,start:30,count:7,domain:14,series:15,seriesColumns:[15,16],type:'LINE'});
  sc.push({title:'Pendientes por antigüedad · Actipulse',row:10,column:7,start:40,count:5,domain:14,series:15});
  sc.push({title:'Incidencias por subcategoría · Actipulse',row:26,column:1,start:50,count:Math.max(2,Math.min(8,op.subcategories.length)+1),domain:14,series:15});
  const trend=[['Mes','Ingresados','Resueltos'],...(op.trend||[]).map(t=>[t.month,t.entered,t.resolved])];while(trend.length<7)trend.push(['',0,0]);
  auxiliaryTables.push({row:30,column:14,rows:trend},{row:40,column:14,rows:[['Antigüedad','Pendientes'],...op.aging.map(x=>[x.label,x.count])]},{row:50,column:14,rows:[['Categoría / subcategoría','Ingresados'],...(op.subcategories.length?op.subcategories.slice(0,8).map(t=>[t.label,t.count]):[['Sin tickets',0]])]});
  section(43,'Subcategorías y causas registradas');let r=44;
  [['Incidencia',1,8],['Ingresados',9,4]].forEach(([v,c,w])=>{putS(r,c,v);sm.push({r,c,nr:1,nc:w});});r++;
  op.subcategories.forEach(t=>{putS(r,1,t.label);putS(r,9,t.count);sm.push({r,c:1,nr:1,nc:8},{r,c:9,nr:1,nc:4});r++;});
  op.causes.forEach(t=>{putS(r,1,'Causa raíz: '+t.label);putS(r,9,t.count);sm.push({r,c:1,nr:1,nc:8},{r,c:9,nr:1,nc:4});r++;});
  section(++r,'Plan de mejora · responsable y compromiso');r++;
  ['Folio','Acción acordada','Responsable','Fecha compromiso','Estado','Causa / recurrencia'].forEach((v,i)=>{putS(r,1+i*2,v);sm.push({r,c:1+i*2,nr:1,nc:2});});r++;
  if(!op.improvements.length){putS(r,1,'Sin acciones de mejora registradas en esta selección. Se documentan desde Dar seguimiento → Mejora continua.');sm.push({r,c:1,nr:1,nc:12});sh.push({r,n:1,size:42});r++;}
  op.improvements.forEach(t=>{[t.folio,t.action,t.owner,t.due||'Por definir',t.status,t.cause+' · Recurrente: '+t.recurring].forEach((v,i)=>{putS(r,1+i*2,v);sm.push({r,c:1+i*2,nr:1,nc:2});});sh.push({r,n:1,size:Math.min(300,Math.max(72,Math.ceil(t.action.length/22)*16))});r++;});
  section(++r,'Atención tickets muestra responsable, siguiente acción, fecha y días sin actualizar de los pendientes de hoy.');
  section(++r,'Primera atención = primer ingreso documentado a En atención. Los periodos pasados se reconstruyen al cierre desde el historial.');
  if(op.missingHistory)section(++r,op.missingHistory+' tickets carecen de historial suficiente para este corte; no se inventaron fechas.');
  const insertion=Math.max(43,base.detailStart-4),extra=service.length+2,shift=x=>x<4?x:x+5+(x>=insertion?extra:0),serviceStart=insertion+5;
  base.rows.forEach((row,i)=>{rows[shift(i+1)-1]=row.slice();});
  base.merges.forEach(m=>merges.push({...m,r:shift(m.r)}));base.styles.forEach(s=>styles.push({...s,r:shift(s.r)}));base.heights.forEach(h=>heights.push({...h,r:shift(h.r)}));
  base.charts.forEach(c=>charts.push({...c,row:shift(c.row),start:c.domain>=14?c.start:shift(c.start)}));
  service.forEach((row,i)=>rows[serviceStart+i-1]=row);sm.forEach(m=>merges.push({...m,r:serviceStart+m.r-1}));ss.forEach(s=>styles.push({...s,r:serviceStart+s.r-1}));sh.forEach(h=>heights.push({...h,r:serviceStart+h.r-1}));sc.forEach(c=>charts.push({...c,row:serviceStart+c.row-1}));
  [['Tipo de atención','type',1],['Categoría','category',4],['Subcategoría','subcategory',7],['Área responsable','area',10]].forEach(([label,key,c])=>{put(4,c,label);merge(4,c,1,3);put(5,c,op.filters[key]||'Todos');merge(5,c,1,3);styles.push({r:4,c,nr:1,nc:3,size:10,color:'#52627d'},{r:5,c,nr:1,nc:3,size:11,bold:true,bg:'#eeecff'});});
  put(6,1,'Responsable');merge(6,1,1,3);put(6,4,op.filters.owner||'Todos');merge(6,4,1,6);put(6,10,'Filtros del panel');merge(6,10,1,3);line(7,'Cambia los filtros y usa Actualizar panel tickets. Atención tickets conserva la bandeja general de hoy.');
  heights.push({r:4,n:1,size:28},{r:5,n:1,size:38},{r:6,n:1,size:36},{r:7,n:1,size:38});
  return {...base,rows:Array.from({length:rows.length},(_,i)=>Array.from({length:12},(_,j)=>{const v=rows[i]?.[j];return typeof v==='string'?clean_(v):v??'';})),merges,styles,heights,charts,auxiliaryTables,service:op,detailStart:shift(base.detailStart)};
}
function ticketServicePanelControls_(sheet,op){
  if(typeof SpreadsheetApp.newDataValidation==='function')TICKET_SERVICE_FILTERS.forEach((key,i)=>{const values=[...new Set(['Todos',...(op.options[key]||[]),op.filters[key]].filter(Boolean))],range=i<4?sheet.getRange(5,1+i*3):sheet.getRange(6,4);range.setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(values,true).setAllowInvalid(false).build());});
  if(typeof sheet.showSheet==='function')sheet.showSheet();
  if(typeof sheet.protect==='function'&&typeof SpreadsheetApp.ProtectionType!=='undefined'){
    const description='ACTIPULSE · Reporte generado · usa filtros y seguimiento';let p=sheet.getProtections(SpreadsheetApp.ProtectionType.SHEET).find(x=>x.getDescription()===description);if(!p)p=sheet.protect().setDescription(description);
    p.setWarningOnly(true);p.setUnprotectedRanges([sheet.getRange(2,12),sheet.getRange(5,1,1,12),sheet.getRange(6,4,1,6)]);
  }
}
function ticketServiceAttentionRows_(records,events,now){
  const daily=ticketDailyReport_(records,now),history=ticketServiceHistory_(records,events,new Date(now).getTime()),source=new Map(records.map(t=>[t.id,t]));
  return {daily,rows:[['Atención de tickets'],['Actualización (CDMX)',Utilities.formatDate(new Date(now),'America/Mexico_City','yyyy-MM-dd HH:mm'),'Vista generada. Selecciona el folio y usa Dar seguimiento para actualizar; no escribas la etapa directamente.'],['Folio','Cliente','Asunto','Motivo de atención','Responsable','Etapa confirmada','Prioridad','Siguiente acción','Fecha de seguimiento','Solución','Horas documentadas en etapa','Días sin actualizar','Categoría / subcategoría','Área responsable'],...daily.items.map(t=>{const r=source.get(t.id),since=history.stageSince.get(t.id);return [t.folio,t.client,t.title,t.reasons.join(' · '),t.ownerName,t.status,t.priority,t.nextAction,t.nextFollowUp,t.solution,since===undefined?'Sin fecha':Math.max(0,Math.round((new Date(now)-since)/360000)/10),Math.max(0,Math.floor((new Date(now)-new Date(t.updatedAt))/86400000)),r.category+' · '+r.subcategory,r.responsibleArea||'Sin área'];})]};
}
function ticketServiceMonthly_(records,events,month,now,filters){
  const op=ticketServiceReport_(records,events,month,now,filters),cutoff=new Date(op.cutoff),snapshot=ticketServiceHistory_(records,events,cutoff.getTime());
  const selected=[...snapshot.snapshots.values()].filter(t=>ticketServiceMatches_(t,op.filters)),ids=new Set(selected.map(t=>t.id)),scoped=events.filter(e=>ids.has(e.ticketId)&&new Date(e.date)<=cutoff);
  op.trend=ticketServiceTrend_(records,events,month,now,op.filters);
  const report=ticketMonthlyReport_(selected,scoped,month,cutoff);report.operational=op;
  return {report,records:selected,stats:ticketStats_(selected,cutoff)};
}
function ticketServiceAttentionProtection_(sheet){
  if(typeof sheet.getProtections!=='function'||typeof SpreadsheetApp.ProtectionType==='undefined')return;
  const desc='ACTIPULSE · Vista generada · actualiza desde Dar seguimiento',r=sheet.getRange(1,1,sheet.getMaxRows(),14);let p=sheet.getProtections(SpreadsheetApp.ProtectionType.RANGE).find(x=>x.getDescription()===desc);
  if(!p&&typeof r.protect==='function')p=r.protect().setDescription(desc);if(p){p.setRange(r);p.setWarningOnly(true);}
}


/** One report layout, shared by the Sheets renderer and release verification. */
function ticketPanelModel_(records, stats, monthly, conflicts, now) {
  const rows = [], merges = [], styles = [], heights = [], charts = [];
  const put = (r, c, value) => { rows[r - 1] = rows[r - 1] || []; rows[r - 1][c - 1] = value; };
  const merge = (r, c, nr, nc) => { if (nr > 0) merges.push({ r: r, c: c, nr: nr, nc: nc }); };
  const style = (r, c, nr, nc, values) => styles.push(Object.assign({ r: r, c: c, nr: nr, nc: nc }, values));
  const line = (r, text, kind) => { put(r, 1, text); merge(r, 1, 1, 12); if (kind) style(r, 1, 1, 12, kind); };
  const navy = '#173e57', ink = '#172036', muted = '#657794', soft = '#edf5f8';
  const header = { bg: soft, color: navy, bold: true };
  const heading = { color: navy, bold: true, size: 13 };
  put(1, 1, 'Panel tickets'); merge(1, 1, 1, 9); put(1, 10, 'Mes del reporte'); merge(1, 10, 1, 3);
  style(1, 1, 1, 12, { bg: navy, color: '#ffffff', bold: true, size: 15 });
  put(2, 1, 'Resumen y detalle mensual · una sola vista'); merge(2, 1, 1, 9);
  put(2, 10, 'Mes · YYYY-MM'); merge(2, 10, 1, 2); put(2, 12, monthly.month);
  style(2, 12, 1, 1, { bg: '#e6f4fa', color: navy, bold: true, number: '@', align: 'center' });
  line(3, 'Actualizado: ' + Utilities.formatDate(new Date(now), TICKET_REPORTING_TIME_ZONE, 'yyyy-MM-dd HH:mm') + ' · Ciudad de México · etapas confirmadas en el historial', { color: muted, size: 10 });
  const metrics = [['Ingresados en el mes', monthly.summary.entered], ['Resueltos del grupo', monthly.summary.resolved], ['Pendientes del grupo', monthly.summary.pending], ['Proporción resuelta', monthly.summary.resolutionRate === null ? '—' : monthly.summary.resolutionRate]];
  metrics.forEach((m, i) => { const c = i * 3 + 1; put(5, c, m[0]); merge(5, c, 1, 3); put(6, c, m[1]); merge(6, c, 2, 3); merges[merges.length - 1].whole = true; style(5, c, 3, 3, { bg: soft, color: navy }); style(6, c, 2, 3, { size: 26, bold: true, number: i === 3 ? '0.0%' : '0', align: 'left' }); });
  line(8, 'Grupo: tickets creados en el mes seleccionado. Resueltos incluye los cerrados; no se suman entre sí.', { color: muted, size: 10 });
  [['Abiertos · todos los meses', stats.open], ['Sin responsable · abiertos', stats.unassigned], ['Seguimiento vencido', stats.overdue], ['Cambios en hoja por validar', conflicts.length]].forEach((m, i) => { const c = i * 3 + 1; put(10, c, m[0]); merge(10, c, 1, 3); put(11, c, m[1]); merge(11, c, 1, 3); style(10, c, 1, 3, { color: muted, size: 10 }); style(11, c, 1, 3, { color: ink, size: 18, bold: true, number: '0', align: 'left' }); });
  line(12, conflicts.length ? 'Hay ' + conflicts.length + ' cambios escritos sin confirmar. Revísalos en Revisión etapas antes de considerarlos resueltos o cerrados.' : 'Seguimiento: Actipulse comercial → Dar seguimiento a ticket. Atención tickets reúne los casos pendientes de hoy.', { color: conflicts.length ? '#9a5b12' : muted, size: 10 });
  line(13, 'Distribución de los tickets ingresados', heading);
  // Charts occupy only blank rows, never cells with report content.
  const stages = Object.keys(TICKET_TRANSITIONS), counts = new Map(monthly.byStage.map(g => [g.stage, g.count]));
  put(30, 1, 'Etapas del mes'); merge(30, 1, 1, 6); put(30, 7, 'Categorías del mes'); merge(30, 7, 1, 6); style(30, 1, 1, 12, heading);
  put(31, 1, 'Etapa'); merge(31, 1, 1, 3); put(31, 4, 'Tickets'); put(31, 5, '%'); merge(31, 5, 1, 2);
  put(31, 7, 'Categoría'); merge(31, 7, 1, 4); put(31, 11, 'Ingresados'); put(31, 12, 'Resueltos'); style(31, 1, 1, 12, header);
  stages.forEach((stage, i) => { const r = 32 + i, n = counts.get(stage) || 0; put(r, 1, stage); merge(r, 1, 1, 3); put(r, 4, n); put(r, 5, monthly.summary.entered ? n / monthly.summary.entered : 0); merge(r, 5, 1, 2); });
  style(32, 4, stages.length, 1, { number: '0' }); style(32, 5, stages.length, 2, { number: '0.0%' });
  const sorted = monthly.byCategory.slice().sort((a, b) => b.entered - a.entered || a.category.localeCompare(b.category));
  const categories = sorted.length <= 8 ? sorted : sorted.slice(0, 7).concat([sorted.slice(7).reduce((g, t) => ({ category: g.category, entered: g.entered + t.entered, resolved: g.resolved + t.resolved }), { category: 'Otras categorías', entered: 0, resolved: 0 })]);
  (categories.length ? categories : [{ category: 'Sin tickets', entered: 0, resolved: 0 }]).forEach((g, i) => { const r = 32 + i; put(r, 7, g.category); merge(r, 7, 1, 4); put(r, 11, g.entered); put(r, 12, g.resolved); });
  style(32, 11, Math.max(1, categories.length), 2, { number: '0' });
  const shortStage = { 'En espera de cliente': 'Espera cliente', 'En espera interna': 'Espera interna', 'Validación con cliente': 'Validación' };
  const stageChartRows = [['Etapa', 'Tickets']].concat(stages.map(stage => [shortStage[stage] || stage, counts.get(stage) || 0]));
  charts.push({ title: 'Tickets por etapa · Actipulse', row: 15, column: 1, start: 1, count: 10, domain: 14, series: 15 });
  charts.push({ title: 'Tickets por categoría · Actipulse', row: 15, column: 7, start: 31, count: Math.max(1, categories.length) + 1, domain: 7, series: 11 });
  let r = 43; line(r++, 'Resultados por responsable · tickets ingresados en el mes', heading);
  const ownerHeader = r++; [['Responsable', 1, 4], ['Ingresados', 5, 2], ['Resueltos', 7, 2], ['Pendientes', 9, 2], ['% resuelto', 11, 2]].forEach(([text, c, width]) => { put(ownerHeader, c, text); merge(ownerHeader, c, 1, width); }); style(ownerHeader, 1, 1, 12, header);
  (monthly.byResponsible.length ? monthly.byResponsible : [{ ownerName: 'Sin tickets', entered: 0, resolved: 0, pending: 0, resolutionRate: null }]).forEach(g => { put(r, 1, g.ownerName || 'Sin asignar'); merge(r, 1, 1, 4); [[5, g.entered], [7, g.resolved], [9, g.pending], [11, g.resolutionRate === null ? '—' : g.resolutionRate]].forEach(([c, value]) => { put(r, c, value); merge(r, c, 1, 2); }); style(r, 5, 1, 6, { number: '0' }); style(r, 11, 1, 2, { number: '0.0%' }); r++; });
  r++; const activityLabel = r++, activityValue = r++;
  [['Resueltos durante el mes', monthly.throughput.resolved], ['Cerrados durante el mes', monthly.throughput.closed], ['Resolución promedio · horas', stats.avgResolutionHours === null ? '—' : stats.avgResolutionHours]].forEach(([text, value], i) => { const c = 1 + i * 4; put(activityLabel, c, text); merge(activityLabel, c, 1, 4); put(activityValue, c, value); merge(activityValue, c, 1, 4); style(activityLabel, c, 1, 4, { color: muted, size: 10 }); style(activityValue, c, 1, 4, { bold: true, size: 18, number: i === 2 ? '0.00' : '0', align: 'left' }); });
  line(r++, 'Actividad: tickets únicos con resolución o cierre en el mes, incluso de meses anteriores. Promedio: todos los casos con fechas válidas.', { color: muted, size: 10 });
  r++; line(r++, 'Detalle de tickets · mes ' + monthly.month, heading);
  line(r++, 'Ingresados o con resolución/cierre durante el mes. Cada folio aparece una vez. Selecciona un folio y abre Dar seguimiento.', { color: muted, size: 10 });
  const detailHeader = r++, detailStart = r;
  ['Folio', 'Cliente', 'Incidencia / categoría', 'Etapa actual', 'Responsable', 'Solución / validación'].forEach((name, i) => { put(detailHeader, 1 + i * 2, name); merge(detailHeader, 1 + i * 2, 1, 2); }); style(detailHeader, 1, 1, 12, Object.assign({}, header, { size: 10 })); heights.push({ r: detailHeader, n: 1, size: 40 });
  const current = new Map(records.map(t => [t.id, t])), unique = new Map(monthly.details.map(t => [t.id, t]));
  const activity = new Map((monthly.throughputDetails || []).map(t => [t.id, t]));
  activity.forEach((t, id) => { if (!unique.has(id)) unique.set(id, current.get(id) || t); });
  Array.from(unique.values()).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)) || a.folio.localeCompare(b.folio)).forEach(t => {
    const v = t.validation || {}, e = activity.get(t.id), result = [t.solution || 'Sin solución registrada'];
    if (t.closedBy) result.push('Cerrado por: ' + t.closedBy.name);
    if (t.resolutionType) result.push('Resultado: ' + t.resolutionType);
    if (v.result) result.push('Validación: ' + [v.result, v.date, v.channel, v.note].filter(Boolean).join(' · '));
    if (e) { if (e.resolutionAt) result.push('Resolución del mes: ' + Utilities.formatDate(new Date(e.resolutionAt), TICKET_REPORTING_TIME_ZONE, 'yyyy-MM-dd HH:mm')); if (e.closureAt) result.push('Cierre del mes: ' + Utilities.formatDate(new Date(e.closureAt), TICKET_REPORTING_TIME_ZONE, 'yyyy-MM-dd HH:mm')); if (e.solution && e.solution !== t.solution) result.push('Solución documentada en ese evento: ' + e.solution); }
    [t.folio, t.client, t.title + '\n' + t.category, t.status || t.stage, t.ownerName || 'Sin asignar', result.join('\n')].forEach((value, i) => put(r, i * 2 + 1, value));
    const strings = rows[r - 1].filter(v => typeof v === 'string');
    heights.push({ r: r, n: 1, size: Math.min(420, Math.max(64, 14 + 16 * Math.max.apply(null, strings.map(s => s.split('\n').reduce((sum, line) => sum + Math.max(1, Math.ceil(line.length / 23)), 0))))) }); r++;
  });
  if (!unique.size) { line(r++, 'Sin tickets en el mes'); }
  else for (let c = 1; c <= 11; c += 2) merge(detailStart, c, unique.size, 2);
  r++; line(r++, 'Reaperturas del mes: ' + (monthly.reopenings ? monthly.reopenings.tickets : 0) + ' tickets · ' + (monthly.reopenings ? monthly.reopenings.events : 0) + ' eventos.', { color: muted, size: 10 });
  if (monthly.reopenings) monthly.reopenings.byReason.forEach(g => line(r++, g.reason + ': ' + g.tickets + ' tickets · ' + g.events + ' eventos.', { color: muted, size: 10 }));
  line(r++, 'Fuente: Historial tickets. Los cambios escritos directamente en Estado requieren validación. Archivo → Descargar para exportar esta vista.', { color: muted, size: 10 });
  const base = { rows: Array.from({ length: r - 1 }, (_, i) => Array.from({ length: 12 }, (_, j) => { const v = (rows[i] || [])[j]; return typeof v === 'string' ? clean_(v) : v === undefined ? '' : v; })), merges: merges, styles: styles, heights: heights, charts: charts, stageChartRows: stageChartRows, detailStart: detailStart, detailCount: unique.size, width: 77 };
  return monthly.operational?ticketServicePanelModel_(base,monthly.operational,conflicts,now):base;
}

function ticketRenderPanel_(ss, records, stats, monthly, now) {
  const sheet = ss.getSheetByName(TICKET_DASHBOARD_SHEET) || ss.insertSheet(TICKET_DASHBOARD_SHEET);
  const model = ticketPanelModel_(records, stats, monthly, ticketProjectionConflicts_(ss, records), now);
  const height = Math.max(model.rows.length, sheet.getLastRow());
  if (sheet.getMaxRows() < height) sheet.insertRowsAfter(sheet.getMaxRows(), height - sheet.getMaxRows());
  const requiredColumns=model.auxiliaryTables?16:15;
  if(sheet.getMaxColumns()<requiredColumns)sheet.insertColumnsAfter(sheet.getMaxColumns(),requiredColumns-sheet.getMaxColumns());
  const layout = typeof commercialPanelLayoutState_ === 'function' ? commercialPanelLayoutState_(ss, model) : { ready: false };
  const whole = sheet.getRange(1, 1, height, 12);
  if (!layout.ready) { whole.breakApart();
  if (typeof whole.setBorder === 'function') whole.setBorder(false, false, false, false, false, false);
  whole.setBackground('#ffffff').setFontColor('#172036').setFontWeight('normal').setFontSize(11).setFontFamily('Arial').setNumberFormat('@').setWrap(true).setVerticalAlignment('middle');
  }
  whole.setValues(Array.from({ length: height }, (_, i) => model.rows[i] || Array(12).fill('')));
  if (!layout.ready) {
  model.merges.forEach(m => { const range = sheet.getRange(m.r, m.c, m.nr, m.nc); if (m.whole) range.merge(); else range.mergeAcross(); });
  model.styles.forEach(s => { const range = sheet.getRange(s.r, s.c, s.nr, s.nc); if (s.bg) range.setBackground(s.bg); if (s.color) range.setFontColor(s.color); if (s.bold !== undefined) range.setFontWeight(s.bold ? 'bold' : 'normal'); if (s.size) range.setFontSize(s.size); if (s.number) range.setNumberFormat(s.number); if (s.align) range.setHorizontalAlignment(s.align); });
  }
  sheet.getRange(1, 14, model.stageChartRows.length, 2).setValues(model.stageChartRows);
  if(model.auxiliaryTables)model.auxiliaryTables.forEach(t=>sheet.getRange(t.row,t.column,t.rows.length,t.rows[0].length).setValues(t.rows));
  if(model.service)ticketServicePanelControls_(sheet,model.service);
  if (!layout.ready) {
  if (typeof sheet.hideColumns === 'function') sheet.hideColumns(13, 4);
  sheet.setFrozenRows(3); for (let c = 1; c <= 12; c++) sheet.setColumnWidth(c, model.width);
  if (typeof sheet.setHiddenGridlines === 'function') sheet.setHiddenGridlines(true);
  if (typeof sheet.setRowHeights === 'function') { sheet.setRowHeights(1, height, 26); sheet.setRowHeights(1, 1, 42); sheet.setRowHeights(2, 1, 34); sheet.setRowHeights(5, 1, 26); sheet.setRowHeights(6, 2, 28); sheet.setRowHeights(8, 1, 32); sheet.setRowHeights(12, 1, 36); sheet.setRowHeights(14, 15, 24); model.heights.forEach(h => sheet.setRowHeights(h.r, h.n, h.size)); }
  if (model.detailCount) { const detail = sheet.getRange(model.detailStart - 1, 1, model.detailCount + 1, 12); if (typeof detail.setBorder === 'function' && SpreadsheetApp.BorderStyle) detail.setBorder(false, false, true, false, false, true, '#e5ebf0', SpreadsheetApp.BorderStyle.SOLID); }
  const month = sheet.getRange(2, 12); month.setNumberFormat('@');
  if (typeof SpreadsheetApp.newDataValidation === 'function') month.setDataValidation(SpreadsheetApp.newDataValidation().requireFormulaSatisfied('=AND(REGEXMATCH(TO_TEXT(L2),"^[0-9]{4}-(0[1-9]|1[0-2])$"),LEFT(TO_TEXT(L2),4)<>"0000")').setAllowInvalid(false).setHelpText('Mes como YYYY-MM; por ejemplo, 2026-11.').build());
  [[1, 1, 'ACTIPULSE_TICKETS_PANEL_LAYOUT:'], [5, 10, 'Cuenta los tickets creados en el mes']].forEach(item => { const cell = sheet.getRange(item[0], item[1]); if (typeof cell.getNote === 'function' && typeof cell.clearNote === 'function' && cell.getNote().indexOf(item[2]) === 0) cell.clearNote(); });
  if (typeof sheet.newChart === 'function' && typeof Charts !== 'undefined') model.charts.forEach(config => {
    const old = sheet.getCharts().find(chart => chart.getOptions().get('title') === config.title);
    const builder = old ? old.modify().clearRanges() : sheet.newChart();
    builder.setChartType(config.type==='LINE'?Charts.ChartType.LINE:Charts.ChartType.BAR).addRange(sheet.getRange(config.start, config.domain, config.count, 1));
    (config.seriesColumns||[config.series]).forEach(c=>builder.addRange(sheet.getRange(config.start,c,config.count,1)));
    const chart=builder.setMergeStrategy(Charts.ChartMergeStrategy.MERGE_COLUMNS).setHiddenDimensionStrategy(Charts.ChartHiddenDimensionStrategy.SHOW_BOTH).setNumHeaders(1).setPosition(config.row, config.column, 0, 0).setOption('title', config.title).setOption('legend', { position: config.type==='LINE'?'bottom':'none' }).setOption('width', 452).setOption('height', 320).setOption('colors', config.type==='LINE'?['#6055df','#14755a']:['#12678c']).setOption('hAxis', { minValue: 0, format: '0' }).setOption('vAxis', { title: '', textStyle: { fontSize: 10 } }).build();
    if (old) sheet.updateChart(chart); else sheet.insertChart(chart);
  });
  if (layout.key) { SpreadsheetApp.flush(); try { PropertiesService.getScriptProperties().setProperty(layout.key, layout.signature); } catch (_) {} }
  }
  return model;
}


/** Optional commercial-ticket fields from the CX & HUB proposal. No clinical data or sends. */
function ticketProposalFields_() {
  const yesNo = ['Sí', 'No'];
  return {
    channel: { label: 'Canal de entrada', max: 40, options: ['WhatsApp', 'App', 'Web', 'Llamada', 'Presencial', 'Email'], intake: true },
    customerId: { label: 'ID del cliente', max: 120, intake: true },
    customerType: { label: 'Tipo de usuario', max: 40, options: ['Prospecto', 'Nuevo', 'Recurrente'], intake: true },
    branch: { label: 'Sucursal', max: 120, intake: true },
    impactArea: { label: 'Área de impacto', max: 40, options: ['Reputación', 'Confianza', 'Retención', 'Salud', 'Agenda', 'Dinero', 'Experiencia'], intake: true },
    businessImpact: { label: 'Impacto de negocio', max: 40, options: ['Alto', 'Medio', 'Bajo'], intake: true },
    responsibleArea: { label: 'Área responsable', max: 40, options: ['Customer Care', 'Ops', 'Médico', 'Finanzas', 'Tech', 'Calidad', 'Logística', 'Marketing', 'Producción', 'Ventas'] },
    assignedAt: { label: 'Fecha de asignación', server: true },
    serviceTarget: { label: 'SLA acordado', max: 120 },
    resolutionDue: { label: 'Fecha límite de resolución', max: 10 },
    lastContactAt: { label: 'Última interacción con cliente', max: 16, attendee: true },
    resolutionType: { label: 'Tipo de resolución', max: 40, options: ['Resuelto', 'Parcial', 'No procede'], attendee: true },
    surveySent: { label: 'Encuesta enviada', max: 40, options: yesNo },
    surveyType: { label: 'Tipo de encuesta', max: 40, options: ['CSAT', 'NPS'] },
    satisfactionScore: { label: 'Resultado de satisfacción', max: 2 },
    rootCause: { label: 'Causa raíz', max: 40, options: ['Proceso', 'Sistema', 'Humano', 'Externo'] },
    recurring: { label: 'Ticket recurrente', max: 40, options: yesNo },
    sourceArea: { label: 'Área que generó la incidencia', max: 120 },
    correctiveAction: { label: 'Acción correctiva sugerida', max: 1000 },
    // Manually observed/recorded values; these trigger no AI, refunds or surveys.
    customerEmotion: { label: 'Emoción observada del cliente', max: 40, options: ['Neutral', 'Molesto', 'Ansioso', 'Enfadado'] },
    churnRisk: { label: 'Riesgo de churn', max: 40, options: ['Bajo', 'Medio', 'Alto'] },
    compensation: { label: 'Compensación registrada', max: 40, options: ['Ninguna', 'Descuento', 'Reembolso', 'Beneficio'] },
    internalCost: { label: 'Costo interno del ticket', max: 12 },
    costCurrency: { label: 'Moneda del costo interno', max: 40, options: ['MXN', 'USD'] },
    reputationImpact: { label: 'Impacto reputacional', max: 40, options: yesNo },
    softwareVersion: { label: 'Versión de software', max: 120, intake: true, attendee: true },
    accessoryChange: { label: 'Cambio de accesorios', max: 40, options: yesNo, intake: true },
    deliveryAddress: { label: 'Dirección de entrega', max: 1000, intake: true },
    actionOwner: {label:'Responsable del plan de mejora',max:120,extension:true},
    actionDue: {label:'Fecha compromiso de mejora',max:10,extension:true},
    actionStatus: {label:'Estado del plan de mejora',max:40,options:['Pendiente','En curso','Completada','Cancelada'],extension:true}
  };
}

// Option arrays only, never ticket values, identities or internal context.
// Keys match the snapshot/changes keys used by the UI. Blank is always optional.
function ticketProposalConfig_() {
  const fields = ticketProposalFields_(), config = {};
  Object.keys(fields).forEach(key => { if (fields[key].options) config[key] = fields[key].options.slice(); });
  config.validationResult = ['Confirmado', 'Sin respuesta', 'No conforme'];
  return config;
}
function ticketProposalEditableFields_() {
  const fields = ticketProposalFields_();
  return Object.keys(fields).filter(key => !fields[key].server);
}
function ticketProposalAttendeeFields_() {
  const fields = ticketProposalFields_();
  return Object.keys(fields).filter(key => fields[key].attendee);
}
function ticketProposalHeaders_() {
  const fields = ticketProposalFields_();
  return Object.keys(fields).filter(key=>!fields[key].extension).map(key => fields[key].label);
}
function ticketProposalDefaults_(ticket) {
  const copy = Object.assign({}, ticket);
  Object.keys(ticketProposalFields_()).forEach(key => { if (copy[key] == null) copy[key] = ''; });
  copy.requestType = copy.requestType || ticketIntakeType_(copy.category);
  if (!copy.requestDetails) copy.requestDetails = {};
  return copy;
}
function ticketProposalRow_(ticket) {
  const copy = ticketProposalDefaults_(ticket);
  const fields=ticketProposalFields_();return Object.keys(fields).filter(key=>!fields[key].extension).map(key => copy[key]);
}
function ticketProposalPublicFields_() {
  const fields = ticketProposalFields_();
  // Preserve normal legacy intake. Status is separately constrained to Nuevo.
  return ['title', 'description', 'client', 'clientifyUrl', 'category', 'subcategory', 'priority', 'status', 'safety', 'serial', 'impact', 'clientEmail', 'clientPhone', 'model', 'requestType', 'requestDetails']
    .concat(Object.keys(fields).filter(key => fields[key].intake));
}
function ticketProposalCheckCreate_(changes, actor) {
  if (actor.role === 'CX') return;
  const allowed = ticketProposalPublicFields_(), fields = ticketProposalFields_();
  Object.keys(changes).forEach(key => {
    if ((actor.role === 'Reportante' || fields[key]) && allowed.indexOf(key) < 0) {
      ticketFail_('CX administra la asignación y los campos de gestión; no se permiten en esta alta: ' + key + '.', 'FORBIDDEN');
    }
  });
}

function ticketProposalDay_(text, label) {
  // workDate_ uses Utilities.parseDate and verifies the CDMX calendar round-trip.
  try { workDate_(text, label, false); }
  catch (_) { ticketFail_('Revisa ' + label + '; usa una fecha válida YYYY-MM-DD.'); }
}
function ticketProposalLocalTime_(text) {
  const zone = 'America/Mexico_City', format = 'yyyy-MM-dd HH:mm', local = text.replace('T', ' ');
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(text)) ticketFail_('Revisa la última interacción; usa YYYY-MM-DDTHH:mm de Ciudad de México.');
  let date;
  try { date = Utilities.parseDate(local, zone, format); }
  catch (_) { ticketFail_('Revisa la fecha y hora de la última interacción con cliente.'); }
  if (isNaN(date.getTime()) || Utilities.formatDate(date, zone, format) !== local) ticketFail_('Revisa la fecha y hora de la última interacción con cliente.');
  if (local > Utilities.formatDate(new Date(), zone, format)) ticketFail_('La última interacción con cliente no puede estar en el futuro (Ciudad de México).');
  return local.replace(' ', 'T');
}

// Runs before evidence storage and the authoritative event. No new field is required.
function ticketProposalValidate_(ticket, changes, old, now) {
  const fields = ticketProposalFields_();
  Object.keys(fields).forEach(key => {
    const field = fields[key];
    if (field.server) return;
    ticket[key] = ticketText_(ticket[key], field.max, false, field.label);
    if (ticket[key] && field.options && field.options.indexOf(ticket[key]) < 0) ticketFail_('Selecciona un valor válido para ' + field.label + '.');
  });
  if (ticket.resolutionDue) {
    ticketProposalDay_(ticket.resolutionDue, fields.resolutionDue.label);
    if (Object.prototype.hasOwnProperty.call(changes, 'resolutionDue') && ticket.resolutionDue < Utilities.formatDate(new Date(ticket.createdAt), 'America/Mexico_City', 'yyyy-MM-dd')) ticketFail_('La fecha límite de resolución no puede ser anterior al registro del ticket.');
  }
  if(ticket.actionDue)ticketProposalDay_(ticket.actionDue,'la fecha compromiso de mejora');
  if((ticket.actionOwner||ticket.actionDue||ticket.actionStatus)&&!ticket.correctiveAction)ticketFail_('Describe la acción de mejora antes de asignar su seguimiento.');
  if(ticket.correctiveAction&&['En curso','Completada'].includes(ticket.actionStatus)&&(!ticket.actionOwner||!ticket.actionDue))ticketFail_('Registra responsable y fecha compromiso del plan de mejora.');
  if (ticket.lastContactAt) ticket.lastContactAt = ticketProposalLocalTime_(ticket.lastContactAt);
  if (ticket.satisfactionScore) {
    if (ticket.surveySent !== 'Sí' || !ticket.surveyType) ticketFail_('El resultado de satisfacción requiere encuesta enviada Sí y tipo CSAT o NPS.');
    const pattern = ticket.surveyType === 'CSAT' ? /^[1-5]$/ : /^(?:[0-9]|10)$/;
    if (!pattern.test(ticket.satisfactionScore)) ticketFail_('Revisa el resultado de satisfacción: CSAT admite 1 a 5 y NPS 0 a 10 (enteros).');
  }
  // Decimal string, up to two fractional digits, bounded to a plausible recorded cost.
  if (ticket.internalCost && (!/^\d+(?:\.\d{1,2})?$/.test(ticket.internalCost) || Number(ticket.internalCost) > 1000000)) ticketFail_('El costo interno debe ser un número entre 0 y 1000000, con hasta dos decimales.');
  if (ticket.internalCost && !ticket.costCurrency) ticketFail_('Selecciona MXN o USD para registrar el costo interno.');
  if (!old || ticket.ownerEmail !== old.ownerEmail) ticket.assignedAt = ticket.ownerEmail ? now : '';
}


/** Conditional intake stays in the confirmed event and append-only projection columns. */
function ticketIntakeType_(category) {
  return category === TICKET_INTAKE_CONFIG.attentionCategory || TICKET_INTAKE_CONFIG.clinicalCategories.indexOf(category) >= 0 || category === 'Duda científica / clínica' ? 'Atención' : 'Soporte';
}
function ticketIntakeFields_(category, subcategory) {
  const group = TICKET_INTAKE_CONFIG.profiles[category] || {};
  return group[subcategory] || group['*'] || [];
}
function ticketIntakeValidate_(ticket, changes, old) {
  const expectedType = ticketIntakeType_(ticket.category);
  if (changes.requestType && (changes.requestType === 'Atención clínica y científica' ? 'Atención' : changes.requestType) !== expectedType) ticketFail_('La categoría no corresponde al tipo de atención seleccionado.');
  ticket.requestType = expectedType;
  const changedProfile = old && (old.category !== ticket.category || old.subcategory !== ticket.subcategory);
  const provided = Object.prototype.hasOwnProperty.call(changes, 'requestDetails');
  const details = provided ? changes.requestDetails : changedProfile ? {} : ticket.requestDetails || {};
  if (!details || typeof details !== 'object' || Array.isArray(details)) ticketFail_('Revisa los campos de la solicitud.');
  const fields = ticketIntakeFields_(ticket.category, ticket.subcategory).slice(), normalized = {};
  if (expectedType === 'Atención') fields.push({key:'groupName',label:'nombre del grupo',required:false});
  const strictCreate = !old && Object.prototype.hasOwnProperty.call(changes, 'requestType');
  const strictEdit = Boolean(old && (changedProfile || provided));
  Object.keys(details).forEach(key => {
    if (!fields.some(field => field.key === key) && provided) ticketFail_('El campo no corresponde a esta subcategoría: ' + key + '.');
  });
  fields.forEach(field => {
    const value = ticketText_(details[field.key], field.key === 'context' ? 1000 : field.key === 'since' ? 120 : field.key === 'groupName' ? 200 : 500, Boolean((strictCreate || strictEdit) && field.required), field.label);
    if (value) normalized[field.key] = value;
  });
  ticket.requestDetails = normalized;
  if (!old && changes.requestType === 'Atención') ticket.clientEmail = ''; 
}


/** Sheets follows the same ticket engine and verified Google identity as the web. */
const TICKET_SHEETS_SIDEBAR_HTML = "<!doctype html>\n<html lang=\"es-MX\">\n<head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">\n<style>\n:root{--ink:#172036;--muted:#657794;--line:#dfe6f1;--primary:#173e57;--soft:#f5f7fa;--error:#a3273d}*{box-sizing:border-box}body{margin:0;padding:14px;color:var(--ink);font:14px/1.5 system-ui,sans-serif;background:#fff}h1{margin:0 0 6px;font-size:19px}h2{font-size:15px;margin:0 0 12px}p{margin:0 0 12px}.muted{color:var(--muted);font-size:12px}label{display:block;margin:12px 0 5px;font-weight:600}input,select,textarea,button{font:inherit}input,select,textarea{display:block;width:100%;min-height:40px;padding:8px;border:1px solid var(--line);border-radius:6px;background:#fff;color:var(--ink)}textarea{resize:none;min-height:100px}input:focus-visible,select:focus-visible,textarea:focus-visible,button:focus-visible{outline:3px solid #b8dce9;outline-offset:2px}button{min-height:40px;padding:8px 12px;border:1px solid var(--line);border-radius:6px;background:#fff;color:var(--ink);cursor:pointer}button:disabled{opacity:.55;cursor:not-allowed}.primary{background:var(--primary);color:#fff;border-color:var(--primary)}.row{display:flex;gap:8px;margin-top:8px}.row button{flex:1}fieldset{margin:18px 0 0;padding:16px 0 0;border:0;border-top:1px solid var(--line);min-width:0}legend{padding:0;font-weight:700}.notice{padding:10px;margin:12px 0;background:var(--soft);white-space:pre-wrap;overflow-wrap:anywhere}.notice.error{background:#fff3f4;color:var(--error)}.actions{position:sticky;bottom:0;padding:12px 0;background:#fff}.actions button{width:100%}[hidden]{display:none!important}.ticket-title{margin:14px 0 4px;font-weight:700}.value{white-space:pre-wrap;overflow-wrap:anywhere}\n</style></head>\n<body>\n<h1>Dar seguimiento</h1><p class=\"muted\" id=\"identity\">Comprobando tu acceso…</p>\n<div id=\"status\" class=\"notice\" role=\"status\" aria-live=\"polite\">Cargando…</div>\n<section aria-label=\"Buscar ticket\"><label for=\"search\">Folio, cliente o asunto</label><input id=\"search\" type=\"search\" maxlength=\"200\" autocomplete=\"off\"><div class=\"row\"><button id=\"searchButton\" type=\"button\">Buscar</button><button id=\"clearSearch\" type=\"button\" hidden>Limpiar</button></div><label for=\"choices\">Ticket</label><select id=\"choices\" disabled><option value=\"\">Cargando tickets…</option></select><p id=\"count\" class=\"muted\"></p><button id=\"open\" type=\"button\" disabled>Abrir ticket</button></section>\n<form id=\"form\" novalidate hidden>\n<p id=\"folio\" class=\"ticket-title\"></p><p id=\"title\" class=\"value\"></p><p id=\"client\" class=\"muted\"></p><p id=\"conflict\" class=\"notice\" hidden></p>\n<fieldset id=\"updateFields\"><legend>Etapa y responsable</legend><label for=\"stage\">Etapa</label><select id=\"stage\"></select><div id=\"assignment\"><label for=\"owner\">Responsable</label><select id=\"owner\"></select><label for=\"priority\">Prioridad</label><select id=\"priority\"></select></div></fieldset>\n<fieldset id=\"nextFields\"><legend>Próximo paso</legend><label for=\"nextAction\">Siguiente acción</label><textarea id=\"nextAction\" maxlength=\"1000\" style=\"min-height:70px\"></textarea><label for=\"nextDate\">Fecha de seguimiento</label><input id=\"nextDate\" type=\"date\"></fieldset>\n<fieldset id=\"solutionFields\"><legend>Resolución</legend><label for=\"resolutionType\">Resultado de la atención</label><select id=\"resolutionType\"><option value=\"\">Selecciona</option><option>Resuelto</option><option>Parcial</option><option>No procede</option></select><label for=\"solution\">Solución</label><textarea id=\"solution\" maxlength=\"4000\"></textarea></fieldset>\n<fieldset id=\"validationFields\"><legend>Validación con el cliente</legend><label for=\"validationResult\">Resultado</label><select id=\"validationResult\"><option value=\"\">Selecciona</option><option>Confirmado</option><option>Sin respuesta</option><option>No conforme</option></select><label for=\"validationDate\">Fecha de validación</label><input id=\"validationDate\" type=\"date\"><label for=\"validationChannel\">Canal</label><select id=\"validationChannel\"><option value=\"\">Selecciona</option><option>Llamada</option><option>WhatsApp</option><option>Correo</option><option>Otro</option></select><label for=\"validationNote\">Respuesta o intentos de contacto</label><textarea id=\"validationNote\" maxlength=\"2000\"></textarea></fieldset>\n<section id=\"closedOutcome\" hidden><h2>Cierre registrado</h2><p id=\"closedSolution\" class=\"value\"></p><p id=\"closedValidation\" class=\"value\"></p></section><fieldset id=\"reopenFields\" hidden><legend>Reabrir ticket</legend><label for=\"reopenCategory\">Motivo principal</label><select id=\"reopenCategory\"></select><label for=\"reopenReason\">¿Por qué necesita más atención?</label><textarea id=\"reopenReason\" maxlength=\"2000\"></textarea></fieldset>\n<fieldset id=\"improvementFields\" hidden><legend>Mejora continua · independiente del cierre</legend><label for=\"rootCause\">Causa raíz</label><select id=\"rootCause\"><option value=\"\">Sin especificar</option><option>Proceso</option><option>Sistema</option><option>Humano</option><option>Externo</option></select><label for=\"recurring\">¿Es recurrente?</label><select id=\"recurring\"><option value=\"\">Sin especificar</option><option>Sí</option><option>No</option></select><label for=\"correctiveAction\">Acción acordada</label><textarea id=\"correctiveAction\" maxlength=\"1000\"></textarea><label for=\"actionOwner\">Responsable del plan</label><input id=\"actionOwner\" maxlength=\"120\"><label for=\"actionDue\">Fecha compromiso</label><input id=\"actionDue\" type=\"date\"><label for=\"actionStatus\">Estado del plan</label><select id=\"actionStatus\"><option value=\"\">Sin especificar</option><option>Pendiente</option><option>En curso</option><option>Completada</option><option>Cancelada</option></select><button id=\"saveImprovement\" type=\"button\">Guardar plan de mejora</button></fieldset>\n<fieldset id=\"commentFields\"><legend>Comentario interno</legend><label for=\"comment\">Avance o pendiente</label><textarea id=\"comment\" maxlength=\"2000\" placeholder=\"Qué se hizo, qué resultado se confirmó y qué falta.\"></textarea></fieldset>\n<p id=\"guide\" class=\"muted\"></p><div class=\"actions\"><button id=\"save\" class=\"primary\" type=\"submit\">Guardar actualización</button></div>\n</form>\n<script>\n(() => {\n'use strict';const el=id=>document.getElementById(id);let config=null,current=null,saving=false,loading=false,pending=null,serial=0;\nfunction status(text,error=false){el('status').textContent=text;el('status').hidden=!text;el('status').classList.toggle('error',error);}\nfunction options(id,items,placeholder){const select=el(id);select.replaceChildren();if(placeholder){const o=document.createElement('option');o.value='';o.textContent=placeholder;select.append(o);}items.forEach(item=>{const o=document.createElement('option');o.value=typeof item==='string'?item:item.value;o.textContent=typeof item==='string'?item:item.label;select.append(o);});}\nfunction rpc(name,arg,success,failure){google.script.run.withSuccessHandler(success).withFailureHandler(failure)[name](arg);}\nfunction conditions(){if(!current||!config)return;const cx=config.actor.role==='CX',attend=cx||current.ownerEmail===config.actor.email,closed=current.status==='Cerrado',stage=el('stage').value,reopening=closed&&cx&&stage!=='Cerrado';\n el('improvementFields').hidden=!cx;el('saveImprovement').disabled=saving||loading;el('closedOutcome').hidden=!closed;el('assignment').hidden=!cx||closed&&!reopening;el('updateFields').hidden=!attend;el('reopenFields').hidden=!reopening;el('commentFields').hidden=closed&&!reopening;\n el('nextFields').hidden=closed&&!reopening||!attend||['Resuelto','Validación con cliente','Cerrado'].includes(stage);\n el('solutionFields').hidden=closed&&!reopening||!attend||!(['En atención','Resuelto','Validación con cliente','Cerrado'].includes(stage)||current.solution);\n el('validationFields').hidden=!cx||!['Validación con cliente','Cerrado'].includes(stage)||closed&&!reopening;el('save').hidden=closed&&!cx;\n el('stage').disabled=saving||!attend;el('owner').disabled=saving;el('priority').disabled=saving||current.safety;\n el('save').disabled=saving||loading;el('save').textContent=closed?'Reabrir ticket':stage!==current.status&&stage==='Resuelto'?'Marcar como resuelto':stage!==current.status&&stage==='Cerrado'?'Cerrar ticket':stage!==current.status&&stage==='Validación con cliente'?'Pasar a validación':'Guardar actualización';\n el('guide').textContent=closed?'Elige la etapa abierta y documenta el motivo de reapertura. Se conserva el historial.':stage==='Cerrado'?'Cierre a nombre de '+config.actor.name+'. Registra solución y validación en este guardado. Sin respuesta requiere documentar los intentos.':'Elige la etapa real del caso, sin pasos intermedios. Cada actualización queda en el historial.';\n}\nfunction lock(value){el('form').querySelectorAll('input,select,textarea,button').forEach(node=>node.disabled=value);['searchButton','clearSearch','choices','open','search'].forEach(id=>el(id).disabled=value);if(!value)conditions();}\nfunction fill(data){current=data.ticket;pending=null;['rootCause','recurring','correctiveAction','actionOwner','actionDue','actionStatus'].forEach(k=>el(k).value=current[k]||'');el('form').hidden=false;el('folio').textContent=current.folio+' · '+current.status;el('title').textContent=current.title;el('client').textContent=current.client;options('stage',data.stages||[current.status]);el('stage').value=current.status;el('owner').value=current.ownerEmail||'';el('priority').value=current.priority;el('nextAction').value=current.nextAction||'';el('nextDate').value=current.nextFollowUp||'';el('solution').value=current.status==='Cerrado'?'':current.solution||'';el('resolutionType').value=current.resolutionType||'';el('closedSolution').textContent=(current.closedBy?'Cerrado por: '+current.closedBy.name+'\\n':'')+(current.solution?'Solución registrada: '+current.solution:'');el('comment').value='';el('reopenReason').value='';el('reopenCategory').value='';const v=current.validation||{};el('closedValidation').textContent=v.result?'Validación: '+[v.result,v.date,v.channel,v.note].filter(Boolean).join(' · '):'';for(const option of el('choices').options)if(option.value===current.id)option.textContent=current.folio+' · '+current.client+' · '+current.status;el('validationResult').value=current.status==='Cerrado'?'':v.result||'';el('validationDate').value=current.status==='Cerrado'?'':v.date||'';el('validationChannel').value=current.status==='Cerrado'?'':v.channel||'';el('validationNote').value=current.status==='Cerrado'?'':v.note||'';el('conflict').hidden=!data.conflict;el('conflict').textContent=data.conflict?'En la tabla se escribió «'+data.conflict.entered+'», pero la etapa confirmada es «'+data.conflict.confirmed+'». Elige el cambio válido; la diferencia quedará documentada en el historial.':'';conditions();}\nfunction search(){if(loading||saving)return;loading=true;const generation=++serial;el('searchButton').disabled=true;status('Buscando…');rpc('buscarTicketsEnHoja',el('search').value.trim(),data=>{if(generation!==serial)return;loading=false;el('searchButton').disabled=false;options('choices',data.tickets.map(t=>({value:t.id,label:t.folio+' · '+t.client+' · '+t.status})),'Selecciona un ticket');el('choices').disabled=!data.tickets.length;el('open').disabled=!data.tickets.length;el('count').textContent=data.tickets.length+' de '+data.total+' tickets visibles para tu cuenta.';status(data.tickets.length?'':'No hay tickets con esa búsqueda.');},error=>{if(generation!==serial)return;loading=false;el('searchButton').disabled=false;status(error.message||'No se pudo consultar. Vuelve a buscar.',true);});}\nfunction open(){const id=el('choices').value;if(!id||saving||loading){if(!id)status('Selecciona un ticket.',true);return;}loading=true;const generation=++serial;el('open').disabled=true;status('Abriendo ticket…');rpc('obtenerTicketEnHoja',id,data=>{if(generation!==serial)return;loading=false;el('open').disabled=false;fill(data);status('');el('stage').focus();},error=>{if(generation!==serial)return;loading=false;el('open').disabled=false;status(error.message||'No se pudo abrir el ticket.',true);});}\nfunction payload(){const closed=current.status==='Cerrado',changes={},cx=config.actor.role==='CX';if(el('stage').value!==current.status)changes.status=el('stage').value;if(cx&&el('owner').value!==(current.ownerEmail||''))changes.ownerEmail=el('owner').value;if(cx&&!current.safety&&el('priority').value!==current.priority)changes.priority=el('priority').value;if(!el('solutionFields').hidden&&el('resolutionType').value!==(current.resolutionType||''))changes.resolutionType=el('resolutionType').value;if(!el('solutionFields').hidden&&(closed||el('solution').value.trim()!==(current.solution||'')))changes.solution=el('solution').value.trim();if(!el('nextFields').hidden){if((closed||el('nextAction').value.trim()!==(current.nextAction||'')))changes.nextAction=el('nextAction').value.trim();if((closed||el('nextDate').value!==(current.nextFollowUp||'')))changes.nextFollowUp=el('nextDate').value;}if(!el('validationFields').hidden){const validation={result:el('validationResult').value,date:el('validationDate').value,channel:el('validationChannel').value,note:el('validationNote').value.trim()};if(JSON.stringify(validation)!==JSON.stringify(current.validation))changes.validation=validation;}return{op:closed?'reopen':'update',id:current.id,revision:current.revision,changes,comment:el('comment').value.trim(),...(closed?{reason:el('reopenReason').value.trim(),reopenCategory:el('reopenCategory').value}:{})};}\nfunction requestId(){return crypto.randomUUID?crypto.randomUUID():'sheet-'+Date.now()+'-'+Math.random().toString(36).slice(2);}\nel('form').addEventListener('submit',event=>{event.preventDefault();if(saving||!current)return;const candidate=payload();if(current.status==='Cerrado'&&(!candidate.changes.status||!candidate.reason||!candidate.reopenCategory)){status('Elige una etapa abierta y completa el motivo de reapertura.',true);return;}const prior=pending?{...pending}:null;if(prior)delete prior.request;if(!pending||JSON.stringify(prior)!==JSON.stringify(candidate))pending={...candidate,request:requestId()};saving=true;lock(true);status('Guardando actualización…');const generation=++serial;const timer=setTimeout(()=>{if(generation!==serial)return;saving=false;el('save').disabled=false;el('save').textContent='Verificar y reintentar';status('La confirmación está tardando. Reintentar comprueba la misma actualización.',true);},30000);rpc('actualizarTicketEnHoja',pending,data=>{clearTimeout(timer);if(generation!==serial)return;if(!data||!data.ok||data.savedRequest!==pending.request){saving=false;el('save').disabled=false;el('save').textContent='Verificar y reintentar';status('No se recibió una confirmación válida. Reintenta la misma actualización.',true);return;}saving=false;fill(data);lock(false);status(data.ticket.folio+' · '+data.ticket.status+(data.dashboardPending?' · guardado; el panel está pendiente de actualizar.':' · guardado y panel actualizado.'));},error=>{clearTimeout(timer);if(generation!==serial)return;saving=false;lock(false);status(error.message||'No se confirmó la actualización. Tu captura se conserva.',true);});});\nel('saveImprovement').addEventListener('click',()=>{if(saving||!current||config.actor.role!=='CX')return;const changes={};['rootCause','recurring','correctiveAction','actionOwner','actionDue','actionStatus'].forEach(k=>{const value=el(k).value.trim();if(value!==String(current[k]||''))changes[k]=value;});if(!Object.keys(changes).length){status('No hay cambios en el plan de mejora.');return;}const candidate={op:'improve',id:current.id,revision:current.revision,changes};const prior=pending?{...pending}:null;if(prior)delete prior.request;if(!pending||JSON.stringify(prior)!==JSON.stringify(candidate))pending={...candidate,request:requestId()};saving=true;lock(true);status('Guardando plan de mejora…');rpc('actualizarTicketEnHoja',pending,data=>{if(!data||data.savedRequest!==pending.request){saving=false;lock(false);status('No se confirmó el plan. Reintenta la misma operación.',true);return;}saving=false;fill(data);lock(false);status(data.ticket.folio+' · plan de mejora guardado; la etapa se conserva.');},error=>{saving=false;lock(false);status(error.message||'No se confirmó el plan; la captura se conserva.',true);});});\nel('stage').addEventListener('change',conditions);el('searchButton').addEventListener('click',search);el('open').addEventListener('click',open);el('search').addEventListener('input',()=>{el('clearSearch').hidden=!el('search').value;});el('search').addEventListener('keydown',event=>{if(event.key==='Enter'&&!event.isComposing){event.preventDefault();search();}});el('clearSearch').addEventListener('click',()=>{el('search').value='';el('clearSearch').hidden=true;el('search').focus();search();});\nrpc('iniciarSeguimientoTicketsEnHoja',null,data=>{config=data;el('identity').textContent=data.actor.name+' · '+data.actor.role;options('owner',data.users.map(u=>({value:u.email,label:u.name+' · '+u.role})),'Sin asignar');options('priority',data.priorities);options('reopenCategory',data.reopenCategories,'Selecciona un motivo');if(data.selectedFolio)el('search').value=data.selectedFolio;el('clearSearch').hidden=!el('search').value;search();},error=>status(error.message||'No se pudo comprobar tu acceso. Administración debe activar el seguimiento de tickets.',true));\n})();\n</script>\n</body></html>\n";
const TICKET_STAGE_CHART_TITLE = 'Tickets por etapa · Actipulse';

function ticketSheetContext_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss || ss.getId() !== SPREADSHEET_ID) ticketFail_('Abre el archivo de registro de Actipulse para dar seguimiento.', 'FORBIDDEN');
  return { ss: ss, actor: ticketActor_(ss, {}) };
}
function ticketAvailableStages_(ticket, actor) {
  if (!ticketCanAttend_(actor,ticket) || ticket.status==='Cerrado'&&actor.role!=='CX')return [ticket.status];
  return [ticket.status].concat(ticketRoleTransitions_(actor)[ticket.status]||[]);
}

function ticketProjectionConflict_(ss, ticket) {
  const sheet = ss.getSheetByName('Tickets');
  if (!sheet) return null;
  const row = findQuoteRow_(sheet, ticket.id);
  const entered = row ? String(sheet.getRange(row, 4).getValue() || '').trim().slice(0, 120) : '';
  return entered && entered !== ticket.status ? { id: ticket.id, folio: ticket.folio, entered: entered, confirmed: ticket.status } : null;
}
function ticketProjectionConflicts_(ss, records) {
  const sheet = ss.getSheetByName('Tickets'), count = sheet ? sheet.getLastRow() - 1 : 0;
  if (count < 1) return [];
  const confirmed = new Map(records.map(ticket => [ticket.id, ticket]));
  return sheet.getRange(2, 1, count, 4).getValues().reduce((items, row) => {
    const ticket = confirmed.get(String(row[0])), entered = String(row[3] || '').trim().slice(0, 120);
    if (ticket && entered && entered !== ticket.status) items.push({ id: ticket.id, folio: ticket.folio, entered: entered, confirmed: ticket.status });
    return items;
  }, []);
}
function abrirSeguimientoTicket() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss || ss.getId() !== SPREADSHEET_ID) throw new Error('Abre el registro comercial de Actipulse.');
  SpreadsheetApp.getUi().showSidebar(HtmlService.createHtmlOutput(TICKET_SHEETS_SIDEBAR_HTML).setTitle('Seguimiento de tickets'));
}
function iniciarSeguimientoTicketsEnHoja() {
  const context = ticketSheetContext_(), range = context.ss.getActiveRange();
  let selected = range ? String(range.getDisplayValue() || '') : '';
  if (!/^TKT-\d{8}-/.test(selected) && range && range.getRow() > 1) {
    const sheet = range.getSheet();
    const col = sheet.getName() === 'Tickets' ? 3 : ['Panel tickets', 'Atención tickets', 'Reporte tickets'].indexOf(sheet.getName()) >= 0 ? 1 : 0;
    if (col) selected = String(sheet.getRange(range.getRow(), col).getDisplayValue() || '');
  }
  return { actor: context.actor, selectedFolio: /^TKT-\d{8}-/.test(selected) ? selected : '',
    users: ticketUsers_(context.ss).map(user => ({ name: user.name, email: user.email, role: user.role })),
    priorities: TICKET_PRIORITIES, reopenCategories: TICKET_REOPEN_CATEGORIES };
}
function buscarTicketsEnHoja(query) {
  const context = ticketSheetContext_(), text = ticketText_(query || '', 200, false, 'la búsqueda').toLocaleLowerCase('es-MX');
  const records = Object.values(ticketRecords_(ticketEvents_(context.ss)))
    .filter(ticket => ticketCanRead_(context.actor, ticket))
    .filter(ticket => !text || [ticket.folio, ticket.client, ticket.title].join(' ').toLocaleLowerCase('es-MX').indexOf(text) >= 0)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return { total: records.length, tickets: records.slice(0, 30).map(ticket => ({ id: ticket.id, folio: ticket.folio, client: ticket.client, title: ticket.title, status: ticket.status })) };
}
function obtenerTicketEnHoja(id) {
  const context = ticketSheetContext_();
  const result = ticketApi_(context.ss, { op: 'detail', id: id, request: Utilities.getUuid(), returnOrigin: 'https://script.google.com' });
  return { ticket: result.ticket, service:result.service,stages: ticketAvailableStages_(result.ticket, context.actor), conflict: ticketProjectionConflict_(context.ss, result.ticket) };
}
function actualizarTicketEnHoja(input) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const context = ticketSheetContext_();
    if (!input || ['update', 'reopen', 'improve'].indexOf(input.op) < 0) ticketFail_('Selecciona un ticket existente para actualizarlo.');
    const result = ticketApi_(context.ss, { op: input.op, id: input.id, revision: input.revision, request: input.request,
      changes: input.changes || {}, comment: input.comment || '', reason: input.reason || '', reopenCategory: input.reopenCategory || '',
      returnOrigin: 'https://script.google.com' });
    return Object.assign({}, result, { stages: ticketAvailableStages_(result.ticket, context.actor) });
  } finally { lock.releaseLock(); }
}
function activarSeguimientoTickets() {
  ticketRequireAdmin_();
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  setupTickets_(ss);
  publicarPermisosTickets();
  const lock = LockService.getScriptLock(); lock.waitLock(30000);
  try { ticketRefreshDashboard_(ss); } finally { lock.releaseLock(); }
  return 'Seguimiento listo. Revisa Usuarios tickets y recarga Sheets: Actipulse comercial → Dar seguimiento a ticket. No se cambiaron etapas de registros existentes.';
}
function ticketRefreshStageReview_(ss, records) {
  const conflicts = ticketProjectionConflicts_(ss, records);
  const name = 'Revisión etapas', existing = ss.getSheetByName(name);
  if (conflicts.length || existing) {
    const review = existing || ss.insertSheet(name), rows = [['Folio', 'Etapa escrita en hoja', 'Etapa confirmada', 'Revisión', 'ID ticket']]
      .concat(conflicts.map(item => [item.folio, item.entered, item.confirmed, 'Validar desde Dar seguimiento; no se modificó este ticket.', item.id]));
    const height = Math.max(rows.length, review.getLastRow());
    review.getRange(1, 1, height, 5).setValues(Array.from({ length: height }, (_, i) => Array.from({ length: 5 }, (_, j) => {
      const value = (rows[i] || [])[j]; return typeof value === 'string' ? clean_(value) : value || '';
    })));
    review.setFrozenRows(1); review.getRange(1, 1, 1, 5).setBackground('#173e57').setFontColor('#ffffff').setFontWeight('bold');
    review.getRange(1, 1, height, 5).setWrap(true).setVerticalAlignment('middle');
    [240, 170, 170, 420, 350].forEach((width, i) => review.setColumnWidth(i + 1, width));
  }
}


/** Tracker: projections are views of one negotiation, never copied records. */
function trackerAdvisorListFormula_() {
  const end = DASHBOARD_MAX_DATA_ROW;
  const range = col => 'Negociaciones!' + col + '2:' + col + end;
  const inMonth = col => '(' + range(col) + '>=EOMONTH($B$3,-1)+1)*(' + range(col) + '<EOMONTH($B$3,0)+1)';
  const goals = 'IFNA(FILTER(\'Metas comerciales\'!F2:F1000,\'Metas comerciales\'!A2:A1000=TRUE,\'Metas comerciales\'!B2:B1000>=EOMONTH($B$3,-1)+1,\'Metas comerciales\'!B2:B1000<EOMONTH($B$3,0)+1,\'Metas comerciales\'!C2:C1000="Vendedor",\'Metas comerciales\'!F2:F1000<>""),"")';
  const activity = 'IFNA(FILTER(' + range('L') + ',' + range('A') + '<>"",' + range('L') + '<>"",' + range('K') + '=$D$3,' + trackerProductArrayCondition_(end) + ',(' + inMonth('X') + '+' + inMonth('AB') + '+' + inMonth('H') + ')>0),"")';
  return '={"Asesor";LET(names,VSTACK(' + goals + ',' + activity + '),IFNA(SORT(UNIQUE(FILTER(names,names<>"",IF($F$3="Todos",names<>"",names=$F$3)))),""))}';
}

function trackerChartSourceFormulas_() {
  return {
    N1: '=LET(head,{"Producto","Meta","Proyectado","Cobrado","Cumplimiento"},detail,FILTER({A65:A69,B65:B69,I65:I69,D65:D69,E65:E69},IF($H$3="Todos",A65:A69<>"",A65:A69=$H$3)),IF(AND($F$3="Todos",$H$3="Todos"),VSTACK(head,{"Total equipo",A6,E6+K6,E6,IF(ISNUMBER(G6),G6,"")},detail),VSTACK(head,detail)))',
    S1: '=VSTACK({"Asesor","Meta","Proyectado","Cobrado","Cumplimiento"},IFNA(FILTER({A37:A60,J37:J60,K37:K60,F37:F60,ARRAYFORMULA(IF(ISNUMBER(L37:L60),L37:L60,""))},A37:A60<>""),{"Sin actividad en este periodo",0,0,0,""}))'
  };
}

function trackerAdvisorIncomeGoalExpression_(advisor) {
  const end = DASHBOARD_MAX_DATA_ROW, p = "'Metas comerciales'!";
  const col = c => p + c + '2:' + c + end;
  const common = [col('A'), 'TRUE', col('B'), '">="&EOMONTH($B$3,-1)+1', col('B'), '"<"&EOMONTH($B$3,0)+1', col('C'), '"Vendedor"', col('D'), '"Ingresos"', col('F'), advisor, col('I'), '$D$3'].join(',');
  const sum = criteria => 'SUMIFS(' + col('H') + ',' + common + ',' + criteria + ')';
  const total = sum(col('E') + ',"Todos"');
  const products = sum(col('E') + ',"<>Todos",' + col('E') + ',"<>"');
  const selected = sum(col('E') + ',$H$3');
  // A global target and its product breakdown are alternatives, never additive.
  // Do not allocate a global target to a product that has no assigned target.
  return 'IF($H$3="Todos",IF(' + total + '>0,' + total + ',' + products + '),' + selected + ')';
}

function trackerAdvisorFinanceFormulas_() {
  return {
    A6: '=IF($F$3="Todos",' + opportunityGoalFormula_().slice(1) + ',IFNA(VLOOKUP($F$3,$A$37:$J$60,10,FALSE),0))',
    J36: '={"Meta de ingresos";MAP(A37:A60,LAMBDA(advisor,IF(advisor="","",' + trackerAdvisorIncomeGoalExpression_('advisor') + ')))}',
    K36: '={"Proyectado";ARRAYFORMULA(IF(A37:A60="","",F37:F60+G37:G60))}',
    L36: '={"Cumplimiento real";MAP(A37:A60,J37:J60,F37:F60,LAMBDA(advisor,goal,actual,IF(advisor="","",IF(goal>0,actual/goal,"Sin meta"))))}'
  };
}

function applyTrackerAdvisorFinance_(panel) {
  panel.getRange('A35:L35').breakApart().merge().setValue('Resultados y cumplimiento por asesor').setBackground('#173e57').setFontColor('#ffffff').setFontWeight('bold');
  const formulas = trackerAdvisorFinanceFormulas_();
  Object.keys(formulas).forEach(address => panel.getRange(address).setFormula(formulas[address]));
  const unitStatus = panel.getRange('I36');
  unitStatus.setFormula(unitStatus.getFormula().replace('{"Estado";', '{"Estado de unidades";'));
  panel.getRange('A36:L36').setFontSize(10).setFontWeight('bold').setBackground('#edf7f9').setWrap(true).setVerticalAlignment('middle');
  panel.setRowHeight(36, 42);
  panel.getRange('A37:A60').setWrap(true);panel.getRange('A37:L60').setVerticalAlignment('middle');
  panel.autoResizeRows(37, 24);
  panel.getRange('J37:K60').setNumberFormat('$#,##0.00;-$#,##0.00;"Sin meta"');
  // A projected amount of zero is a real zero, not an absent target.
  panel.getRange('K37:K60').setNumberFormat('$#,##0.00');
  panel.getRange('I37:I60').setHorizontalAlignment('center');
  panel.getRange('L37:L60').setNumberFormat('0.0%').setHorizontalAlignment('center');
  panel.getRange('J36').setNote('Meta de ingresos del asesor por mes, moneda y producto. Con Todos se toma la meta global; si no existe, se suman sus metas por producto, sin duplicarlas. Un producto sin meta propia no hereda la meta global.');
  panel.getRange('K36').setNote('Ingreso recibido en el mes + saldo pendiente programado para el mes. Se conserva el ID del negocio y no se duplican cobros de meses anteriores.');
  panel.getRange('L36').setNote('Ingreso recibido / meta de ingresos. Sin meta indica que no existe una meta positiva en los filtros elegidos.');
}

function trackerProjectionFormulas_() {
  const end = DASHBOARD_MAX_DATA_ROW, formulas = {
    G6: '=IF(A6>0,E6/A6,"Sin meta")',
    A10: '="Proyección de cobro: "&TEXT(E6+K6,"$#,##0.00")&" "&D3&" · "&IF(A6>0,"Proyectado / meta: "&TEXT((E6+K6)/A6,"0.0%")&" · Cumplimiento: "&TEXT(E6/A6,"0.0%"),"Sin meta de ingresos para este periodo")'
  };
  [65, 66, 67, 68, 69].forEach(row => {
    const product = 'IF($A' + row + '="Academy",(Negociaciones!$T$2:$T$' + end + '="Otros")*(Negociaciones!$W$2:$W$' + end + '="Academy"),IF($A' + row + '="Otros",(Negociaciones!$T$2:$T$' + end + '="Otros")*(Negociaciones!$W$2:$W$' + end + '<>"Academy"),Negociaciones!$T$2:$T$' + end + '=$A' + row + '))';
    // The table keeps every product; H3 filters the chart and KPI totals, not another product's row.
    const conditions = trackerExpectedConditions_(['Negociaciones!$D$2:$D$' + end + '<>"Perdida"', product])
      .filter(condition => condition !== trackerProductArrayCondition_(end));
    const pending = filteredSumFormula_('Negociaciones!$AE$2:$AE$' + end, conditions);
    // Actual receipts + remaining scheduled balance. Never add receipts to the full deal amount.
    formulas['I' + row] = '=D' + row + '+' + pending.slice(1);
    formulas['J' + row] = '=IF(B' + row + '>0,I' + row + '/B' + row + ',"")';
  });
  return formulas;
}

function applyTrackerProjection_(panel) {
  panel.getRange('G5').setValue('Cumplimiento de ingresos');
  panel.getRange('G6').setNote('Ingreso recibido en el mes dividido entre la meta de ingresos. Sin meta no se calcula un porcentaje.');
  panel.getRange('A10:L10').merge().setFontSize(10).setFontColor('#173e57').setBackground('#f4f7f8').setVerticalAlignment('middle');
  panel.setRowHeight(10, 30);
  panel.getRange('I64:J64').setValues([['Proyección de cobro', 'Proyectado / meta']]).setFontWeight('bold').setBackground('#edf7f9').setWrap(true);
  panel.setRowHeight(64, 36);
  panel.getRange('I64').setNote('Ingreso real del mes más saldo pendiente con pago programado en el mes. Excluye pérdidas y respeta moneda, asesor y producto. Un pago de un mes anterior no se vuelve a sumar.');
  panel.getRange('E64').setValue('Cumplimiento real').setWrap(true).setNote('Ingreso recibido / meta de ingresos. Vacío cuando no existe una meta mayor que cero.');
  const formulas = trackerProjectionFormulas_();
  Object.keys(formulas).forEach(address => panel.getRange(address).setFormula(formulas[address]));
  panel.getRange('I65:I69').setNumberFormat('$#,##0.00');
  panel.getRange('J65:J69').setNumberFormat('0.0%');
}

function buildTrackerCharts_(panel) {
  if (panel.getMaxColumns() < 26) panel.insertColumnsAfter(panel.getMaxColumns(), 26 - panel.getMaxColumns());
  const formulas = trackerChartSourceFormulas_();
  Object.keys(formulas).forEach(address => panel.getRange(address).setFormula(formulas[address]));
  panel.getRange('O2:Q7').setNumberFormat('$#,##0.00');
  panel.getRange('R2:R7').setNumberFormat('0.0%');
  panel.getRange('T2:V25').setNumberFormat('$#,##0.00');
  panel.getRange('W2:W25').setNumberFormat('0.0%');
  panel.setRowHeights(11, 14, 25);
  const specs = [
    { type: Charts.ChartType.COMBO, range: 'N1:R7', column: 1, title: 'Meta vs. proyectado y cumplimiento', axis: 'Monto', subtitle: 'Total del equipo y desglose por producto' },
    { type: Charts.ChartType.COMBO, range: 'S1:W25', column: 7, title: 'Meta, proyectado y cumplimiento por asesor', axis: 'Monto', subtitle: 'Por asesor · Cumplimiento = cobrado / meta' }
  ];
  specs.forEach(spec => {
    const builder = panel.newChart().setChartType(spec.type).addRange(panel.getRange(spec.range)).setNumHeaders(1)
      .setHiddenDimensionStrategy(Charts.ChartHiddenDimensionStrategy.SHOW_BOTH).setPosition(11, spec.column, 0, 0)
      .setOption('title', spec.title).setOption('titleTextStyle', { fontSize: 14, color: '#173e57' })
      .setOption('legend', { position: 'bottom', textStyle: { fontSize: 10 } })
      .setOption('colors', ['#18a9d5', '#e99b36', '#6f5186', '#27806a'])
      .setOption(spec.type === Charts.ChartType.BAR ? 'hAxis' : 'vAxis', Object.assign({ title: spec.axis, minValue: 0 }, spec.type === Charts.ChartType.BAR ? {} : { format: '$#,##0' }))
      .setOption('backgroundColor', '#ffffff').setOption('height', 350).setOption('width', 750);
    if (spec.type === Charts.ChartType.COMBO) {
      builder.setOption('subtitle', spec.subtitle).setOption('seriesType', 'bars').setOption('series', { 3: { type: 'line', targetAxisIndex: 1, lineWidth: 2, pointSize: 5 } })
        .setOption('vAxes', { 0: { title: spec.axis, minValue: 0, viewWindow: { min: 0 }, format: '$#,##0' }, 1: { title: 'Cumplimiento', minValue: 0, maxValue: 1, format: '0%' } });
    }
    panel.insertChart(builder.build());
  });
  panel.hideColumns(14, 13);
}

function trackerPendingConditions_(extra) {
  const end = DASHBOARD_MAX_DATA_ROW;
  return [
    'Negociaciones!$A$2:$A$' + end + '<>""',
    'Negociaciones!$K$2:$K$' + end + '=$D$3',
    'IF($F$3="Todos",Negociaciones!$A$2:$A$' + end + '<>"",Negociaciones!$L$2:$L$' + end + '=$F$3)',
    trackerProductArrayCondition_(end),
    'Negociaciones!$D$2:$D$' + end + '<>"Perdida"',
    'Negociaciones!$AE$2:$AE$' + end + '>0'
  ].concat(extra || []);
}

function trackerPreviousConditions_() {
  const date = 'Negociaciones!$X$2:$X$' + DASHBOARD_MAX_DATA_ROW;
  return trackerPendingConditions_([
    'ISNUMBER(' + date + ')', date + '>=DATE(2000,1,1)', date + '<EOMONTH($B$3,-1)+1'
  ]);
}

function trackerInvalidDatesCondition_() {
  const date = 'Negociaciones!$X$2:$X$' + DASHBOARD_MAX_DATA_ROW;
  return 'IFERROR((ISNUMBER(' + date + ')=FALSE)+(' + date + '<DATE(2000,1,1))+(' + date + '>DATE(2100,12,31))>0,TRUE)';
}

function trackerDetailWithCarryoverFormula_(original) {
  if (original.indexOf("AE > 0 and D <> 'Perdida' and (X < date") >= 0) return original;
  // Extend the existing OR in one query: rows matching multiple periods still appear once.
  const marker = ')) and K = ';
  if (original.indexOf(marker) < 0) throw new Error('No se reconoció la fórmula de detalle del Tracker.');
  const previous = ") or (AE > 0 and D <> 'Perdida' and (X < date '\"&TEXT(EOMONTH($B$3,-1)+1,\"yyyy-mm-dd\")&\"' or X is null))) and A is not null and K = ";
  return original.replace(marker, previous);
}

function applyTrackerPaymentImprovements_(panel) {
  const end = DASHBOARD_MAX_DATA_ROW;
  const date = 'Negociaciones!$X$2:$X$' + end;
  const overdue = trackerPendingConditions_([
    'ISNUMBER(' + date + ')', date + '>=DATE(2000,1,1)', date + '<TODAY()', date + '<EOMONTH($B$3,0)+1'
  ]);
  panel.getRange('E9').setFormula(filteredCountFormula_('Negociaciones!$A$2:$A$' + end, overdue));
  panel.getRange('E8').setNote('Pendientes vencidos hasta el mes seleccionado, incluidos meses anteriores. Respeta moneda, asesor y producto.');
  panel.getRange('C5').setValue('Monto negociado del mes');
  panel.getRange('K5').setValue('Saldo del mes');
  panel.getRange('A8').setValue('Negocios del mes');
  dashboardSection_(panel, 'I25:L25', 'Pendientes de meses anteriores');
  panel.getRange('I26:J26').merge().setValue('Negocios con saldo');
  panel.getRange('K26:L26').merge().setValue('Saldo anterior');
  panel.getRange('I27:J28').merge().setFormula(filteredCountFormula_('Negociaciones!$A$2:$A$' + end, trackerPreviousConditions_())).setNumberFormat('0').setFontSize(18).setFontWeight('bold');
  panel.getRange('K27:L28').merge().setFormula(filteredSumFormula_('Negociaciones!$AE$2:$AE$' + end, trackerPreviousConditions_())).setNumberFormat('$#,##0.00').setFontSize(16).setFontWeight('bold');
  panel.getRange('I29:L30').merge().setValue('El saldo anterior se muestra por separado; no se suma al monto negociado del mes.').setWrap(true).setFontSize(10);
  panel.getRange('I31:L32').merge().setFormula('="Fechas de pago por revisar: "&' + filteredCountFormula_('Negociaciones!$A$2:$A$' + end, trackerPendingConditions_([trackerInvalidDatesCondition_()])).slice(1)).setWrap(true).setFontSize(10)
    .setNote('Los pagos sin fecha válida no forman parte del pronóstico. Reprograma el pago con una fecha confirmada entre 2000 y 2100.');
  panel.getRange('I33:L34').merge().setValue('Reprogramar: menú Actipulse comercial → Reprogramar pago de un negocio.').setWrap(true).setFontSize(10);
  panel.getRange('A73').setValue('Detalle del mes y pendientes anteriores');
  panel.getRange('A73').setNote('Una fila por negociación: pagos previstos en el mes, ingresos reales del mes y pendientes anteriores. Reprogramar mueve la fecha, no crea otro negocio.');
  const detail = panel.getRange('A74');
  detail.setFormula(trackerDetailWithCarryoverFormula_(detail.getFormula()));
  panel.getRange('A1').setNote(dashboardVersionNote_('tracker'));
}

// A native Sheets action must execute as the signed-in editor, never as an anonymous web-app owner.
function trackerEditorContext_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const actor = String(Session.getActiveUser().getEmail() || '').trim().toLowerCase();
  const effective = String(Session.getEffectiveUser().getEmail() || '').trim().toLowerCase();
  if (!ss || ss.getId() !== SPREADSHEET_ID || !actor || actor !== effective) {
    throw new Error('Abre esta opción desde el menú Actipulse comercial del documento de Sheets, con una cuenta que pueda editarlo.');
  }
  return { ss: ss, actor: actor };
}

function openTrackerPaymentReschedule() {
  const context = trackerEditorContext_();
  let selected = '';
  const active = context.ss.getActiveRange();
  if (active && active.getRow() > 1) {
    const sheet = active.getSheet();
    if (sheet.getName() === OPPORTUNITIES_SHEET) selected = String(sheet.getRange(active.getRow(), 1).getValue() || '');
    if (sheet.getName() === TRACKER_SHEET && active.getRow() >= 75) selected = String(sheet.getRange(active.getRow(), 1).getValue() || '');
  }
  const html = trackerPaymentDialogHtml_().replace('/* INITIAL_TRACKER_SELECTION */ ""', JSON.stringify(selected).replace(/</g, '\\u003c'));
  SpreadsheetApp.getUi().showModalDialog(HtmlService.createHtmlOutput(html).setWidth(560).setHeight(650), 'Reprogramar pago');
}

function trackerPaymentDialogHtml_() {
  return "<!doctype html>\n<html lang=\"es-MX\">\n<head>\n  <meta charset=\"utf-8\">\n  <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n  <style>\n    :root { color-scheme: light; --ink:#172036; --muted:#657794; --border:#dfe6f1; --primary:#6055df; --danger:#a33a46; }\n    * { box-sizing:border-box; } body { margin:0; padding:20px; color:var(--ink); background:white; font:14px/1.5 system-ui,sans-serif; scrollbar-color:#a4adc0 #f7f9fc; }\n    p { margin:0 0 16px; } label { display:block; margin:16px 0 6px; font-weight:600; }\n    input,select,textarea,button { font:inherit; } input,select,textarea { width:100%; min-height:44px; padding:10px 12px; border:1px solid var(--border); border-radius:8px; color:var(--ink); background:#f9fbff; }\n    textarea { resize:none; min-height:90px; } button { min-height:44px; padding:10px 16px; border:1px solid var(--border); border-radius:8px; background:white; color:var(--ink); cursor:pointer; font-weight:600; }\n    button:hover { background:#f1f2f8; } .primary { background:var(--primary); color:white; border-color:var(--primary); } .primary:hover { background:#493ccd; }\n    :focus-visible { outline:3px solid #a6a0ee; outline-offset:2px; } button:disabled { opacity:.55; cursor:wait; } [hidden] { display:none!important; }\n    .search,.actions { display:flex; gap:10px; } .search input { min-width:0; } .actions { margin-top:20px; justify-content:flex-end; flex-wrap:wrap; }\n    .hint { color:var(--muted); font-size:12px; margin-top:5px; } #summary { margin:14px 0; padding:12px; background:#f7f9fc; border-radius:8px; }\n    #status { min-height:42px; margin:12px 0 0; } #status.error { color:var(--danger); } [aria-invalid=\"true\"] { border-color:var(--danger); }\n    #success { padding:16px 0; } #success h2 { margin-top:0; font-size:20px; }\n    @media(max-width:420px) { body { padding:14px; } input,select,textarea { font-size:16px; } .search { flex-wrap:wrap; } .search button { width:100%; } }\n  </style>\n</head>\n<body>\n  <form id=\"form\" novalidate>\n    <p>Cambia la fecha de pago del mismo negocio. El folio, el monto y los ingresos registrados se conservan.</p>\n    <label for=\"search\">Buscar negocio</label>\n    <div class=\"search\"><input id=\"search\" type=\"search\" placeholder=\"Nombre, folio o asesor\"><button id=\"load\" type=\"button\">Buscar</button></div>\n    <p class=\"hint\" id=\"count\" role=\"status\"></p>\n    <label for=\"record\">Negocio con pago pendiente</label>\n    <select id=\"record\" required aria-describedby=\"summary status\"><option value=\"\">Cargando negocios…</option></select>\n    <div id=\"summary\" aria-live=\"polite\">Selecciona el negocio que quieres reprogramar.</div>\n    <label for=\"date\">Nueva fecha estimada de pago</label>\n    <input id=\"date\" type=\"date\" min=\"2000-01-01\" max=\"2100-12-31\" required aria-describedby=\"preview status\">\n    <p id=\"preview\" class=\"hint\" aria-live=\"polite\">La nueva fecha define el mes y la semana del pronóstico.</p>\n    <label for=\"reason\">Motivo de la reprogramación</label>\n    <textarea id=\"reason\" maxlength=\"1000\" required placeholder=\"Ej. El cliente confirmó que realizará el pago el próximo mes.\" aria-describedby=\"status\"></textarea>\n    <p id=\"status\" role=\"status\" aria-live=\"polite\"></p>\n    <div class=\"actions\"><button id=\"close\" type=\"button\">Cancelar</button><button id=\"save\" class=\"primary\" type=\"submit\" disabled>Reprogramar pago</button></div>\n  </form>\n  <section id=\"success\" hidden aria-live=\"polite\"><h2>Pago reprogramado</h2><p id=\"successText\"></p><p>El Tracker se actualiza con la nueva fecha sobre el mismo negocio.</p><button id=\"done\" class=\"primary\" type=\"button\">Volver al Tracker</button></section>\n  <script>\n    const initialSelection = /* INITIAL_TRACKER_SELECTION */ \"\";\n    const el = id => document.getElementById(id);\n    const month = value => /^\\d{4}-\\d{2}-\\d{2}$/.test(value) ? new Intl.DateTimeFormat('es-MX',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(value+'T12:00:00Z')) : 'fecha por revisar';\n    const displayDate = value => /^\\d{4}-\\d{2}-\\d{2}$/.test(value) ? value.split('-').reverse().join('/') : 'Sin fecha válida';\n    let records = [], serial = 0, loading = false, pending = null, saving = false;\n    function status(text, error) { el('status').textContent=text; el('status').className=error?'error':''; }\n    function record() { return records.find(item=>item.id===el('record').value); }\n    function refreshSummary() {\n      const item=record();\n      el('summary').textContent=item ? item.folio+' · '+item.advisor+' · Pago actual: '+displayDate(item.paymentDate)+' · Saldo: '+new Intl.NumberFormat('es-MX',{style:'currency',currency:item.currency}).format(item.balance)+' '+item.currency : 'Selecciona el negocio que quieres reprogramar.';\n      el('preview').textContent=item && el('date').value ? 'El pronóstico pasa de '+month(item.paymentDate)+' a '+month(el('date').value)+'.' : 'La nueva fecha define el mes y la semana del pronóstico.';\n      el('save').disabled=loading||saving||!item;\n    }\n    function setLocked(value) { ['search','load','record','date','reason'].forEach(id=>el(id).disabled=value); }\n    function load() {\n      if(saving||pending) return;\n      const generation=++serial, selected=el('record').value||initialSelection;\n      loading=true; status('Cargando negocios…'); refreshSummary();\n      const timer=setTimeout(()=>{if(generation!==serial)return; ++serial; loading=false; status('La consulta tardó más de lo esperado. Pulsa Buscar para reintentar.',true); refreshSummary();},25000);\n      google.script.run.withSuccessHandler(data=>{\n        clearTimeout(timer); if(generation!==serial)return; loading=false; records=data.records||[];\n        el('record').replaceChildren(new Option('Selecciona un negocio',''),...records.map(item=>new Option(item.name+' · '+item.folio,item.id)));\n        const chosen=records.find(item=>item.id===selected||item.folio===selected); if(chosen)el('record').value=chosen.id;\n        el('count').textContent=records.length+' de '+data.total+' negocios con saldo.'+(data.total>records.length?' Escribe el nombre o folio para encontrar otros.':'');\n        status(records.length?'':'No hay negocios pendientes con esta búsqueda.'); refreshSummary();\n      }).withFailureHandler(error=>{clearTimeout(timer);if(generation!==serial)return;loading=false;status(error.message||'No se pudo consultar la lista. Pulsa Buscar para reintentar.',true);refreshSummary();}).getTrackerPaymentOptions(el('search').value,selected);\n    }\n    el('load').addEventListener('click',load);\n    el('search').addEventListener('keydown',event=>{if(event.key==='Enter'&&!event.isComposing){event.preventDefault();load();}});\n    el('record').addEventListener('change',()=>{status('');refreshSummary();});\n    el('date').addEventListener('input',refreshSummary);\n    ['record','date','reason'].forEach(id=>el(id).addEventListener('input',()=>el(id).removeAttribute('aria-invalid')));\n    ['close','done'].forEach(id=>el(id).addEventListener('click',()=>google.script.host.close()));\n    el('form').addEventListener('submit',event=>{\n      event.preventDefault(); if(saving||loading)return;\n      if(!pending) {\n        const item=record();\n        const invalid=!item?'record':!el('date').value||!el('date').validity.valid?'date':!el('reason').value.trim()?'reason':null;\n        if(invalid){el(invalid).setAttribute('aria-invalid','true');status(invalid==='record'?'Selecciona un negocio.':invalid==='date'?'Revisa la nueva fecha de pago.':'Escribe el motivo de la reprogramación.',true);el(invalid).focus();return;}\n        if(el('date').value===item.paymentDate){status('Elige una fecha distinta de la actual.',true);el('date').focus();return;}\n        pending={id:item.id,previousDate:item.paymentDate,revision:item.revision,paymentDate:el('date').value,reason:el('reason').value.trim(),request:crypto.randomUUID()};\n      }\n      saving=true; setLocked(true); refreshSummary(); status('Guardando la nueva fecha…');\n      const generation=++serial;\n      const timer=setTimeout(()=>{if(generation!==serial)return;saving=false;el('save').disabled=false;el('save').textContent='Verificar y reintentar';status('La confirmación está tardando. Verificar y reintentar comprueba la misma operación sin duplicar el negocio.',true);},30000);\n      google.script.run.withSuccessHandler(result=>{\n        clearTimeout(timer);if(generation!==serial)return;\n        if(!result||!result.ok||result.request!==pending.request){saving=false;el('save').disabled=false;status('No llegó una confirmación válida. Verifica y reintenta la misma operación.',true);return;}\n        pending=null;saving=false;el('form').hidden=true;el('success').hidden=false;\n        el('successText').textContent=result.folio+': '+displayDate(result.previousDate)+' → '+displayDate(result.paymentDate)+'.';el('done').focus();\n      }).withFailureHandler(error=>{\n        clearTimeout(timer);if(generation!==serial)return;saving=false;pending=null;setLocked(false);el('save').textContent='Reprogramar pago';status(error.message||'No se pudo confirmar. Actualiza la lista antes de reintentar.',true);refreshSummary();\n      }).reprogramarPagoTracker(pending);\n    });\n    load();\n  </script>\n</body>\n</html>\n";
}

function trackerPaymentRevision_(value) {
  return value instanceof Date ? value.toISOString() : String(value || '');
}

function getTrackerPaymentOptions(search, selected) {
  const context = trackerEditorContext_();
  const sheet = context.ss.getSheetByName(OPPORTUNITIES_SHEET);
  if (!sheet || sheet.getLastRow() < 2) return { records: [], total: 0 };
  const query = normalizeRuleValue_(String(search || '').slice(0, 200));
  const records = collectionFinancialRows_(sheet.getRange(2, 1, sheet.getLastRow() - 1, Math.min(OPPORTUNITY_HEADERS.length,sheet.getMaxColumns())).getValues())
    .filter(row => row[0] && row[3] !== 'Perdida' && number_(row[9]) > number_(row[26]))
    .filter(row => !query || normalizeRuleValue_([row[2], row[4], row[11]].join(' ')).indexOf(query) >= 0)
    .map(row => ({ id: String(row[0]) + (row[35] ? '::' + row[35] : ''), folio: String(row[2]), name: String(row[4]) + (row[36] ? ' · ' + row[36] : ''), advisor: String(row[11]),
      paymentDate: workDateText_(row[23]), revision: trackerPaymentRevision_(row[18]), currency: String(row[10]),
      balance: Math.max(0, number_(row[9]) - number_(row[26])) }));
  records.sort((a, b) => {
    const aSelected = a.id === selected || a.folio === selected;
    const bSelected = b.id === selected || b.folio === selected;
    return aSelected !== bSelected ? (aSelected ? -1 : 1) : a.paymentDate.localeCompare(b.paymentDate) || a.folio.localeCompare(b.folio);
  });
  return { records: records.slice(0, 80), total: records.length };
}

function reprogramarPagoTracker(input) {
  if (input && String(input.id).includes('::')) { const parts = String(input.id).split('::'); input = Object.assign({}, input, {id:parts[0],paymentKey:parts[1]}); }
  return rescheduleTrackerPayment_(trackerEditorContext_(), input, false);
}

function rescheduleTrackerPayment_(context, input, alreadyLocked) {
  let p = input || {};
  if (p.paymentKey === 'total') {
    const source = context.ss.getSheetByName(OPPORTUNITIES_SHEET), row = source && findQuoteRow_(source, p.id);
    // Keep the proven legacy date-only edit path, including records whose
    // expected date needs repair. Confirmation owns schedule materialization.
    if (row && !source.getRange(row,36).getValue()) p = Object.assign({},p,{paymentKey:''});
  }
  if (p.paymentKey) {
    const nestedLock = alreadyLocked ? null : LockService.getScriptLock();
    if (nestedLock) nestedLock.waitLock(20000);
    try { return mutateCollectionPayment_(context, p, 'reschedule'); }
    finally { if (nestedLock) nestedLock.releaseLock(); }
  }
  if (!/^[a-zA-Z0-9_-]{8,100}$/.test(String(p.request || ''))) throw new Error('Vuelve a abrir Reprogramar pago.');
  const reason = String(p.reason || '').trim();
  if (!reason || reason.length > 1000) throw new Error('Escribe el motivo de la reprogramación (máximo 1000 caracteres).');
  const nextDate = workDate_(p.paymentDate, 'la nueva fecha de pago');
  if (p.paymentDate < '2000-01-01' || p.paymentDate > '2100-12-31') throw new Error('Revisa el año de la nueva fecha de pago.');
  const lock = alreadyLocked ? null : LockService.getScriptLock();
  if (lock) lock.waitLock(20000);
  try {
    const sheet = context.ss.getSheetByName(OPPORTUNITIES_SHEET);
    if (!sheet || sheet.getLastRow() < 2) throw new Error('No se encontró la negociación.');
    const matches = sheet.getRange(2, 1, sheet.getLastRow() - 1, Math.min(OPPORTUNITY_HEADERS.length,sheet.getMaxColumns())).getValues()
      .map((row, i) => ({ row: row, position: i + 2 })).filter(record => String(record.row[0]) === String(p.id || ''));
    if (matches.length !== 1) throw new Error(matches.length ? 'El negocio tiene un ID duplicado. Solicita su revisión antes de reprogramar.' : 'No se encontró la negociación. Actualiza la lista.');
    const old = matches[0].row, row = matches[0].position;
    const previousDate = workDateText_(old[23]);
    const receipt = 'REPROG:' + p.request + ':' + fingerprintPayload_({ id: p.id, previousDate: p.previousDate, revision: p.revision, paymentDate: p.paymentDate, reason: reason });
    const result = { ok: true, id: String(old[0]), folio: String(old[2]), paymentDate: p.paymentDate, previousDate: String(p.previousDate || ''), request: p.request };
    if (String(old[34]) === receipt && previousDate === p.paymentDate) return result;
    if (old[3] === 'Perdida' || number_(old[9]) <= number_(old[26])) throw new Error('Este negocio no tiene un pago pendiente que reprogramar.');
    if (trackerPaymentRevision_(old[18]) !== String(p.revision || '') || previousDate !== String(p.previousDate || '')) throw new Error('El negocio cambió mientras lo editabas. Actualiza la lista y revisa la fecha antes de guardar.');
    if (previousDate === p.paymentDate) throw new Error('Elige una fecha distinta de la actual.');
    if (readCollectionPlan_(old)) throw new Error('Este negocio tiene varios cobros. Usa Tracker de pagos en la herramienta para elegir apartado o liquidación.');
    const now = new Date();
    const dates = sheet.getRange(row, 24, 1, 3);
    const oldFormulas = dates.getFormulas()[0];
    try {
      const formulas = opportunityExpectedPaymentFormulas_(row);
      dates.setValues([[nextDate, formulas[0], formulas[1]]]);
      sheet.getRange(row, 19).setValue(now);
      SpreadsheetApp.flush();
      appendCommercialActivity_(context.ss, { date: now, type: 'Negociación', id: old[0], folio: old[2], customer: old[4],
        action: 'Pago reprogramado', previousStatus: old[3], currentStatus: old[3], owner: context.actor,
        detail: 'Pago anterior: ' + (previousDate || 'Sin fecha') + ' · Nuevo pago: ' + p.paymentDate + ' · Motivo: ' + reason + ' · Referencia: ' + p.request,
        nextFollowUp: '' });
      sheet.getRange(row, 35).setValue(receipt);
      if (context.ss.getSheetByName('Cobros tracker')) refreshCollectionProjection_(context.ss);
      SpreadsheetApp.flush();
    } catch (error) {
      dates.setValues([[oldFormulas[0] || old[23], oldFormulas[1] || old[24], oldFormulas[2] || old[25]]]);
      sheet.getRange(row, 19).setValue(old[18]);
      sheet.getRange(row, 35).setValue(old[34]);
      SpreadsheetApp.flush();
      throw new Error('No se completó la reprogramación. Actualiza la lista para comprobar la fecha antes de reintentar.');
    }
    return result;
  } finally { if (lock) lock.releaseLock(); }
}

function readTrackerPayments_(ss, params) {
  const p = params || {}, today = workToday_(), month = String(p.month || today.slice(0, 7));
  if (!/^(20\d{2}|2100)-(0[1-9]|1[0-2])$/.test(month)) throw new Error('Selecciona un mes válido.');
  const start = month + '-01';
  const end = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 1)).toISOString().slice(0, 10);
  const currency = p.currency === 'USD' ? 'USD' : 'MXN';
  const group = ['businesses', 'month', 'previous', 'review', 'all', 'received'].indexOf(p.group) >= 0 ? p.group : 'month';
  const query = normalizeRuleValue_(String(p.query || '').slice(0, 200));
  const sheet = ss.getSheetByName(OPPORTUNITIES_SHEET);
  const last = sheet ? Math.max(0, sheet.getLastRow() - 1) : 0;
  const rows = last ? sheet.getRange(2, 1, Math.min(last, DASHBOARD_MAX_DATA_ROW - 1), Math.min(OPPORTUNITY_HEADERS.length,sheet.getMaxColumns())).getValues() : [];
  const advisors = new Set(), pending = [], received = [], matching = [];
  const accept = c => c.currency === currency && (!p.id || c.id === String(p.id)) && (group==='businesses' || !p.payment_key || c.paymentKey === String(p.payment_key)) && (!p.advisor || c.advisor === String(p.advisor)) && (!p.product || c.product === String(p.product)) && (!query || normalizeRuleValue_([c.folio,c.name,c.advisor].join(' ')).indexOf(query) >= 0);
  collectionFinancialRows_(rows).forEach(row => {
    const date = workDateText_(row[23]), actualDate = workDateText_(row[27]);
    const valid = row[23] instanceof Date && !Number.isNaN(row[23].getTime()) && date >= '2000-01-01' && date <= '2100-12-31';
    const card = {id:String(row[0]),paymentKey:row[35]||'total',paymentLabel:row[39]||row[36]||(number_(row[26])>0?'Saldo pendiente':'Pago único'),receivedDate:actualDate,folio:String(row[2]),name:String(row[4]),advisor:String(row[11]),product:String(row[19])==='Otros'&&row[22]==='Academy'?'Academy':String(row[19]),status:String(row[3]),paymentDate:date,revision:trackerPaymentRevision_(row[18]),currency:String(row[10]),amount:number_(row[9]),income:number_(row[26]),balance:Math.max(0,Math.round((number_(row[9])-number_(row[26]))*100)/100),group:!valid?'review':date<start?'previous':date<end?'month':'future',overdue:valid&&date<today};
    card.paymentAmount=number_(row[37]??row[9]);card.paymentReceived=number_(row[38]??row[26]);
    advisors.add(card.advisor);
    if (!accept(card)) return;
    matching.push(card);
    if (row[3] !== 'Perdida' && card.balance > 0) pending.push(card);
    if (card.income > 0 && actualDate.slice(0,7) === month) received.push(Object.assign({},card,{group:'received',balance:0,paymentLabel:row[39]||row[36]||'Pago previo registrado'}));
  });
  const counts = {month:0,previous:0,review:0,all:pending.length,received:received.length}, balances = {month:0,previous:0,review:0,all:0,received:received.reduce((a,c)=>a+c.income,0)};
  pending.forEach(c=>{if(c.group in counts){counts[c.group]++;balances[c.group]+=c.balance;}balances.all+=c.balance;});
  Object.keys(balances).forEach(k=>balances[k]=Math.round(balances[k]*100)/100);
  let cards=(group==='received'?received:pending.filter(c=>group==='all'||c.group===group)).sort((a,b)=>(group==='received'?a.receivedDate:a.paymentDate).localeCompare(group==='received'?b.receivedDate:b.paymentDate)||a.id.localeCompare(b.id));
  if(group==='businesses'){
    cards=trackerBusinessCards_(rows,matching,p,start,end,today);
    counts.businesses=cards.length;
  }
  const limit=Math.min(50,Math.max(1,Math.floor(number_(p.limit))||12)),requestedOffset=Math.max(0,Math.floor(number_(p.offset))),offset=cards.length?Math.min(requestedOffset,Math.floor((cards.length-1)/limit)*limit):0;
  return {cards:cards.slice(offset,offset+limit),total:cards.length,counts:counts,balances:balances,offset:offset,hasMore:offset+limit<cards.length,month:month,currency:currency,group:group,advisors:Array.from(advisors).filter(Boolean).sort(),truncated:last>DASHBOARD_MAX_DATA_ROW-1,today:today};
}

// One source negotiation owns the summary; installment rows only describe its money.
// No second sheet read, commission calculation, monthly schedule or financial write.
function trackerBusinessCards_(rows, matching, params, start, end, today) {
  const byId=new Map();matching.forEach(c=>{if(!byId.has(c.id))byId.set(c.id,[]);byId.get(c.id).push(c);});
  const result=[];
  rows.forEach(row=>{
    const flow=byId.get(String(row[0]));if(!flow?.length||row[3]==='Perdida')return;
    const pending=flow.filter(c=>c.balance>0),receipts=flow.filter(c=>c.income>0);
    const inPeriod=flow.some(c=>(c.paymentDate>=start&&c.paymentDate<end)||(c.receivedDate>=start&&c.receivedDate<end)||(c.balance>0&&(!c.paymentDate||c.paymentDate<end)));
    if(!inPeriod&&!params.id&&!String(params.query||'').trim())return;
    const plan=readCollectionPlan_(row),income=plan?collectionIncomeSummary_(plan).income:number_(row[26]);
    const target=plan?.targetAmount??number_(row[9]),balance=Math.max(0,Math.round((target-income)*100)/100);
    pending.sort((a,b)=>a.paymentDate.localeCompare(b.paymentDate)||a.paymentKey.localeCompare(b.paymentKey));
    receipts.sort((a,b)=>b.receivedDate.localeCompare(a.receivedDate));
    const summary={dealAmount:number_(row[9]),targetAmount:target,received:income,balance:balance,financedBalance:plan?.financedBalance?.amount??null,
      collectionType:plan?.targetAmount!==undefined?'Enganche / depósito':'Pago total',completed:balance===0,reconciliationRequired:Boolean(plan&&collectionCents_(income)!==collectionCents_(row[26]||0))};
    result.push(Object.assign({},flow[0],{kind:'business',group:'businesses',paymentKey:'',paymentLabel:'',summary:summary,
      payments:pending,receipts:receipts.slice(0,10).map(c=>({amount:c.income,date:c.receivedDate,concept:c.paymentLabel})),receiptCount:receipts.length,
      paymentDate:pending[0]?.paymentDate||'',receivedDate:receipts[0]?.receivedDate||'',overdue:pending.some(c=>c.overdue),balance:balance,income:income}));
  });
  return result.sort((a,b)=>Number(a.summary.completed)-Number(b.summary.completed)||Number(b.overdue)-Number(a.overdue)||(a.paymentDate||'9999').localeCompare(b.paymentDate||'9999')||a.folio.localeCompare(b.folio));
}

function readTrackerPaymentStatus_(ss, params) {
  const sheet = ss.getSheetByName(OPPORTUNITIES_SHEET), p = params || {};
  const operation = String(p.operation || p.request || '');
  if (!p.id || !operation) throw new Error('Falta identificar la reprogramación.');
  const found = sheet ? findQuoteRow_(sheet, p.id) : 0;
  if (!found) return { id: p.id, confirmed: false };
  const row = sheet.getRange(found, 1, 1, Math.min(OPPORTUNITY_HEADERS.length,sheet.getMaxColumns())).getValues()[0];
  if (p.payment_key) {
    const plan = readCollectionPlan_(row), payment = plan && plan.payments.find(x=>x.key===p.payment_key);
    if (!plan && p.payment_key === 'total' && p.kind !== 'receipt') return {id:String(row[0]),paymentKey:'total',folio:String(row[2]),paymentDate:workDateText_(row[23]),confirmed:String(row[34]||'').indexOf('REPROG:'+operation+':')===0 && workDateText_(row[23])===String(p.payment_date||''),savedAt:trackerPaymentRevision_(row[18])};
    const kind = p.kind === 'receipt' ? 'receipt' : 'reschedule', receipt = payment && (kind==='receipt'?collectionPaymentReceipts_(payment).find(r=>r.request===operation):payment.reschedule);
    return {id:String(row[0]),paymentKey:p.payment_key,folio:String(row[2]),confirmed:Boolean(receipt && receipt.request === operation && (kind === 'receipt' ? receipt.date : payment.expectedDate) === String(p.payment_date || '') && (p.amount===undefined || kind!=='receipt' || collectionCents_(p.amount)===collectionCents_(receipt.amount))),amount:kind==='receipt'&&receipt?receipt.amount:undefined,savedAt:trackerPaymentRevision_(row[18])};
  }
  return { id: String(row[0]), folio: String(row[2]), paymentDate: workDateText_(row[23]),
    confirmed: String(row[34] || '').indexOf('REPROG:' + operation + ':') === 0 && workDateText_(row[23]) === String(p.payment_date || ''),
    savedAt: trackerPaymentRevision_(row[18]) };
}

// Financial cells use the collection projection; unit counts keep the unique negotiations source.
function applyCollectionTrackerFormulas_(panel) {
  const addresses = ['A36','C6','E6','K6','A9','C9','E9','G9','K9','A26','E26','E36','F36','G36','H36','I27','K27','I31','A74'];
  [65,66,67,68,69].forEach(r => ['C','D','I'].forEach(c => addresses.push(c+r)));
  addresses.forEach(a => {
    const range = panel.getRange(a);let formula = range.getFormula();
    if (!formula) return;
    formula = formula.replace(/Negociaciones!/g, "'Cobros tracker'!").replace(/Monto negociado/g,"Monto programado").replace(/Método de pago/g,"Pago / concepto");
    if (a === 'A9' || a === 'I27' || a === 'H36') formula = formula.replace(/ROWS\(FILTER\(/g, 'COUNTUNIQUE(FILTER(');
    range.setFormula(formula);
  });
  panel.getRange('D26').setFormula(collectionWeekStatusFormula_());
  panel.getRange('C5').setValue('Cobro programado del mes');
  panel.getRange('C64').setValue('Cobro programado');
  panel.getRange('I8').setValue('Cobro por negocio');
  panel.getRange('A8').setValue('Negocios con cobros del mes');
  panel.getRange('A73').setValue('Detalle por cobro y pendientes anteriores');
  panel.getRange('A73').setNote('Apartado y liquidación comparten folio. Cada cobro se proyecta en su fecha y se convierte en ingreso únicamente al confirmarlo. Unidades y negocios se cuentan una sola vez.');
}
function trackerLegacyPendingPlan_(row) {
  const total = collectionCents_(row[9]), paid = collectionCents_(row[26] || 0);
  if (paid > total) throw new Error('El ingreso registrado supera el monto del negocio. Revisa los importes antes de confirmar.');
  if (paid === total) throw new Error('Este negocio ya no tiene saldo pendiente. Actualiza el Tracker.');
  const expected = workDateText_(row[23]);
  try { collectionDate_(expected, 'la fecha prevista del saldo'); }
  catch (_) { throw new Error('Primero reprograma una fecha válida para el saldo de este negocio.'); }
  const payments = [];
  if (paid > 0) {
    const received = workDateText_(row[27]);
    try { collectionDate_(received, 'la fecha del ingreso ya registrado'); }
    catch (_) { throw new Error('Falta una fecha válida para el ingreso ya registrado. Corrígela antes de confirmar el saldo; se conservará ese importe.'); }
    if (received > workToday_()) throw new Error('El ingreso ya registrado tiene una fecha futura. Revisa esa fecha antes de confirmar el saldo.');
    payments.push({key:'previo',label:'Pago previo registrado',amount:paid/100,expectedDate:'',receivedDate:received});
  }
  payments.push({key:'total',label:paid>0?'Saldo pendiente':'Pago único',amount:(total-paid)/100,expectedDate:expected,receivedDate:''});
  return {version:1,payments:payments};
}
function mutateCollectionPayment_(context, p, kind) {
  const ss = context.ss, sheet = ss.getSheetByName(OPPORTUNITIES_SHEET);
  if (!sheet || !/^[a-zA-Z0-9_-]{8,100}$/.test(String(p.request || ''))) throw new Error('Falta la referencia del pago. Actualiza el Tracker.');
  const matches = sheet.getRange(2,1,Math.max(1,sheet.getLastRow()-1),1).getValues().filter(r=>String(r[0])===String(p.id));
  if (matches.length > 1) throw new Error('El negocio tiene un ID duplicado. Solicita su revisión.');
  const position = findQuoteRow_(sheet, p.id);
  if (!position) throw new Error('No se encontró el negocio.');
  const old = sheet.getRange(position, 1, 1, OPPORTUNITY_HEADERS.length).getValues()[0];
  // Legacy single-payment records gain a durable schedule only on an explicit,
  // validated mutation. Preserve prior money and its original received date.
  const plan = readCollectionPlan_(old) || (p.paymentKey === 'total' ? trackerLegacyPendingPlan_(old) : null);
  if (!plan) throw new Error('No se encontró el plan de este cobro. Actualiza el Tracker.');
  const payment = plan.payments.find(x => x.key === p.paymentKey);
  if (!payment) throw new Error('No se encontró el cobro. Actualiza el Tracker.');
  const receiptFields=kind==='receipt'?{amount:p.amount,concept:p.concept}:{};
  const fingerprint = fingerprintPayload_(Object.assign({kind:kind,id:p.id,paymentKey:p.paymentKey,revision:p.revision,previousDate:p.previousDate,paymentDate:p.paymentDate,reason:p.reason},receiptFields));
  const receiptKey = kind === 'receipt' ? 'receipt' : 'reschedule';
  const receipts=collectionPaymentReceipts_(payment);
  const existingReceipt = kind==='receipt'?receipts.find(r=>r.request===p.request):payment[receiptKey];
  const result = {ok:true,id:String(old[0]),paymentKey:payment.key,folio:String(old[2]),paymentDate:p.paymentDate,request:p.request,kind:kind};
  if (existingReceipt && existingReceipt.request === p.request) {
    if (existingReceipt.fingerprint !== fingerprint) throw new Error('La referencia ya corresponde a otra operación. Actualiza los datos.');
    return result;
  }
  collectionRequireLinkedIncome_(old,plan);
  if (old[3] === 'Perdida' || payment.receivedDate) throw new Error('Este cobro ya no está pendiente. Actualiza la lista.');
  if (trackerPaymentRevision_(old[18]) !== String(p.revision || '') || payment.expectedDate !== String(p.previousDate || '')) throw new Error('El negocio cambió mientras lo editabas. Actualiza los datos antes de guardar.');
  const when = collectionDate_(p.paymentDate, kind === 'receipt' ? 'la fecha real del cobro' : 'la nueva fecha prevista');
  const reason = String(p.reason || '').trim();
  if (!reason || reason.length > 1000) throw new Error(kind === 'receipt' ? 'Escribe una referencia o comentario del pago recibido.' : 'Escribe el motivo de la reprogramación.');
  if (kind === 'receipt') {
    if (when > workToday_()) throw new Error('La fecha de un pago recibido no puede estar en el futuro.');
    if (p.amount===undefined || p.amount===null || String(p.amount).trim()==='') throw new Error('Escribe el monto realmente recibido. Actualiza el HTML si no aparece ese campo.');
    const amount=collectionCents_(p.amount), paid=receipts.reduce((n,r)=>n+collectionCents_(r.amount),0);
    if (!amount || amount>collectionCents_(payment.amount)-paid) throw new Error('El monto recibido debe ser mayor a cero y no superar el saldo de este cobro.');
    const concept=String(p.concept||'Abono');
    if (['Abono','Apartado','Enganche','Complemento de enganche','Parcialidad','Liquidación','Pago único'].indexOf(concept)<0) throw new Error('Selecciona un concepto de abono válido.');
    if(plan.payments.some(x=>collectionPaymentReceipts_(x).some(r=>r.request===p.request)))throw new Error('La referencia ya corresponde a otro abono.');
    receipts.push({amount:amount/100,date:when,concept:concept,request:p.request,fingerprint:fingerprint,actor:context.actor,note:reason});
    payment.receipts=receipts;
    payment.receivedDate=paid+amount===collectionCents_(payment.amount)?receipts.map(r=>r.date).sort().pop():'';
  } else {
    if (when === payment.expectedDate) throw new Error('Elige una fecha distinta de la actual.');
    payment.expectedDate = when;
  }
  payment[receiptKey] = { request: p.request, fingerprint: fingerprint, actor: context.actor, note: reason };
  const columns = collectionPlanColumns_(plan), now = new Date();
  if (columns[0].length>45000) throw new Error('El historial de abonos requiere ampliación. No se modificó el cobro.');
  // Validate dates and exact cents after the mutation, before writing anything.
  const candidate = old.slice();candidate[35] = columns[0];readCollectionPlan_(candidate);
  const paymentSummary = collectionIncomeSummary_(plan), income = paymentSummary.income, actual = paymentSummary.date;
  const liquidation = plan.payments.find(x=>['liquidacion','complemento','enganche','total'].includes(x.key));
  const financialColumns = [19,24,25,26,27,28,29,30,31,36,37,38,39,40];
  const previousFormulas = sheet.getRange(position, 1, 1, OPPORTUNITY_HEADERS.length).getFormulas()[0];
  try {
    sheet.getRange(position,36,1,5).setValues([columns]);
    sheet.getRange(position,19).setValue(now);
    if (liquidation) sheet.getRange(position,24).setValue(parseDate_(liquidation.expectedDate));
    else if (payment.key === 'total') sheet.getRange(position,24).setValue(parseDate_(payment.expectedDate));
    sheet.getRange(position,27,1,2).setValues([[income,actual ? parseDate_(actual) : '']]);
    setOpportunityTrackerFormulas_(sheet,position,1);
    refreshCollectionProjection_(ss);
    appendCommercialActivity_(ss,{date:now,type:'Negociación',id:old[0],folio:old[2],customer:old[4],action:kind==='receipt'?'Cobro confirmado':'Pago reprogramado',previousStatus:old[3],currentStatus:old[3],owner:context.actor,detail:(kind==='receipt'?(p.concept||'Abono')+' de '+payment.label:payment.label)+' · '+(kind==='receipt'?Number(p.amount):payment.amount)+' '+old[10]+' · '+when+' · '+reason+' · Referencia: '+p.request,nextFollowUp:''});
    SpreadsheetApp.flush();return result;
  } catch(error) {
    financialColumns.forEach(c => sheet.getRange(position,c).setValue(previousFormulas[c-1] || (old[c-1] ?? '')));
    try {refreshCollectionProjection_(ss);SpreadsheetApp.flush();} catch(_) {}
    throw new Error('No se confirmó el cambio. Actualiza el Tracker antes de reintentar.');
  }
}
function confirmCollectionPayment_(context, p, alreadyLocked) {
  const lock = alreadyLocked ? null : LockService.getScriptLock();
  if (lock) lock.waitLock(20000);
  try { return mutateCollectionPayment_(context,p,'receipt'); }
  finally {if(lock)lock.releaseLock();}
}

function collectionWeekStatusFormula_() {
  return '={"Estado";MAP(A27:A34,B27:B34,C27:C34,LAMBDA(semana,previsto,pendiente,IF(semana="","",IF(pendiente<=0,"Cumplido",IF(pendiente<previsto,"Parcial","Pendiente"))))))}';
}


/** Private business management. Payments remain owned by Tracker. */
const OPPORTUNITY_OPERATIONS_SHEET = 'Operaciones negocios';
const OPPORTUNITY_OPERATION_HEADERS = ['Operación','Negocio','Tipo','Huella','Estado','Fecha','Respuesta (sistema)'];
function opportunityManagementError_(message,code){const e=new Error(message);e.trackerCode=code||'OPPORTUNITY_MANAGEMENT_ERROR';throw e;}
function opportunityManagementRows_(ss){
  const s=ss.getSheetByName(OPPORTUNITIES_SHEET),count=s?Math.max(0,s.getLastRow()-1):0;
  if(count>=DASHBOARD_MAX_DATA_ROW)throw new Error('Amplía el rango de negocios antes de consultar.');
  const rows=count?s.getRange(2,1,count,Math.min(s.getMaxColumns(),OPPORTUNITY_HEADERS.length)).getValues():[];
  const ids=new Set();rows.forEach(r=>{if(r[0]){if(ids.has(String(r[0])))throw new Error('Hay un ID de negocio duplicado. Solicita su revisión.');ids.add(String(r[0]));}});return rows;
}
function opportunityContactKey_(c){
  const x=c||{},url=String(x.url||'').trim();let id=String(x.contactId||'').trim();
  if(url){const parsed=extractClientifyContactId_(url);if(id&&id!==parsed)throw new Error('El contacto cambió después de importarlo.');id=parsed;}
  return {id:id,email:String(x.email||'').trim().toLowerCase(),phone:String(x.phone||'').replace(/\D/g,'')};
}
function opportunityContactMatches_(row,key){
  const old=opportunityContactKey_({contactId:row[21],url:row[20],email:row[5],phone:row[6]});
  if(key.id&&old.id)return key.id===old.id;
  return Boolean(key.email&&old.email===key.email||key.phone.length>=7&&old.phone===key.phone);
}
function opportunityRowRevision_(row){return fingerprintPayload_({cells:row.map(v=>v instanceof Date?v.toISOString():v)});}
function opportunityManagementSummary_(row){
  const plan=readCollectionPlan_(row),income=plan?collectionIncomeSummary_(plan).income:number_(row[26]);
  const target=plan?.targetAmount??number_(row[9]);
  return {amount:number_(row[9]),currency:String(row[10]),targetAmount:target,income:income,balance:Math.max(0,Math.round((target-income)*100)/100),financedBalance:plan?.financedBalance?.amount??null,collectionType:plan?.targetAmount!==undefined?'Enganche / depósito':'Pago total',reconciliationRequired:Boolean(plan&&collectionCents_(income)!==collectionCents_(row[26]||0))};
}
function opportunityManagementCard_(r){return {id:String(r[0]),folio:String(r[2]),name:String(r[4]),status:String(r[3]),advisor:String(r[11]),product:String(r[19]),summary:opportunityManagementSummary_(r),savedAt:trackerPaymentRevision_(r[18])};}
function opportunityManagementDetail_(r){return Object.assign(opportunityManagementCard_(r),{revision:opportunityRowRevision_(r),fields:{status:String(r[3]),closeDate:workDateText_(r[7]),advisor:String(r[11]),advisorEmail:String(r[12]),notes:String(r[17]),nextAction:String(r[31]||''),nextDate:workDateText_(r[32])},clientify:{url:String(r[20]||'')}});}
function opportunityOperation_(ss,request){
  const s=ss.getSheetByName(OPPORTUNITY_OPERATIONS_SHEET);if(!s)return null;
  const count=Math.max(0,s.getLastRow()-1);if(count>10000)throw new Error('Amplía el historial de operaciones antes de continuar.');
  const rows=count?s.getRange(2,1,count,7).getValues():[],hits=rows.map((r,i)=>({row:r,index:i+2,sheet:s})).filter(x=>String(x.row[0])===String(request));
  if(hits.length>1)throw new Error('La referencia de operación está duplicada. Solicita revisión.');return hits[0]||null;
}
function opportunityCreationFingerprint_(p){return fingerprintPayload_({kind:p.syncMode==='autosave'?'draft':'registered',record:{id:p.id,folio:p.folio,lead:p.lead,seller:p.seller,status:p.status,paymentMethod:p.paymentMethod,relatedQuoteFolio:p.relatedQuoteFolio,newSale:p.newSale,productCategory:p.productCategory,productDetail:p.productDetail||'',amount:p.amount,currency:p.currency,expectedCloseDate:p.expectedCloseDate,expectedPaymentDate:p.expectedPaymentDate,notes:p.notes||'',nextAction:p.nextAction||'',nextActionDate:p.nextActionDate||'',clientify:p.clientify,collectionPlan:p.collectionPlan}});}
function opportunityMetadataUnchanged_(r,p){
  const text=(a,b)=>String(a||'').trim()===String(b||'').trim();
  return [[r[3],p.status],[r[4],p.lead?.name],[r[5],p.lead?.email],[r[6],p.lead?.phone],[r[8],p.paymentMethod],[r[10],p.currency],[r[11],p.seller?.name],[r[12],p.seller?.email],[r[17],p.notes],[r[19],p.productCategory],[r[20],p.clientify?.url],[r[21],p.clientify?.contactId],[r[22],p.productDetail],[r[31],p.nextAction||'Contactar'],[r[33],p.relatedQuoteFolio]].every(x=>text(...x))&&workDateText_(r[7])===p.expectedCloseDate&&workDateText_(r[32])===String(p.nextActionDate||'');
}
function opportunityCaptureContactChanged_(row,p){
  const key=opportunityContactKey_(Object.assign({},p.clientify||{},{email:p.lead?.email,phone:p.lead?.phone}));
  const previous=opportunityContactKey_({contactId:row[21],url:row[20],email:row[5],phone:row[6]});
  const known=x=>Boolean(x.id||x.email||x.phone.length>=7);
  return known(key)&&known(previous)&&!opportunityContactMatches_(row,key);
}
function guardOpportunityRegistration_(ss,p,old,editable){
  if(old)p.folio=String(old[2]);
  if(p.flowVersion==='2026.11.25.2'&&p.syncMode!=='autosave'&&p.request){const receipt=opportunityOperation_(ss,p.request);if(receipt){if(receipt.row[1]!==p.id||receipt.row[2]!=='registration'||receipt.row[3]!==opportunityCreationFingerprint_(p))opportunityManagementError_('La referencia ya corresponde a otro envío.','OPPORTUNITY_OPERATION_CONFLICT');if(receipt.row[4]==='Confirmado')return JSON.parse(receipt.row[6]);}}
  if(old&&!editable&&opportunityCaptureContactChanged_(old,p))opportunityManagementError_('La captura conserva la referencia de otro contacto. Usa Registrar como negocio nuevo para conservar tus datos y generar una referencia independiente. El negocio anterior no se modificó.','OPPORTUNITY_CAPTURE_ID_CONFLICT');
  if(old&&!editable&&!opportunityMetadataUnchanged_(old,p))opportunityManagementError_('Este negocio ya está registrado. Abre su ficha con Editar negocio; el borrador no puede sustituirlo.','OPPORTUNITY_EDIT_REQUIRED');
  if((!old||editable)&&p.flowVersion==='2026.11.25.2'){
    const key=opportunityContactKey_(Object.assign({},p.clientify||{},{email:p.lead?.email,phone:p.lead?.phone}));
    const matches=opportunityManagementRows_(ss).filter(r=>r[0]&&String(r[0])!==String(p.id)&&r[3]!=='Perdida'&&opportunityContactMatches_(r,key));
    if(matches.length&&!(p.newSale?.confirmed===true&&String(p.newSale.reason||'').trim().length>=5))opportunityManagementError_('Revisa si esta captura corresponde a otra venta antes de registrarla. Tu captura se conserva.','OPPORTUNITY_EXISTING_CONTACT');
  }
  return null;
}
function recordOpportunityRegistration_(ss,p,response){
  if(p.flowVersion!=='2026.11.25.2'||p.syncMode==='autosave'||!p.request)return;
  if(opportunityOperation_(ss,p.request))return;
  getOrCreateSheet_(ss,OPPORTUNITY_OPERATIONS_SHEET,OPPORTUNITY_OPERATION_HEADERS).appendRow([p.request,p.id,'registration',opportunityCreationFingerprint_(p),'Confirmado',new Date(),JSON.stringify(response)]);
}
function opportunityManagementApi_(ss,p,access){
  if(!/^[A-Za-z0-9_-]{8,100}$/.test(String(p.request||'')))throw new Error('Falta la referencia de consulta.');
  if(p.op==='status'){
    const saved=opportunityOperation_(ss,p.operation);if(saved&&String(saved.row[1])!==String(p.id))throw new Error('La referencia no corresponde al negocio.');
    return {id:p.id,confirmed:saved?.row[4]==='Confirmado',needsReview:Boolean(saved&&saved.row[4]==='Revisar'),result:saved?.row[4]==='Confirmado'?JSON.parse(saved.row[6]):null};
  }
  const rows=opportunityManagementRows_(ss);
  if(p.op==='find'){
    const key=opportunityContactKey_(p.contact||{});if(!key.id&&!key.email&&key.phone.length<7)throw new Error('Completa el contacto para buscar coincidencias.');
    const matches=rows.filter(r=>r[0]&&r[3]!=='Perdida'&&String(r[0])!==String(p.excludeId||'')&&opportunityContactMatches_(r,key));
    return {matches:matches.slice(0,10).map(opportunityManagementCard_),total:matches.length};
  }
  const r=rows.find(r=>String(r[0])===String(p.id));if(!r)throw new Error('No se encontró el negocio. Actualiza la lista.');
  if(p.op==='detail')return {record:Object.assign(opportunityManagementDetail_(r),{clientifyNote:readClientifyNoteStatus_(ss,'opportunity',String(r[0]),String(r[34]))}),advisors:readAdvisors_(ss).map(a=>({name:a.name,email:a.email}))};
  if(p.op!=='edit')throw new Error('Operación de negocio no válida.');
  const allowed=['status','closeDate','advisor','advisorEmail','notes','nextAction','nextDate'],fields=p.fields||{};
  if(!fields||typeof fields!=='object'||Array.isArray(fields)||Object.keys(fields).some(k=>!allowed.includes(k))||allowed.some(k=>typeof fields[k]!=='string'))throw new Error('La edición contiene campos no permitidos.');
  const fingerprint=fingerprintPayload_({id:p.id,revision:p.revision,fields:fields}),prior=opportunityOperation_(ss,p.request);
  if(prior){if(prior.row[1]!==p.id||prior.row[2]!=='edit'||prior.row[3]!==fingerprint)opportunityManagementError_('La referencia ya corresponde a otra edición.','OPPORTUNITY_OPERATION_CONFLICT');if(prior.row[4]==='Confirmado')return JSON.parse(prior.row[6]);if(prior.row[4]==='Revisar')opportunityManagementError_('Esta edición requiere verificar su referencia antes de repetirla.','OPPORTUNITY_REVIEW_REQUIRED');}
  if(opportunityRowRevision_(r)!==String(p.revision))opportunityManagementError_('El negocio cambió. Recarga la ficha y revisa los cambios antes de guardar.','OPPORTUNITY_EDIT_CONFLICT');
  if(!['Abierta','En seguimiento','Cotización enviada','Ganada','Perdida','Pausada'].includes(fields.status))throw new Error('Selecciona una etapa válida.');
  collectionDate_(fields.closeDate,'la fecha estimada de cierre');
  if(fields.nextDate)collectionDate_(fields.nextDate,'la próxima acción');
  if((fields.nextDate&&!fields.nextAction.trim())||(!fields.nextDate&&fields.nextAction.trim()&&!['Ganada','Perdida'].includes(fields.status)))throw new Error('Completa la próxima acción y su fecha, o deja ambas vacías.');
  if(fields.notes.length>10000||fields.nextAction.length>200)throw new Error('Reduce las notas o el texto de la próxima acción.');
  const advisors=readAdvisors_(ss),advisor=advisors.find(a=>a.name===fields.advisor&&a.email===fields.advisorEmail);
  if(!advisor&&!(fields.advisor===String(r[11])&&fields.advisorEmail===String(r[12])))throw new Error('Selecciona un asesor activo del directorio.');
  const sheet=ss.getSheetByName(OPPORTUNITIES_SHEET),position=rows.indexOf(r)+2,now=new Date(),ops=getOrCreateSheet_(ss,OPPORTUNITY_OPERATIONS_SHEET,OPPORTUNITY_OPERATION_HEADERS);
  const opRow=prior?prior.index:ops.getLastRow()+1;
  const changes={3:fields.status,7:parseDate_(fields.closeDate),11:clean_(fields.advisor),12:clean_(fields.advisorEmail),13:isoWeekLabel_(parseDate_(fields.closeDate)),14:monthLabel_(parseDate_(fields.closeDate)),17:clean_(fields.notes),18:now,31:clean_(fields.nextAction),32:fields.nextDate?parseDate_(fields.nextDate):'',34:p.request,40:'Registrado'};
  const original=Object.keys(changes).map(k=>[Number(k),r[k]]);
  const audit={actor:access.email||'Equipo comercial (acceso de integración)',before:opportunityManagementDetail_(r).fields,after:fields};
  ops.getRange(opRow,1,1,7).setValues([[p.request,p.id,'edit',fingerprint,'Revisar',now,JSON.stringify({audit:audit,original:original,revision:p.revision})]]);
  try{
    Object.keys(changes).forEach(k=>{sheet.getRange(position,Number(k)+1).setValue(changes[k]);r[k]=changes[k];});
    SpreadsheetApp.flush();
    const response={id:String(r[0]),folio:String(r[2]),savedAt:now.toISOString(),record:opportunityManagementDetail_(r),request:p.request,clientifyNote:{status:'pending'},projectionPending:false,audit:audit};
    ops.getRange(opRow,5,1,3).setValues([['Confirmado',now,JSON.stringify(response)]]);
    SpreadsheetApp.flush();
  }catch(error){
    try{original.forEach(([k,v])=>sheet.getRange(position,k+1).setValue(v));ops.getRange(opRow,5).setValue('Reintentar');SpreadsheetApp.flush();}
    catch(_){opportunityManagementError_('No se confirmó la edición. Conserva la referencia y solicita revisión.','OPPORTUNITY_REVIEW_REQUIRED');}
    throw new Error('No se completó la edición. La captura se conserva; recarga para comprobar el registro.');
  }
  const stored=JSON.parse(ops.getRange(opRow,7).getValue());
  try{appendCommercialActivity_(ss,{date:now,type:'Negociación',id:r[0],folio:r[2],customer:r[4],action:'Edición comercial',previousStatus:audit.before.status,currentStatus:r[3],owner:audit.actor,detail:'Edición de seguimiento · Referencia: '+p.request,nextFollowUp:fields.nextDate});}catch(_){stored.activityPending=true;}
  try{refreshCollectionProjection_(ss);if(typeof refreshCommercialAfterSave_==='function')refreshCommercialAfterSave_(ss);}catch(_){stored.projectionPending=true;}
  const payload={recordType:'opportunity',id:r[0],folio:r[2],request:p.request,lead:{name:r[4],email:r[5],phone:r[6]},seller:{name:r[11],email:r[12]},status:r[3],productCategory:r[19],paymentMethod:r[8],amount:r[9],currency:r[10],clientify:{url:r[20],contactId:String(r[21]||'')},expectedCloseDate:workDateText_(r[7]),expectedPaymentDate:workDateText_(r[23]),nextAction:r[31],nextActionDate:workDateText_(r[32]),notes:r[17]};
  stored.clientifyNote=syncClientifyNote_(ss,payload,'opportunity',{plan:readCollectionPlan_(r)});ops.getRange(opRow,7).setValue(JSON.stringify(stored));
  return stored;
}


/** Monthly workload by advisor. This is a projection, never another business registry. */
const ADVISOR_ACTIVITY_SHEET = 'Actividad por asesor';
const ADVISOR_ACTIVITY_VERSION = '2026.11.09.2';

function advisorActivityCountFormula_(sheet, advisorColumn, dateColumn, label, extra) {
  const end = DASHBOARD_MAX_DATA_ROW, prefix = "'" + sheet + "'!";
  const ids = prefix + 'A2:A' + end, advisor = prefix + advisorColumn + '2:' + advisorColumn + end;
  const dates = prefix + dateColumn + '2:' + dateColumn + end;
  return '=IFNA(QUERY(UNIQUE(FILTER({' + ids + ',ARRAYFORMULA(IF(TRIM(' + advisor + ')="","Sin asesor",TRIM(' + advisor + ')))},' + ids + '<>"",' + dates + '>=EOMONTH($B$3,-1)+1,' + dates + '<EOMONTH($B$3,0)+1' + (extra ? ',' + extra : '') + ')),"select Col2,count(Col1) group by Col2 label Col2 \'Asesor\',count(Col1) \'' + label + '\'",0),{"Asesor","' + label + '"})';
}

function advisorActivityFormulas_() {
  return {
    K2: advisorActivityCountFormula_(DEMOS_SHEET, 'J', 'N', 'Demos', 'ARRAYFORMULA(REGEXMATCH(LOWER(TRIM(\'Demos\'!D2:D' + DASHBOARD_MAX_DATA_ROW + ')),"^(cancelada|cancelado|cancelo|canceló)$")=FALSE)'),
    N2: advisorActivityCountFormula_(OPPORTUNITIES_SHEET, 'L', 'B', 'Negocios'),
    Q2: advisorActivityCountFormula_(QUOTES_SHEET, 'K', 'B', 'Cotizaciones'),
    T2: advisorActivityCountFormula_(WORK_PLAN_SHEET, 'J', 'B', 'Registros del plan'),
    W2: '=LET(names,VSTACK(IFNA(FILTER(Asesores!B2:B1000,Asesores!A2:A1000=TRUE,Asesores!B2:B1000<>""),""),K3:K1000,N3:N1000,Q3:Q1000,T3:T1000),IFNA(SORT(UNIQUE(FILTER(names,names<>""))),""))',
    A12: '=IFNA(FILTER($W$2:$W$1000,$W$2:$W$1000<>"",IF($D$3="Todos",$W$2:$W$1000<>"",$W$2:$W$1000=$D$3)),"")',
    B12: '=MAP(A12:A1000,LAMBDA(advisor,IF(advisor="","",IFNA(VLOOKUP(advisor,$K$3:$L$1000,2,FALSE),0))))',
    C12: '=MAP(A12:A1000,LAMBDA(advisor,IF(advisor="","",IFNA(VLOOKUP(advisor,$N$3:$O$1000,2,FALSE),0))))',
    D12: '=MAP(A12:A1000,LAMBDA(advisor,IF(advisor="","",IFNA(VLOOKUP(advisor,$Q$3:$R$1000,2,FALSE),0))))',
    E12: '=MAP(A12:A1000,LAMBDA(advisor,IF(advisor="","",IFNA(VLOOKUP(advisor,$T$3:$U$1000,2,FALSE),0))))',
    A6: '=SUM(B12:B1000)', C6: '=SUM(C12:C1000)', E6: '=SUM(D12:D1000)', G6: '=SUM(E12:E1000)'
  };
}

function setupAdvisorActivity_(ss) {
  const sheet = ss.getSheetByName(ADVISOR_ACTIVITY_SHEET) || ss.insertSheet(ADVISOR_ACTIVITY_SHEET);
  if (sheet.getRange('A1').getNote() === 'ACTIPULSE_ADVISOR_ACTIVITY:' + ADVISOR_ACTIVITY_VERSION) {
    const cell=sheet.getRange('K2'),formula=advisorActivityFormulas_().K2;
    if(cell.getFormula()!==formula)cell.setFormula(formula);
    return sheet;
  }
  const previousMonth = sheet.getRange('B3').getValue();
  const previousAdvisor = String(sheet.getRange('D3').getValue() || 'Todos');
  const month = previousMonth instanceof Date ? previousMonth : new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  if (sheet.getMaxColumns() < 26) sheet.insertColumnsAfter(sheet.getMaxColumns(), 26 - sheet.getMaxColumns());
  if (sheet.getMaxRows() < 1000) sheet.insertRowsAfter(sheet.getMaxRows(), 1000 - sheet.getMaxRows());
  sheet.getRange('A1:Z1000').breakApart(); sheet.clear();
  sheet.setHiddenGridlines(true); sheet.setFrozenRows(3); sheet.setTabColor('#6055df');
  sheet.setColumnWidth(1, 290); sheet.setColumnWidths(2, 7, 155);
  sheet.getRange('A1:H35').setFontFamily('Arial').setFontSize(11).setVerticalAlignment('middle');
  sheet.getRange('A1:H1').merge().setValue('Actividad comercial por asesor').setBackground('#173e57').setFontColor('#ffffff').setFontSize(19).setFontWeight('bold');
  sheet.setRowHeight(1, 44);
  sheet.getRange('A1').setNote('ACTIPULSE_ADVISOR_ACTIVITY:' + ADVISOR_ACTIVITY_VERSION);
  sheet.getRange('A2:H2').merge().setValue('Demos, negocios, cotizaciones y registros del Plan de trabajo del mes.').setFontColor('#60717d').setBackground('#f4f7f8');
  sheet.setRowHeight(2, 32);
  sheet.getRange('A3').setValue('Mes'); sheet.getRange('B3').setValue(month).setNumberFormat('mmmm yyyy').setDataValidation(SpreadsheetApp.newDataValidation().requireDate().setAllowInvalid(false).build());
  sheet.getRange('C3').setValue('Asesor'); sheet.getRange('D3:H3').merge().setValue(previousAdvisor);
  sheet.getRange('B3').setBackground('#edf7f9'); sheet.getRange('D3').setBackground('#edf7f9'); sheet.setRowHeight(3, 34);
  const links = [[DEMOS_SHEET, 'A4:B4', 'Ver demos →'], [OPPORTUNITIES_SHEET, 'C4:D4', 'Ver negocios →'], [QUOTES_SHEET, 'E4:F4', 'Ver cotizaciones →'], [WORK_PLAN_SHEET, 'G4:H4', 'Ver Plan de trabajo →']];
  links.forEach(link => { const source = ss.getSheetByName(link[0]); if (source) sheet.getRange(link[1]).merge().setFormula('=HYPERLINK("#gid=' + source.getSheetId() + '","' + link[2] + '")').setFontColor('#166887').setFontSize(10); });
  [['A5:B5','Demos agendadas'],['C5:D5','Negocios registrados'],['E5:F5','Cotizaciones registradas'],['G5:H5','Registros del plan']].forEach(item => sheet.getRange(item[0]).merge().setValue(item[1]).setBackground('#edf7f9').setFontColor('#173e57').setFontWeight('bold'));
  ['A6:B7','C6:D7','E6:F7','G6:H7'].forEach(address => sheet.getRange(address).merge().setFontSize(25).setFontWeight('bold').setNumberFormat('0').setHorizontalAlignment('left').setBackground('#ffffff'));
  sheet.getRange('A9:H9').merge().setValue('Actividad del mes por asesor').setBackground('#173e57').setFontColor('#ffffff').setFontWeight('bold');
  sheet.getRange('A10:H10').merge().setValue('Demos: fecha de demo, sin canceladas. Los demás: fecha de registro. Plan: incluye tareas pendientes y realizadas; cotizaciones: incluye borradores.').setFontColor('#60717d').setFontSize(10).setWrap(true);sheet.setRowHeight(10,34);
  sheet.getRange('A11:E11').setValues([['Asesor','Demos','Negocios','Cotizaciones','Plan de trabajo']]).setBackground('#edf7f9').setFontWeight('bold');
  sheet.getRange('A11').setNote('Se conservan los nombres registrados; no se unen personas por similitud. Cada tipo de registro se cuenta por ID único.');
  const formulas = advisorActivityFormulas_(); Object.keys(formulas).forEach(address => sheet.getRange(address).setFormula(formulas[address]));
  sheet.getRange('W1').setValue('Todos');
  sheet.getRange('D3').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInRange(sheet.getRange('W1:W1000'),true).setAllowInvalid(false).build());
  sheet.getRange('B12:E1000').setNumberFormat('0'); sheet.getRange('A12:E40').setWrap(true);sheet.setRowHeights(11,30,30);sheet.showColumns(1,8);sheet.hideColumns(9,sheet.getMaxColumns()-8);
  return sheet;
}

function openAdvisorActivity() {
  const ss = trackerEditorContext_().ss;
  const sheet = setupAdvisorActivity_(ss);ss.setActiveSheet(sheet);
}


/** Read-only guidance and reconciliation; writes only its own guide sheet. */
const COMMERCIAL_GUIDE_SHEET = 'Instrucciones';
const COMMERCIAL_GUIDE_VERSION = '2026.11.09.1';

function commercialGuideFormulas_() {
  const p = "'Metas comerciales'!", end = DASHBOARD_MAX_DATA_ROW;
  const col = c => p + c + '2:' + c + end;
  const common = [col('A'), 'TRUE', col('B'), '">="&EOMONTH($C$3,-1)+1', col('B'), '"<"&EOMONTH($C$3,0)+1', col('D'), '"Ingresos"', col('I'), '$G$3'].join(',');
  const sum = extra => 'SUMIFS(' + col('H') + ',' + common + ',' + extra + ')';
  const team = col('C') + ',"Equipo comercial",';
  const person = col('C') + ',"Vendedor",' + col('F') + ',advisor,';
  const individualTotal = sum(person + col('E') + ',"Todos"');
  const individualProducts = sum(person + col('E') + ',"<>Todos",' + col('E') + ',"<>"');
  const names = 'UNIQUE(FILTER(' + col('F') + ',' + col('A') + '=TRUE,' + col('B') + '>=EOMONTH($C$3,-1)+1,' + col('B') + '<EOMONTH($C$3,0)+1,' + col('C') + '="Vendedor",' + col('D') + '="Ingresos",' + col('I') + '=$G$3,' + col('F') + '<>""))';
  return {
    C3: "='Tracker'!B3", G3: "='Tracker'!D3",
    E6: '=' + sum(team + col('E') + ',"Todos"'),
    E7: '=' + sum(team + col('E') + ',"<>Todos",' + col('E') + ',"<>"'),
    E8: '=IFNA(SUM(MAP(' + names + ',LAMBDA(advisor,IF(' + individualTotal + '>0,' + individualTotal + ',' + individualProducts + ')))),0)',
    G7: '=IF($E$6>0,E7-$E$6,"")', G8: '=IF($E$6>0,E8-$E$6,"")',
    A9: '=IF(E6>0,IF(AND(ROUND(E7-E6,2)=0,ROUND(E8-E6,2)=0),"Las tres sumas coinciden.","Hay diferencias de distribución. El líder comercial debe confirmar el reparto."),"No hay meta general de ingresos activa para este mes y moneda.")',
    A10: '="Cuotas por asesor menos metas por producto: "&TEXT(E8-E7,"$#,##0.00")&" "&G3'
  };
}

function commercialGuideRows_() {
  return [
    [17, 'Tracker', 'Consulta metas, proyección de cobro, ingreso recibido y saldos por mes o semana de pago. Usa los filtros de mes, moneda, asesor y producto.', 'Asesor y líder comercial', TRACKER_SHEET],
    [18, 'Actividad por asesor', 'Cuenta demos por fecha agendada, sin canceladas. Negocios, cotizaciones y Plan de trabajo usan fecha de registro; incluye borradores y tareas pendientes.', 'Asesor y líder comercial', ADVISOR_ACTIVITY_SHEET],
    [19, 'Negociaciones', 'Registra contacto, asesor, producto, monto, moneda, estado y fecha estimada de pago. La fecha de pago ubica el negocio en el mes y semana del Tracker.', 'Asesor comercial', OPPORTUNITIES_SHEET],
    [20, 'Cotizaciones', 'Prepara la propuesta en la herramienta. Guarda y confirma el folio; mantén estado, fecha de envío, próxima acción y fecha de seguimiento actualizados.', 'Asesor comercial', QUOTES_SHEET],
    [21, 'Demos', 'Registra contacto, asesor, modalidad, fecha, hora de inicio y lugar o enlace. Comprueba el folio y actualiza el estado si cambia la cita.', 'Asesor que agenda la demo', DEMOS_SHEET],
    [22, 'Plan de trabajo', 'Registra tipo de gestión, resultado, comentarios, etapa de compra y próxima acción con fecha. Cada tarea identifica al asesor responsable.', 'Asesor responsable del contacto', WORK_PLAN_SHEET],
    [23, 'Seguimientos', 'Consulta contactos y acciones pendientes. Actualiza el registro de origen para que conserve la siguiente acción, su fecha y el responsable.', 'Asesor comercial', FOLLOW_UP_SHEET],
    [24, 'Tickets', 'Reporta la incidencia con contacto y descripción. CX asigna y supervisa; el responsable asignado documenta avances y solución. CX valida el cierre con el cliente.', 'CX y responsable asignado', 'Tickets'],
    [25, 'Metas comerciales', 'Define mes, Activo, alcance, indicador, producto, asesor, meta y moneda. Equipo comercial / Todos es la meta general; Vendedor es la cuota individual.', 'Líder comercial / administración', GOALS_SHEET],
    [26, 'Asesores', 'Mantén el directorio y sus usuarios activos. Elige al asesor desde la herramienta; los nombres históricos se conservan tal como se registraron.', 'Administración comercial', ADVISORS_SHEET],
    [27, 'Pricing y promociones', 'Consulta precios de referencia y selecciona promociones vigentes al cotizar. La administración mantiene condiciones y vigencias; las propuestas especiales se documentan.', 'Líder comercial y asesor', 'Pricing'],
    [28, 'Notas e historial', 'Consulta la confirmación de notas en Clientify y los cambios registrados. Actividad comercial es la bitácora; Actividad por asesor es el resumen de conteos.', 'Administración / soporte', ACTIVITY_SHEET],
    [32, 'Al registrar', 'Captura desde la herramienta y confirma el folio y la fila guardada en Sheets. Completa la próxima acción y su fecha.', 'Asesor comercial'],
    [33, 'Después de una gestión', 'Actualiza resultado, comentarios, etapa de compra y el siguiente contacto en Plan de trabajo. Mantén tareas pendientes o realizadas según corresponda.', 'Asesor responsable'],
    [34, 'Si el pago se pospone', 'Usa Reprogramar pago sobre el mismo negocio. Registra la nueva fecha y el motivo; revisa el mes y semana actualizados en el Tracker.', 'Asesor comercial'],
    [35, 'Cuando se recibe un pago', 'Confirma el comprobante, importe y fecha de ingreso real. Actualiza el registro original para que el saldo y el cumplimiento reflejen el cobro recibido.', 'Finanzas / responsable de ingresos'],
    [36, 'Cada día', 'Revisa Seguimientos y Plan de trabajo: pendientes, vencidos, próximas acciones y demos. Actualiza el estado después del contacto.', 'Cada asesor'],
    [37, 'Cada semana', 'Revisa cobros esperados, pagos recibidos, fechas por confirmar y saldos anteriores. Verifica que cada negociación tenga asesor y siguiente acción.', 'Líder comercial y asesores'],
    [38, 'Al revisar el mes', 'Compara meta general, metas por producto y cuotas por asesor. Acuerda cualquier ajuste con el líder comercial antes de editar Metas comerciales.', 'Líder comercial'],
    [41, 'Meta general', 'Meta activa de Ingresos, Equipo comercial / Todos, del mes y moneda seleccionados. Se compara por separado con productos y asesores.'],
    [42, 'Proyectado', 'Ingreso recibido durante el mes más saldo pendiente programado para ese mes. Un cobro de un mes anterior no se vuelve a sumar.'],
    [43, 'Ingreso real / cobrado', 'Importe recibido con su fecha de ingreso real. La fecha determina en qué mes se reconoce el cobro; crear una cotización no registra un ingreso.'],
    [44, 'Cumplimiento real', 'Ingreso recibido dividido entre meta de ingresos. Sin meta indica que falta una meta positiva en los filtros seleccionados.'],
    [45, 'Proyectado / meta', 'Proyección de cobro dividida entre meta de ingresos. Indica cobertura esperada; puede superar 100% y cambia al reprogramar pagos.'],
    [46, 'Monto negociado', 'Valor de los negocios con pago estimado en el mes. Se distingue del dinero cobrado y de la proyección de cobro.'],
    [47, 'Saldo anterior', 'Saldo pendiente de negocios con pago previsto en meses anteriores. Se muestra por separado y cada negocio conserva su ID.'],
    [48, 'Metas y nombres', 'Solo participan metas activas, del mismo mes y moneda. Ingresos usa MXN o USD; unidades usa N/A. Los nombres de asesores distintos se reportan por separado.'],
    [51, 'Confirmar el guardado', 'Comprueba folio y registro en Sheets. Un borrador conservado en el navegador es un avance local; la confirmación de envío corresponde al guardado del registro.'],
    [52, 'Importar desde Clientify', 'Pega el enlace del contacto en la herramienta y revisa los datos importados. Completa los datos faltantes antes de guardar.'],
    [53, 'Nota en Clientify', 'El guardado en Sheets y la nota en el contacto tienen confirmaciones separadas. Revisa el estado de sincronización si la nota todavía no aparece.'],
    [54, 'Si aparece un error', 'Conserva la captura, revisa si ya existe el folio y vuelve a intentar desde la herramienta. Solicita a soporte la revisión de conexión si continúa el problema.'],
    [55, 'Configuración del archivo', 'Algunas hojas están ocultas para facilitar el uso diario. La administración mantiene catálogos, metas, asesores e integración. Esta guía describe responsabilidades operativas.']
  ];
}

function commercialGuideLabels_() {
  return {
    A1: 'Instrucciones y control de metas', A2: 'Cómo funciona el archivo comercial · Seguimiento y responsables',
    A3: 'Mes del Tracker', E3: 'Moneda del Tracker', A4: 'Control de metas · equipo completo por mes y moneda',
    A5: 'Concepto', E5: 'Importe', G5: 'Diferencia vs. general', A6: 'Meta general del equipo', G6: 'Referencia',
    A7: 'Suma de metas por producto', A8: 'Suma de cuotas por asesor',
    A11: 'Se comparan únicamente metas de Ingresos activas, del mismo mes y moneda. El control es informativo y conserva los importes cargados.',
    A12: 'Por asesor, se usa su cuota global o, si no existe, su desglose por producto. La meta general, productos y asesores se comparan por separado.',
    E13: 'Cambiar mes o moneda en Tracker actualiza este control.',
    A15: '1. Cómo funciona el archivo', A16: 'Hoja / herramienta', C16: 'Qué hace', G16: 'Quién la mantiene',
    A30: '2. Seguimiento y responsabilidades', A31: 'Momento', C31: 'Acción de seguimiento', G31: 'Responsable',
    A40: '3. Cómo leer los indicadores', A50: '4. Guardado y conexión con Clientify',
    A57: 'Responsables operativos: el asesor actualiza sus registros; el líder comercial valida metas; Finanzas confirma cobros; CX supervisa los tickets.',
    A58: 'Guía revisada el 9 de noviembre de 2026. El bloque de metas se recalcula al cambiar el mes o moneda del Tracker.'
  };
}

function commercialGuideMerges_() {
  const ranges = ['A1:H1','A2:H2','A3:B3','C3:D3','E3:F3','G3:H3','A4:H4','A5:D5','E5:F5','G5:H5',
    'A6:D6','E6:F6','G6:H6','A7:D7','E7:F7','G7:H7','A8:D8','E8:F8','G8:H8',
    'A9:H9','A10:H10','A11:H11','A12:H12','A13:D13','E13:H13','A15:H15','A16:B16','C16:F16','G16:H16',
    'A30:H30','A31:B31','C31:F31','G31:H31','A40:H40','A50:H50','A57:H57','A58:H58'];
  commercialGuideRows_().forEach(row => ranges.push('A'+row[0]+':B'+row[0], 'C'+row[0]+(row[3] ? ':F' : ':H')+row[0], ...(row[3] ? ['G'+row[0]+':H'+row[0]] : [])));
  return ranges;
}

function setupCommercialGuide_(ss) {
  const existing = ss.getSheetByName(COMMERCIAL_GUIDE_SHEET), tag = 'ACTIPULSE_COMMERCIAL_GUIDE:' + COMMERCIAL_GUIDE_VERSION;
  if (existing && (existing.getRange('A1').getNote() === tag || (existing.getLastRow() > 0 && existing.getRange('A1').getNote().indexOf('ACTIPULSE_COMMERCIAL_GUIDE:') !== 0))) return existing;
  const sheet = existing || ss.insertSheet(COMMERCIAL_GUIDE_SHEET, 0);
  if (sheet.getMaxColumns() < 8) sheet.insertColumnsAfter(sheet.getMaxColumns(), 8-sheet.getMaxColumns());
  if (sheet.getMaxRows() < 120) sheet.insertRowsAfter(sheet.getMaxRows(), 120-sheet.getMaxRows());
  sheet.getRange('A1:H120').breakApart();sheet.clear();
  sheet.setHiddenGridlines(true);sheet.setFrozenRows(3);sheet.setTabColor('#173e57');
  sheet.setColumnWidth(1,180);sheet.setColumnWidths(2,5,135);sheet.setColumnWidths(7,2,145);
  sheet.getRange('A1:H58').setFontFamily('Arial').setFontSize(11).setWrap(true).setVerticalAlignment('middle');
  commercialGuideMerges_().forEach(range => sheet.getRange(range).merge());
  const labels = commercialGuideLabels_(), formulas = commercialGuideFormulas_();
  Object.keys(labels).forEach(address => sheet.getRange(address).setValue(labels[address]));
  Object.keys(formulas).forEach(address => sheet.getRange(address).setFormula(formulas[address]));
  const tracker = ss.getSheetByName(TRACKER_SHEET);
  sheet.getRange('A13').setFormula('=HYPERLINK("#gid=' + tracker.getSheetId() + '","Abrir Tracker →")').setFontColor('#166887');
  commercialGuideRows_().forEach(row => {
    sheet.getRange('A'+row[0]).setValue(row[1]).setFontWeight('bold');
    const source = row[4] ? ss.getSheetByName(row[4]) : null;
    if (source && !source.isSheetHidden()) sheet.getRange('A'+row[0]).setFormula('=HYPERLINK("#gid=' + source.getSheetId() + '","' + row[1] + '")').setFontColor('#166887');
    sheet.getRange('C'+row[0]).setValue(row[2]);
    if (row[3]) sheet.getRange('G'+row[0]).setValue(row[3]).setFontColor('#60717d');
  });
  [1,4,15,30,40,50].forEach(row => sheet.getRange('A'+row+':H'+row).setBackground('#173e57').setFontColor('#ffffff').setFontWeight('bold'));
  sheet.getRange('A1').setFontSize(19).setNote(tag);
  [5,16,31].forEach(row => sheet.getRange('A'+row+':H'+row).setBackground('#edf7f9').setFontWeight('bold'));
  sheet.getRange('A2:H3').setBackground('#f4f7f8');sheet.getRange('A9:H12').setBackground('#f4f7f8');
  sheet.getRange('C3').setNumberFormat('mmmm yyyy').setHorizontalAlignment('left');sheet.getRange('E6:F8').setNumberFormat('$#,##0.00').setFontWeight('bold').setFontSize(15);
  sheet.getRange('G7:H8').setNumberFormat('+$#,##0.00;-$#,##0.00;"Sin diferencia"');
  sheet.getRange('A57:H58').setFontColor('#60717d').setFontSize(10);
  sheet.setRowHeights(1,58,34);sheet.setRowHeight(1,44);sheet.setRowHeights(6,3,38);
  sheet.setRowHeights(17,12,70);sheet.setRowHeights(32,7,68);sheet.setRowHeights(41,8,52);sheet.setRowHeights(51,5,64);
  sheet.setRowHeights(57,2,40);
  return sheet;
}

function openCommercialGuide() {
  const ss = trackerEditorContext_().ss;
  const sheet = setupCommercialGuide_(ss);
  sheet.showSheet();
  ss.setActiveSheet(sheet);
}


/** Read-only home. Uses the existing private team connection; never edits Tracker filters. */
function commercialHomeRows_(ss, name, width) {
  const sheet = ss.getSheetByName(name), count = sheet ? Math.max(0, sheet.getLastRow()-1) : 0;
  if (count > DASHBOARD_MAX_DATA_ROW-1) throw new Error('El archivo supera el límite de consulta. Solicita ampliar el rango antes de mostrar totales.');
  return count ? sheet.getRange(2,1,count,typeof sheet.getMaxColumns==='function'?Math.min(width,sheet.getMaxColumns()):width).getValues() : [];
}
function readCommercialHome_(ss, p) {
  const today=workToday_(), month=String(p.month || today.slice(0,7)), currency=String(p.currency || 'MXN'), advisor=String(p.advisor || '');
  if (!/^20\d{2}-(0[1-9]|1[0-2])$/.test(month) || ['MXN','USD'].indexOf(currency)<0) throw new Error('Revisa el mes y la moneda.');
  const round=n=>Math.round(n*100)/100, sum=rows=>round(rows.reduce((a,r)=>a+number_(r[7]),0));
  const inMonth=d=>d instanceof Date && !isNaN(d.getTime()) && workDateText_(d).slice(0,7)===month;
  const goals=commercialHomeRows_(ss,GOALS_SHEET,GOAL_HEADERS.length).filter(r=>r[0]===true && inMonth(r[1]) && r[3]==='Ingresos' && r[8]===currency);
  const scope=goals.filter(r=>advisor ? r[2]==='Vendedor' && r[5]===advisor : r[2]==='Equipo comercial');
  const global=sum(scope.filter(r=>r[4]==='Todos'));
  const goal=global>0 ? global : sum(scope.filter(r=>['PRO','Rehab','Upgrade','Academy','Otros'].indexOf(r[4])>=0));
  const deals=commercialHomeRows_(ss,OPPORTUNITIES_SHEET,OPPORTUNITY_HEADERS.length).filter(r=>r[0] && r[10]===currency && (!advisor || r[11]===advisor));
  const seen=new Set(); deals.forEach(r=>{if(seen.has(String(r[0])))throw new Error('Hay negocios con ID duplicado. Revisa el archivo antes de mostrar los totales.');seen.add(String(r[0]));});
  const collections=collectionFinancialRows_(deals);
  const income=round(collections.reduce((a,r)=>a+(inMonth(r[27])?number_(r[26]):0),0));
  const pending=round(collections.reduce((a,r)=>a+(r[3]!=='Perdida' && inMonth(r[23])?Math.max(0,round(number_(r[9])-number_(r[26]))):0),0));
  const projected=round(income+pending);
  const work=readWorkPlan_(ss,{advisor:advisor,view:'overdue',limit:5});
  const demos=commercialHomeRows_(ss,DEMOS_SHEET,DEMO_HEADERS.length).filter(r=>r[0] && normalizeDemoStatus_(r[3])!=='Cancelada' && (!advisor || r[9]===advisor)).map(r=>({id:String(r[0]),name:String(r[4]),date:workDateText_(r[13]),time:String(r[14]),modality:String(r[12])})).filter(d=>d.date===today).sort((a,b)=>a.time.localeCompare(b.time));
  const validPayment=r=>r[23] instanceof Date && !isNaN(r[23].getTime()) && workDateText_(r[23])>='2000-01-01' && workDateText_(r[23])<='2100-12-31';
  const openDeals=collections.filter(r=>r[3]!=='Perdida' && number_(r[9])>number_(r[26]));
  const next=new Date(today+'T12:00:00Z'); next.setUTCDate(next.getUTCDate()+7); const end=next.toISOString().slice(0,10);
  // Count from the complete source, not a paginated first page.
  const due=openDeals.filter(r=>validPayment(r) && workDateText_(r[23])<=end);
  return {month:month,currency:currency,advisor:advisor,today:today,updatedAt:new Date().toISOString(),goal:goal,income:income,projected:projected,fulfillment:goal>0?income/goal:null,coverage:goal>0?projected/goal:null,
    day:{demos:demos.slice(0,5),demoCount:demos.length,overdue:work.cards.map(c=>({name:c.lead.name,date:c.dueDate,action:c.nextAction})),overdueCount:work.counts.overdue,todayCount:work.counts.today,paymentCount:due.length,reviewCount:openDeals.filter(r=>!validPayment(r)).length}};
}
function readCommercialSaveStatus_(ss,p) {
  const type=String(p.record_type||''), names={quote:QUOTES_SHEET,opportunity:OPPORTUNITIES_SHEET,demo:DEMOS_SHEET,work:WORK_PLAN_SHEET};
  if(!names[type] || !p.id || !p.original_request)throw new Error('Falta la referencia del envío.');
  const sheet=ss.getSheetByName(names[type]), row=sheet?findQuoteRow_(sheet,String(p.id)):0;
  const column={quote:59,opportunity:35,demo:24,work:33}[type];
  const confirmed=Boolean(row && String(sheet.getRange(row,column).getValue())===String(p.original_request));
  return {confirmed:confirmed,id:String(p.id),originalRequest:String(p.original_request),clientifyNote:confirmed?readClientifyNoteStatus_(ss,type,String(p.id),String(p.original_request)):null};
}


/** Fast saves are enabled only after a durable worker has been installed. */
function commercialFastEnabled_() { return PropertiesService.getScriptProperties().getProperty('COMMERCIAL_FAST_MODE') === '1'; }
function invalidateCommercialReadCache_() { PropertiesService.getScriptProperties().setProperty('COMMERCIAL_READ_REVISION', Utilities.getUuid()); }
function commercialCachedRead_(name, scope, params, read, refresh) {
  const revision = PropertiesService.getScriptProperties().getProperty('COMMERCIAL_READ_REVISION') || '0';
  const key = 'commercial-read-' + ticketHash_(JSON.stringify([API_VERSION, name, scope, params, revision]));
  const cache = CacheService.getScriptCache();
  try { const hit = !refresh && cache.get(key); if (hit) return JSON.parse(hit); } catch (_) {}
  const data = read(), encoded = JSON.stringify(data);
  if (encoded.length < 70000) { try { cache.put(key, encoded, 30); } catch (_) {} }
  return data;
}
function ticketReadCacheKey_(actor, input) {
  if (['list', 'related', 'monthly'].indexOf(input.op) < 0) return '';
  const args = Object.assign({}, input); delete args.request; delete args.session; delete args.returnOrigin;
  return 'ticket-read-' + ticketHash_(JSON.stringify([API_VERSION, actor.email, actor.role, args, PropertiesService.getScriptProperties().getProperty('COMMERCIAL_READ_REVISION') || '0']));
}
function deferCommercialReport_(kind) {
  invalidateCommercialReadCache_();
  if (!commercialFastEnabled_()) return false;
  // Call only under the mutation's script lock. A failed marker write falls back
  // to synchronous work; it never pretends an unqueued task will be processed.
  PropertiesService.getScriptProperties().setProperty('COMMERCIAL_DIRTY_' + kind, Utilities.getUuid());
  return true;
}
function refreshTicketsAfterSave_(ss, events) {
  try { if (deferCommercialReport_('TICKETS')) return { pending: true, queued: true }; }
  catch (_) {}
  try { ticketRefreshDashboard_(ss, events); return { pending: false, queued: false }; }
  catch (_) { return { pending: true, queued: false }; }
}
function refreshCommercialAfterSave_(ss) {
  try { if (deferCommercialReport_('PANELS')) return; } catch (_) {}
  setupPanel_(ss, false);
}
function activarModoRapido() {
  ticketRequireAdmin_();
  const handler = 'procesarSincronizacionComercial';
  if (!ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === handler)) ScriptApp.newTrigger(handler).timeBased().everyMinutes(1).create();
  // Enable only after installation succeeds. No automatic grants or key changes.
  PropertiesService.getScriptProperties().setProperty('COMMERCIAL_FAST_MODE', '1');
  return 'Modo rápido activado. Sheets confirma el registro; Clientify y los paneles se procesan después. Los tiempos del activador de Google pueden variar.';
}
function procesarSincronizacionComercial() {
  if (!commercialFastEnabled_()) return;
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(1000)) return;
  try {
    const props = PropertiesService.getScriptProperties(), ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    [['TICKETS', () => ticketRefreshDashboard_(ss)], ['COLLECTIONS', () => refreshCollectionProjection_(ss)], ['PANELS', () => setupPanel_(ss, false)]].forEach(pair => {
      const key = 'COMMERCIAL_DIRTY_' + pair[0], marker = props.getProperty(key);
      if (!marker) return;
      try { pair[1](); if (props.getProperty(key) === marker) props.setProperty(key, ''); }
      catch (error) { console.warn('Actualización pendiente de ' + pair[0] + ': ' + String(error.message || error)); }
    });
  } finally { lock.releaseLock(); }
  processClientifyQueueFast_();
}
function processClientifyQueueFast_() {
  const deadline = Date.now() + 45000;
  for (let n = 0; n < 3 && Date.now() < deadline; n++) {
    const lock = LockService.getScriptLock(); let owned = lock.tryLock(1000);
    if (!owned) return;
    try {
      const sheet = SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName(CLIENTIFY_NOTES_SHEET);
      if (!sheet || sheet.getLastRow() < 2) return;
      const rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, CLIENTIFY_NOTE_HEADERS.length).getValues();
      // A live claim is not an interrupted request. Only old, unconfirmed claims
      // become review cases; they are never automatically resent.
      rows.forEach((r, i) => { if (r[8] === 'Enviando' && Date.now() - new Date(r[11]).getTime() > 120000) { r[8] = 'Revisar'; r[12] = 'No se confirmó el envío anterior. Revisa el contacto antes de reenviar.'; sheet.getRange(i + 2, 1, 1, r.length).setValues([r]); } });
      const index = rows.findIndex(r => r[8] === 'Pendiente' && (!r[13] || new Date(r[13]).getTime() <= Date.now()));
      if (index < 0) return;
      const row = rows[index]; let claimedAt;
      sendQueuedClientifyNote_(sheet, index + 2, row, {
        beforeRequest: () => { claimedAt = new Date(row[11]).getTime(); lock.releaseLock(); owned = false; },
        afterResponse: () => {
          lock.waitLock(10000); owned = true;
          const current = sheet.getRange(index + 2, 1, 1, CLIENTIFY_NOTE_HEADERS.length).getValues()[0];
          if (current[0] !== row[0] || current[8] !== 'Enviando' || new Date(current[11]).getTime() !== claimedAt) throw new Error('La nota cambió mientras se enviaba; requiere revisión, no reenvío automático.');
        }
      });
    } catch (error) { console.warn('Nota pendiente de revisión: ' + String(error.message || error)); return; }
    finally { if (owned) lock.releaseLock(); }
  }
}

function commercialPanelLayoutKey_(ss) { return 'TICKET_PANEL_LAYOUT_' + (ss.getId ? ss.getId() : SPREADSHEET_ID); }
function invalidateCommercialPanelLayout_(ss) { PropertiesService.getScriptProperties().setProperty(commercialPanelLayoutKey_(ss), ''); }
function commercialPanelLayoutState_(ss, model) {
  if (!commercialFastEnabled_()) return { ready: false };
  const key = commercialPanelLayoutKey_(ss);
  const signature = ticketHash_(JSON.stringify([API_VERSION, model.rows.length, model.merges, model.styles, model.heights, model.charts, model.width]));
  return { key: key, signature: signature, ready: PropertiesService.getScriptProperties().getProperty(key) === signature };
}


/** General dashboard: bounded, private, read-only projection of the existing sources. */
const COMMERCIAL_DASHBOARD_TYPES = ['opportunity', 'demo', 'work', 'ticket'];
function commercialDashboardFail_(message, code) { const error = new Error(message); error.dashboardCode = code || 'DASHBOARD_DATA'; throw error; }
function commercialDashboardDay_(value) {
  if (value instanceof Date) return isNaN(value.getTime()) ? '' : Utilities.formatDate(value, 'America/Mexico_City', 'yyyy-MM-dd');
  const text = String(value || '').trim();
  if (/^20\d{2}-\d{2}-\d{2}T/.test(text)) { const d = new Date(text); return isNaN(d.getTime()) ? '' : Utilities.formatDate(d, 'America/Mexico_City', 'yyyy-MM-dd'); }
  if (!/^20\d{2}-(0[1-9]|1[0-2])-\d{2}$/.test(text)) return '';
  const d = new Date(text + 'T12:00:00Z'); return !isNaN(d.getTime()) && d.toISOString().slice(0, 10) === text ? text : '';
}
function commercialDashboardParams_(p) {
  const from = commercialDashboardDay_(p.from), to = commercialDashboardDay_(p.to), advisor = String(p.advisor || '').trim(), module = String(p.module || 'all');
  if (!from || !to || from > to || (new Date(to + 'T12:00:00Z') - new Date(from + 'T12:00:00Z')) / 86400000 > 730) commercialDashboardFail_('Elige un rango válido de hasta dos años.', 'DASHBOARD_FILTER');
  if (advisor.length > 160 || (module !== 'all' && module !== 'quote' && COMMERCIAL_DASHBOARD_TYPES.indexOf(module) < 0)) commercialDashboardFail_('Revisa el asesor y el módulo seleccionados.', 'DASHBOARD_FILTER');
  const detailStatus=String(p.detailStatus||'').trim(),detailCategory=String(p.detailCategory||'').trim(),recordBasis=String(p.recordBasis||'');
  if(detailStatus.length>100||detailCategory.length>120||['','activity'].indexOf(recordBasis)<0||detailCategory&&module!=='ticket'||detailStatus&&['ticket','opportunity'].indexOf(module)<0||module==='quote'&&recordBasis!=='activity')commercialDashboardFail_('Revisa el filtro de la gráfica.', 'DASHBOARD_FILTER');
  const offset = p.offset == null ? 0 : Number(p.offset);
  if (!Number.isInteger(offset) || offset < 0 || offset > 20000) commercialDashboardFail_('Revisa la página del detalle.', 'DASHBOARD_FILTER');
  return { from: from, to: to, advisor: advisor, module: module, offset: offset,detailStatus:detailStatus,detailCategory:detailCategory,recordBasis:recordBasis };
}
function commercialDashboardRows_(ss, name, width) {
  const sheet = ss.getSheetByName(name);
  if (!sheet) return { available: false, rows: [] };
  const count = Math.max(0, sheet.getLastRow() - 1);
  if (count >= DASHBOARD_MAX_DATA_ROW) commercialDashboardFail_('El módulo ' + name + ' supera el límite de consulta. Solicita ampliar el rango antes de mostrar los totales.');
  const rows = count ? sheet.getRange(2, 1, count, Math.min(width, sheet.getMaxColumns())).getValues().filter(r => r[0]) : [], seen = new Set();
  rows.forEach(r => { const id = String(r[0]); if (seen.has(id)) commercialDashboardFail_('Hay identificadores duplicados en ' + name + '. Revisa el archivo para evitar sumas duplicadas.'); seen.add(id); });
  return { available: true, rows: rows };
}
function commercialDashboardMoney_(value, source) {
  source = source || 'Negociaciones';
  if (value === '' || value == null) return 0;
  const text = typeof value === 'string' ? value.trim().replace(/^(?:MXN|USD)\s*/i, '').replace(/^\$\s*/, '').replace(/,/g, '') : value;
  if (typeof text === 'string' && !/^\d+(?:\.\d{1,2})?$/.test(text)) commercialDashboardFail_('Hay un importe no numérico en ' + source + '. Corrígelo antes de consultar el resumen.');
  const n = Number(text); if (!Number.isFinite(n) || n < 0) commercialDashboardFail_('Hay un importe inválido en ' + source + '.');
  return Math.round(n * 100);
}
function commercialDashboardPeriods_(p) {
  const days = (new Date(p.to + 'T12:00:00Z') - new Date(p.from + 'T12:00:00Z')) / 86400000, mode = days > 180 ? 'month' : 'week';
  function key(value) { const d = new Date(value + 'T12:00:00Z'); if (mode === 'week') d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7); else d.setUTCDate(1); return d.toISOString().slice(0, 10); }
  const periods = []; let cursor = key(p.from); const last = key(p.to);
  while (cursor <= last) { const d = new Date(cursor + 'T12:00:00Z'), end = new Date(d); if (mode === 'week') end.setUTCDate(end.getUTCDate() + 6); else { end.setUTCMonth(end.getUTCMonth() + 1, 0); }
    periods.push({ key: cursor, from: cursor < p.from ? p.from : cursor, to: end.toISOString().slice(0, 10) > p.to ? p.to : end.toISOString().slice(0, 10), counts: { opportunity: 0, demo: 0, work: 0, ticket: 0 } });
    if (mode === 'week') d.setUTCDate(d.getUTCDate() + 7); else d.setUTCMonth(d.getUTCMonth() + 1); cursor = d.toISOString().slice(0, 10);
  }
  return { mode: mode, periods: periods, key: key };
}
function commercialDashboardGoals_(ss, p) {
  const months = [], end = p.to.slice(0, 7); let month = p.from.slice(0, 7);
  while (month <= end) { months.push(month); const d = new Date(month + '-01T12:00:00Z'); d.setUTCMonth(d.getUTCMonth() + 1); month = d.toISOString().slice(0, 7); }
  const available = Boolean(ss.getSheetByName(GOALS_SHEET));
  const rows = available ? commercialHomeRows_(ss, GOALS_SHEET, GOAL_HEADERS.length).filter(r => r[0] === true && r[3] === 'Ingresos' && (p.advisor ? r[2] === 'Vendedor' && r[5] === p.advisor : r[2] === 'Equipo comercial')) : [];
  const result = { available: available, months: months };
  ['MXN', 'USD'].forEach(currency => {
    const monthly = months.map(month => {
      const scope = rows.filter(r => commercialDashboardDay_(r[1]).slice(0, 7) === month && r[8] === currency);
      const sum = list => list.reduce((n, r) => n + commercialDashboardMoney_(r[7], GOALS_SHEET), 0);
      // The global goal and its product breakdown are alternative views, never additive.
      const global = sum(scope.filter(r => r[4] === 'Todos'));
      const cents = global > 0 ? global : sum(scope.filter(r => ['PRO', 'Rehab', 'Upgrade', 'Academy', 'Otros'].indexOf(r[4]) >= 0));
      return { month: month, goal: cents > 0 ? cents / 100 : null };
    });
    const cents = monthly.reduce((n, r) => n + Math.round((r.goal || 0) * 100), 0);
    result[currency] = { goal: cents > 0 ? cents / 100 : null, complete: monthly.every(r => r.goal !== null), missingMonths: monthly.filter(r => r.goal === null).map(r => r.month) };
  });
  return result;
}
function commercialDashboardTracker_(flows, p) {
  const result = {}, cents = {};
  ['MXN', 'USD'].forEach(currency => { result[currency] = { dealCount: 0, paymentCount: 0, currentPending: 0, priorPending: 0, rows: [] }; cents[currency] = { current: 0, prior: 0, ids: new Set() }; });
  flows.forEach(r => {
    const currency = String(r[10] || '').trim().toUpperCase(), due = commercialDashboardDay_(r[23]);
    if (!result[currency] || r[3] === 'Perdida' || !due || due > p.to) return;
    const total = commercialDashboardMoney_(r[9]), paid = commercialDashboardMoney_(r[26]);
    if (paid > total) commercialDashboardFail_('Un pago recibido supera el monto de su cobro. Revisa Negociaciones antes de mostrar los totales.');
    if (paid === total) return;
    const prior = due < p.from, item = result[currency], totals = cents[currency];
    totals[prior ? 'prior' : 'current'] += total - paid; totals.ids.add(String(r[0])); item.paymentCount++;
    item.rows.push({ folio: String(r[2] || r[0]).slice(0, 100), advisor: String(r[11] || 'Sin asignar').slice(0, 160), status: String(r[3] || 'Sin estado').slice(0, 100), concept: String(r[36] || 'Pago del negocio').slice(0, 100), date: due, pending: (total - paid) / 100, prior: prior });
  });
  ['MXN', 'USD'].forEach(currency => {
    const item = result[currency], totals = cents[currency]; item.dealCount = totals.ids.size; item.currentPending = totals.current / 100; item.priorPending = totals.prior / 100;
    item.rows.sort((a, b) => a.date.localeCompare(b.date) || a.folio.localeCompare(b.folio)); item.rows = item.rows.slice(0, 10);
  });
  return result;
}
function commercialDashboardComparison_(flows, p, today, available) {
  const currentTo = p.to < today ? p.to : today;
  if (!available || p.from > currentTo || p.from.slice(0, 7) !== p.to.slice(0, 7)) return { available: false };
  const previousMonthDay = day => {
    const d = new Date(day.slice(0, 7) + '-01T12:00:00Z'); d.setUTCMonth(d.getUTCMonth() - 1);
    const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
    d.setUTCDate(Math.min(Number(day.slice(8)), last)); return d.toISOString().slice(0, 10);
  };
  const from = previousMonthDay(p.from), to = previousMonthDay(currentTo), result = { available: true, from: from, to: to, currentFrom: p.from, currentTo: currentTo, MXN: { received: 0, currentReceived: 0 }, USD: { received: 0, currentReceived: 0 } };
  flows.forEach(r => {
    const currency = String(r[10] || '').trim().toUpperCase(), date = commercialDashboardDay_(r[27]);
    if (!result[currency] || !date) return;
    if (date >= from && date <= to) result[currency].received += commercialDashboardMoney_(r[26]);
    if (date >= p.from && date <= currentTo) result[currency].currentReceived += commercialDashboardMoney_(r[26]);
  });
  ['MXN', 'USD'].forEach(currency => { result[currency].received /= 100; result[currency].currentReceived /= 100; });
  return result;
}
function commercialDashboardActions_(flows, workRows, tickets, p, today, businessRows) {
  const collections = { MXN: { count: 0, amount: 0, rows: [] }, USD: { count: 0, amount: 0, rows: [] } };
  flows.forEach(r => {
    const currency = String(r[10] || '').trim().toUpperCase(), date = commercialDashboardDay_(r[23]);
    if (!collections[currency] || !date || date >= today || date > p.to || r[3] === 'Perdida') return;
    const pending = commercialDashboardMoney_(r[9]) - commercialDashboardMoney_(r[26]);
    if (pending <= 0) return;
    const group = collections[currency]; group.count++; group.amount += pending;
    group.rows.push({ id: String(r[0]), folio: String(r[2] || r[0]).slice(0, 100), date: date, label: String(r[36] || 'Pago del negocio').slice(0, 100), pending: pending / 100, paymentKey: String(r[35] || ''), advisor: String(r[11] || 'Sin asignar').slice(0, 160) });
  });
  const order = (a, b) => a.date.localeCompare(b.date) || a.folio.localeCompare(b.folio);
  ['MXN', 'USD'].forEach(currency => { collections[currency].amount /= 100; collections[currency].rows.sort(order); collections[currency].rows = collections[currency].rows.slice(0, 10); });
  const work = workRows.filter(r => r[3] === 'Pendiente' && (!p.advisor || String(r[9] || '').trim() === p.advisor)).map(r => ({ id: String(r[0]), folio: String(r[2] || r[0]).slice(0, 100), date: commercialDashboardDay_(r[20]), label: String(r[19] || 'Dar seguimiento').slice(0, 160), advisor: String(r[9] || 'Sin asignar').slice(0, 160) })).filter(r => r.date && r.date < today && r.date <= p.to).sort(order);
  const staleDays = 3;
  const stale = tickets.filter(t => ['Resuelto', 'Validación con cliente', 'Cerrado'].indexOf(t.status) < 0 && commercialDashboardDay_(t.createdAt) && commercialDashboardDay_(t.createdAt) <= p.to).map(t => ({ id: String(t.id), folio: String(t.folio || t.id).slice(0, 100), date: commercialDashboardDay_(t.updatedAt || t.createdAt), status: String(t.status || 'Sin estado'), category: String(t.category || 'Sin categoría') })).filter(t => t.date && (new Date(today + 'T12:00:00Z') - new Date(t.date + 'T12:00:00Z')) / 86400000 >= staleDays).sort(order);
  const end=new Date(today+'T12:00:00Z');end.setUTCDate(end.getUTCDate()+6);const through=end.toISOString().slice(0,10);
  const upcoming={MXN:{count:0,rows:[]},USD:{count:0,rows:[]}};
  flows.forEach(r=>{const c=String(r[10]||'').trim().toUpperCase(),date=commercialDashboardDay_(r[23]),pending=number_(r[9])-number_(r[26]);if(!upcoming[c]||r[3]==='Perdida'||pending<=0||!date||date<today||date>through||date>p.to)return;upcoming[c].count++;upcoming[c].rows.push({id:String(r[0]),folio:String(r[2]||r[0]).slice(0,100),date:date,label:String(r[36]||'Pago del negocio').slice(0,100),pending:Math.round(pending*100)/100,paymentKey:String(r[35]||''),advisor:String(r[11]||'Sin asignar').slice(0,160)});});
  ['MXN','USD'].forEach(c=>{upcoming[c].rows.sort(order);upcoming[c].rows=upcoming[c].rows.slice(0,10);});
  const unplanned=(businessRows||[]).filter(r=>['Ganada','Perdida'].indexOf(r[3])<0&&(!p.advisor||(String(r[11]||'').trim()||'Sin asignar')===p.advisor)&&(!String(r[31]||'').trim()||!commercialDashboardDay_(r[32]))).map(r=>({id:String(r[0]),folio:String(r[2]||r[0]).slice(0,100),date:commercialDashboardDay_(r[1]),label:'Completar próxima acción y fecha',advisor:String(r[11]||'Sin asignar').slice(0,160)})).filter(r=>r.date&&r.date<=p.to).sort(order);
  const unassigned=tickets.filter(t=>!String(t.ownerEmail||'').trim()&&['Resuelto','Validación con cliente','Cerrado'].indexOf(t.status)<0).map(t=>({id:String(t.id),folio:String(t.folio||t.id).slice(0,100),date:commercialDashboardDay_(t.createdAt),category:String(t.category||'Sin categoría'),status:String(t.status||'Nuevo')})).filter(r=>r.date&&r.date<=p.to).sort(order);
  return { through: p.to, staleDays: staleDays, collections: collections, work: { count: work.length, rows: work.slice(0, 10) }, tickets: { count: stale.length, rows: stale.slice(0, 10) },upcoming:upcoming,unplanned:{count:unplanned.length,rows:unplanned.slice(0,10)},unassigned:{count:unassigned.length,rows:unassigned.slice(0,10)} };
}
function commercialDashboardAdvisorActivity_(inputs, p, directory, nameOf) {
  const keys = ['work', 'demo', 'opportunity', 'quote', 'won'], rows = new Map(), totals = {}, sources = {}, skippedDates = {};
  function ensure(name) { if (!rows.has(name)) rows.set(name, { name: name, counts: {work:0,demo:0,opportunity:0,quote:0,won:0}, wonAmounts:{MXN:0,USD:0}, wonUnknownCurrency:0 }); return rows.get(name); }
  directory.forEach(person => { const name = String(person.name || '').trim(); if (name && (!p.advisor || name === p.advisor)) ensure(name); });
  keys.forEach(key => {
    const source = inputs[key === 'won' ? 'opportunity' : key]; sources[key] = source.available; totals[key] = 0; skippedDates[key] = 0;
    source.rows.forEach(r => {
      const name = nameOf(r[key === 'quote' ? 10 : (key === 'opportunity' || key === 'won') ? 11 : 9]);
      if (p.advisor && name !== p.advisor) return;
      if (key === 'demo' && r[3] === 'Cancelada') return;
      if (key === 'won' && r[3] !== 'Ganada') return;
      const date = commercialDashboardDay_(r[key === 'demo' ? 13 : 1]);
      if (!date) { skippedDates[key]++; return; }
      if (date < p.from || date > p.to) return;
      const person = ensure(name); person.counts[key]++; totals[key]++;
      if (key === 'won') {
        const currency = String(r[10] || '').trim().toUpperCase();
        if (currency === 'MXN' || currency === 'USD') person.wonAmounts[currency] += commercialDashboardMoney_(r[9]);
        else person.wonUnknownCurrency++;
      }
    });
  });
  rows.forEach(person => { person.wonAmounts.MXN /= 100; person.wonAmounts.USD /= 100; });
  return { sources: sources, rows: Array.from(rows.values()).sort((a,b)=>a.name.localeCompare(b.name,'es')), totals: totals, skippedDates: skippedDates };
}
function buildCommercialDashboard_(ss, input) {
  const p = commercialDashboardParams_(input), today = workToday_(), inRange = d => Boolean(d && d >= p.from && d <= p.to), selected = name => !p.advisor || name === p.advisor;
  const opportunity = commercialDashboardRows_(ss, OPPORTUNITIES_SHEET, OPPORTUNITY_HEADERS.length), demo = commercialDashboardRows_(ss, DEMOS_SHEET, DEMO_HEADERS.length), work = commercialDashboardRows_(ss, WORK_PLAN_SHEET, WORK_PLAN_HEADERS.length);
  demo.rows=demo.rows.map(row=>{const copy=row.slice();copy[3]=normalizeDemoStatus_(row[3]);return copy;});
  const sources = { opportunity: opportunity.available, demo: demo.available, work: work.available, ticket: false }, records = [], names = new Set(), skipped = { opportunity: 0, demo: 0, work: 0, ticket: 0 }, warnings = [];
  const advisorName = value => { const name = String(value || '').trim() || 'Sin asignar'; names.add(name); return name; };
  const add = (type, row, date, name, status, category) => { if (type !== 'ticket' && !selected(name)) return; if (!date) { skipped[type]++; return; } if (inRange(date)) records.push(Object.assign({ type: type, id: String(row[0]), folio: String(row[2] || row[0]).slice(0, 100), date: date, advisor: name, status: String(status || 'Sin estado').slice(0, 100) }, type === 'ticket' ? { category: String(category || 'Sin categoría').slice(0, 120) } : {})); };
  // One inconsistent schedule must not hide demos, work and tickets, or produce
  // an apparently complete partial monetary total. Keep that module unavailable.
  let flows = [];
  try { flows = collectionFinancialRows_(opportunity.rows.filter(r => selected(String(r[11] || '').trim() || 'Sin asignar'))); }
  catch (error) {
    if (error.collectionCode !== 'COLLECTION_PLAN_MISMATCH') throw error;
    sources.opportunity = false;
    warnings.push(String(error.message) + ' Los indicadores de Negociaciones no están disponibles hasta corregir este plan. Los demás módulos se muestran normalmente.');
  }
  const flowById = new Map();
  flows.forEach(r => { const id = String(r[0]); if (!flowById.has(id)) flowById.set(id, []); flowById.get(id).push(r); });
  const amounts = { MXN: { expected: 0, received: 0, projected: 0 }, USD: { expected: 0, received: 0, projected: 0 } };
  (sources.opportunity ? opportunity.rows : []).forEach(r => {
    const name = advisorName(r[11]), payments = flowById.get(String(r[0])) || [], dates = payments.map(x => commercialDashboardDay_(x[23])).filter(inRange).sort();
    if (selected(name)) {
      if (!payments.some(x => commercialDashboardDay_(x[23]))) skipped.opportunity++;
      if (dates.length) add('opportunity', r, dates[0], name, r[3]);
      payments.forEach(x => {
        const due = commercialDashboardDay_(x[23]), received = commercialDashboardDay_(x[27]), currency = String(x[10] || '').trim().toUpperCase();
        if (!inRange(due) && !inRange(received)) return;
        if (!amounts[currency]) { if (warnings.indexOf('Hay negociaciones con moneda sin definir; sus importes no se mezclaron con MXN o USD.') < 0) warnings.push('Hay negociaciones con moneda sin definir; sus importes no se mezclaron con MXN o USD.'); return; }
        const total = commercialDashboardMoney_(x[9]), paid = commercialDashboardMoney_(x[26]);
        if (paid > total) commercialDashboardFail_('Un pago recibido supera el monto de su cobro. Revisa Negociaciones antes de mostrar los totales.');
        if (inRange(due) && String(x[3]) !== 'Perdida') amounts[currency].expected += total - paid;
        if (inRange(received)) amounts[currency].received += paid;
      });
    }
  });
  Object.keys(amounts).forEach(currency => { const a = amounts[currency]; a.projected = (a.expected + a.received) / 100; a.expected /= 100; a.received /= 100; });
  demo.rows.forEach(r => add('demo', r, commercialDashboardDay_(r[13]), advisorName(r[9]), r[3]));
  work.rows.forEach(r => add('work', r, commercialDashboardDay_(r[3] === 'Realizada' ? r[13] || r[20] : r[20] || r[13]), advisorName(r[9]), r[3]));
  const history = ss.getSheetByName('Historial tickets'), ticketSheet = ss.getSheetByName('Tickets');
  let tickets = [];
  if (history && (history.getLastRow() > 1 || !ticketSheet || ticketSheet.getLastRow() < 2)) {
    tickets = ticketReportingRecords_(ticketEvents_(ss)); sources.ticket = true;
    tickets.forEach(t => add('ticket', [t.id, '', t.folio], commercialDashboardDay_(t.createdAt), String(t.ownerName || 'Sin asignar'), t.status, t.category));
  } else if (ticketSheet && ticketSheet.getLastRow() > 1) warnings.push('Tickets tiene registros sin historial confirmado. Solicita revisar la bitácora; no se muestran etapas sin validar.');
  const directory = readAdvisors_(ss); directory.forEach(a => advisorName(a.name));
  // Same activity-date policy as Actividad por asesor in Sheets. Quote history
  // versions are not another quote: the current Cotizaciones registry owns IDs.
  const quote = commercialDashboardRows_(ss, QUOTES_SHEET, QUOTE_HEADERS.length);
  opportunity.rows.filter(r=>selected(String(r[11]||'').trim()||'Sin asignar')&&r[35]).forEach(r=>{
    let plan;try {plan=readCollectionPlan_(r);} catch(_){return;}
    const paid=collectionIncomeSummary_(plan).income, aggregate=number_(r[26]);
    if(collectionCents_(paid)!==collectionCents_(aggregate))warnings.push('Conciliación de '+String(r[2]||r[0])+': Negociaciones muestra '+aggregate.toFixed(2)+' y los pagos confirmados suman '+paid.toFixed(2)+' '+String(r[10]||'')+'. El Dashboard usa los pagos del plan una sola vez, por su fecha real; no suma ambas hojas.'+(aggregate>paid?' Hay ingreso histórico pendiente de vincular; no confirmes otra vez el apartado.':' El resumen acumulado necesita actualizarse; no vuelvas a registrar esos pagos.'));
  });
  const advisorActivity = commercialDashboardAdvisorActivity_({work:work,demo:demo,opportunity:opportunity,quote:quote}, p, directory, advisorName);
  // Drill-through uses the chart's activity-date policy, not expected-payment dates.
  // Only bounded record metadata enters this private projection; no contacts or notes.
  const activityRecords=[];
  [{type:'work',source:work,owner:9},{type:'demo',source:demo,owner:9},{type:'opportunity',source:opportunity,owner:11},{type:'quote',source:quote,owner:10}].forEach(spec=>spec.source.rows.forEach(r=>{
    const name=String(r[spec.owner]||'').trim()||'Sin asignar',date=commercialDashboardDay_(r[spec.type==='demo'?13:1]);
    if(!selected(name)||!inRange(date)||spec.type==='demo'&&r[3]==='Cancelada')return;
    activityRecords.push({type:spec.type,id:String(r[0]),folio:String(r[2]||r[0]).slice(0,100),date:date,advisor:name,status:String(r[3]||'Sin estado').slice(0,100)});
  }));
  activityRecords.sort((a,b)=>b.date.localeCompare(a.date)||a.type.localeCompare(b.type)||a.id.localeCompare(b.id));
  const timeline = commercialDashboardPeriods_(p), bins = new Map(timeline.periods.map(bin => [bin.key, bin]));
  const summary = Object.fromEntries(COMMERCIAL_DASHBOARD_TYPES.map(type => [type, { count: 0, statuses: {} }])), byAdvisor = new Map();
  directory.forEach(a => { const name = String(a.name || '').trim(); if (name && selected(name)) byAdvisor.set(name, { name: name, counts: { opportunity: 0, demo: 0, work: 0, ticket: 0 } }); });
  records.forEach(r => {
    const group = summary[r.type]; group.count++; group.statuses[r.status] = (group.statuses[r.status] || 0) + 1;
    if (r.type !== 'ticket') {
      if (!byAdvisor.has(r.advisor)) byAdvisor.set(r.advisor, { name: r.advisor, counts: { opportunity: 0, demo: 0, work: 0, ticket: 0 } });
      byAdvisor.get(r.advisor).counts[r.type]++;
    }
    bins.get(timeline.key(r.date)).counts[r.type]++;
  });
  const advisorRows = Array.from(byAdvisor.values()).sort((a, b) => a.name.localeCompare(b.name, 'es'));
  const pending = { overdueWork: records.filter(r => r.type === 'work' && r.status === 'Pendiente' && r.date < today).length, upcomingDemos: records.filter(r => r.type === 'demo' && ['Realizada', 'Cancelada', 'No asistió'].indexOf(r.status) < 0).length, openTickets: records.filter(r => r.type === 'ticket' && r.status !== 'Cerrado').length };
  const details = records.sort((a, b) => b.date.localeCompare(a.date) || a.type.localeCompare(b.type) || a.id.localeCompare(b.id));
  const groupTickets = field => { const counts = new Map(); records.filter(r => r.type === 'ticket').forEach(r => counts.set(r[field], (counts.get(r[field]) || 0) + 1)); return Array.from(counts, pair => ({ label: pair[0], count: pair[1] })).sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'es')); };
  const finance = { goals: commercialDashboardGoals_(ss, p), tracker: commercialDashboardTracker_(sources.opportunity ? flows : [], p) };
  const comparison = commercialDashboardComparison_(flows, p, today, sources.opportunity), actions = commercialDashboardActions_(flows, work.rows, tickets, p, today,opportunity.rows);
  return { from: p.from, to: p.to, advisor: p.advisor, today: today, updatedAt: new Date().toISOString(), sources: sources, summary: summary, amounts: amounts, finance: finance, comparison: comparison, actions: actions, advisorActivity:advisorActivity,activityRecords:activityRecords, tickets: { statuses: groupTickets('status'), categories: groupTickets('category') }, pending: pending, advisors: Array.from(names).sort((a, b) => a.localeCompare(b, 'es')), byAdvisor: advisorRows, timeline: { mode: timeline.mode, periods: timeline.periods }, skippedDates: skipped, warnings: warnings, records: details, count: records.length };
}
function commercialDashboardPage_(model, p) {
  const details = (p.recordBasis==='activity'?model.activityRecords||[]:model.records).filter(r => (p.module === 'all' || r.type === p.module)&&(!p.detailStatus||r.status===p.detailStatus)&&(!p.detailCategory||r.category===p.detailCategory)), limit = 20;
  const result=Object.assign({}, model, {module:p.module,detailStatus:p.detailStatus||'',detailCategory:p.detailCategory||'',recordBasis:p.recordBasis||'',total:details.length,offset:p.offset,hasMore:p.offset+limit<details.length,records:details.slice(p.offset,p.offset+limit)});
  delete result.activityRecords;return result;
}
function readCommercialDashboard_(ss, input) {
  const p = commercialDashboardParams_(input);
  return commercialDashboardPage_(buildCommercialDashboard_(ss,p),p);
}
function commercialDashboardApi_(payload) {
  if (!ticketOriginAllowed_(String(payload.returnOrigin || ''))) commercialDashboardFail_('Este sitio no está autorizado para consultar el resumen.', 'DASHBOARD_ORIGIN');
  if (!/^[A-Za-z0-9_-]{8,100}$/.test(String(payload.request || ''))) commercialDashboardFail_('Falta la referencia de consulta.', 'DASHBOARD_FILTER');
  let access; try { access = authorizeRequest_(payload.integrationKey); } catch (_) { commercialDashboardFail_('No se pudo verificar la conexión del equipo. Administración puede revisar la conexión existente.', 'DASHBOARD_ACCESS'); }
  const p = commercialDashboardParams_(payload), ss = SpreadsheetApp.openById(SPREADSHEET_ID), read = () => buildCommercialDashboard_(ss, p);
  const model = typeof commercialCachedRead_ !== 'function' ? read() : commercialCachedRead_('dashboard', access.email || 'team', [p.from, p.to, p.advisor], read, payload.refresh === true);
  const result = commercialDashboardPage_(model,p);
  return Object.assign({ ok: true, request: payload.request }, result);
}
function commercialDashboardResponse_(result, payload) {
  const origin = String(payload.returnOrigin || '');
  if (!ticketOriginAllowed_(origin)) return HtmlService.createHtmlOutput('Origen no autorizado.').setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  return HtmlService.createHtmlOutput(integrationMessageHtml_(Object.assign({ source: 'actipulse-commercial-dashboard', apiVersion: API_VERSION }, result), origin)).setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}
