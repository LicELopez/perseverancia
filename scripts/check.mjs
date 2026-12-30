// npm run check: abre la página en un Chrome invisible, guarda una captura
// y lista los errores de consola. Usa el Chrome instalado (no descarga navegadores).
//
// Uso: npm run check            -> revisa http://localhost:5173/?t=20
//      npm run check -- <url>   -> revisa otra dirección
// Variable opcional CHROME_PATH para indicar dónde está chrome.exe.
import { chromium } from 'playwright-core';
import { existsSync, mkdirSync } from 'node:fs';

const url = process.argv[2] || 'http://localhost:5173/?t=20';
const salida = 'check/screenshot.png';

// Buscar chrome.exe: primero CHROME_PATH, luego las rutas habituales
const candidatos = [
  process.env.CHROME_PATH,
  'D:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  process.env.LOCALAPPDATA && `${process.env.LOCALAPPDATA}/Google/Chrome/Application/chrome.exe`,
].filter(Boolean);
const chrome = candidatos.find((p) => existsSync(p));

// ¿Está corriendo el servidor?
try {
  await fetch(url);
} catch {
  console.error(`✗ No responde ${url}. Arranca el servidor con: npm run dev`);
  process.exit(1);
}

const navegador = await chromium.launch({
  headless: true,
  ...(chrome ? { executablePath: chrome } : { channel: 'chrome' }),
  // WebGL por software, por si el modo invisible no tiene GPU
  args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});

const errores = [];
const avisos = [];
const mensajes = [];
const pagina = await navegador.newPage({ viewport: { width: 1280, height: 720 } });
pagina.on('console', (m) => {
  if (m.type() === 'error') errores.push(`[consola] ${m.text()}`);
  else if (m.type() === 'warning') avisos.push(`[aviso] ${m.text()}`);
  else if (m.type() === 'log' && !m.text().startsWith('[vite]')) mensajes.push(`[log] ${m.text()}`);
});
pagina.on('pageerror', (e) => errores.push(`[página] ${e.message}`));
pagina.on('response', (r) => {
  if (r.status() >= 400) errores.push(`[red] ${r.status()} ${r.url()}`);
});
pagina.on('requestfailed', (r) => {
  const motivo = r.failure()?.errorText || '';
  // ERR_ABORTED = el navegador canceló la petición (p. ej. Vite recargó la página); no es un fallo real
  if (motivo.includes('ERR_ABORTED')) avisos.push(`[aviso] petición cancelada: ${r.url()}`);
  else errores.push(`[red] ${r.url()} ${motivo}`);
});

await pagina.goto(url, { waitUntil: 'load' });
await pagina.waitForSelector('canvas', { timeout: 15000 }).catch(() => errores.push('[página] no apareció ningún <canvas>'));
mkdirSync('check', { recursive: true });

// Si hay un rover, esperar a que cargue (el letrero cambia a las instrucciones de manejo)
const hayRover = await pagina.locator('#estado').count();
if (hayRover) {
  await pagina
    .waitForFunction(() => document.getElementById('estado')?.textContent.includes('W / S'), null, { timeout: 30000 })
    .catch(() => errores.push('[página] el rover no terminó de cargar en 30 s'));
}
await pagina.waitForTimeout(2000); // dejar que dibuje varios cuadros
await pagina.screenshot({ path: 'check/inicio.png' });

if (hayRover) {
  // Manejar: avanzar, girar a la izquierda avanzando y seguir recto, para dejar huellas
  await pagina.keyboard.down('KeyW');
  await pagina.waitForTimeout(3000);
  await pagina.keyboard.down('KeyA');
  await pagina.waitForTimeout(1800);
  await pagina.keyboard.up('KeyA');
  await pagina.waitForTimeout(1500);
  await pagina.keyboard.up('KeyW');
  await pagina.waitForTimeout(1500); // que frene y la cámara lo alcance
}
await pagina.screenshot({ path: salida });
await navegador.close();

console.log(`Chrome: ${chrome || 'canal chrome'}`);
console.log(`Página: ${url}`);
console.log(`Capturas: check/inicio.png y ${salida}${hayRover ? ' (después de manejar)' : ''}`);
for (const m of mensajes) console.log(m);
for (const a of avisos) console.log(a);
if (errores.length) {
  console.log(`\n✗ ${errores.length} error(es):`);
  for (const e of errores) console.log('  ' + e);
  process.exit(1);
}
console.log('\n✓ Sin errores de consola');
