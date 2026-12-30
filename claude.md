# Simulación 3D de Perseverance en Marte

## Descripción

Quiero construir, con ayuda de Claude, una simulación en 3D de **Perseverance**, el rover de la NASA que explora Marte. El objetivo es tener una primera versión funcional al terminar una **clase de 60 minutos**.

## Alcance de la primera versión

- Terreno marciano en 3D: suelo rojizo, rocas y cielo de tono anaranjado.
- Rover con sus partes reconocibles: cuerpo, 6 ruedas, mástil con cámaras, brazo robótico, antena y generador de energía (RTG).
- Manejo con el teclado (flechas o WASD).
- Cámara que sigue al rover y se puede girar con el ratón.

**Si sobra tiempo:** recolección de muestras, panel con datos (velocidad, distancia) y el helicóptero Ingenuity.

## Propuesta técnica

- HTML + JavaScript con [Three.js](https://threejs.org/), para abrirlo en el navegador sin instalar un motor de juegos.
- Modelo del rover hecho con figuras geométricas simples.
- Three.js se carga desde internet, así que se necesita conexión.

## Plan de la clase (60 minutos)

| Minutos | Etapa | Resultado esperado |
|---|---|---|
| 0–5 | Preparación | Página abierta con una escena 3D vacía |
| 5–15 | Marte | Terreno, rocas, cielo y luz |
| 15–30 | Rover | Modelo de Perseverance armado |
| 30–40 | Movimiento | Manejo con teclado y ruedas que giran |
| 40–50 | Cámara y detalles | Seguimiento, brazo y mástil |
| 50–55 | Pruebas | Errores corregidos |
| 55–60 | Presentación | Demostración y siguientes ideas |

## Cómo quiero que me ayude Claude

- Responder en español y explicar de forma sencilla.
- Avanzar por etapas pequeñas que se puedan probar en el navegador.
- Priorizar que funcione antes que agregar detalles.
- **Guardar el proceso:** al terminar cada etapa, anotar en la bitácora qué se hizo, qué falló y qué sigue.

## Bitácora del proceso

### 30/12/2026: Definición del proyecto

- Se revisó la carpeta `Ejercicios`; `claude.md` estaba vacío.
- Se escribió la descripción, el alcance, la propuesta técnica y el plan de 60 minutos.
- **Estado:** todavía no hay código.
- **Siguiente paso:** crear la escena 3D base.