# Proyecto Cuaderno

Maqueta navegable de una app para docentes de secundaria en México: pase de lista, evaluación,
planeación y exámenes. **"Proyecto Cuaderno" es un nombre provisional.**

Sirve para enseñársela a otros maestros y preguntarles si pagarían por la app real.
No tiene base de datos ni cuentas: **todos los datos son inventados** (escuela ficticia
"Secundaria Técnica Ejemplo").

## Cómo publicarla en internet (GitHub Pages) — una sola vez

**Ya está publicada (revisada el 7 de diciembre de 2026):** <https://garyto88.github.io/proyecto-cuaderno/>.
Los pasos de abajo quedan solo como referencia.

1. Entra a <https://github.com/garyto88/proyecto-cuaderno> con tu cuenta.
2. Arriba, toca **Settings** (Configuración).
3. En el menú de la izquierda, toca **Pages**.
4. En **Build and deployment → Source**, elige **Deploy from a branch**.
5. En **Branch**, elige **main** y la carpeta **/ (root)**. Toca **Save**.
6. Espera 1 o 2 minutos y recarga la página de Settings → Pages. Arriba aparecerá el enlace, algo así como:
   **https://garyto88.github.io/proyecto-cuaderno/**

Ese es el enlace que puedes mandar por WhatsApp. Cada vez que se suban cambios a `main`,
la página se actualiza sola en uno o dos minutos.

## Cómo instalarla en el celular

- **Android (Chrome):** abre el enlace, toca el menú **⋮** y elige **Instalar app** o **Agregar a la pantalla principal**.
- **iPhone (Safari):** abre el enlace, toca **Compartir** y elige **Agregar a inicio**.

Dentro de la maqueta también está la explicación, en **Más → Instalar en mi celular**.

## Cómo probarla en tu computadora

Necesitas un servidor local (abrir `index.html` con doble clic funciona, pero sin modo sin conexión):

```bash
python3 -m http.server 8123
# y abre http://localhost:8123/ en el navegador
```

## Cómo está organizada

| Archivo o carpeta | Para qué sirve |
|---|---|
| `index.html` | La única página. Tiene la barra superior, el área de contenido y la barra de navegación. |
| `css/estilos.css` | Colores, letra y acomodo. Azul institucional `#1F4E79`. |
| `js/app.js` | Núcleo: cambia de pantalla según la dirección (`#/hoy`, `#/grupos`…), avisos, menús e íconos. |
| `js/pantallas/` | Un archivo por pantalla. Cada uno se registra con `Cuaderno.registrar('nombre', {...})`. |
| `js/datos.js` | Datos de ejemplo (alumnos, grupos, horario…). |
| `js/almacen.js` | **Fase 2:** datos reales del maestro (grupos y alumnos), guardados **solo en el navegador** de ese dispositivo. |
| `js/listas.js` | Lee listas de alumnos escritas, pegadas, en CSV o en hojas de Excel, y adivina las columnas. |
| `ejemplos/plantilla-lista-alumnos.xlsx` | Plantilla para escribir una lista e importarla (se crea con `python3 herramientas/generar-plantilla-lista.py`). |
| `herramientas/listas-prueba/` | Listas inventadas en varios formatos para probar la importación (`python3 herramientas/generar-listas-prueba.py`). |
| `manifest.webmanifest`, `sw.js` | Lo que permite instalarla en el celular y abrirla sin internet. |
| `iconos/` | Ícono provisional (SVG y PNG). |
| `herramientas/revisar.js` | Revisión automática: abre cada pantalla a 390 px y en escritorio y busca errores. |
| `herramientas/validar-datos.js` | Comprueba los datos de ejemplo con varias fechas (`node herramientas/validar-datos.js`). |
| `js/planeacion-ejemplo.js`, `js/examen-ejemplo.js` | Contenido de la planeación y del examen de ejemplo. Lo usan las pantallas y los generadores. |
| `ejemplos/` | Archivos que se descargan desde la app: `planeacion-tecnologia-2.docx` y `examen-ejemplo.pdf`. |
| `herramientas/generar-*.js` | Vuelven a crear el Word y el PDF de `ejemplos/` cuando cambias su contenido. |
| `herramientas/probar-*.js` | Pruebas de cada pantalla (captura, trimestre, apoyo, planeación, exámenes, mis grupos, importar, pase de lista, respaldo, reportes, diario, calendario, bienvenida y presentación). `probar-persistencia.js` comprueba que los datos se conservan al cerrar y volver a abrir el navegador, con y sin internet. |
| `js/config.js`, `ENCUESTA.md` | Enlace de la encuesta (`URL_ENCUESTA`) y las 5 preguntas listas para crear el formulario de Google. |
| `GUIA_PRESENTACION.md` | Cómo enseñar la maqueta a otros maestros, qué preguntarles y mensaje de WhatsApp para mandar el enlace. |
| `PENDIENTES.md`, `BITACORA.md` | Lista de trabajo y registro de cada sesión. |

### Para agregar una pantalla nueva

1. Crea `js/pantallas/mi-pantalla.js` con `Cuaderno.registrar('mi-pantalla', { titulo, seccion, render })`
   (en `js/app.js` está explicado cada campo).
2. Agrega `<script src="js/pantallas/mi-pantalla.js" defer></script>` en `index.html`.
3. Agrega el archivo a la lista `ARCHIVOS` de `sw.js` y sube el número de `VERSION`.
4. Si ya aparecía en un menú con la etiqueta "Próximamente", la etiqueta se quita sola.

### Para cambiar la planeación o el examen de ejemplo

Edita `js/planeacion-ejemplo.js` o `js/examen-ejemplo.js` y vuelve a generar el archivo descargable:

```bash
NODE_PATH=$(npm root -g) node herramientas/generar-planeacion.js   # Word (necesita: npm install -g docx@9)
node herramientas/validar-examen.js                                # revisa puntos, claves y cálculos del examen
NODE_PATH=$(npm root -g) node herramientas/generar-examen.js       # PDF (necesita Playwright con Chromium)
```

Luego sube el número de `VERSION` en `sw.js` para que los celulares bajen el archivo nuevo.

### Revisión automática

```bash
python3 -m http.server 8123 &
NODE_PATH=$(npm root -g) node herramientas/revisar.js capturas hoy grupos evaluar
```

Para revisar el enlace publicado en lugar del servidor local, antepón `BASE=https://garyto88.github.io/proyecto-cuaderno/` (sirve para `revisar.js` y para todas las pruebas `probar-*.js`).
