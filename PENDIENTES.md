# Pendientes — Proyecto Cuaderno

Se hacen en orden. Marcar con `- [x]` al terminar.

## Base

- [x] **P0. Estructura base:** `index.html`, `css/estilos.css`, `js/app.js`, navegación entre pantallas (barra inferior en celular), `manifest.webmanifest`, service worker, ícono provisional con el texto "Proyecto Cuaderno". README con instrucciones para que Edgar active GitHub Pages (Settings → Pages → rama main, carpeta raíz).
- [x] **P1. Datos de ejemplo** (`js/datos.js`): escuela ficticia, 3 grupos (1°, 2° y 3°) de 25–30 alumnos con nombres inventados, horario semanal, criterios, calificaciones y asistencias de ejemplo con algunos alumnos en riesgo.

## Pantallas

- [x] **P2. Entrada:** logotipo provisional y botón "Probar la demostración" (sin contraseña).
- [x] **P3. Mi día:** grupos que tocan hoy en orden de horario y avisos (por ejemplo, "3 alumnos con 3 faltas seguidas").
- [x] **P4. Mis grupos:** lista de grupos y botón "Importar alumnos desde Excel" (simulado: muestra cómo sería).
- [x] **P5. Pase de lista:** un toque por alumno para asistencia, falta, retardo o justificada; resumen al final; aviso de que la versión real funcionará sin internet.
- [x] **P6. Mis criterios de evaluación:** el maestro define criterios y porcentajes (ejemplo: prácticas 40 %, proyecto 30 %, participación 15 %, cuaderno 15 %); validar que sumen 100 %.
- [x] **P7. Captura rápida:** elegir una actividad y calificar con un toque por alumno (escala de 4 niveles o de 5 a 10).
- [x] **P8. Calificación del trimestre:** cálculo automático de la calificación final (5 a 10) por alumno y botón "Descargar en Excel" que genere un .xlsx de ejemplo (se puede usar SheetJS desde CDN).
- [x] **P9. Alumnos que necesitan apoyo:** lista por niveles (apoyo, esperado, avanzado) según asistencia y calificaciones.
- [x] **P10. Planeación con IA:** formulario (asignatura, grado, campo formativo, contenido, PDA, semana, número de sesiones) y vista previa. El botón "Descargar en Word" baja una **planeación de ejemplo real** en `ejemplos/planeacion-tecnologia-2.docx`: Tecnología 2° (énfasis Electrónica), escuela ficticia, estilo institucional (azul `#1F4E79`, letra Calibri, momentos Inicio/Desarrollo/Cierre con colores, encabezado y pie de página). Generarla con la librería `docx` de npm y guardarla en el repositorio.
  - [x] **P10a.** Contenido de la planeación de ejemplo en `js/planeacion-ejemplo.js` (lo usan la pantalla y el generador), generador `herramientas/generar-planeacion.js` y archivo `ejemplos/planeacion-tecnologia-2.docx` revisado.
  - [x] **P10b.** Pantalla `#/planeacion`: formulario, "generación" simulada, vista previa y botón "Descargar en Word".
- [x] **P11. Actividades por niveles:** dentro de la planeación, la misma actividad en versión de apoyo, esperada y avanzada.
- [x] **P12. Generador de exámenes:** el maestro escribe los temas y ve un examen de ejemplo listo para imprimir; descargar `ejemplos/examen-ejemplo.pdf` con hoja de respuestas.
  - [x] **P12a.** Contenido del examen de ejemplo en `js/examen-ejemplo.js` (lo usan la pantalla y el generador), generador `herramientas/generar-examen.js` y `ejemplos/examen-ejemplo.pdf` revisado (examen, hoja de respuestas del alumno y clave para el docente).
  - [x] **P12b.** Pantalla `#/examenes`: temas y opciones, "generación" simulada, vista previa del examen, mostrar respuestas y botón "Descargar PDF".
- [x] **P13. Planes y precios:** precio de prueba **$99 MXN al mes**, lo que incluye y botón "Me interesa" que abre la encuesta.
- [x] **P14. Encuesta:** archivo `ENCUESTA.md` con las 5 preguntas para que Edgar cree un formulario de Google (qué te quita más tiempo, qué función usarías más, qué le falta, ¿pagarías $99 al mes?, tu WhatsApp para avisarte). En `js/config.js`, variable `URL_ENCUESTA` vacía que Edgar llenará; si está vacía, el botón muestra un mensaje amable.

