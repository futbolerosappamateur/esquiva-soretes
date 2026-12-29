/** Une los catálogos de los barrios y frena si dos usan el mismo nombre: con `...` el último pisaba al otro en silencio. */
export function juntar(...catalogos) {
  const todo = {};
  for (const catalogo of catalogos)
    for (const [nombre, valor] of Object.entries(catalogo)) {
      if (nombre in todo) throw new Error(`«${nombre}» está repetido en dos barrios: cambiale el nombre a uno.`);
      todo[nombre] = valor;
    }
  return todo;
}
