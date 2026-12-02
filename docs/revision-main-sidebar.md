# Revisión del Main Sidebar

Fecha: 2026-11-16. Alcance: template, clases, navegación, permisos visuales y ciclo de sesión del frontend. No se modificaron permisos en base de datos ni autorización del backend.

## Resultado

Se revisaron 113 enlaces y 109 destinos distintos; todos corresponden a rutas declaradas. Tickets mantiene su guard de sesión en el módulo lazy y sus permisos dedicados comprobados por API. El resto de destinos mantiene sus guards existentes.

### Correcciones aplicadas

- Todos los enlaces de ruta tienen estado activo y `aria-current`, validación de permiso visual, `aria-disabled` y exclusión del orden de tabulación cuando están deshabilitados. Los grupos con rutas abren su rama al navegar.
- Los accesos que antes solo dependían de mostrar la sección también comprueban permiso de ventana, módulo y metadata de nivel administrativo. Un destino inexistente no se habilita. Tickets conserva su permiso dedicado, incluso para el administrador.
- Se bloquean eventos de clic/Enter/Espacio en captura antes de que RouterLink procese un enlace deshabilitado. El guard de ruta y el backend siguen siendo la autoridad de acceso.
- Se corrigió Consumo Agua para un usuario cuyo único permiso sea Mora Medidores; antes el grupo padre podía quedar deshabilitado aunque la opción hija estuviera permitida.
- El acceso Usuarios ya no combina una navegación programática con `routerLink=""`, que podía dirigir a otra pantalla.
- Se limpian los permisos dedicados al cerrar sesión, se ignoran respuestas tardías de usuarios anteriores y se liberan suscripciones/listeners al destruir el componente. Se vuelven a consultar los permisos dedicados tras `permissions-updated`.
- Se conserva la clase base `sidebar-dark-primary` también en el fondo alternativo, se elimina la clase inexistente `fondo1-i` y se aplica contraste activo a todos los submenús, incluyendo etiquetas con `text-warning` o íconos con colores fijos.
- Se corrigieron 22 contadores de grupos según las opciones declaradas. Son cantidades de opciones del template, no cantidades de permisos otorgados.
- Los enlaces operativos cierran el sidebar al seleccionarse en móviles. El foco de teclado es visible y se conservan el buscador y la estructura AdminLTE.

## Comprobaciones

- Compilación Angular de desarrollo satisfactoria.
- 24 pruebas en Chrome Headless aprobadas: sidebar, renderizado, navegación activa, niveles de permiso, cambios de usuario, respuestas tardías y suite existente de AuthGuard.
- UTF-8 estricto validado en 18 archivos del módulo de Tickets y sidebar.
- Auditoría estática de rutas y atributos: sin destinos inexistentes ni enlaces de ruta sin estados accesibles.

```powershell
npm run check:sidebar
npm run check:utf8:tickets
npm run test:sidebar
```

## Observaciones que requieren alcance adicional

- La autorización de interfaz no certifica los permisos de cada API del ERP. Esta revisión no es una auditoría de seguridad completa del backend.
- Las rutas `tthh/entidades` y `tthh/dependencias` aparecen en RRHH y en Gestión Documental. El guard actual exige módulo 12 por su prefijo; el sidebar ahora refleja esa regla. No se cambió la política para otorgar acceso por el módulo 5 sin una definición funcional.
- Balance general/Estado de situación y Estado de resultados tienen accesos repetidos en Contabilidad e Info financiera. Se mantienen ambas ubicaciones; comparten la misma ruta y permiso.
- `index.html` y `angular.json` cargan assets de jQuery/Bootstrap/AdminLTE por más de una vía. No se modificó esa carga global porque también afecta modales y pantallas fuera del sidebar. Conviene tratarla con pruebas de regresión generales del ERP.
- No se realizó un recorrido manual con todas las cuentas institucionales; los casos de permisos se comprobaron con pruebas automatizadas y datos simulados.

## Inventario de destinos

Las opciones repetidas se conservan en el inventario para mostrar las ubicaciones existentes. Las condiciones de ventana/sección propias del template se combinan con la comprobación de ruta; no se amplían permisos.

