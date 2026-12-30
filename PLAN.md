# Plan: paisaje de Marte de película (Vite + Three.js)

Fuente: `plan.png` (Pedido 1).

## 1. Intención
- Paisaje de Marte que parezca de película: dunas, rocas, cielo color caramelo con polvo.
- Sol de tarde con luz cálida y sombras suaves; las dos lunas, Fobos y Deimos.

## 2. Arranque rápido (algo visible en menos de 2 minutos)
- `package.json`, `index.html` y `src/main.js` con Vite y three.
- `npm install` y luego `npm run dev` en segundo plano; se ve en vivo en el navegador de Cursor.
- Primera versión mínima: suelo rojizo, cielo caramelo y sol, para que aparezca algo enseguida.

## 3. Mejoras de la escena
- Dunas: plano con relieve por ruido, más grandes al fondo y suaves al frente.
- Rocas: unas 150 rocas deformadas, de distintos tamaños, que proyectan sombra.
- Cielo: degradado caramelo a ocre cerca del horizonte, niebla de polvo y partículas flotando.
- Sol bajo y cálido con sombras suaves (PCFSoft), luz de relleno fría y tone mapping ACES.
- Lunas: Fobos más grande e irregular, Deimos pequeña, visibles en el cielo.
- Cámara baja y cinematográfica con un paneo lento.

## 4. Cómo me reviso: `npm run check`
- `scripts/check.mjs` con Playwright usando el Chrome instalado (`channel: 'chrome'`, headless), sin descargar navegadores.
- Abre la página del servidor, espera a que cargue y guarda `check/screenshot.png`.
- Lista los errores de consola y de página; termina con error si hay alguno.
- Se corre después de cada mejora grande; se mira la captura y se corrige.

## 5. Límites
- Máximo 3 rondas de revisión y corrección.

## 6. Listo cuando
- No hay errores en la consola.
- La captura muestra todo lo pedido: dunas, rocas, cielo caramelo con polvo, sol cálido, sombras y las dos lunas.
- Se anota en la bitácora de `claude.md` qué se hizo, qué falló y qué sigue.
