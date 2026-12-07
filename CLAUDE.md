# Proyecto Cuaderno — instrucciones para cada sesión de trabajo

## Qué es este proyecto

Prototipo (maqueta navegable) de una app para docentes de secundaria en México.
"Proyecto Cuaderno" es un **nombre provisional**. Sirve para enseñárselo a 10–15 maestros
de otras escuelas y preguntarles si pagarían por la app real.

- Autor: Edgar, docente de Tecnología (Electrónica) en una secundaria técnica de Morelos.
- No es la app real: **no hay base de datos, cuentas reales ni IA de pago**. Todo usa datos inventados.
- Escuela ficticia: "Secundaria Técnica Ejemplo". **Nunca** uses el nombre real de la escuela de Edgar,
  de sus alumnos ni de sus compañeros.
- Idioma: español de México, claro, sin tecnicismos. Tono amable y profesional.

## Tecnología

- HTML, CSS y JavaScript sin frameworks pesados (se puede usar una librería pequeña desde cdn.jsdelivr.net si hace falta).
- Página web instalable en el celular (PWA): `manifest.webmanifest` + service worker.
- Pensada primero para celular (ancho 360–430 px); también debe verse bien en computadora.
- Botones y letra grandes (se usa de pie en el salón). Colores sobrios: azul institucional `#1F4E79` como color principal.
- Se publicará con GitHub Pages desde la rama `main`, carpeta raíz. Usa rutas relativas.
- Datos de ejemplo en `js/datos.js`.

## Habilidades (skills) disponibles

Al empezar la sesión, revisa la lista de habilidades (skills) que tienes disponibles. Si están, **cárgalas con la herramienta Skill antes de trabajar** en lo que corresponda y sigue sus indicaciones:

- `anthropic-skills:frontend-design` — diseño visual cuidado de las pantallas.
- `anthropic-skills:motion-web` — animaciones de botones, menús y transiciones.
- `anthropic-skills:docx`, `anthropic-skills:pdf` y `anthropic-skills:xlsx` — archivos de ejemplo en Word, PDF y Excel.
- `anthropic-skills:systematic-debugging` — cuando algo falle, encontrar la causa antes de corregir.
- `anthropic-skills:verification-before-completion` — verificar antes de marcar un pendiente como terminado.
- Si aparece alguna otra habilidad que sirva para este proyecto (por ejemplo, una de Vercel o de otro proveedor para construir escenas 3D, interfaces o animaciones), úsala también.
- Si una habilidad no está disponible, continúa normalmente; no es un error.
- Anota en la bitácora qué habilidades usaste.

## Flujo obligatorio de cada sesión

1. **Fecha límite:** si la fecha y hora actual es posterior al **10 de diciembre de 2026, 13:00 (hora de Ciudad de México)**,
   no trabajes: escribe una línea en BITACORA.md diciendo "Sesión omitida por fecha límite", haz commit y termina.
   (Edgar puede cambiar esta fecha editando esta línea.)
2. Actualiza el repositorio (`git pull`).
3. **Candado:** si existe `EN_CURSO.md` y la hora escrita en él tiene **menos de 2 horas**, otra sesión está trabajando:
   termina sin cambiar nada. Si no existe o es más viejo, créalo con la fecha y hora actual, haz commit y push.
4. Lee las últimas entradas de `BITACORA.md` y luego `PENDIENTES.md`.
5. Toma el **primer pendiente sin marcar** (`- [ ]`), en orden. Si es muy grande, divídelo en subpendientes dentro de PENDIENTES.md y haz el primero.
6. Trabaja con calidad y **verifica**: abre la página en un navegador sin interfaz (Playwright o similar, si se puede instalar),
   revisa errores en la consola y que se vea bien a 390 px de ancho y en escritorio.
7. Marca el pendiente como `- [x]` y agrega una entrada en `BITACORA.md`: fecha y hora, qué hiciste, qué sigue y problemas encontrados.
8. Haz commit con un mensaje claro en español y push a `main`. **Haz commits frecuentes** (después de cada avance importante),
   porque la sesión puede cortarse por el límite de uso.
9. Si todavía tienes tiempo, actualiza la hora de `EN_CURSO.md` y toma el siguiente pendiente.
10. Al terminar, **borra `EN_CURSO.md`**, haz commit y push.

## Reglas

- No borres ni rehagas trabajo de sesiones anteriores sin una razón clara; si cambias algo, explícalo en la bitácora.
- No uses datos personales reales de nadie.
- Imágenes: la terminal no puede descargar archivos de internet. Usa íconos y dibujos hechos con código (SVG/CSS).
- No uses fotos de personas.
- Si algo necesita una decisión de Edgar, anótalo en la sección "Preguntas para Edgar" de BITACORA.md y continúa con lo demás.
