# Bitácora — Proyecto Cuaderno

Cada sesión agrega una entrada al final: fecha y hora, qué hizo, qué sigue y problemas.

## Preguntas para Edgar

1. **Regla de redondeo para la boleta (P8):** la maqueta anota 5 si el promedio es menor que 6 y, de 6 en adelante, redondea al entero más cercano (7.5 → 8). ¿Así lo hacen en tu escuela o prefieres otra regla (por ejemplo, truncar)?
2. **"No entregó" (P7/P8):** en el cálculo cuenta como 5. ¿Te parece bien o prefieres que no cuente?
3. **PDA de la planeación de ejemplo (P10):** no encontré en línea el texto oficial del PDA de Tecnología 2° para el contenido "Usos e implicaciones de la energía en los procesos técnicos", así que el Word lo marca como "redactado como ejemplo". Si me pasas el PDA exacto de tu Programa sintético (o el de tu programa analítico), lo cambio en `js/planeacion-ejemplo.js` y se vuelve a generar el Word. También conviene que confirmes el campo formativo (puse "De lo Humano y lo Comunitario") y la metodología (Aprendizaje Servicio).
4. **Precio (P13):** la pantalla muestra "$99 MXN al mes, precio de prueba" y no dice si incluye IVA. En México el precio al público debe mostrarse con impuestos incluidos; para la app real conviene decidir si $99 ya trae IVA. También quedan por decidir (no los puse para no prometer nada): ¿habrá prueba gratis o un plan gratuito limitado (por ejemplo, solo pase de lista)? ¿pago anual con descuento? ¿precio para escuelas completas?
6. **Porcentaje de asistencia (P18):** en "Mis grupos reales" el porcentaje cuenta asistencias, retardos y faltas justificadas (la justificada no lo baja), y solo cuenta los días en que el alumno ya estaba en la lista. ¿Así lo manejan en tu escuela? ¿Cuentan "3 retardos = 1 falta" o algún mínimo (por ejemplo, 80 %) para tener derecho a evaluación? Si me dices la regla, la agrego.
7. **Calificaciones con grupos reales (P19):** la fase 2 guarda grupos, alumnos y asistencia reales, pero los criterios, la captura de calificaciones y el trimestre siguen funcionando solo con la demostración. Por eso el Excel de P19 exporta la asistencia real (las calificaciones de la demostración ya se descargan en "Calificación del trimestre"). ¿Quieres que agregue un pendiente para capturar calificaciones con los grupos reales? Ayudaría también al reporte para papás (P20), que pide calificación parcial y trabajos sin entregar.
8. **Calendario escolar (P22):** el calendario de ejemplo (ciclo 2026-2027) es ficticio y aproximado: trimestres del 31 ago al 27 nov, del 30 nov al 12 mar y del 15 mar al 15 jul; CTE el último viernes de cada mes; vacaciones del 21 dic al 6 ene y del 22 mar al 2 abr. Cuando salga el calendario oficial, ¿quieres que lo ponga como ejemplo? (Cada maestro también puede cambiarlo en la app.)
5. ~~**Activar GitHub Pages**~~ — **Resuelta:** ya está activo. Enlace final: <https://garyto88.github.io/proyecto-cuaderno/> (revisado en vivo en P16b, 7 de diciembre de 2026).

## Entradas

### 2026-12-06 23:58 (hora de Ciudad de México) — Preparación

- Se crearon CLAUDE.md (instrucciones), PENDIENTES.md y esta bitácora.
- Sigue: P0, estructura base.

### 2026-12-07 00:08 (hora de Ciudad de México) — P0. Estructura base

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

### 2026-12-07 00:11 (hora de Ciudad de México) — P1. Datos de ejemplo

**Qué se hizo**
- `js/datos.js` con `window.Datos`: escuela ficticia (Secundaria Técnica Ejemplo, ciclo 2026-2027, segundo trimestre), docente genérico ("Docente de ejemplo"), asignatura Tecnología (Electrónica).
- 3 grupos: 1° A (28 alumnos), 2° B (27) y 3° A (26). Nombres inventados combinando nombres y apellidos comunes con un sorteo con semilla (siempre salen iguales, sin repetidos), ordenados como lista oficial.
- Horario semanal (10 sesiones de lunes a viernes), criterios (prácticas 40 %, proyecto 30 %, participación 15 %, cuaderno 15 %) y escala de 4 niveles (Destacado, Logrado, En proceso, Requiere apoyo) con su equivalencia de 5 a 10.
- 8 actividades por grupo con temas reales de Electrónica (multímetro, ley de Ohm, Arduino…). La última de cada grupo queda **sin calificar** para la captura rápida. Algunas entregas faltantes (`null` = no entregó).
- Asistencias de las últimas 8 semanas **calculadas a partir de la fecha de hoy**, respetando fines de semana, suspensiones, Consejo Técnico y vacaciones (calendario aproximado). Así los avisos siempre tienen sentido aunque la demo se abra otro día.
- Casos fijos de riesgo: 3 alumnos de 2° B y 1 de 1° A con 3 faltas seguidas; 1 alumno de 3° A con buena asistencia pero calificaciones bajas.
- Funciones de consulta: `clasesDelDia`, `diaDeTrabajo` (si hoy no hay clases, da el siguiente día de clases), `faltasSeguidas`, `alumnosConFaltasSeguidas`, `valorNumerico`, nombres en formato de lista y corto, fechas en español.
- `herramientas/validar-datos.js`: prueba los datos simulando 5 fechas (día normal, sábado, Navidad, regreso de vacaciones y marzo).

**Verificación:** validador sin fallos en las 5 fechas; en el navegador carga sin errores; revisión de las 9 pantallas a 390 px y escritorio sin problemas.

**Qué sigue:** P2, pantalla de entrada.

**Problemas / notas:** cada alumno tiene un "perfil" interno solo para generar datos creíbles; las pantallas (P9) deben calcular los niveles con asistencia y calificaciones, no mostrar ese campo.

### 2026-12-07 00:11 (hora de Ciudad de México) — P2. Pantalla de entrada

**Qué se hizo:** `js/pantallas/entrada.js` con logotipo provisional, nombre, lema, tres beneficios en tarjetas (pase de lista, calificaciones automáticas, planeaciones en Word), botón grande "Probar la demostración" (lleva a Mi día, sin contraseña), aclaración de que es maqueta con datos inventados y de que el nombre es provisional. Sin barras de navegación en esta pantalla.

**Verificación:** sin errores a 390 px y en escritorio; en celular el botón queda visible sin desplazar la pantalla.

**Qué sigue:** P3, Mi día.

**Problemas:** ninguno.

### 2026-12-07 00:14 (hora de Ciudad de México) — P3. Mi día

**Qué se hizo**
- `js/pantallas/hoy.js`: saludo según la hora ("Buenos días, profe"), fecha, trimestre y resumen ("Hoy tienes 2 clases y 4 avisos").
- Clases del día en orden de horario: hora, grupo (con su color), aula y número de alumnos; etiqueta **Ahora** o **Terminó** según la hora real; botones "Pasar lista" (`#/lista/<grupo>`) y "Calificar" (`#/captura/<grupo>`). Si el grupo ya tiene lista de hoy, el botón cambia a "✓ Lista tomada" (listo para cuando exista P5).
- Si hoy no hay clases (fin de semana, vacaciones o suspensión), lo dice y muestra el próximo día de clases.
- Avisos calculados con los datos: faltas seguidas por grupo con nombres (ej. "3 alumnos de 2° B con 3 faltas seguidas"), actividades sin calificar y alumnos que deben 2 trabajos o más, cada uno con su botón.
- Núcleo (`js/app.js`): las rutas planeadas que aún no existen (grupo, lista, criterios, captura, trimestre, apoyo, planeación, exámenes, precios) muestran "Próximamente" en vez de "No encontrada". El botón Regresar acepta `'atras'` (vuelve a la pantalla anterior o, si se entró directo, a Mi día).

**Verificación:** simulé lunes 10:45 (una clase "Terminó" y otra "Ahora") y sábado (muestra el lunes siguiente); 10 rutas a 390 px y escritorio sin errores; probé "Ver grupo" → Regresar.

**Qué sigue:** P4, Mis grupos (incluye la pantalla de un grupo, `#/grupo/<id>`, a la que enlaza "Ver grupo").

**Notas para siguientes pendientes:** P5 debe usar la ruta `lista/<grupoId>` y guardar la lista del día en `Datos.asistencias[grupoId]` con la fecha de hoy, para que Mi día marque "Lista tomada". P7 debe aceptar `captura` sin parámetro y `captura/<grupoId>`.

### 2026-12-07 00:16 (hora de Ciudad de México) — P4. Mis grupos

**Qué se hizo** (`js/pantallas/grupos.js`)
- **Mis grupos** (`#/grupos`): tarjeta por grupo con horario de la semana, número de alumnos, % de asistencia y alumnos con faltas seguidas (en rojo si hay); botones "Ver alumnos" y "Pasar lista". Al final, tarjeta "¿Tienes tu lista en Excel?" con el botón **Importar alumnos desde Excel**.
- **Detalle del grupo** (`#/grupo/<id>`, al que enlaza "Ver grupo" de Mi día): cifras, botones Pasar lista y Calificar, buscador (ignora acentos) y lista de alumnos con número, nombre en formato de lista, faltas y marcas "3 faltas seguidas" o "Debe N trabajos".
- **Importar desde Excel** (`#/importar`, simulado): 3 pasos con indicador de avance: (1) explicación con dibujo de hoja de Excel, (2) vista previa de lo "detectado" (lista inventada) y elección de grupo, (3) confirmación. Aclara que en la demo no se sube ningún archivo.
- Estilos reutilizables nuevos: tabla, campos de formulario, buscador, pasos de avance y marcas de color.

**Verificación:** 11 rutas a 390 px y escritorio sin errores; probé el buscador (con y sin acentos, y sin resultados) y el flujo completo de importación.

**Qué sigue:** P5, Pase de lista.

**Problemas:** ninguno. A 360 px la tabla de vista previa se desplaza dentro de su caja (la página no se mueve).

