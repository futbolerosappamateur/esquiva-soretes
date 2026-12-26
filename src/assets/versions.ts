import current from 'virtual:asset-versions';

/**
 * Los dibujos se piden con la versión de su carpeta («…/pibe-0@4.webp?v=3f9c2a17»), que cambia
 * cuando cambia algo de adentro (la calcula scripts/vite/plugins.mjs al armar el juego). El
 * navegador los guarda: sin esto, después de publicar arte nuevo, quien ya había jugado vería un
 * dibujo viejo recortado con las medidas nuevas, que viajan en el código (assets/atlasData.ts).
 */
export function versioned(url: string, versions: Readonly<Record<string, string | undefined>> = current): string {
  const version = url.includes('?') ? undefined : versions[url.slice(0, url.lastIndexOf('/'))];
  return version ? `${url}?v=${version}` : url;
}