## Para presentar

- [x] **P15. Guía de presentación:** `GUIA_PRESENTACION.md` de 1 página (cómo enseñar la maqueta y qué preguntar) y un mensaje de WhatsApp listo para mandar con el link.
- [x] **P16. Revisión final:** recorrer todas las pantallas a 390 px y en escritorio, cero errores en consola, textos revisados, que se pueda instalar en el celular. Anotar en la bitácora el link final de GitHub Pages.
  - [x] **P16a.** Revisión completa en el servidor local y simulando la subcarpeta de GitHub Pages: pantallas, consola, textos, instalación y uso sin internet.
  - [x] **P16b.** Cuando Edgar active GitHub Pages: abrir el enlace en vivo, repetir la revisión ahí y anotar el link final en la bitácora.

## Fase 2: funciones que sí guardan datos (en el celular del maestro, sin servidor)

Los datos se guardan solo en el navegador del maestro (IndexedDB o localStorage, siempre dentro de try/catch) y **nunca salen del teléfono**. Mostrar un aviso claro: "Tus datos se guardan solo en este dispositivo". La demostración con datos inventados debe seguir funcionando igual.

- [x] **P17. Modo "Mis grupos reales":** crear grupos propios, capturar alumnos a mano o **importar una lista real desde Excel/CSV** (con SheetJS); editar y borrar; botón para volver a la demostración.
  - [x] **P17a.** Guardado en el dispositivo (`js/almacen.js`, con aviso si el navegador no deja guardar), cambio entre demostración y "Mis grupos reales", crear/editar/borrar grupos, agregar alumnos a mano o pegando una lista (uno por renglón, también columnas copiadas de Excel), editar, borrar y renumerar alumnos.
  - [x] **P17b.** Importar una lista real desde Excel (.xlsx/.xls) o CSV: detectar columnas (número, apellidos, nombre), permitir ajustarlas, vista previa, agregar a un grupo nuevo o existente, plantilla de Excel descargable y prueba con archivos reales de distintos formatos.
- [x] **P18. Pase de lista real sin internet:** usa los grupos propios, guarda por fecha, funciona sin conexión (service worker) e historial por alumno (faltas, retardos y porcentaje de asistencia).
- [x] **P19. Respaldo y exportación:** descargar un respaldo (archivo .json) y restaurarlo en otro teléfono; exportar asistencia y calificaciones a Excel.
- [x] **P20. Reporte para papás:** resumen por alumno (asistencia, trabajos sin entregar, calificación parcial y una observación del maestro) en PDF para imprimir y en texto listo para copiar a WhatsApp, con lenguaje respetuoso.
  - [x] **P20a.** Reporte con los grupos reales: asistencia y observación del maestro (se guarda), firma opcional (nombre del docente y escuela), texto para WhatsApp (copiar o abrir WhatsApp) y PDF por alumno y de todo el grupo (para la junta de padres).
  - [x] **P20b.** El mismo reporte en la demostración, con calificación parcial y trabajos sin entregar (de la captura de ejemplo).
- [x] **P21. Diario de clase:** nota rápida de cada sesión por grupo (qué se vio, incidencias, pendientes) con buscador.
- [x] **P22. Calendario escolar de ejemplo:** periodos de evaluación, días de Consejo Técnico y vacaciones (ficticios y editables), con avisos de "faltan X días para cerrar el trimestre".
- [ ] **P23. Recorrido de bienvenida:** 4 o 5 pasos cortos que explican la app la primera vez que se abre (se puede saltar y volver a ver).
- [ ] **P24. Página de presentación:** pantalla inicial para maestros que llegan por el link: qué problema resuelve, 3 beneficios, capturas de las pantallas, precio de prueba y botón "Probar la demostración".
- [ ] **P25. Revisión final de la fase 2:** recorrido completo en el link en vivo a 390 px y en escritorio, sin errores en consola, probando que los datos se conservan al cerrar y volver a abrir.