### 2026-12-07 00:18 (hora de Ciudad de México) — P5. Pase de lista

**Qué se hizo** (`js/pantallas/lista.js`, ruta `#/lista/<grupo>`)
- Todos los alumnos empiezan en **A**; un toque elige **A** asistencia, **F** falta, **R** retardo o **J** justificada (botones de opción reales, accesibles con teclado y lector de pantalla). La fila se pinta del color de la opción.
- Contadores en vivo arriba, marca "Trae N faltas seguidas" en quien ya venía faltando, aviso "Funciona sin internet" (la versión real guardará en el celular y enviará al volver la señal), y barra fija abajo con "Todos con A" y "Guardar lista".
- Al guardar: la lista se registra en `Datos.asistencias` con la fecha del día de trabajo y se abre el **resumen** (`#/lista/<grupo>/resumen`): "25 de 28 alumnos vinieron hoy (89 %)", contadores, alerta de faltas seguidas actualizada, quién faltó, llegó tarde o justificó, y botones "Volver a Mi día" y "Corregir lista".
- Mi día ya muestra "✓ Lista tomada"; al volver a abrir la lista se edita la guardada. Los avisos de faltas seguidas se actualizan con la nueva lista (y muestran "(4 faltas)" cuando son más de 3).
- En celular: nombre arriba y 4 botones grandes con letra y palabra; desde 640 px, todo en una línea.

**Verificación:** flujo probado con toques simulados en celular (marcar F/R/J, contadores, guardar, resumen, Mi día, editar, "Todos con A"); rutas de lista y resumen a 390 px y escritorio sin errores; grupo inexistente muestra mensaje.

**Qué sigue:** P6, Mis criterios de evaluación.

**Problemas / notas:** lo capturado vive en memoria y se pierde al recargar (así lo dice "Acerca de"). "Vinieron hoy" cuenta asistencias y retardos; el % de asistencia de Mis grupos cuenta las justificadas como no-falta.

### 2026-12-07 00:20 (hora de Ciudad de México) — P6. Mis criterios de evaluación

**Qué se hizo** (`js/pantallas/criterios.js`, ruta `#/criterios`)
- Lista editable de criterios: nombre, porcentaje con botones − / + (de 5 en 5) o escrito a mano, y botón para quitar. "+ Agregar criterio" (hasta 8) propone nombres (Examen, Tareas, Exposición…).
- Barra de colores con el reparto y total en vivo: verde "✓ Total: 100 %. ¡Cuadra!", ámbar "Te falta X %", rojo "Te pasaste por X %".
- Validación: suma exacta de 100 %, nombres no vacíos ni repetidos (sin importar acentos ni mayúsculas) y cada criterio mayor que 0 %. "Guardar" solo se activa si todo está bien.
- Cada criterio dice cuántas actividades lo usan; al quitar uno avisa "Sus N actividades ya no contarán". "Restaurar ejemplo" vuelve a 40/30/15/15.
- Al guardar se actualiza `Datos.criterios` (en memoria, para todos los grupos) y regresa a Evaluar.

**Verificación:** prueba automática de 14 pasos (subir/bajar, agregar, repetidos, vacíos, quitar, restaurar, guardar); a 390 px y escritorio sin errores.

**Qué sigue:** P7, Captura rápida.

**Nota para P8:** las actividades cuyo criterio ya no exista no deben contar; un criterio sin actividades calificadas no debe bajar la calificación (repartir su peso entre los demás o avisarlo).

### 2026-12-07 03:01 (hora de Ciudad de México) — P7. Captura rápida

**Qué se hizo** (`js/pantallas/captura.js`)
- **Inicio** (`#/captura`, al que lleva "Calificar ahora" de Mi día): actividades sin calificar de los 3 grupos y acceso a todas las actividades de cada grupo.
- **Actividades del grupo** (`#/captura/<grupo>`, al que llevan los botones "Calificar"): selector de grupo, botón **+ Nueva actividad**, lista "Sin calificar" y "Ya calificadas" (con promedio; se tocan para corregir). Cada actividad dice criterio, fecha, escala y estado.
- **Nueva actividad** (`#/captura/<grupo>/nueva`): nombre (no vacío ni repetido en el grupo), criterio (de Mis criterios) y escala (5 a 10 o 4 niveles).
- **Calificar** (`#/captura/<grupo>/<actividad>`): un toque por alumno. Escala de 5 a 10 (6 botones) o de 4 niveles (R requiere apoyo, P en proceso, L logrado, D destacado), y botón **No entregó** junto al nombre. Barra de avance con promedio en vivo; la fila se pinta según la calificación (rojo bajo, azul medio, verde alto, gris no entregó); marca "Faltó hoy" si ya se pasó lista. La escala se puede cambiar mientras no se haya calificado a nadie. Barra fija con "Faltan N ↓" (lleva al siguiente sin calificar) y "Guardar".
- Si faltan alumnos al guardar, un cuadro pregunta: ponerles "No entregó" y guardar, guardar avance para terminar después, o seguir calificando. La actividad queda **calificada** solo cuando todos tienen calificación o "No entregó"; si no, sigue en pendientes con "N de M calificados".
- Lo marcado sin guardar se conserva como borrador al cambiar de pantalla (aviso "Cambios sin guardar" y botón "Descartar cambios").
- **Resultados** (`.../resumen`): promedio (de quienes entregaron), entregaron / no entregaron, reparto en barras, lista de quién no entregó y de quién sacó 5 o requiere apoyo, y botones para seguir.
- Núcleo: `regresar` ahora acepta una función de los parámetros (Regresar sube un nivel: resultados → actividades del grupo → inicio → Evaluar). Se quitó `captura` de las rutas "Próximamente".
- Estilos nuevos de captura. Las filas de lista y captura ahora son `position: relative` para que los botones ocultos de opción no hagan saltar la página al enfocarlos con teclado.
- `herramientas/probar-captura.js`: prueba automática de 34 pasos (contador y promedio en vivo, borrador, "Faltan", diálogo, guardado completo y parcial, actividad nueva con niveles, cambio de escala, rutas inválidas). `revisar.js` incluye 6 rutas nuevas. `sw.js` versión v6.

**Verificación:** 20 rutas × 2 tamaños sin errores ni desbordamiento; botones de calificación de 44 px o más a 390 px; prueba de flujo sin fallas; revisé capturas en celular y escritorio.

**Qué sigue:** P8, Calificación del trimestre.

**Notas para P8:** las calificaciones en escala de niveles se convierten con `Datos.valorNumerico` (Destacado 10, Logrado 8.5, En proceso 7, Requiere apoyo 5.5). "No entregó" es `null`; un alumno sin dato en una actividad parcialmente calificada no tiene la clave (no es lo mismo que `null`). Conviene decidir y explicar en pantalla si "No entregó" cuenta como 5 (sugerido, es lo común) y no contar actividades sin terminar de calificar.

### 2026-12-07 03:06 (hora de Ciudad de México) — P8. Calificación del trimestre

**Qué se hizo**
- `js/calculos.js` (nuevo, compartido con P9): calificación por alumno y por grupo. Solo cuentan actividades calificadas por completo y de criterios que siguen existiendo; "No entregó" vale 5; los niveles se convierten con su equivalencia; si un criterio no tiene actividades, su porcentaje se reparte entre los demás. Promedio con 1 decimal y calificación de boleta entera (menos de 6 → 5; de 6 en adelante se redondea). Ver "Preguntas para Edgar".
- `js/pantallas/trimestre.js` (`#/trimestre` y `#/trimestre/<grupo>`): selector de grupo, promedio del grupo, aprobados y con 5, avisos de lo que todavía no cuenta (actividad sin terminar, criterio sin actividades, criterio quitado), orden "No. de lista" o "Menor a mayor", y "¿Cómo se calcula?".
  - En celular (y hasta 1023 px): lista de alumnos con la calificación de boleta grande y el promedio abajo; al tocar se abre el desglose por criterio, faltas y trabajos sin entregar.
  - Desde 1024 px: tabla con criterios, promedio, boleta y faltas (cabe sin desplazarse).
- **Descargar en Excel:** carga SheetJS 0.18.5 desde cdn.jsdelivr.net solo al tocar el botón y genera `calificaciones-trimestre-2-ejemplo.xlsx`: una hoja por grupo (encabezado de la escuela ficticia, aviso de datos inventados, columnas por criterio, promedio con 1 decimal, boleta, faltas, trabajos sin entregar, filtros y resumen del grupo) y la hoja "Cómo se calculó". Si no hay internet, muestra un aviso amable y el botón se puede volver a usar.
- `herramientas/probar-trimestre.js`: compara el cálculo con uno independiente en los 81 alumnos, prueba orden, desglose, descarga, error sin internet y criterios cambiados. `sw.js` v7.

**Verificación:** 22 rutas × 2 tamaños sin errores; pruebas de captura y trimestre sin fallas; abrí el .xlsx con openpyxl (los 81 promedios y boletas coinciden con la pantalla, formato 0.0) y lo vi convertido con LibreOffice. La URL de SheetJS en la CDN responde 200.

**Qué sigue:** P9, Alumnos que necesitan apoyo (usar `Calculos.grupo()` y la asistencia).

**Problemas / notas:** la versión gratuita de SheetJS no pone colores ni negritas en el Excel (solo anchos, formato de números, celdas combinadas y filtros); es suficiente para la demo.

### 2026-12-07 03:11 (hora de Ciudad de México) — P9. Alumnos que necesitan apoyo