| Ruta | Opción |
| --- | --- |
| `/clientes` | Clientes |
| `/abonados` | Abonados |
| `/emisiones` | Emisiones |
| `/suspensiones` | Suspensiones |
| `/habilitaciones` | Habilitaciones |
| `/mora-abonados` | Mora Medidores |
| `/rutas` | Rutas |
| `/pliego` | Pliego tarifario |
| `/pliego24` | Nuevo Pliego |
| `/trazabilidad` | Trazabilidad GPS |
| `/facturacion` | Facturación |
| `/fecfactura` | Exportar |
| `/generadorxml` | Generar |
| `/facturas` | Planillas |
| `/catalogoitems` | Productos |
| `/usoitems` | Usos de los productos |
| `/rubros` | Rubros (planillas) |
| `/aguatramite` | Trámites de agua |
| `/ctramites` | Trámites externos |
| `/atencion/tickets` | Tickets y atención |
| `/reclamos` | Reclamos |
| `/ccertificaciones` | Certificaciones |
| `/recaudaciones` | Cobros |
| `/transferencias` | Transferencias |
| `/anulaciones-bajas` | Anulaciones y bajas |
| `/convenios` | Convenios de Pago |
| `/ntacredito` | Notas de crédito |
| `/cajas` | Cajas |
| `/categorias` | Categorías |
| `/ptoemision` | Establecimientos |
| `/estadom` | Estado de los medidores |
| `/intereses` | Intereses |
| `/nacionalidades` | Nacionalidades |
| `/novedades` | Novedades |
| `/tpidentificas` | Tipos de identificación |
| `/tipopago` | Tipos de pago |
| `/tpreclamos` | Tipos de reclamo |
| `/ubicacionm` | Ubicación medidores |
| `/cuentas` | Cuentas |
| `/asientos` | Diario general |
| `/bancos` | Control de bancos |
| `/sinafip` | SINAFIP |
| `/niifcuentas` | Plan de cuentas NIIF |
| `/estsituacion` | Balance general |
| `/estresultados` | Estado de resultados |
| `/beneficiarios` | Beneficiarios |
| `/egresos` | Egresos |
| `/regrecauda` | Recaudación |
| `/retenciones` | Retenciones |
| `/preingresos` | Presupuesto de ingresos |
| `/pregastos` | Presupuesto de gastos |
| `/certipresu` | Certificar |
| `/reintegradas` | Reintegrar |
| `/tramipresu` | Trámites presupuestarios |
| `/reformas` | Reformas |
| `/clasificador` | Clasificador |
| `/comprobacion` | Balance comprobación |
| `/estsituacion` | Estado de situación |
| `/estresultados` | Estado de resultados |
| `/flujoefectivo` | Flujo del efectivo |
| `/ejecupresup` | Ejecución presupuestaria |
| `/unicostos` | Costos |
| `/estrfunc` | Estructura Funcional |
| `/ifinan` | Instituciones Financieras |
| `/th-dashboard` | Resumen ejecutivo |
| `/personal` | Listado de empleados |
| `/th-leave` | Horarios, turnos y vacaciones |
| `/th-actions` | Documentación legal y acciones |
| `/th-vacancies` | Vacantes |
| `/th-candidates` | Candidatos y filtros |
| `/th-interviews` | Entrevistas y pruebas |
| `/th-onboarding` | Onboarding e inducción |
| `/th-training` | Planes de formación |
| `/th-performance` | Evaluación de desempeño |
| `/th-career` | Carrera y sucesión |
| `/th-mentoring` | Mentoría y coaching |
| `/th-payroll` | Nómina |
| `/th-benefits` | Beneficios sociales |
| `/th-incentives` | Incentivos y reconocimientos |
| `/th-climate` | Clima laboral y encuestas |
| `/th-wellbeing` | Programas de bienestar |
| `/th-conflicts` | Conflictos y mediación |
| `/th-audit` | Auditorías y reportes legales |
| `/tthh/entidades` | Políticas / entidades |
| `/tthh/dependencias` | Estructura y dependencias |
| `/cv-clientes` | C.V. Clientes |
| `/cv-facturas` | C.V. Facturas |
| `/cv-abonados` | C.V. Abonados |
| `/cv-rubros` | C.V. Rubros |
| `/remision` | Remisión |
| `/condonaciones` | Solicitar exoneración |
| `/condonaciones-pendientes` | Aprobar exoneraciones |
| `/documentos` | Documentos de respaldo |
| `/reportesjr` | Cargar Reportes |
| `/admin/configuracion-impresion` | Configuracion de impresion |
| `/admin/access-control` | Accesos y permisos |
| `/admin/correos` | Administracion de Correos |
| `/admin/mobile-apk` | Versiones APK Mobile |
| `/admin/auditoria-peticiones` | Auditoría de peticiones |
| `/gd/dashboard` | Dashboard |
| `/gd/documentos` | Documentos |
| `/gd/inbox` | Bandeja |
| `/gd/alerts` | Alertas |
| `/gd/case-files` | Expedientes |
| `/gd/settings/system` | Sistema |
| `/gd/settings/ccd` | CCD |
| `/gd/settings/trd` | TRD |
| `/tthh/entidades` | Entidades (TTHH) |
| `/gd/settings/document-types` | Tipos de documento |
| `/tthh/dependencias` | Dependencias (TTHH) |
| `/gd/my-profile` | Mi Perfil GD |
| `/tabla4` | Comprobantes SRI |
| `/definir` | Firma Electrónica |
