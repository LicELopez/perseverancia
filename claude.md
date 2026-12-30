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

### 30/12/2026: Pasos 1 y 2 de PLAN.md (Vite + Three.js, arranque rápido)

- Se cambió el enfoque según `plan.png`: paisaje de Marte de película con Vite y Three.js (ver `PLAN.md`).
- Se creó el proyecto: `package.json`, `index.html` y `src/main.js`; se instalaron three, vite y playwright-core.
- Primera escena mínima: suelo rojizo, cielo caramelo con niebla y sol de tarde con sombras suaves.
- Servidor en marcha en http://localhost:5173 (responde 200).
- **Qué falló:** nada por ahora; todavía no se revisa la consola (eso lo hará `npm run check`).
- **Siguiente paso:** paso 3, dunas, rocas, polvo y las dos lunas.

### 30/12/2026: Paso 3 de PLAN.md (mejoras de la escena)

- Terreno de 1400 m con dunas de cresta afilada (más altas al fondo), colinas y colores por altura.
- 160 rocas con 5 formas deformadas (InstancedMesh), con sombra.
- Cielo con degradado caramelo, halo y disco del sol; niebla de polvo y 4000 partículas que arrastra el viento.
- Sol bajo y cálido con sombras suaves que siguen a la cámara, relleno frío y tone mapping ACES.
- Fobos (alargada) y Deimos (pequeña) en el cielo.
- Cámara baja con paneo lento; `?t=segundos` congela un momento para capturas repetibles.
- **Qué falló:** nada al compilar (`vite build` sin errores); aún no se ha visto en el navegador.
- **Siguiente paso:** paso 4, `npm run check` con captura y errores de consola, y corregir lo que se vea mal.

### 30/12/2026: Paso 4 de PLAN.md (revisión con `npm run check`, 3 rondas)

- `scripts/check.mjs`: Playwright con el Chrome instalado (`D:\Program Files\Google\Chrome`, no está en la ruta normal), invisible; guarda `check/screenshot.png` y lista errores de consola, de página y de red.
- **Ronda 1:** 404 de `three.js` (caché vieja de Vite), lunas oscuras que parecían rocas, rocas casi negras (el color de instancia se multiplicaba con el del material) y sol pegado al borde. Se corrigió todo y se reinició Vite con `--force`; se agregó `vite.config.js`.
- **Ronda 2:** sin errores tras agregar un ícono (el 404 restante era `favicon.ico`). Faltaba: disco del sol más oscuro que su halo, lunas muy pequeñas y pocas rocas al frente.
- **Ronda 3:** se corrigieron esos tres detalles. **Sin errores de consola** y la captura muestra dunas, rocas, cielo caramelo con polvo, sol cálido con sombras y las dos lunas.
- **Qué falló:** a veces Vite cancela la carga de `three.js` al recargar la página; el check lo muestra como aviso, no como error.
- **Siguiente paso:** pendiente de lo que se decida (por ejemplo, volver al rover Perseverance dentro de este paisaje).

### 30/12/2026: Pedido 2 (`modelo marte.png`)

- Se descargó el modelo oficial de la NASA en `public/models/perseverance.glb` (usa compresión Draco; el decodificador se copió a `public/draco/`).
- El rover se maneja con WASD o flechas, se inclina con el terreno, deja huellas continuas con surcos y la cámara lo sigue.
- `npm run check` ahora espera a que cargue el rover, lo maneja con el teclado, guarda `check/inicio.png` y `check/screenshot.png` y muestra los mensajes de la consola.
- Se despejaron las rocas de la zona de inicio.
- **Ronda 1:** manejo, huellas y cámara funcionan, pero el rover salía grande (3,2 m de ancho al escalar por la altura), las huellas eran rectángulos sueltos y la lista de cámaras repetía subpiezas.
- **Ronda 2:** se escala por el ancho (el modelo ya viene en metros): **2,70 m de ancho × 3,10 m de largo × 1,84 m de alto**. Huellas continuas. Sin errores de consola.
- **Piezas que son cámaras** (para el final): `Mastcam_Z_cams`, `NavCams`, `hazcams_front`, `hazcams_rear`, `WATSON`, `Up_Look_Camera`, `Down_Look_Camera`.
- **Qué falló o falta:** el rover atraviesa las rocas (no hay choques); el modelo mide 1,84 m de alto, un poco menos que los 2,2 m del real; las ruedas no giran porque el modelo las trae unidas en una sola pieza.
- **Siguiente paso:** pendiente del próximo pedido (usar las cámaras).