**Qué se hizo**
- `js/calculos.js`: se agregó `Calculos.nivel()` y `Calculos.asistencia()` con umbrales en un solo lugar (`Calculos.UMBRALES`). **Necesita apoyo** si cumple al menos uno: promedio menor que 7, asistencia menor que 80 %, 3 faltas seguidas o más, o debe 3 trabajos o más. **Avanzado:** promedio de 9 o más, asistencia de 90 % o más y ningún trabajo pendiente. **Esperado:** los demás. Cada alumno trae sus "motivos" (ej. "Promedio 5.7", "3 faltas seguidas").
- `js/pantallas/apoyo.js` (`#/apoyo` para todos los grupos y `#/apoyo/<grupo>`; ahí lleva el aviso de Mi día): selector Todos / grupo, tres cifras que llevan a su sección, secciones plegables (apoyo y avanzados abiertas, esperado cerrada) con un consejo práctico para cada nivel, y "¿Cómo se decide el nivel?" con la aclaración de que es una guía, no una etiqueta.
- En apoyo, botón **Avisar a la familia**: abre un mensaje amable y editable con los motivos (faltas, trabajos, promedio), el grupo y la escuela ficticia, y botón **Copiar mensaje** (dice que en la versión real se enviará por WhatsApp). El foco empieza en "Copiar" para que en el celular no se abra el teclado.
- **Corrección en el núcleo (`js/app.js`):** cada pantalla ahora recibe un contenedor limpio. Antes, los eventos que una pantalla agregaba al contenedor se acumulaban y se disparaban en la siguiente (se notó al abrir el mensaje después de cambiar de grupo). También afectaba a Pase de lista y Captura sin síntomas visibles. Volví a probar lista, criterios, captura, trimestre y el buscador de grupos.
- `herramientas/probar-apoyo.js`: 15 comprobaciones (los niveles suman 81, respetan los umbrales en todos los alumnos, los casos fijos salen en apoyo, filtro por grupo, mensaje y portapapeles). `sw.js` v8.

**Verificación:** 24 rutas × 2 tamaños sin errores; pruebas de captura, trimestre y apoyo sin fallas. Con los datos de ejemplo: 18 necesitan apoyo, 44 esperado y 19 avanzados.

**Qué sigue:** P10, Planeación con IA (formulario, vista previa y la planeación de ejemplo en Word con la librería `docx`).

**Problemas:** ninguno pendiente.

### 2026-12-07 03:15 (hora de Ciudad de México) — P10a. Planeación de ejemplo en Word

**Qué se hizo**
- P10 se dividió en P10a (contenido y Word) y P10b (pantalla).
- `js/planeacion-ejemplo.js`: contenido completo de una planeación real para usar en clase: Tecnología 2° B (Electrónica), proyecto "Lámpara automática que ahorra energía", 3 sesiones de 100 min (coinciden con el horario de 2° B), contenido, PDA (marcado como ejemplo), ejes articuladores, propósito, producto, materiales, medidas de seguridad (solo batería de 9 V, nunca 127 V), secuencia Inicio/Desarrollo/Cierre con minutos que suman 100 en cada sesión, evidencias, lista de cotejo de 6 indicadores, instrumentos ligados a los criterios del trimestre, ajustes razonables y firmas. Sirve para la pantalla y para el generador.
- Revisé los valores del circuito: LED con 470 Ω a 9 V ≈ 14 mA; base con 10 kΩ ≈ 0.8 mA (satura un BC547). **Corregí mi primer diseño**: con 10 kΩ fijos arriba de la LDR, con luz la base quedaba en ≈ 0.8 V y el LED se encendía también de día; ahora va 10 kΩ en serie con un potenciómetro de 100 kΩ que se ajusta a la luz del salón. En el reto invertido la LDR queda en serie con 10 kΩ para no pasar de su potencia. Cálculo de ahorro revisado (9 W × 6 h = 54 Wh/día ≈ 1.6 kWh/mes).
- `herramientas/generar-planeacion.js` (librería `docx` 9): tamaño carta, Calibri, azul `#1F4E79`, bloque de título, tablas de datos y elementos curriculares, caja de seguridad, tablas de sesión con Inicio (verde), Desarrollo (azul) y Cierre (ámbar), lista de cotejo con encabezado que se repite, firmas, encabezado con escuela y pie con aviso de datos ficticios y "Página X de Y".
- `ejemplos/planeacion-tecnologia-2.docx` (17 KB, 4 páginas).

**Verificación:** el validador de Word pasa sin errores; lo convertí a PDF con LibreOffice y revisé las 4 páginas; leí el texto con pandoc.

**Qué sigue:** P10b, pantalla de Planeación con IA (formulario, vista previa y botón "Descargar en Word").

**Problemas:** ver pregunta 3 para Edgar (texto oficial del PDA).

### 2026-12-07 03:18 (hora de Ciudad de México) — P10b. Pantalla de Planeación con IA (P10 completo)

**Qué se hizo** (`js/pantallas/planeacion.js`)
- **Formulario** (`#/planeacion`): asignatura, grado, campo formativo (los 4 de la NEM), contenido, PDA, semana y número de sesiones (botones − / +). Viene lleno con el ejemplo y un aviso claro: "Demostración: aquí siempre verás el mismo ejemplo". Valida que contenido, PDA y semana no estén vacíos.
- **Generación simulada:** círculo de espera con tres pasos ("Leyendo tu contenido y tu PDA…", "Armando Inicio, Desarrollo y Cierre…", "Agregando evaluación…"), unos 2 segundos.
- **Vista previa** (`#/planeacion/vista`): hoja tipo documento con título azul, datos generales, elementos curriculares (con la nota del PDA de ejemplo), materiales, caja de seguridad, sesiones plegables con Inicio/Desarrollo/Cierre en verde, azul y ámbar, evaluación y ajustes razonables. Si el docente cambió datos, avisa cuáles y explica que en la versión real se usarían los suyos.
- Barra fija con **Descargar en Word** (baja `ejemplos/planeacion-tecnologia-2.docx`) y **Editar datos** (conserva lo escrito).
- El Word queda guardado en el service worker para funcionar sin internet (`sw.js` v9). En celular las etiquetas van arriba del texto y los momentos como barra; desde 640 px, en dos columnas.
- `herramientas/probar-planeacion.js`: 13 comprobaciones (validación, contador, espera, aviso de cambios, descarga idéntica al archivo del repositorio, regreso).

**Verificación:** 26 rutas × 2 tamaños sin errores; prueba de planeación sin fallas; revisé capturas a 390 px y escritorio.

**Qué sigue:** P11, Actividades por niveles dentro de la planeación (versión de apoyo, esperada y avanzada), en la vista previa y en el Word.

**Problemas:** ninguno.

### 2026-12-07 03:21 (hora de Ciudad de México) — P11. Actividades por niveles

**Qué se hizo**
- `js/planeacion-ejemplo.js`: la práctica de la sesión 2 ("la lámpara que se enciende sola") en tres versiones con **la misma meta y el mismo criterio** (cambia la ayuda, no la meta):
  - **Apoyo:** tarjeta con diagrama a color paso a paso, trabajo con monitor marcando cada paso, 2 mediciones en tabla ya hecha y una frase para completar.
  - **Esperada:** arma desde el diagrama con símbolos, 4 mediciones, ajusta el potenciómetro y explica en 3 a 5 renglones.
  - **Avanzada:** 3 niveles de luz, calcula el voltaje de la base con la fórmula del divisor (con luz, cuando el transistor está apagado) y lo compara con lo medido, explica por qué en la oscuridad no pasa de unos 0.7 V, propone un lugar en la escuela y apoya como monitor.
- Vista previa: sección "Actividades por niveles" con pestañas Apoyo / Esperado / Avanzado (accesibles: flechas, Inicio y Fin del teclado), colores rojo, azul y verde.
- Word regenerado: nueva sección con tres cajas de color (5 páginas). Validador sin errores; revisé el PDF.
- Desde "Alumnos que necesitan apoyo", los niveles de apoyo y avanzados enlazan a `#/planeacion/vista/niveles/<nivel>`, que abre la pestaña correcta y baja directo a la sección (Regresar vuelve a apoyo).
- En el generador, el encabezado y el pie usan tabulador explícito (`Tab`); un cambio anterior para eso no se había aplicado (funcionaba igual, pero así es más seguro). `sw.js` v10.

**Verificación:** 27 rutas × 2 tamaños sin errores; las cuatro pruebas (captura, trimestre, apoyo, planeación) sin fallas.

**Qué sigue:** P12, Generador de exámenes (`ejemplos/examen-ejemplo.pdf` con hoja de respuestas).

**Problemas:** ninguno.

### 2026-12-07 06:00 (hora de Ciudad de México) — P12a. Examen de ejemplo en PDF

**Qué se hizo**
- P12 se dividió en P12a (contenido y PDF) y P12b (pantalla), igual que P10.
- `js/examen-ejemplo.js`: examen real de Tecnología 2° B (Electrónica), segundo trimestre, con los temas de las prácticas de 2° B: uso del multímetro y seguridad, código de colores, ley de Ohm, divisor de voltaje, transistor y fotorresistencia. 20 puntos: I. Opción múltiple (10 preguntas, respuestas repartidas entre a, b, c y d), II. Relaciona columnas (5 conceptos y una descripción de más) y III. Resuelve (resistencia para un LED y un divisor de voltaje con 3 incisos, el último ligado a la lámpara automática de la planeación). Cada reactivo trae su respuesta, su explicación y su tema. Dibujos hechos con código (SVG): resistencia con bandas (con los nombres de los colores escritos, para impresión en blanco y negro) y diagrama del divisor. Lo usarán la pantalla y el generador.
- `herramientas/generar-examen.js`: arma el HTML y lo imprime a PDF con Chromium (Playwright). Tamaño carta, letra Calibri/Carlito, azul `#1F4E79`, pie con aviso de datos ficticios y "Página X de Y".
- `ejemplos/examen-ejemplo.pdf` (5 hojas, 168 KB): examen (3 hojas, con renglones para las operaciones), **hoja de respuestas del alumno** (círculos a–d con ejemplo de cómo rellenar, casillas para la sección II y recuadro de puntos para el docente) y **clave para el docente** en una hoja (respuestas con el porqué, rúbrica de los problemas, temas por reactivo y la regla: calificación = puntos ÷ 2).
- `herramientas/validar-examen.js`: 17 comprobaciones (puntos, claves, numeración, temas y los cálculos de la clave).

**Verificación:** validador sin fallas; revisé las 5 hojas convertidas a imagen (corregí una etiqueta encimada en el diagrama y compacté la clave para que quepa en una hoja); las fuentes van incrustadas. Cálculos: 7 V ÷ 0.02 A = 350 Ω → 390 Ω (≈ 18 mA); divisor 9 V con 10 kΩ y 20 kΩ → 0.3 mA y 6 V.

