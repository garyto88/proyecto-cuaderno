/*
 * Planeación de EJEMPLO (contenido fijo) para la demostración de "Planeación con IA".
 *
 * La usan dos partes:
 *   - La pantalla #/planeacion (vista previa en el navegador): window.PlaneacionEjemplo
 *   - El generador del Word (herramientas/generar-planeacion.js, en Node): module.exports
 *
 * Escuela, docente y grupo son ficticios. El contenido es real y está pensado para usarse en clase:
 * Tecnología 2° (énfasis Electrónica), proyecto "Lámpara automática que ahorra energía".
 * IMPORTANTE: el PDA está redactado como ejemplo; hay que verificarlo contra el Programa sintético
 * de la Fase 6 antes de usar la planeación de verdad (ver "Preguntas para Edgar" en BITACORA.md).
 */
(function (raiz) {
  'use strict';

  var planeacion = {
    titulo: 'Planeación didáctica',
    proyecto: 'Lámpara automática que ahorra energía',
    escuela: 'Secundaria Técnica Ejemplo',

    datos: [
      ['Escuela', 'Secundaria Técnica Ejemplo (CCT de ejemplo)'],
      ['Docente', 'Docente de ejemplo'],
      ['Disciplina', 'Tecnología · énfasis Electrónica'],
      ['Grado y grupo', '2° B · Fase 6'],
      ['Campo formativo', 'De lo Humano y lo Comunitario'],
      ['Periodo', 'Segundo trimestre · semana del 11 al 15 de enero de 2027'],
      ['Sesiones', '3 sesiones de 100 minutos (2 módulos de 50 min)'],
      ['Metodología', 'Aprendizaje Servicio (AS) con trabajo por proyectos']
    ],

    contenido: 'Usos e implicaciones de la energía en los procesos técnicos.',
    pda: 'Identifica cómo se transforma y se controla la energía eléctrica en un circuito y propone formas de usarla de manera eficiente y segura en su escuela y su comunidad.',
    notaPda: 'PDA redactado como ejemplo: verifica el texto oficial en el Programa sintético de la Fase 6 antes de entregar.',

    ejes: ['Pensamiento crítico', 'Vida saludable (cuidado del ambiente y uso responsable de la energía)'],

    proposito: 'Que el alumnado construya un circuito con transistor y fotorresistencia que encienda una luz solo cuando oscurece, mida cómo cambian la resistencia y el voltaje, y proponga a su escuela una acción concreta para ahorrar energía.',

    producto: 'Lámpara automática funcionando, tabla de mediciones en la bitácora y un cartel con una recomendación de ahorro de energía para la escuela.',

    materiales: [
      'Por equipo de 3: protoboard, batería de 9 V con broche y cables para protoboard.',
      'Transistor NPN BC547 (o 2N2222; revisa el orden de sus terminales en la hoja de datos, cambia según el modelo).',
      'LED de 5 mm, resistencias de 470 Ω, 10 kΩ y 100 kΩ, fotorresistencia (LDR) y botón pulsador.',
      'Potenciómetro de 100 kΩ (para ajustar con cuánta luz se apaga la lámpara).',
      'Multímetro (uno por equipo o compartido) y pinzas de corte.',
      'Para el grupo: proyector, hoja de datos del transistor impresa y cartulinas para los carteles.'
    ],

    seguridad: [
      'Se trabaja solo con la batería de 9 V. Nunca se conecta nada a la corriente de la casa o de la escuela (127 V).',
      'No unir directamente los dos polos de la batería: se calienta y puede dañarse.',
      'Desconectar la batería antes de cambiar cualquier componente.',
      'Revisar la orientación del LED y las terminales del transistor antes de conectar.',
      'Al cortar terminales, apuntar las puntas hacia abajo y lejos de la cara.'
    ],

    sesiones: [
      {
        numero: 1,
        titulo: '¿Cómo puede un circuito decidir solo cuándo encender?',
        duracion: '100 min',
        momentos: [
          {
            momento: 'Inicio', minutos: 15,
            actividades: [
              'Pregunta detonadora: “En la escuela, ¿cuántas luces se quedan encendidas aunque ya sea de día? ¿Qué podríamos hacer?”. Lluvia de ideas en el pizarrón.',
              'Se presenta el reto del proyecto: construir una lámpara que se encienda sola al oscurecer, para usar menos energía.'
            ]
          },
          {
            momento: 'Desarrollo', minutos: 70,
            actividades: [
              'Explicación breve con una analogía: el transistor funciona como una llave de agua; una corriente pequeña en la base controla una corriente mayor entre el colector y el emisor.',
              'Con la hoja de datos, cada equipo identifica las terminales del transistor: emisor (E), base (B) y colector (C).',
              'En equipos de 3 arman en la protoboard el circuito base: el LED con su resistencia de 470 Ω va del positivo de la batería al colector; el emisor va al negativo. Un botón conecta la base al positivo a través de una resistencia de 10 kΩ, y una resistencia de 100 kΩ va de la base al negativo para que el LED quede apagado al soltar el botón.',
              'Prueban: al presionar el botón el LED enciende. Anotan en la bitácora qué pasa y por qué creen que pasa.'
            ]
          },
          {
            momento: 'Cierre', minutos: 15,
            actividades: [
              'Cada equipo explica en una frase qué hace el transistor en su circuito.',
              'En la bitácora dibujan el diagrama del circuito con sus símbolos.'
            ]
          }
        ],
        evidencia: 'Circuito con botón funcionando y diagrama en la bitácora.'
      },
      {
        numero: 2,
        titulo: 'Que la luz decida: la fotorresistencia',
        duracion: '100 min',
        momentos: [
          {
            momento: 'Inicio', minutos: 10,
            actividades: [
              'Repaso rápido del circuito de la sesión anterior.',
              'Pregunta: “¿Qué componente puede darse cuenta de si hay luz o no?”. Se presenta la fotorresistencia (LDR).'
            ]
          },
          {
            momento: 'Desarrollo', minutos: 75,
            actividades: [
              'Con el multímetro en la escala de resistencia, miden la LDR con luz y tapándola con la mano. Registran los valores en una tabla (por ejemplo, cerca de 1 kΩ con luz y más de 100 kΩ en oscuridad; cambia según la pieza).',
              'Con la batería desconectada, quitan el botón y la resistencia de 100 kΩ y arman un divisor de voltaje: la resistencia de 10 kΩ en serie con el potenciómetro de 100 kΩ va del positivo a la base, y la LDR va de la base al negativo. (La resistencia de 10 kΩ protege la base aunque el potenciómetro quede en cero.)',
              'Conectan la batería y giran el potenciómetro hasta que el LED se apague con la luz del salón y encienda al tapar la LDR.',
              'Miden el voltaje entre la base y el negativo con luz y en oscuridad (apagado: menos de 0.6 V; encendido: cerca de 0.7 V, porque la base no sube más).',
              'Si no funciona, revisan en este orden: batería, orientación del LED, terminales del transistor y conexiones de la LDR.'
            ]
          },
          {
            momento: 'Cierre', minutos: 15,
            actividades: [
              'Comparan sus mediciones con otro equipo.',
              'Discusión guiada: ¿por qué cambia el voltaje en la base cuando oscurece?'
            ]
          }
        ],
        evidencia: 'Tabla de mediciones de resistencia y voltaje (se califica como Práctica 4).'
      },
      {
        numero: 3,
        titulo: 'Mejoramos y compartimos con la escuela',
        duracion: '100 min',
        momentos: [
          {
            momento: 'Inicio', minutos: 10,
            actividades: [
              'Pregunta: “¿Cuánta energía se ahorra si una luz solo enciende cuando hace falta?”.'
            ]
          },
          {
            momento: 'Desarrollo', minutos: 70,
            actividades: [
              'Reto (opcional): ¿cómo lograr lo contrario, que el LED encienda con luz, como una alarma que avisa cuando alguien abre un cajón? Pista: del positivo a la base pongan la resistencia de 10 kΩ en serie con la LDR, y el potenciómetro de la base al negativo.',
              'Cálculo de ahorro en equipo: un foco LED de 9 W que pasa de estar encendido 12 horas a 6 horas al día ahorra 9 W × 6 h = 54 Wh diarios, es decir, cerca de 1.6 kWh al mes.',
              'Aprendizaje Servicio: cada equipo diseña un cartel para la escuela con una recomendación concreta para ahorrar energía, apoyada en su cálculo.'
            ]
          },
          {
            momento: 'Cierre', minutos: 20,
            actividades: [
              'Cada equipo presenta su lámpara y su cartel en 2 minutos.',
              'Coevaluación con la lista de cotejo y reflexión: ¿en qué lugar de su casa o su comunidad usarían este circuito?'
            ]
          }
        ],
        evidencia: 'Lámpara automática funcionando, cálculo de ahorro y cartel para la escuela.'
      }
    ],

    // Actividades por niveles (P11): la misma práctica de la sesión 2 en tres versiones.
    // Cambia la ayuda y la profundidad, no la meta: todos arman la lámpara y explican por qué funciona.
    niveles: {
      actividad: 'Práctica de la sesión 2: la lámpara que se enciende sola',
      meta: 'Meta común: armar el circuito con la fotorresistencia y explicar por qué el LED enciende en la oscuridad. Las tres versiones cuentan para el mismo criterio (Prácticas) y se revisan con la misma lista de cotejo.',
      versiones: [
        {
          id: 'apoyo',
          nombre: 'Apoyo',
          titulo: 'Versión de apoyo',
          para: 'Para quien todavía necesita apoyo',
          pasos: [
            'Recibe una tarjeta con el diagrama a color, paso a paso, con cada componente dibujado en su lugar de la protoboard.',
            'Trabaja en pareja con un monitor. Arma el circuito un paso a la vez y marca cada paso con ✓ antes de seguir.',
            'Mide solo dos valores: la resistencia de la LDR con luz y tapada, en una tabla que ya tiene las dos casillas.',
            'Completa la frase: “El LED enciende en la oscuridad porque la resistencia de la LDR ____ y el voltaje en la base ____”.'
          ],
          producto: 'Circuito funcionando, tabla con 2 mediciones y la frase completa.'
        },
        {
          id: 'esperado',
          nombre: 'Esperado',
          titulo: 'Versión esperada',
          para: 'Para la mayoría del grupo',
          pasos: [
            'Arma el circuito a partir del diagrama con símbolos (sin dibujo de la protoboard).',
            'Mide la resistencia de la LDR y el voltaje en la base, con luz y en oscuridad: 4 valores en su tabla.',
            'Ajusta el potenciómetro para que la lámpara funcione con la luz del salón.',
            'Explica con sus palabras, en 3 a 5 renglones, por qué cambia el voltaje en la base.'
          ],
          producto: 'Circuito funcionando, tabla con 4 mediciones y explicación escrita.'
        },
        {
          id: 'avanzado',
          nombre: 'Avanzado',
          titulo: 'Versión avanzada',
          para: 'Para quien ya domina el tema',
          pasos: [
            'Arma el circuito sin ayuda y mide la resistencia de la LDR y el voltaje en la base con tres niveles de luz: junto a la ventana, con la luz del salón y tapada.',
            'Con la batería desconectada, mide cuánto quedó el potenciómetro. Con la fórmula del divisor de voltaje calcula el voltaje en la base con luz y lo compara con su medición.',
            'Explica por qué en la oscuridad el voltaje en la base ya no sube de unos 0.7 V aunque la LDR siga aumentando.',
            'Propone un lugar de la escuela donde convendría instalar el circuito y apoya como monitor a un compañero.'
          ],
          producto: 'Tabla con 3 niveles de luz, cálculo comparado con la medición y propuesta para la escuela.'
        }
      ]
    },

    evaluacion: {
      descripcion: 'Evaluación formativa durante las tres sesiones. Las evidencias se suman a los criterios del trimestre: Prácticas (40 %), Proyecto (30 %), Participación (15 %) y Cuaderno (15 %).',
      indicadores: [
        'Identifica las terminales del transistor (E, B y C).',
        'Arma el circuito con orden y sin cortocircuitos.',
        'Mide resistencia y voltaje con el multímetro en la escala correcta.',
        'Registra sus mediciones en una tabla.',
        'Explica con sus palabras por qué el LED enciende en la oscuridad.',
        'Trabaja de forma segura y colabora con su equipo.'
      ],
      instrumentos: [
        'Lista de cotejo de la práctica (Prácticas).',
        'Lámpara funcionando y cartel (Proyecto).',
        'Presentación del equipo (Participación).',
        'Diagrama y tabla en la bitácora (Cuaderno).'
      ]
    },

    ajustes: [
      'Diagrama a color paso a paso para quien lo necesite, con cada componente en su lugar.',
      'Equipos mixtos con un alumno monitor que ya domina la protoboard.',
      'Tiempo extra para terminar la tabla de mediciones o entregarla en la siguiente clase.'
    ],

    firmas: ['Elaboró: Docente de ejemplo', 'Revisó: Coordinación de Tecnologías', 'Vo. Bo.: Dirección'],

    pie: 'Ejemplo generado con Proyecto Cuaderno (demostración). Escuela, docente y grupo son ficticios.'
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = planeacion;
  else raiz.PlaneacionEjemplo = planeacion;
})(typeof window !== 'undefined' ? window : this);
