# Bitácora — Proyecto Cuaderno

Cada sesión agrega una entrada al final: fecha y hora, qué hizo, qué sigue y problemas.

## Preguntas para Edgar

(Ninguna por ahora.)

## Entradas

### 2026-12-06 23:58 (hora de Ciudad de México) — Preparación

- Se crearon CLAUDE.md (instrucciones), PENDIENTES.md y esta bitácora.
- Sigue: P0, estructura base.

### 2026-12-07 00:30 (hora de Ciudad de México) — P0. Estructura base

**Qué se hizo**
- `index.html` de una sola página con barra superior (título, botón Regresar, etiqueta "Demo"), área de contenido y barra de navegación de 5 secciones: Mi día, Grupos, Evaluar, Planear y Más. En celular va abajo; desde 900 px de ancho se vuelve barra lateral.
- `js/app.js`: cambio de pantallas por la dirección (`#/hoy`, `#/lista/2B`…), con registro de pantallas (`Cuaderno.registrar`), avisos flotantes, menús con etiqueta automática "Próximamente", íconos SVG, pantalla de "no encontrada", manejo de errores y foco accesible al cambiar de pantalla.
- `js/pantallas/`: un archivo por pantalla. Quedan **terminados** los menús de Evaluar, Planear y Más, "Instalar en el celular" (instrucciones Android/iPhone) y "Acerca de esta demostración". Entrada, Mi día y Grupos quedan en versión provisional para P2, P3 y P4.
- `css/estilos.css`: diseño para celular primero, letra de 18 px, botones de 52 px o más, azul `#1F4E79`.
- PWA: `manifest.webmanifest`, `sw.js` ("primero la red, si no hay internet usa la copia") e íconos con el texto "Proyecto Cuaderno" (192, 512, maskable y Apple). Se agregó `.nojekyll` para GitHub Pages.
- `herramientas/revisar.js`: revisión automática con Playwright (errores de consola y red, desbordamiento a lo ancho, botones de menos de 44 px y capturas a 390 px y 1280 px).
- README con instrucciones para activar GitHub Pages, instalar en el celular y agregar pantallas.

**Verificación**
- 9 rutas × 2 tamaños sin errores de consola ni desbordamiento. Revisé capturas a 390 px y escritorio.
- Chrome no reporta errores de instalación ni avisos del manifiesto. Con la red apagada la página abre desde la copia guardada.
- Probado el flujo: Entrada → Mi día → Más → Instalar → Regresar.

**Qué sigue:** P1, datos de ejemplo (`js/datos.js`).

**Problemas:** ninguno. Nota para las siguientes sesiones: cada pantalla nueva debe agregarse a `index.html` y a la lista `ARCHIVOS` de `sw.js` (y subir `VERSION`).
