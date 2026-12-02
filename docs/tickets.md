# Tickets y atenci?n ciudadana ? interfaz Angular

Fecha: 2026-11-16. N?cleo de interfaz implementado sobre el backend `ticket_core`.

## Acceso y recorrido

En el m?dulo comercial, abrir **Tickets y atenci?n** en el men? lateral. Tambi?n se puede abrir `/atencion/tickets` con sesi?n WEB v?lida. El men? no utiliza el permiso de la ventana hist?rica Reclamos: el backend eval?a los permisos dedicados de tickets. Un usuario sin permiso recibe un mensaje y no carga la bandeja.

- `/atencion/tickets`: bandeja paginada en servidor, 20 filas, enlaces al detalle y registro, estados de carga/error/vac?o y recarga.
- `/atencion/tickets/nuevo`: canal, tipo real del cat?logo, solicitante, descripci?n y direcci?n opcional. Validaci?n de campos y l?mites coherentes con backend. Registro sin pedir datos de resoluci?n.
- `/atencion/tickets/:id`: datos de solicitud y responsable, fechas en zona UTC-05, cronolog?a paginada, motivo y soluci?n de cada evento.
- Supervisores: asignaci?n a usuarios habilitados y acciones de estado acordes al estado vigente, con motivo obligatorio y soluci?n al resolver. Operadores ven detalle e historial sin formularios de supervisi?n.

La identidad se obtiene de la sesi?n existente mediante JwtInterceptor. El endpoint nuevo `GET /api/v1/tickets/opciones` entrega tipos y permisos efectivos; solo supervisores reciben una lista m?nima de responsables (ID/nombre). No se consulta el directorio completo de usuarios ni se crean permisos desde Angular.

## Reintentos y concurrencia

El registro genera una clave idempotente segura y conserva la solicitud enviada al reintentar un fallo incierto (red/servidor). Se bloquea doble env?o y se congelan los campos en ese caso para reintentar con el mismo cuerpo y clave. La intenci?n se conserva en memoria mientras la p?gina siga abierta; no recargar ni salir si se desconoce el resultado. No se guarda el solicitante ni la descripci?n en almacenamiento del navegador. Si se pierde la p?gina despu?s de un fallo incierto, consultar primero la bandeja antes de registrar otra vez.

Asignaci?n/transiciones env?an la versi?n del ticket. Un 409 bloquea nuevos comandos hasta actualizar el detalle. Un fallo de red/servidor tambi?n exige verificar el resultado; no se reintentan autom?ticamente escrituras de estado. Las respuestas y notas se muestran como texto, sin HTML proporcionado por usuarios.

WritePermissionInterceptor delega las escrituras de la ruta exacta `/api/v1/tickets` y sus hijos a la autorizaci?n del backend. ServiceErrorInterceptor conserva esta pantalla ante fallos de red para que el reintento idempotente sea posible. El resto del ERP mantiene su comportamiento.

## Puesta en marcha

1. Recompilar/reiniciar el backend para incluir `/opciones`. El perfil local y las tablas del n?cleo ya fueron preparados; no repetir la migraci?n existente.
2. Iniciar el frontend con `npm start`. En desarrollo usa `environment.API_URL` (actualmente localhost:9080).
3. Iniciar sesi?n con un usuario habilitado en ticket_core_permiso; el administrador ID 1 fue habilitado en la base local.
4. Abrir Tickets y atenci?n, registrar una solicitud de prueba, asignar, iniciar atenci?n, resolver con soluci?n, cerrar y reabrir con motivo. Verificar la cronolog?a despu?s de cada operaci?n.

No se ha verificado un recorrido manual autenticado contra el proceso backend actualmente en ejecuci?n. La compilaci?n, pruebas de componentes/plantillas en navegador headless y pruebas de API del backend son validaciones distintas del E2E en el entorno del usuario.

## Validaci?n

```powershell
node ./node_modules/@angular/cli/bin/ng.js build --configuration development --output-path dist/tickets-validation
node ./node_modules/@angular/cli/bin/ng.js test --configuration=tickets --watch=false --browsers=ChromeHeadless
```

12 pruebas de frontend aprobadas: contratos HTTP, clave idempotente, reintento y doble env?o, validaciones, transiciones ofrecidas, conflicto, interceptores y renderizado de plantillas para operador. El backend incorpora dos pruebas adicionales de opciones: rechazo sin identidad y ocultaci?n de responsables a operadores.

El comando test utiliza un punto de entrada aislado (`tests/tickets.main.ts`) para no cargar las suites ajenas al m?dulo. Los logs locales est?n bajo `dist/tickets-tests.log` y `dist/tickets-build.log`. Node 24 instalado produce una advertencia de compatibilidad con Angular 14; no se actualiz? el stack del proyecto.

## Alcance pendiente

SLA, filtros avanzados que requieran nuevos endpoints, actuaciones de campo, adjuntos, colaboradores/materiales, reportes y OpenWA pertenecen a las fases siguientes. Los reclamos hist?ricos siguen disponibles en su opci?n original y no se migran desde estas pantallas.

## Sidebar y UTF-8

La entrada Tickets se encuentra dentro de Trámites y consulta el permiso dedicado en el backend. El grupo permanece accesible para usuarios habilitados solo en Tickets.

Ejecutar `npm run check:utf8:tickets` para validar los bytes UTF-8 y detectar caracteres de reemplazo o patrones de texto corrupto en el módulo y el sidebar. `.editorconfig` e `index.html` también declaran UTF-8.