**Qué sigue:** P12b, pantalla `#/examenes` (temas, generación simulada, vista previa, mostrar respuestas y descarga del PDF).

**Problemas:** ninguno.

### 2026-12-07 06:07 (hora de Ciudad de México) — P12b. Pantalla del Generador de exámenes (P12 completo)

**Qué se hizo** (`js/pantallas/examenes.js`)
- **Formulario** (`#/examenes`): asignatura, grado, temas (uno por renglón) y tipos de pregunta (opción múltiple, relacionar columnas, problemas) como tarjetas grandes con casilla. Viene lleno con los 5 temas del ejemplo y el aviso "Demostración: aquí siempre verás el mismo examen". Valida que haya al menos un tema y un tipo.
- **Generación simulada** con tres pasos ("Leyendo tus temas…", "Escribiendo preguntas y respuestas…", "Preparando la hoja de respuestas y la clave…"), unos 2 segundos.
- **Vista previa** (`#/examenes/vista`): hoja tipo documento con datos, renglón de nombre, instrucciones, las 3 secciones con los dos dibujos, y aviso de qué cambió el docente (si cambió algo).
- Interruptor **Mostrar respuestas** (accesible: `role="switch"`, funciona con toque, Enter y espacio): marca en verde la opción correcta con "(respuesta correcta)", el porqué de cada pregunta, las letras de relacionar, las soluciones y rúbricas de los problemas, los temas por reactivo y la regla de calificación.
- "Qué trae el PDF" (examen, hoja de respuestas y clave) con la indicación de imprimir las hojas 1 a 4 para los alumnos y la 5 solo para el docente. Barra fija con **Editar temas** y **Descargar PDF**.
- Registro: `index.html`, `sw.js` v11 (el PDF también queda guardado para usarse sin internet), se quitó "Próximamente" de Exámenes en `js/app.js` y se agregaron las rutas a `herramientas/revisar.js`. README: tabla de archivos y cómo regenerar el Word y el PDF de ejemplo.
- `herramientas/probar-examenes.js`: 32 comprobaciones (menú, validación, espera, aviso de cambios, conteos, las 10 respuestas correctas marcadas, letras C-E-A-F-B, teclado, descarga idéntica al PDF del repositorio, regresar).

**Verificación:** 29 rutas × 2 tamaños sin errores; las cinco pruebas de pantallas y el validador de datos sin fallas; con la red apagada la vista previa abre y el PDF se descarga desde la copia guardada. Revisé capturas a 390 px y en escritorio, con y sin respuestas.

**Qué sigue:** P13, Planes y precios ($99 MXN al mes y botón "Me interesa").

**Problemas / notas:** las tarjetas de tipo de pregunta usan `:has()` para pintar el fondo; en navegadores viejos solo se ve la palomita (sigue funcionando).

### 2026-12-07 06:11 (hora de Ciudad de México) — P13. Planes y precios

**Qué se hizo**
- `js/pantallas/precios.js` (`#/precios`, desde Más y desde "Acerca de"): tarjeta "Plan Docente" con etiqueta **Precio de prueba**, **$99 MXN al mes** ("unos $3.30 al día") y lo que incluye (solo funciones que ya se ven en la demo: pase de lista sin internet, calificación del trimestre en Excel, alumnos que necesitan apoyo con mensaje a la familia, planeaciones en Word y exámenes con hoja de respuestas y clave). Tabla "Lo que cambia en tu semana" (Hoy / Con la app) y tarjeta final "¿Pagarías $99 al mes por esto?" con el botón **Me interesa** y la aclaración de que no se cobra nada ni se piden datos de tarjeta.
- Textos escritos con la guía de textos de venta: frases concretas, sin cifras ni testimonios inventados.
- `js/config.js` (nuevo, se adelantó de P14 porque el botón lo necesita): `var URL_ENCUESTA = '';` con instrucciones. Si está vacía, "Me interesa" muestra un mensaje amable en la misma pantalla; si Edgar pone el enlace, abre la encuesta en otra pestaña (agrega `https://` si falta y quita espacios).
- Registro en `index.html` y `sw.js` v12; ya no quedan pantallas "Próximamente" en `js/app.js`; ruta agregada a `herramientas/revisar.js`.
- `herramientas/probar-precios.js`: 16 comprobaciones, incluida la encuesta con enlace simulado.

**Verificación:** 30 rutas × 2 tamaños sin errores; las seis pruebas de pantallas sin fallas; revisé capturas a 390 px y escritorio.

**Qué sigue:** P14, `ENCUESTA.md` con las 5 preguntas (el `js/config.js` ya existe).

**Problemas:** ninguno. Ver pregunta 4 para Edgar (IVA, prueba gratis, otros planes).

### 2026-12-07 06:12 (hora de Ciudad de México) — P14. Encuesta

**Qué se hizo**
- `ENCUESTA.md`: guía para crear el formulario de Google en 10 minutos, con todo listo para copiar: título, descripción (con un aviso de privacidad sencillo para completar con nombre y correo de Edgar), las 5 preguntas con tipo, opciones, si son obligatorias y su validación (pregunta 1: máximo 2 opciones; pregunta 5: exactamente 10 dígitos), configuración recomendada (no pedir correo ni cuenta de Google, no mostrar resultados a otros), mensaje de confirmación, cómo pegar el enlace en `js/config.js` y subir la versión de `sw.js`, y qué mirar primero en los resultados.
- Las opciones de la pregunta 2 son las 7 funciones de la demostración, con los mismos nombres que en la app.
- `js/config.js` (`URL_ENCUESTA` vacía y mensaje amable) ya se había hecho y probado en P13. README actualizado.

**Verificación:** markdownlint sin avisos; revisé que las funciones, el precio ($99) y "5 preguntas, unos 2 minutos" coincidan con la pantalla de precios; `probar-precios.js` cubre la variable vacía y con enlace.

**Qué sigue:** P15, guía de presentación (`GUIA_PRESENTACION.md`) y mensaje de WhatsApp.

**Problemas:** ninguno. Edgar debe crear el formulario y pegar el enlace (no se puede hacer desde aquí).

### 2026-12-07 06:13 (hora de Ciudad de México) — P15. Guía de presentación

**Qué se hizo**
- `GUIA_PRESENTACION.md` (cabe en una hoja carta; lo comprobé convirtiéndolo a PDF): objetivo, qué revisar antes, recorrido de 10 minutos en 8 pasos (qué pantalla y qué decir, dejando que el maestro toque el celular), plática de 5 minutos con preguntas sobre lo que ya hacen (no hipotéticas) y cuáles evitar, señales buenas y débiles, y hoja para anotar sin nombres (M1, M2…).
- Mensaje de WhatsApp listo para mandar con el enlace y un recordatorio corto para 3 días después.
- Enlace usado: `https://garyto88.github.io/proyecto-cuaderno/` (la dirección que da GitHub Pages a este repositorio). README actualizado.

**Verificación:** las pantallas y textos citados coinciden con la app (Mi día, pase de lista, captura, trimestre, apoyo, planeación, exámenes, precios).

**Qué sigue:** P16, revisión final.

**Problemas:** desde aquí no puedo consultar si GitHub Pages ya está activo (la API no lo permite); hay que confirmarlo en P16 o que Edgar lo active (README, sección GitHub Pages).

### 2026-12-07 06:15 (hora de Ciudad de México) — P16a. Revisión final (falta el enlace en vivo)

**Qué se hizo**
- P16 se dividió: P16a (revisión, hecha) y P16b (revisión en el enlace en vivo cuando Edgar active GitHub Pages).
- **Pantallas y consola:** 30 rutas × 2 tamaños (390 px y 1280 px) sin errores de consola ni de red, sin desbordamiento horizontal y sin botones de menos de 44 px. Además lo repetí copiando el proyecto dentro de una subcarpeta `/proyecto-cuaderno/`, igual que la servirá GitHub Pages: todo funciona con las rutas relativas.
- **Pruebas:** captura, trimestre, apoyo, planeación, exámenes y precios sin fallas; validadores de datos y del examen sin fallas.
- **Textos:** extraje el texto visible de 26 pantallas y revisé la lista de palabras únicas; no encontré errores de ortografía ni de acentos.
- **Instalación:** Chromium no reporta errores de instalación ni del manifiesto (nombre, ícono 192/512/maskable, `standalone`); el service worker se activa y la app abre sin internet (probado en P12b).
- **Enlace de GitHub Pages:** `https://garyto88.github.io/proyecto-cuaderno/` responde **404**: Pages todavía no está activado y desde aquí no se puede activar. Ver pregunta 5 para Edgar.

**Qué sigue:** P16b, en cuanto Edgar active Pages. Después, crear el formulario con `ENCUESTA.md` y pegar el enlace en `js/config.js`.

**Problemas:** el enlace en vivo depende de Edgar (pregunta 5). Una orden de prueba que servía toda la carpeta de trabajo fue bloqueada por permisos; la repetí sirviendo solo una copia de este proyecto.

### 2026-12-07 06:15 (hora de Ciudad de México) — Cierre de sesión

Pendientes hechos en esta sesión: P12 (a y b), P13, P14, P15 y P16a. Solo queda P16b, que necesita que Edgar active GitHub Pages. Se borra `EN_CURSO.md`.

### 2026-12-07 06:56 (hora de Ciudad de México) — Sesión sin cambios en la app: P16b sigue esperando GitHub Pages

**Qué se hizo:** revisé el único pendiente abierto, P16b. `https://garyto88.github.io/proyecto-cuaderno/` sigue respondiendo **404**, así que GitHub Pages aún no está activado y no se puede hacer la revisión en vivo. Desde aquí no se puede activar (la API de Pages está bloqueada para las sesiones automáticas). No inventé pendientes nuevos ni cambié la app.

**Qué sigue:** que Edgar active Pages (pregunta 5, arriba); la siguiente sesión hará P16b. También falta crear el formulario con `ENCUESTA.md` y pegar el enlace en `js/config.js`.

