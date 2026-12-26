/**
 * Pantalla de carga de la página (está en index.html): se ve desde el primer
 * instante, mientras bajan el código del juego y los dibujos, y se saca cuando
 * ya hay algo que mostrar. `steps`: qué se va diciendo a medida que avanza.
 */
export function setLoadingProgress(fraction: number, steps: readonly string[] = []): void {
  const hint = typeof document !== 'undefined' ? document.querySelector('#loading .hint') : null;
  if (!hint) return;
  const done = Math.min(1, Math.max(0, fraction));
  const step = steps[Math.min(steps.length - 1, Math.floor(done * steps.length))] ?? 'Cargando';
  hint.textContent = `${step.toUpperCase()}… ${Math.round(done * 100)} %`;
}

export function hideLoadingScreen(): void {
  if (typeof document !== 'undefined') document.getElementById('loading')?.remove();
}
