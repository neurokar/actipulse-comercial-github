# Estructura y mantenimiento

## Interfaz

`web/interfaz.html` contiene los estilos, imágenes de producto incrustadas y diez módulos de JavaScript de la entrega base. No necesita un servidor Node para funcionar en Clientify. Las bibliotecas de generación de PDF se descargan por HTTPS cuando se solicita un PDF.

`clientify/CLIENTIFY.html` es la versión completa sin configuración privada, con la interfaz dentro de `iframe srcdoc`. Los estilos y el código permanecen juntos. `scripts/build.mjs` genera una copia con las URL locales en `dist/`.

## Servicio

`apps-script/Codigo.gs` reúne el receptor, catálogo, cotizaciones, tickets, evidencias, paneles de Sheets, tracker, gestión de negocios, actividad por asesor, guía, Inicio y dashboard. Tiene un único `doGet` y un único `doPost`.

Los datos operativos viven en el documento indicado por la propiedad privada `SPREADSHEET_ID`. Clientify se consulta desde el servidor con `CLIENTIFY_API_KEY`; la API Key nunca forma parte del HTML.

## Configuración y datos

La copia para GitHub no precarga tarifas, planes financieros, metas históricas ni asesores reales. Las clasificaciones de tickets, estados de flujo, encabezados y reglas de cálculo sí forman parte del código.

No se incluyen pruebas históricas de producción, resultados de QA con nombres de personas, archivos originales de clientes ni respaldos. Las comprobaciones de esta distribución usan únicamente constantes y ejemplos sintéticos.

## Flujo de cambios

1. Edita la interfaz fuente o el servicio.
2. Ejecuta `npm test`.
3. Regenera la plantilla con `npm run build` para comprobar el empaquetado.
4. Para despliegue, usa la configuración local excluida de Git.
5. Publica una nueva versión del servicio y el HTML según el cambio.
6. Prueba con datos ficticios antes de usar la instalación de trabajo.

Si editas `web/interfaz.html`, actualiza también `clientify/CLIENTIFY.html`: se puede regenerar copiando `dist/CLIENTIFY.html` después de un build con `config.example.json`, nunca con la configuración local. El verificador detecta diferencias entre la interfaz fuente y la plantilla empaquetada.