**Problemas:** ninguno nuevo. Mientras Pages no esté activo, las sesiones automáticas no tienen trabajo que hacer en este repositorio.

### 2026-12-07 10:56 (hora de Ciudad de México) — Sesión sin cambios en la app: P16b sigue esperando GitHub Pages

**Qué se hizo:** revisé el único pendiente abierto, P16b. `https://garyto88.github.io/proyecto-cuaderno/` sigue respondiendo **404** (respuesta del servidor de GitHub, no de la red de la sesión), así que GitHub Pages aún no está activado. La API de Pages sigue bloqueada para las sesiones automáticas, así que no se puede activar desde aquí. No cambié la app ni inventé pendientes nuevos.

**Qué sigue:** que Edgar active Pages (pregunta 5: Settings → Pages → Deploy from a branch → main → / (root) → Save); la siguiente sesión hará P16b. También falta crear el formulario con `ENCUESTA.md` y pegar el enlace en `js/config.js`.

**Problemas:** ninguno nuevo. Mientras Pages no esté activo, las sesiones automáticas no tienen trabajo que hacer en este repositorio.

### 2026-12-07 16:05 (hora de Ciudad de México) — P16b. Revisión en el enlace en vivo (P16 terminado)

**Enlace final:** <https://garyto88.github.io/proyecto-cuaderno/>

**Qué se hizo**
- El candado de la sesión de las 11:55 seguía puesto (tenía 4 horas y no dejó entrada en la bitácora, seguramente se cortó); lo reemplacé.
- Comprobé que GitHub Pages ya está activo: el enlace responde 200 desde el servidor de GitHub y el `index.html` publicado es idéntico al de `main`.
- **Pantallas y consola en vivo:** `revisar.js` contra el enlace publicado: 30 rutas × 2 tamaños (390 px y 1280 px) sin errores de consola ni de red, sin desbordamiento y sin botones chicos. Revisé capturas (Mi día en celular y Precios en escritorio).
- **Pruebas de pantallas en vivo:** captura, trimestre, apoyo, planeación, exámenes y precios sin fallas (copias de las pruebas apuntando al enlace; no cambié las del repositorio).
- **Instalación:** el service worker se activa con alcance `/proyecto-cuaderno/`; el manifiesto (nombre, `standalone`, `start_url` y `scope` relativos) y sus 4 íconos responden 200.
- **Descargas en vivo:** el Excel del trimestre se genera cargando SheetJS desde la CDN real (26 KB); el Word de la planeación y el PDF del examen se sirven con su tipo correcto.
- **Sin internet:** con la red apagada abren Mi día, pase de lista, planeación, examen y precios desde la copia guardada.
- README y `GUIA_PRESENTACION.md`: se indica que el enlace ya está publicado. Pregunta 5 marcada como resuelta.
- Habilidades usadas: `verification-before-completion`.

**Qué sigue:** ya no quedan pendientes en `PENDIENTES.md`. Lo que falta depende de Edgar: crear el formulario con `ENCUESTA.md`, pegar el enlace en `js/config.js` (y subir la versión de `sw.js`), y contestar las preguntas 1 a 4. Mientras no haya pendientes nuevos, las sesiones automáticas no tienen trabajo aquí.

**Problemas:** ninguno. Nota: GitHub Pages guarda en caché unos 10 minutos, así que un cambio nuevo puede tardar un poco en verse.

### 2026-12-07 15:59 (hora de Ciudad de México) — Cierre de sesión

Se hizo P16b; ya no quedan pendientes abiertos. Se borra `EN_CURSO.md`.

### 2026-12-07 16:56 (hora de Ciudad de México) — Sesión sin cambios en la app: no hay pendientes abiertos

**Qué se hizo:** revisé `PENDIENTES.md` (P0 a P16 marcados) y `js/config.js` (`URL_ENCUESTA` sigue vacía). No hay trabajo nuevo; no cambié la app ni inventé pendientes. No puse candado porque no hubo trabajo que proteger.

**Qué sigue:** depende de Edgar: crear el formulario con `ENCUESTA.md`, pegar el enlace en `js/config.js` (y subir `VERSION` en `sw.js`), contestar las preguntas 1 a 4 o agregar pendientes nuevos. Mientras tanto, conviene pausar la tarea programada de este repositorio.

**Problemas:** ninguno.

### 2026-12-07 22:08 (hora de Ciudad de México) — P17a. Mis grupos reales: guardado en el dispositivo y captura a mano

**Qué se hizo**
- P17 se dividió en P17a (esta entrada) y P17b (importar desde Excel/CSV).
- `js/almacen.js` (nuevo): guarda grupos y alumnos reales **solo en este navegador** (localStorage, todo dentro de try/catch). Valida nombres (sin vacíos, sin repetir grupo, máximo 30/80 letras, hasta 80 alumnos por grupo), números de lista sin repetir, ordena con reglas del español (Á junto a A). Si lo guardado está dañado, lo aparta en `cuaderno.mis-datos.v1.danado` en lugar de borrarlo. Si el navegador no deja guardar (modo incógnito), la app sigue en memoria y lo avisa. Pide al navegador que no borre los datos por falta de espacio (`navigator.storage.persist`).
- `js/listas.js` (nuevo): entiende listas escritas o pegadas: un alumno por renglón, con o sin número ("1.", "2)", "3 -"), y **columnas copiadas de Excel** (respeta el número de lista y junta apellidos y nombre). Salta encabezados y renglones sin nombre, y **no toma CURP, matrículas ni teléfonos** aunque vengan en las columnas pegadas. Ofrece pasar MAYÚSCULAS a nombre propio ("PÉREZ DE LA CRUZ JOSÉ" → "Pérez de la Cruz José").
- `js/pantallas/mis-grupos.js` (nuevo): `#/mis-grupos`, crear grupo (con atajos 1°/2°/3° y A–F, asignatura y color), editar y borrar grupo, ver alumnos (buscador sin acentos), agregar alumnos (vista previa, aviso de nombres repetidos), editar nombre y número, dar de baja (los demás conservan su número), ordenar por apellido y renumerar. Los borrados piden confirmación dentro de la página.
- Aviso **"Tus datos se guardan solo en este dispositivo"** con detalles: nadie más los ve, se pierden si se borran los datos del navegador, en iPhone Safari y la app instalada guardan por separado, usar teléfono con bloqueo.
- Cambio de modo: la demostración (`#/grupos`) invita a "Usar mis grupos reales"; al entrar, la etiqueta de arriba dice **"Mis datos"** y la pestaña Grupos abre los grupos reales (se recuerda al cerrar). Botón "Volver a la demostración". La demostración sigue igual. "Acerca de" explica la diferencia.
- `sw.js` v13 con los archivos nuevos. `herramientas/probar-mis-grupos.js` (nuevo) y rutas nuevas en `revisar.js`.
- Habilidades usadas: `verification-before-completion`.

**Verificación:** `probar-mis-grupos.js`: 85 comprobaciones sin fallas (lectura de listas, validaciones, datos dañados, flujo completo en pantalla a 390 px, datos que se conservan al recargar y al cerrar y abrir, navegador sin almacenamiento, escritorio). `revisar.js`: 33 pantallas × 2 tamaños sin errores. Pruebas anteriores (captura, trimestre, apoyo, planeación, exámenes, precios) sin fallas. Revisé las capturas.

**Qué sigue:** P17b, importar la lista desde Excel/CSV.

**Problemas / notas:** Mi día, pase de lista y calificaciones siguen usando los grupos de la demostración; el pase de lista con grupos reales es P18. Para probar la descarga de Excel del trimestre hace falta la copia local de SheetJS (como dice la prueba); Chromium de las pruebas no usa el proxy de la sesión por sí solo.

### 2026-12-07 22:19 (hora de Ciudad de México) — P17b. Importar la lista real desde Excel o CSV (P17 terminado)

**Qué se hizo**
- `js/pantallas/mi-importar.js` (nuevo): `#/mi-importar` y `#/mi-importar/<grupo>`. Dos pasos: elegir archivo y revisar/guardar.
  - Lee **.xlsx, .xls, .ods y .csv**. El archivo se lee en el dispositivo y **no se sube**. Solo se guardan número y nombre (CURP, sexo, teléfono y correos se ignoran).
  - CSV sin internet (lector propio): UTF-8 o el CSV de Excel en Windows (Windows-1252), con coma, punto y coma o tabulador, comillas y comas dentro de comillas. Excel/ODS con SheetJS 0.18.5 (el mismo cargador del trimestre); también los ".xls" que en realidad son tablas HTML, como los que exportan algunos sistemas escolares.
  - Adivina las columnas: busca encabezados (N.°, apellido paterno/materno, nombre(s), nombre completo, "Nombre del alumno"…) entre títulos y logotipos; sin encabezados, junta tres columnas seguidas de apellidos y nombre. Salta totales, firmas y encabezados repetidos, y elige la hoja que sí tiene alumnos (salta portadas).
  - Revisión: vista previa, renglones saltados (se pueden ver), MAYÚSCULAS → nombre propio, y "Ajustar columnas" (cada columna con un ejemplo de su contenido y el renglón donde empiezan los alumnos).
  - Destino: grupo nuevo (propone el nombre leído del archivo, p. ej. "lista_3A.csv" → "3° A") o uno existente (si ya existe ese grupo, lo propone), con "Agregar al final" o "Reemplazar la lista". Respeta el límite de 80 alumnos.
  - Mensajes amables para: formato no válido, archivo vacío, dañado, con contraseña, de más de 5 MB, y Excel sin internet la primera vez (sugiere CSV o copiar y pegar).
- Plantilla `ejemplos/plantilla-lista-alumnos.xlsx` (hoja "Lista" + hoja "Instrucciones" con ejemplo), creada con `herramientas/generar-plantilla-lista.py`.
- Enlaces: Mis grupos (vacío y con grupos), grupo vacío, "Agregar alumnos" y la importación simulada de la demostración.
- `herramientas/generar-listas-prueba.py` crea 11 archivos inventados (formato de control escolar en .xlsx/.xls/.ods, CSV de Windows, CSV UTF-8, sin encabezados, HTML disfrazado de .xls, plantilla llena, 100 alumnos, vacío, dañado y PDF). `herramientas/probar-importar.js` los prueba todos.
- `sw.js` v14 (incluye la pantalla y la plantilla). README actualizado.
- Habilidades usadas: `verification-before-completion` y `xlsx` (plantilla con openpyxl).

