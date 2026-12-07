# Encuesta para maestros — Proyecto Cuaderno

Encuesta corta (5 preguntas, unos 2 minutos) para saber si los maestros usarían la app y si pagarían por ella.
Se abre desde el botón **Me interesa** de la pantalla "Planes y precios".

Todo el texto de abajo está listo para **copiar y pegar** en un formulario de Google.

---

## 1. Crear el formulario (10 minutos)

1. Entra a <https://forms.google.com> con tu cuenta de Google y toca **Formulario en blanco**.
2. Copia el **título** y la **descripción** (sección 2).
3. Agrega las **5 preguntas** (sección 3). En cada una elige el tipo de respuesta que se indica y activa o desactiva **Obligatoria** como dice.
4. En **Configuración** (engrane o pestaña "Configuración"):
   - **Respuestas → Recopilar direcciones de correo electrónico:** *No recopilar*. Así nadie tiene que iniciar sesión.
   - **Respuestas → Limitar a 1 respuesta:** desactivado (si lo activas, pide cuenta de Google y muchos maestros no la usan en el celular).
   - **Presentación → Mensaje de confirmación:** pega el mensaje de la sección 4.
   - **Presentación → Ver resumen de resultados:** desactivado (para que nadie vea los WhatsApp de los demás).
5. Toca **Vista previa** (ícono de ojo) y contéstalo tú una vez desde el celular.
6. Toca **Enviar → ícono de enlace (🔗) → Acortar URL → Copiar**. Queda algo como `https://forms.gle/AbCdEf123`.

## 2. Título y descripción

**Título:**

> Proyecto Cuaderno: ¿te serviría esta app?

**Descripción:**

> Gracias por probar la demostración. Son 5 preguntas y te toman unos 2 minutos.
> Con tus respuestas decidimos qué se construye primero y si el precio de prueba ($99 al mes) es justo.
> No te pedimos tu nombre ni el de tu escuela.
> Responsable de los datos: [tu nombre]. Contacto: [tu correo].

La última línea es un **aviso de privacidad** sencillo: como la pregunta 5 pide un número de WhatsApp,
la ley de protección de datos personales pide decir quién los guarda y para qué (el "para qué" ya está en la pregunta 5).
Cambia lo que está entre corchetes antes de publicar.

## 3. Las 5 preguntas

### Pregunta 1 — Qué te quita más tiempo

- **Texto:** ¿Qué parte de tu trabajo te quita más tiempo fuera del salón?
- **Descripción de la pregunta:** Elige hasta 2.
- **Tipo:** Casillas de verificación · **Obligatoria:** sí
- **Opciones:**
  - Pasar lista y llevar el control de asistencias
  - Capturar calificaciones y sacar promedios
  - Hacer las planeaciones
  - Hacer y calificar exámenes
  - Llenar formatos y reportes para la dirección
  - Avisar a las familias sobre faltas o trabajos
  - Otra… (activa la opción **"Otro"** del formulario)
- **Validación** (menú ⋮ de la pregunta → *Validación de respuesta*): **Seleccionar como máximo** → **2**,
  texto de error: *Elige como máximo 2 opciones.*

### Pregunta 2 — Qué función usarías más

- **Texto:** De lo que viste en la demostración, ¿qué usarías más?
- **Tipo:** Opción múltiple · **Obligatoria:** sí
- **Opciones:**
  - Pase de lista con un toque
  - Captura rápida de calificaciones
  - Calificación del trimestre y descarga en Excel
  - Alumnos que necesitan apoyo (con mensaje para la familia)
  - Planeación con IA y descarga en Word
  - Actividades por niveles (apoyo, esperado y avanzado)
  - Generador de exámenes con hoja de respuestas

### Pregunta 3 — Qué le falta

- **Texto:** ¿Qué le falta a la app para que la uses todos los días?
- **Descripción de la pregunta:** Por ejemplo: una función, un formato de tu escuela o algo que no te gustó.
- **Tipo:** Párrafo · **Obligatoria:** no

### Pregunta 4 — ¿Pagarías $99 al mes?

- **Texto:** Cuando la app esté terminada, ¿pagarías $99 MXN al mes por ella?
- **Tipo:** Opción múltiple · **Obligatoria:** sí
- **Opciones:**
  - Sí, la pagaría
  - Tal vez, si tuviera lo que le falta
  - Solo si costara menos
  - Solo la usaría si fuera gratis
  - Debería pagarla mi escuela o la supervisión

### Pregunta 5 — WhatsApp para avisarte

- **Texto:** Si quieres que te avisemos cuando la app esté lista, escribe tu número de WhatsApp.
- **Descripción de la pregunta:** 10 dígitos, sin espacios. Es opcional. Solo lo usaremos para avisarte de esta app y no lo compartiremos con nadie. Si después ya no quieres avisos, contesta "ya no" y lo borramos.
- **Tipo:** Respuesta corta · **Obligatoria:** no
- **Validación** (menú ⋮ → *Validación de respuesta*): **Expresión regular → Coincide con** → `^[0-9]{10}$`,
  texto de error: *Escribe 10 dígitos, sin espacios ni guiones.*

## 4. Mensaje de confirmación

> ¡Gracias! Tus respuestas nos ayudan a decidir qué construir. Si dejaste tu WhatsApp, te avisaremos cuando la app esté lista.

## 5. Conectar la encuesta con la app

1. Abre `js/config.js` en GitHub (toca el lápiz ✏️ para editar).
2. Pega el enlace entre las comillas:

   ```js
   var URL_ENCUESTA = 'https://forms.gle/AbCdEf123';
   ```

3. Abre `sw.js` y sube el número de la versión (por ejemplo, de `cuaderno-v12` a `cuaderno-v13`) para que los celulares
   que ya tenían la app guardada bajen el cambio.
4. Guarda con **Commit changes**. En 1 o 2 minutos GitHub Pages publica el cambio.
5. Prueba: abre la demo → **Más → Planes y precios → Me interesa**. Debe abrirse el formulario.
   Mientras `URL_ENCUESTA` esté vacía, el botón muestra el mensaje "La encuesta todavía no está lista…".

## 6. Ver los resultados

- En el formulario, pestaña **Respuestas**: gráficas de cada pregunta.
- Toca **Vincular con Hojas de cálculo** para tener todas las respuestas en una tabla.
- Qué mirar primero:
  - **Pregunta 4:** cuántos contestan "Sí, la pagaría" o "Tal vez". Esa es la señal principal para seguir con la app real.
  - **Pregunta 2:** qué función construir primero.
  - **Pregunta 3:** ideas que no estaban en la demostración.
- **Cuida los números de WhatsApp:** no compartas la hoja de respuestas con otras personas y bórralos cuando ya no los necesites.
