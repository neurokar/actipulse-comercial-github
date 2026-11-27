# Instalación y actualización

## 1. Configuración privada en Apps Script

Abre el Apps Script vinculado a tu documento de Google Sheets o crea uno vinculado a un documento vacío para una instalación nueva. Pega todo `apps-script/Codigo.gs` en `Código.gs`.

El contenido comienza con comentarios y JavaScript, nunca con `<!doctype html>`. Pegar el HTML en un archivo `.gs` produce `Unexpected token '<'`.

En Configuración del proyecto → Propiedades del script configura:

| Propiedad | Contenido | Dónde se utiliza |
| --- | --- | --- |
| `SPREADSHEET_ID` | ID del documento de Google Sheets de esta instalación. | Apertura del documento por el servicio. Es obligatorio. |
| `CLIENTIFY_API_KEY` | API Key privada de Clientify. | Importación de contactos y creación de notas desde el servidor. |
| `INTEGRATION_SECRET` | Clave privada de integración del equipo. | Acceso a consultas privadas según los permisos existentes. Es distinta de la API Key. |
| `AUTHORIZED_USERS` | Correos autorizados separados por coma, si se utiliza ese método. | Validación de acceso. |
| `AUTHORIZED_DOMAINS` | Dominios autorizados separados por coma, si se utiliza ese método. | Validación de acceso. |
| `TICKETS_ALLOWED_ORIGINS` | Origen HTTPS de la landing, sin rutas; separa varios con comas. | Respuestas de tickets al sitio publicado. |

No copies valores privados al código, al HTML, al README, a capturas ni al repositorio. Para una actualización conserva las propiedades privadas del proyecto existente y agrega `SPREADSHEET_ID`, porque esta copia ya no lleva el ID fijo en el código.

El manifiesto `appsscript.json` indica V8 y `America/Mexico_City`. En un proyecto existente conserva sus servicios y ajustes; no reemplaces su manifiesto sin revisar esas diferencias.

## 2. Hojas y directorios

Para una instalación nueva ejecuta `setupCotizaciones()` con la cuenta administradora y acepta los permisos necesarios. Crea la estructura de hojas y paneles. En una instalación existente respalda el documento antes de ejecutar configuraciones que modifiquen su estructura o formato.

Completa en el documento privado:

- **Asesores:** activo, nombre, correo y datos de contacto necesarios.
- **Catálogo:** productos, precios con IVA e identificadores compatibles con los productos de la interfaz.
- **Paquetes:** composición y precio final; conserva las claves `basic`, `extended`, `full` y los identificadores de dispositivo si utilizas esos paquetes.
- **Financiamiento:** dispositivo, plazo, enganche y total del plan. La interfaz toma las opciones de los planes cargados.
- **Promociones:** condiciones y vigencia, cuando corresponda.
- **Metas comerciales:** importes, producto, asesor, moneda y mes de la operación.
- **Usuarios tickets:** personas y roles autorizados. Esta distribución no agrega personas reales ni concede roles CX por nombre.

Si usarás tickets, configura al menos un rol CX y ejecuta `activarTickets()` desde Apps Script con la cuenta administradora. Revisa las políticas con `publicarPermisosTickets()` después de modificar personas o roles. La creación y el seguimiento conservan el comportamiento de la versión base; este empaquetado no redefine su modelo de acceso.

Ejecuta `activarModoRapido()` una vez para habilitar el procesamiento posterior de paneles y notas. Revisa las ejecuciones y los disparadores del proyecto. Una nota pendiente no equivale a una nota confirmada en Clientify.

## 3. Publicar el servicio

Implementar → Nueva implementación → Aplicación web. Selecciona la cuenta ejecutora y el acceso apropiados para tu instalación. Copia la URL terminada en `/exec`.

Para actualizar un servicio existente usa Gestionar implementaciones → Editar → Nueva versión. Conserva la URL si no cambió la implementación.

## 4. Generar el HTML para Clientify

Desde la raíz de este repositorio:

```sh
cp config.example.json config.local.json
```

En `config.local.json` completa:

- `appsScriptUrl`: implementación publicada terminada en `/exec`.
- `contractUrl`: herramienta de contratos.
- `salesManualUrl`: manual de ventas.
- `commercialPanelUrl`: enlace al panel de Sheets.

Las URL deben ser HTTPS, sin credenciales, parámetros ni fragmento. Usa el enlace base del documento si es necesario. La configuración acepta solo esas URL, no claves.

Para personalizar datos fiscales y bancarios sin guardarlos en Git:

```sh
mkdir -p local
cp web/interfaz.html local/interfaz.html
```

Edita únicamente la copia `local/interfaz.html` para completar los campos marcados `POR CONFIGURAR` y los datos de contacto de empresa que desees mostrar. Genera desde esa copia privada:

```sh
node scripts/build.mjs config.local.json local/interfaz.html
```

Si no necesitas esa personalización:

```sh
npm run build:local
```

Pega **todo** `dist/CLIENTIFY.html` en el bloque de HTML completo de la landing de Clientify, publica y recarga. No necesitas pegar por separado scripts adicionales de esta entrega. El HTML contiene el iframe y la interfaz completa; Apps Script conserva los datos y las integraciones.

Los archivos de `local/`, `dist/`, `config.local.json`, credenciales, archivos `.env` y exportaciones de datos están excluidos de Git.

## 5. Comprobar después de publicar

Sigue [la lista de pruebas](PRUEBAS.md). Usa datos ficticios identificados como prueba en un documento y contacto de pruebas. Comprueba por separado la confirmación de Sheets y la nota de Clientify; conserva el ID del registro al reintentar para validar la prevención de duplicados.