**Verificación:** `probar-importar.js`: 52 comprobaciones sin fallas (todos los formatos, ajustes de columnas, reemplazar/agregar, límite, errores, sin internet, datos al recargar, escritorio). `probar-mis-grupos.js`: 85 sin fallas. `revisar.js`: 34 pantallas × 2 tamaños sin errores. Pruebas anteriores (captura, trimestre, apoyo, planeación, exámenes, precios y validar-datos) sin fallas. Revisé las capturas a 390 px y en escritorio.

**Qué sigue:** P18, pase de lista real sin internet con los grupos propios.

**Problemas / notas:** Al reemplazar una lista se borran los alumnos anteriores; cuando exista la asistencia real (P18) habrá que avisar que también se pierde su historial o conservarlo.

### 2026-12-07 22:29 (hora de Ciudad de México) — P18. Pase de lista real sin internet

**Qué se hizo**
- `js/almacen.js`: asistencia por grupo y fecha (`asistencias[grupo][AAAA-MM-DD][alumno] = A/F/R/J`). Valida fechas reales, solo guarda alumnos del grupo y valores válidos, limpia datos raros al leer. Historial por alumno: clases, A, F, R, J, porcentaje y faltas seguidas. Dar de baja a un alumno, borrar un grupo o reemplazar la lista también borran su asistencia (los avisos de confirmación ya lo dicen).
- `js/pantallas/mi-lista.js` (nuevo):
  - `#/mi-lista/<grupo>[/<fecha>]`: mismo pase de lista de un toque que la demostración, con **guardado automático en cada toque** (si el celular se apaga o se recarga a media lista, no se pierde) y botón "Guardar lista". Se puede cambiar el día para ponerse al corriente o corregir (no deja días futuros ni fechas inválidas). Marca a quien trae 3 faltas seguidas y a quien se agregó después de guardar la lista.
  - `#/mi-lista-resumen/<grupo>/<fecha>`: cuántos vinieron, quién faltó, llegó tarde o justificó, aviso de 3 faltas seguidas y "Borrar esta lista" (con confirmación).
  - `#/mi-historial/<grupo>`: número de listas, asistencia promedio, alumnos con faltas seguidas, aviso de quienes tienen menos de 80 %, lista por alumno (faltas, retardos, justificadas y porcentaje con color; orden por número o por menor asistencia), lista por día y "pasar o corregir la lista de otro día".
  - `#/mi-historial-alumno/<grupo>/<alumno>`: porcentaje, contadores, aviso de faltas seguidas y día por día (tocar un día abre esa lista para corregirla).
- Accesos: botones "Pasar lista" y "Asistencia" en el grupo, marca "✓ Lista de hoy" en Mis grupos, y en **Mi día** (solo en modo real) una sección "Tus grupos: pase de lista de hoy" arriba de las clases de la demostración.
- `sw.js` v15. `herramientas/probar-mi-lista.js` (nuevo).
- Habilidades usadas: `verification-before-completion`.

**Verificación:** `probar-mi-lista.js`: 55 comprobaciones sin fallas, incluida una prueba **sin internet con el service worker activo** (abre la app, pasa lista, guarda, se cierra y se vuelve a abrir sin red y la falta sigue ahí). `revisar.js`: 36 pantallas × 2 tamaños sin errores. Todas las pruebas anteriores sin fallas (mis grupos 85, importar 52, captura, trimestre, apoyo, planeación, exámenes y precios). Revisé capturas a 390 px y en escritorio.

**Qué sigue:** P19, respaldo (.json) y exportar asistencia y calificaciones a Excel.

**Problemas / notas:** una sola lista por grupo y por día (si un grupo tiene dos clases el mismo día, se usa la misma lista). La regla del porcentaje queda como pregunta 6 para Edgar. Mi día sigue mostrando también las clases de la demostración.

### 2026-12-07 22:34 (hora de Ciudad de México) — P19. Respaldo y exportación a Excel

