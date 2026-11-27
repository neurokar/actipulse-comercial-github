# Pruebas de la distribución

## Comprobaciones locales

```sh
npm test
npm run build
```

Se valida la sintaxis del servicio y de los módulos de JavaScript del HTML, el documento inline de Clientify, las funciones de entrada únicas, la configuración privada del documento, las funciones de precarga vacías y la normalización de demos canceladas. También se buscan correos reales, URL de implementaciones, documentos y contactos reales, claves reconocibles y archivos de datos dentro de los archivos publicables.

El análisis estático no demuestra por sí solo que una instalación tenga permisos, cuotas o credenciales válidas.

## Después de configurar y publicar

Usa un documento y un contacto de pruebas; no se incluyen registros de pruebas reales en el repositorio.

- **Cotización:** guardar, reintentar la misma referencia, comprobar una sola fila y nota, descargar y abrir el PDF.
- **Negociación:** guardar, editar datos de seguimiento y comprobar que se conserva el folio.
- **Pagos:** confirmar un abono parcial con importe y fecha explícitos; reintentar el mismo pago y comprobar que el ingreso no se suma otra vez. Verificar pendiente comercial y saldo de Cobranza por separado.
- **Demo:** guardar con y sin enlace de videollamada, reintentar y comprobar un solo registro y nota. Cancelar una demo de prueba y verificar que no aparezca como activa en actividad por asesor.
- **Plan de trabajo:** registrar seguimiento y verificar fila, folio y nota del contacto.
- **Tickets:** crear, buscar por folio, cambiar etapa y responsable, registrar solución y cierre; comprobar historial y persona que realizó el cambio.
- **Dashboard y Sheets:** usar el mismo rango de fechas y asesor; comparar actividad, ingresos y estados bajo las mismas reglas del indicador.
- **Limpiar captura:** vaciar cada formulario, comprobar nuevo folio y ausencia de modificaciones a registros ya guardados.
- **Interfaz:** comprobar navegación, avisos visibles, botones, filtros y PDF en escritorio y móvil.

## Alcance

El paquete se prepara fuera de producción. Ejecutar las comprobaciones locales y generar los archivos no envía registros, notas ni correos y no modifica Sheets.
