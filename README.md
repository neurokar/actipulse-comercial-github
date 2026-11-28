# Herramienta comercial Actipulse

Interfaz para Clientify y servicio de Google Apps Script, separados del resto de los proyectos. Basada en la entrega 77, API `2026.11.27.4`.

Incluye cotizaciones y PDF, negociaciones, abonos y complementos, tracker comercial, demos, plan de trabajo, tickets y dashboard general.

## Archivos principales

| Archivo | Uso |
| --- | --- |
| `clientify/CLIENTIFY.html` | HTML completo de plantilla para la landing de Clientify; contiene la interfaz en un iframe con `srcdoc`. |
| `web/interfaz.html` | Documento de la interfaz para editar y generar el HTML completo. |
| `apps-script/Codigo.gs` | Servicio completo; se pega en el archivo de código de Apps Script. |
| `apps-script/appsscript.json` | Manifiesto mínimo con motor V8 y zona horaria de Ciudad de México. |
| `config.example.json` | Ejemplo público de URL, sin una implementación real. |
| `docs/INSTALACION.md` | Configuración, publicación y actualización. |
| `docs/PRUEBAS.md` | Verificación local y lista de pruebas después de publicar. |

## Qué se retiró

La distribución no incluye registros comerciales, archivos de QA de clientes, respaldos de Sheets, contactos reales, claves, ID del documento, implementación web de producción, cuentas bancarias, datos fiscales, teléfonos, directorio de asesores, metas ni tarifas de la operación. Los identificadores de producto y los catálogos de clasificación de tickets se conservan como parte del programa.

Las funciones que antes precargaban tarifas y metas históricas no escriben datos en esta distribución. Los importes iniciales del cotizador están en cero, sin planes financieros locales; deben configurarse en Sheets antes de cotizar. No publiques esta plantilla como sustitución directa de una instalación configurada.

## Preparar una instalación

Requiere Node.js 20 o posterior solo para validar y generar archivos; no hay dependencias de npm que instalar.

```sh
cp config.example.json config.local.json
```

Completa las URL en `config.local.json`, que está excluido de Git. No pongas claves en ese archivo.

```sh
npm test
npm run build:local
```

Publica el contenido íntegro de `dist/CLIENTIFY.html` en Clientify y el de `dist/Codigo.gs` en Apps Script, siguiendo [la instalación](docs/INSTALACION.md). `dist/` se excluye de Git para mantener las URL locales fuera del repositorio.

## Subir a GitHub

La carpeta tiene su propio repositorio Git. Ejecuta estos comandos dentro de esta carpeta, nunca desde la carpeta padre. Comprueba el destino con `git remote -v`.

Si empiezas desde el ZIP descargado, ejecuta primero `git init -b main` dentro de la carpeta extraída.

```sh
git status --short
git add .
git diff --cached --stat
git commit -m "Actualizar herramienta comercial"
```

Si `origin` ya apunta a tu repositorio de GitHub, envía la actualización:

```sh
git pull --rebase origin main
git push origin main
```

Solo para una instalación que todavía no tiene remoto: crea un repositorio vacío en GitHub, copia su URL y ejecuta:

```sh
git remote add origin URL_DEL_REPOSITORIO
git push -u origin main
```

También puedes agregar esta carpeta como repositorio local en GitHub Desktop y publicar desde ahí. No agregues las carpetas del proyecto anterior ni exportaciones de Sheets. El archivo ZIP entregado contiene los archivos públicos de esta carpeta y no incluye el historial `.git`.

## Límites de esta entrega

La validación local comprueba sintaxis, empaquetado, ausencia de datos detectables y reglas puntuales de la distribución. No sustituye pruebas de guardado en una instalación configurada. Preparar el repositorio no publica cambios en Clientify, Apps Script, Sheets ni GitHub.