**Qué se hizo**
- `js/almacen.js`: `respaldo()`, `revisarRespaldo()` (revisa sin cambiar nada: que sea un respaldo de la app, formato compatible y con grupos; limpia lo inválido), `restaurar()` (reemplaza todo y antes aparta lo anterior en `cuaderno.mis-datos.v1.antes-de-restaurar`), `cuenta()` y fecha del último respaldo.
- `js/pantallas/mi-respaldo.js` (nuevo), `#/mi-respaldo` "Respaldo y Excel":
  - **Descargar respaldo** `respaldo-cuaderno-AAAA-MM-DD.json` (grupos, alumnos y asistencia) y, si el teléfono lo permite, **"Enviar respaldo"** con el menú de compartir (correo, Drive…). Muestra cuándo fue el último respaldo y aconseja otro si pasó más de una semana. Advierte que el archivo tiene nombres de alumnos.
  - **Restaurar**: elegir el .json, ver qué trae (fecha, grupos, alumnos, listas) y confirmar; si ya hay datos, avisa en rojo que se reemplaza todo. Mensajes claros para archivos que no son respaldo, de una versión más nueva o sin grupos.
  - **Exportar asistencia a Excel** `asistencia-AAAA-MM-DD.xlsx`: una hoja por grupo (alumno × día con A/F/R/J, totales, % con formato de porcentaje y filtros) y la hoja "Cómo leerlo". Nombres de hoja limpios (sin `[]:*?/\`). Aviso amable si no hay internet la primera vez.
- Accesos: "Respaldo y Excel" en Mis grupos reales, "Respaldo de mis datos" en Más, recordatorio en Mis grupos cuando hay 3 listas o más y no hay respaldo reciente, y enlace en el aviso de privacidad.
- `sw.js` v16. `herramientas/probar-respaldo.js` y `herramientas/revisar-excel-asistencia.py` (nuevos).
- Habilidades usadas: `verification-before-completion` y `xlsx` (revisión del Excel con openpyxl).

**Verificación:** `probar-respaldo.js`: 28 comprobaciones sin fallas (descargar en un "teléfono", restaurar en otro navegador limpio con asistencia, color y números iguales, reemplazar con datos, 4 archivos inválidos, recordatorio, Excel con y sin internet). `revisar-excel-asistencia.py`: 8 comprobaciones del Excel (hojas, encabezados, A/F/R/J por día, totales, 33 % con formato). `revisar.js`: 37 pantallas × 2 tamaños sin errores. Todas las pruebas anteriores sin fallas.

**Qué sigue:** P20, reporte para papás. Ver pregunta 7: con grupos reales todavía no hay calificaciones ni trabajos sin entregar.

**Problemas / notas:** las calificaciones reales no existen todavía (pregunta 7). Restaurar reemplaza todo; no mezcla dos teléfonos.

### 2026-12-07 22:41 (hora de Ciudad de México) — P20. Reporte para papás (P20a y P20b)

**Qué se hizo**
- P20 se dividió en P20a (grupos reales) y P20b (demostración); quedaron hechos los dos.
- `js/reporte.js` (nuevo): arma el **mensaje para WhatsApp** y el **PDF** a partir de una "ficha" del alumno. Mensaje de usted, respetuoso, sin etiquetas negativas: saludo (con tu nombre y escuela si los escribiste), asistencia (porcentaje, faltas, retardos y justificadas), trabajos sin entregar y calificación parcial (cuando existen), tu observación y un cierre; si la asistencia es menor de 80 % o debe 2 trabajos o más, invita con amabilidad a platicar. PDF tamaño carta con jsPDF 2.5.1 (CDN, se carga al tocar el botón): encabezado azul, datos del alumno, cajas de asistencia, calificación, trabajos y observación (con renglones si está vacía), firmas del docente y de madre, padre o tutor, y la marca "DEMOSTRACIÓN" cuando son datos inventados.
- `js/pantallas/reporte.js` (nuevo), con las mismas pantallas para los dos casos:
  - Reportes del grupo (`#/mi-reportes/<grupo>` y `#/reportes/<grupo>`): lista de alumnos con su asistencia (y en la demostración su parcial y trabajos que debe), marca "✓ Con observación" y **PDF de todo el grupo** (una hoja por alumno, para la junta de padres). En grupos reales, "Firma de tus reportes" (tu nombre y escuela, opcionales, se guardan).
  - Reporte del alumno (`#/mi-reporte/…` y `#/reporte/…`): resumen, observación (se guarda sola en grupos reales; máximo 500 letras) con 6 frases para empezar, mensaje para WhatsApp con "Copiar mensaje" y "Abrir WhatsApp", PDF del alumno, y botones Anterior/Siguiente para recorrer el grupo.
- `js/almacen.js`: observaciones por alumno y ajustes (docente y escuela); se borran con el alumno, el grupo o al reemplazar la lista, y viajan en el respaldo.
- Accesos: "Reportes para papás" en el grupo real, en el historial del alumno, en Evaluar (demostración) y en el detalle de los grupos de la demostración.
- `sw.js` v17. `herramientas/probar-reporte.js` (nuevo; revisa el texto de los PDF con pdftotext).
- Habilidades usadas: `verification-before-completion`. (Los PDF se revisaron con pdftotext, pdfinfo y pdftoppm.)

**Verificación:** `probar-reporte.js`: 43 comprobaciones sin fallas (mensaje exacto, copiar al portapapeles, enlace de WhatsApp, observación guardada al recargar, PDF de un alumno con acentos y de grupo con 3 hojas, PDF sin internet con aviso, demostración con parcial y trabajos iguales al cálculo del trimestre). Vi el PDF convertido a imagen. `revisar.js`: 41 pantallas × 2 tamaños sin errores. Todas las pruebas anteriores sin fallas.

**Qué sigue:** P21, diario de clase.

**Problemas / notas:** con grupos reales el reporte lleva solo asistencia y observación (ver pregunta 7). Abrir WhatsApp necesita internet y la app instalada; el mensaje también se puede copiar.

### 2026-12-07 22:47 (hora de Ciudad de México) — P21. Diario de clase

**Qué se hizo**
- `js/almacen.js`: diario por grupo y día (qué se vio, incidencias, pendientes y si el pendiente ya se hizo). Limpia espacios y renglones de más, máximo 1000 letras por apartado; una nota vacía no se guarda; se borra con el grupo y viaja en el respaldo (P19 ahora también cuenta las notas).
- `js/pantallas/mi-diario.js` (nuevo):
  - `#/mi-diario[/<grupo>]`: botones "Nota de hoy" por grupo (✓ si ya existe), filtro por grupo, **buscador sin acentos ni mayúsculas que resalta lo encontrado**, casilla "Solo pendientes sin hacer" y tarjetas por nota (los pendientes se marcan como hechos desde ahí y se ven tachados).
  - `#/mi-nota/<grupo>[/<fecha>]`: tres apartados que **se guardan solos** al escribir, cambio de día (no deja días futuros), aviso con el **pendiente de la clase anterior** y botón "Ya lo hice", "Listo" y borrar con confirmación.
- Accesos: "Diario de clase" en Planear y en el grupo real; el resumen del pase de lista ofrece "Escribir nota de la clase".
- `sw.js` v18. `herramientas/probar-diario.js` (nuevo).
- Habilidades usadas: `verification-before-completion`.

**Verificación:** `probar-diario.js`: 31 comprobaciones sin fallas. `revisar.js`: 43 pantallas × 2 tamaños sin errores. Todas las pruebas anteriores sin fallas (diario 31, reporte 43, mis grupos 85, importar 52, pase de lista 55, respaldo 28, captura 33, trimestre 10, apoyo 15, planeación 19, exámenes 32, precios 16).

**Qué sigue:** P22, calendario escolar de ejemplo.

**Problemas / notas:** una nota por grupo y por día (igual que la lista).

### 2026-12-07 22:54 (hora de Ciudad de México) — P22. Calendario escolar de ejemplo

**Qué se hizo**
- `js/pantallas/calendario.js` (nuevo):
  - Calendario **de ejemplo** del ciclo 2026-2027 (ficticio y aproximado, con aviso claro): 3 trimestres, registro de calificaciones, Consejo Técnico Escolar, vacaciones de invierno y primavera, suspensiones y fin de cursos. Coincide con los días sin clases que ya usaba la demostración.
  - `#/calendario`: periodo en curso con **cuenta regresiva de días de clase** (sin fines de semana, vacaciones, CTE ni suspensiones), días naturales, barra de avance, próximas 5 fechas y todo el ciclo por mes (el mes actual abierto). Colores por tipo.
  - `#/calendario-evento/nuevo|<id>`: agregar, cambiar o quitar fechas (tipo, nombre, inicio y fin; valida que el fin no sea antes del inicio). Al primer cambio, el ejemplo se vuelve "tu calendario" (se guarda en el dispositivo, etiqueta "Mis datos") y se puede **restablecer el ejemplo**.
  - **Mi día** muestra arriba "Faltan N días de clase para cerrar el segundo trimestre" (en color de alerta cuando faltan 15 o menos) y avisa si hoy, mañana o en los próximos días no hay clases (por ejemplo, "Mañana no hay clases: Consejo Técnico Escolar").
- `js/almacen.js`: calendario propio (validado) que viaja en el respaldo. `js/app.js`: `datosReales` también puede ser una función.
- Acceso desde Más → "Calendario escolar". `sw.js` v19. `herramientas/probar-calendario.js` (nuevo, con el reloj fijo en 4 fechas).
- Habilidades usadas: `verification-before-completion`.

**Verificación:** `probar-calendario.js`: 28 comprobaciones sin fallas (la cuenta de días de clase se compara con un conteo independiente: 53 días del 8 dic al 12 mar). `revisar.js`: 46 pantallas × 2 tamaños sin errores (encontró y corregí un desbordamiento de las fechas a 390 px). Todas las pruebas anteriores sin fallas.

**Qué sigue:** P23, recorrido de bienvenida.

**Problemas / notas:** ver pregunta 8 sobre el calendario oficial. La demostración (Mi día) sigue usando sus propios días sin clases aunque el maestro cambie el calendario.

### 2026-12-07 22:59 (hora de Ciudad de México) — P23. Recorrido de bienvenida

**Qué se hizo**
- `js/pantallas/bienvenida.js` (nuevo): ventana con **5 pasos cortos** (qué es la maqueta; Mi día; pase de lista y calificaciones; grupos reales sin internet y datos solo en el celular; planeaciones, exámenes y reportes para papás). Cada paso con dibujo hecho con SVG, "Paso N de 5", puntos para saltar a cualquier paso, Anterior/Siguiente y "¡Empezar!" al final.
- Sale **la primera vez** que se toca "Probar la demostración" (se recuerda en el dispositivo). Quien llega por un enlace directo no lo ve. Se puede **saltar** (botón o Esc) y **volver a ver** desde Más → "Ver recorrido de bienvenida".
- Accesible: `<dialog>` modal, foco en el título de cada paso, flechas del teclado, deslizar el dedo para cambiar de paso, botones de 44 px o más. Animación corta de entrada y de cambio de paso (CSS, 220–250 ms), que se apaga con "reducir movimiento".
- `sw.js` v20. `herramientas/probar-bienvenida.js` (nuevo).
- Habilidades usadas: `verification-before-completion` y `motion-web` (animaciones cortas con CSS, solo para mostrar el cambio de paso).

**Verificación:** `probar-bienvenida.js`: 20 comprobaciones sin fallas (celular y escritorio). `revisar.js`: 46 pantallas × 2 tamaños sin errores. Todas las pruebas anteriores sin fallas.

**Qué sigue:** P24, página de presentación para maestros que llegan por el enlace.

**Problemas:** ninguno.

### 2026-12-07 23:06 (hora de Ciudad de México) — P24. Página de presentación

**Qué se hizo**
- `js/pantallas/entrada.js` (la pantalla inicial `#/entrada`, a donde llega el enlace) se convirtió en una **página de presentación** para maestros:
  - Titular "Pasa lista, saca promedios y planea tu clase desde el celular", subtítulo, botón **"Probar la demostración"** (cabe en la primera pantalla a 360 px) y nota "Gratis, sin cuenta ni contraseña; alumnos inventados".
  - "¿Te suena?": 3 problemas concretos (lista en papel que se vuelve a capturar, promedios con calculadora, enterarse tarde de faltas).
  - **3 beneficios con capturas reales** de la demostración dentro de un marco de teléfono: pase de lista, promedio del trimestre en Excel y aviso a las familias (reporte para papás).
  - Privacidad ("tus alumnos se quedan en tu celular"), **precio de prueba $99 MXN al mes** aclarando que hoy no se cobra nada y que es una maqueta para saber si sería útil, enlace a Planes y precios, y cierre con un segundo botón.
  - En escritorio el inicio va en dos columnas y los beneficios alternan texto e imagen.
- Capturas en `imagenes/pantallas/*.webp` (unos 35 KB cada una), hechas con `herramientas/generar-capturas-presentacion.js` (reloj fijo en un martes a las 8:05; solo datos inventados, sin fotos de personas). Quedan guardadas para usarse sin internet (`sw.js` v21).
- Corrección encontrada al probar: el recorrido de bienvenida ahora **se cierra si se cambia de pantalla** (por ejemplo, con el botón Atrás del celular); antes se quedaba encima.
- `GUIA_PRESENTACION.md`: el paso 1 del recorrido ahora empieza en la presentación.
- `herramientas/probar-presentacion.js` (nuevo) y una comprobación nueva en `probar-bienvenida.js`.
- Habilidades usadas: `copywriting` (textos claros y comprobables, sin frases de relleno; nada inventado: no hay testimonios ni cifras de uso), `verification-before-completion`.

**Verificación:** `probar-presentacion.js`: 26 comprobaciones sin fallas a 360 px, 390 px y escritorio (capturas cargadas con texto alternativo, sin desbordamiento, botones de 44 px o más, botón final abre Mi día con el recorrido). `revisar.js`: 46 pantallas × 2 tamaños sin errores. Todas las demás pruebas sin fallas. Revisé las capturas de la página completa en celular y escritorio.

**Qué sigue:** P25, revisión final de la fase 2 en el enlace en vivo.

**Problemas / notas:** la página no tiene testimonios porque todavía no hay maestros que la hayan usado; cuando Edgar junte opiniones reales (con permiso), se pueden agregar.

### 2026-12-08 03:08 (hora de Ciudad de México) — P25. Revisión final de la fase 2 en el enlace en vivo

**Enlace revisado:** <https://garyto88.github.io/proyecto-cuaderno/> (el `index.html`, `sw.js` y `entrada.js` publicados son idénticos a `main`; `sw.js` v21).

**Qué se hizo**
- El candado de la sesión de las 23:06 tenía casi 4 horas (esa sesión se cortó después de P24); lo reemplacé.
- **Pantallas y consola en vivo:** `revisar.js` contra el enlace: **46 pantallas × 2 tamaños** (390 px y 1280 px) sin errores de consola ni de red, sin desbordamiento y sin botones de menos de 44 px.
- **Todas las pruebas en vivo, sin fallas (494 comprobaciones):** mis grupos 85, importar 52, pase de lista 55, respaldo 28, reportes 43, diario 31, calendario 28, bienvenida 21, presentación 26, captura 33, trimestre 10, apoyo 15, planeación 19, exámenes 32 y precios 16.
- **Prueba nueva `herramientas/probar-persistencia.js` (80 comprobaciones, celular y escritorio):** usa un perfil de navegador guardado en disco con el service worker activo, como un teléfono real:
  1. La primera vez se llena todo **desde la pantalla**: recorrido de bienvenida (saltado), grupo "1° A" con color, 4 alumnos pegados (con acentos y ñ), pase de lista de hoy, nota del diario, firma y observación del reporte para papás y una fecha propia en el calendario.
  2. Se **cierra el navegador por completo** y se vuelve a abrir con internet: lo guardado es idéntico, el recorrido ya no sale, Mi día muestra "1° A ✓ Lista tomada", y cada pantalla (grupo, lista, historial, diario con buscador, reporte con firma y observación, mensaje de WhatsApp, calendario) conserva sus datos.
  3. Se cierra y se abre **sin internet**: la app abre desde la copia guardada, los datos están y se puede cambiar la lista (se guarda).
  4. Se vuelve a abrir con internet: el cambio hecho sin conexión se conservó.
  Comprobé que la prueba sí detecta una pérdida de datos (con un perfil nuevo al reabrir falla y termina con código 1).
- **Instalación:** los 47 archivos que el service worker guarda para usar sin internet, el manifiesto y sus 4 íconos responden 200 en el enlace.
- Revisé las capturas en vivo (Mi día a 390 px y calendario sin internet en escritorio).
- Las 6 pruebas de la demostración (captura, trimestre, apoyo, planeación, exámenes y precios) tenían fijo `localhost`; ahora aceptan `BASE` como las demás, para correrlas contra el enlace publicado (siguen funcionando igual en local: 125 comprobaciones sin fallas). README: cómo usar `BASE` y lista de pruebas actualizada.
- Bitácora: en la entrada de P24 decía "precio de prueba 9 MXN"; corregido a **$99** (la app siempre mostró $99).
- No hubo que cambiar la app: no se encontraron errores.
- Habilidades usadas: `verification-before-completion` y `systematic-debugging` (la primera corrida marcó 2 fallas en la etiqueta "Mis datos" de Mi día; la causa era mi prueba: Mi día es de la demostración y por diseño dice "Demo", con tus grupos reales arriba. Ajusté la comprobación, no la app).

**Qué sigue:** ya no quedan pendientes en `PENDIENTES.md`. Lo que falta depende de Edgar: crear el formulario con `ENCUESTA.md` y pegar el enlace en `js/config.js` (y subir la versión de `sw.js`), y contestar las preguntas 1, 2, 3, 4, 6, 7 y 8.

**Problemas / notas:** ninguno en la app. Nota: los datos viven en el almacenamiento del navegador; si el maestro borra los datos del sitio o desinstala el navegador, se pierden (por eso existe el respaldo de P19). En iPhone, Safari puede borrar los datos guardados de un sitio que no se abre en 7 días de uso del navegador si la app **no** está instalada en la pantalla de inicio; conviene recomendar instalarla y hacer respaldos.

### 2026-12-08 03:55 (hora de Ciudad de México) — Sesión sin pendientes

- Revisé `PENDIENTES.md`: todos los pendientes (P0 a P25) están marcados como terminados. No hay respuestas nuevas de Edgar en "Preguntas para Edgar" ni cambios suyos en el repositorio, y `URL_ENCUESTA` sigue vacía.
- No se cambió la app. No agregué pendientes nuevos por mi cuenta: la pregunta 7 (calificaciones con grupos reales) espera la decisión de Edgar.
- **Qué sigue:** depende de Edgar: crear el formulario con `ENCUESTA.md`, pegar el enlace en `js/config.js` (y subir la versión de `sw.js`), contestar las preguntas 1, 2, 3, 4, 6, 7 y 8, o agregar pendientes nuevos a `PENDIENTES.md`.
- Habilidades usadas: ninguna (no hubo trabajo que verificar).
- **Problemas:** ninguno.

### 2026-12-08 07:56 (hora de Ciudad de México) — Sesión sin pendientes

- Revisé `PENDIENTES.md`: P0 a P25 siguen terminados; no hay pendientes nuevos. No hay respuestas nuevas de Edgar en "Preguntas para Edgar", ni commits suyos desde la sesión anterior, y `URL_ENCUESTA` sigue vacía.
- Comprobé que el enlace publicado responde (página, `sw.js`, manifiesto y `js/config.js`: 200). No se cambió la app.
- **Qué sigue:** depende de Edgar: crear el formulario con `ENCUESTA.md` y pegar el enlace en `js/config.js` (subiendo la versión de `sw.js`), contestar las preguntas 1, 2, 3, 4, 6, 7 y 8, o agregar pendientes a `PENDIENTES.md`. Mientras no haya pendientes, las sesiones automáticas no tienen trabajo; Edgar puede pausar la tarea programada si quiere.
- Habilidades usadas: ninguna (no hubo trabajo que verificar).
- **Problemas:** ninguno.

### 2026-12-08 08:55 (hora de Ciudad de México) — Sesión sin pendientes

- Revisé `PENDIENTES.md`: P0 a P25 siguen terminados; no hay pendientes nuevos. No hay respuestas de Edgar en "Preguntas para Edgar", ni commits suyos desde la sesión anterior, y `URL_ENCUESTA` sigue vacía. No se cambió la app.
- **Qué sigue:** depende de Edgar (formulario con `ENCUESTA.md` y enlace en `js/config.js` subiendo la versión de `sw.js`; preguntas 1, 2, 3, 4, 6, 7 y 8; o pendientes nuevos en `PENDIENTES.md`).
- Habilidades usadas: ninguna (no hubo trabajo que verificar).
- **Problemas:** ninguno.

### 2026-12-08 12:56 (hora de Ciudad de México) — Sesión sin pendientes

- Revisé `PENDIENTES.md`: P0 a P25 siguen terminados; no hay pendientes nuevos. No hay respuestas de Edgar en "Preguntas para Edgar", ni commits suyos desde la sesión anterior, y `URL_ENCUESTA` sigue vacía. El enlace publicado responde (página, `sw.js` y `js/config.js`: 200). No se cambió la app.
- **Qué sigue:** depende de Edgar (formulario con `ENCUESTA.md` y enlace en `js/config.js` subiendo la versión de `sw.js`; preguntas 1, 2, 3, 4, 6, 7 y 8; o pendientes nuevos en `PENDIENTES.md`). Nota: la fecha límite de `CLAUDE.md` es el 10 de diciembre de 2026, 13:00; después las sesiones solo anotarán "Sesión omitida por fecha límite".
- Habilidades usadas: ninguna (no hubo trabajo que verificar).
- **Problemas:** ninguno.

### 2026-12-08 13:55 (hora de Ciudad de México) — Sesión sin pendientes

- Revisé `PENDIENTES.md`: P0 a P25 siguen terminados; no hay pendientes nuevos. No hay respuestas de Edgar en "Preguntas para Edgar" ni commits suyos desde la sesión anterior. No se cambió la app.
- **Qué sigue:** depende de Edgar (formulario con `ENCUESTA.md` y enlace en `js/config.js` subiendo la versión de `sw.js`; preguntas 1, 2, 3, 4, 6, 7 y 8; o pendientes nuevos en `PENDIENTES.md`).
- Habilidades usadas: ninguna (no hubo trabajo que verificar).
- **Problemas:** ninguno.

### 2026-12-08 17:56 (hora de Ciudad de México) — Sesión sin pendientes

- Revisé `PENDIENTES.md`: P0 a P25 siguen terminados; no hay pendientes nuevos. No hay respuestas de Edgar en "Preguntas para Edgar" ni commits suyos desde la sesión anterior, y `URL_ENCUESTA` sigue vacía. No se cambió la app.
- **Qué sigue:** depende de Edgar (formulario con `ENCUESTA.md` y enlace en `js/config.js` subiendo la versión de `sw.js`; preguntas 1, 2, 3, 4, 6, 7 y 8; o pendientes nuevos en `PENDIENTES.md`).
- Habilidades usadas: ninguna (no hubo trabajo que verificar).
- **Problemas:** ninguno.

### 2026-12-08 18:55 (hora de Ciudad de México) — Sesión sin pendientes

- Revisé `PENDIENTES.md`: P0 a P25 siguen terminados; no hay pendientes nuevos. No hay respuestas de Edgar en "Preguntas para Edgar" ni commits suyos desde la sesión anterior, y `URL_ENCUESTA` sigue vacía. No se cambió la app.
- **Qué sigue:** depende de Edgar (formulario con `ENCUESTA.md` y enlace en `js/config.js` subiendo la versión de `sw.js`; preguntas 1, 2, 3, 4, 6, 7 y 8; o pendientes nuevos en `PENDIENTES.md`). La fecha límite de `CLAUDE.md` (10 de diciembre de 2026, 13:00) llega mañana.
- Habilidades usadas: ninguna (no hubo trabajo que verificar).
- **Problemas:** ninguno.

### 2026-12-08 19:56 (hora de Ciudad de México) — Sesión sin pendientes

- Revisé `PENDIENTES.md`: P0 a P25 siguen terminados; no hay pendientes nuevos. No hay respuestas de Edgar en "Preguntas para Edgar" ni commits suyos desde la sesión anterior, y `URL_ENCUESTA` sigue vacía. No se cambió la app.
- **Qué sigue:** depende de Edgar (formulario con `ENCUESTA.md` y enlace en `js/config.js` subiendo la versión de `sw.js`; preguntas 1, 2, 3, 4, 6, 7 y 8; o pendientes nuevos en `PENDIENTES.md`). La fecha límite de `CLAUDE.md` (10 de diciembre de 2026, 13:00) llega mañana.
- Habilidades usadas: ninguna (no hubo trabajo que verificar).
- **Problemas:** ninguno.

### 2026-12-08 20:55 (hora de Ciudad de México) — Sesión sin pendientes

- Revisé `PENDIENTES.md`: P0 a P25 siguen terminados; no hay pendientes nuevos. No hay respuestas de Edgar en "Preguntas para Edgar" ni commits suyos desde la sesión anterior, y `URL_ENCUESTA` sigue vacía. No se cambió la app.
- **Qué sigue:** depende de Edgar (formulario con `ENCUESTA.md` y enlace en `js/config.js` subiendo la versión de `sw.js`; preguntas 1, 2, 3, 4, 6, 7 y 8; o pendientes nuevos en `PENDIENTES.md`). La fecha límite de `CLAUDE.md` (10 de diciembre de 2026, 13:00) llega pasado mañana a mediodía.
- Habilidades usadas: ninguna (no hubo trabajo que verificar).
- **Problemas:** ninguno.
