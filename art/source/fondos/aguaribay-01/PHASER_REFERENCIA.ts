// Referencia Phaser 3 + TypeScript. Adaptar nombres a las escenas existentes.
// No imponer coordenadas ni sobrescribir la arquitectura 2.5D ya implementada.
export function preloadAguaribay(scene: Phaser.Scene) {
  const dir = '/assets/versalles/aguaribay/layers/';
  const assets: Record<string,string> = {
    ag_sky:'00_cielo.png', ag_city:'01_edificios_lejanos.png',
    ag_rearTrees:'02_vegetacion_trasera.png', ag_facades:'03_fachadas_completas.png',
    ag_sidewalk:'04_vereda_y_cordon.png', ag_road:'05_calle_adoquinada.png',
    ag_tree:'arbol_individual.png'
  };
  Object.entries(assets).forEach(([k,file]) => scene.load.image(k,dir+file));
}

export function createAguaribay(scene: Phaser.Scene) {
  // Coordenadas de capas: imagen 2172 x 724, anclaje superior izquierdo.
  // Factores del fondo ajustables, el edificio/vereda/calle permanecen 1.
  scene.add.image(0,0,'ag_sky').setOrigin(0).setScrollFactor(0.05).setDepth(-300);
  scene.add.image(0,0,'ag_city').setOrigin(0).setScrollFactor(0.18).setDepth(-250);
  scene.add.image(0,0,'ag_rearTrees').setOrigin(0).setScrollFactor(0.4).setDepth(-200);
  scene.add.image(0,0,'ag_facades').setOrigin(0).setScrollFactor(1).setDepth(-100);
  scene.add.image(0,0,'ag_road').setOrigin(0).setScrollFactor(1).setDepth(-80);
  scene.add.image(0,0,'ag_sidewalk').setOrigin(0).setScrollFactor(1).setDepth(-70);
  // Árbol aislado: crear como entidad del mundo, no hacerle parallax independiente.
  // Ubicación Y y depth dependen de huella real y escala del juego; ajustar a mano.
  const tree=scene.add.image(420,575,'ag_tree').setOrigin(0.5,1).setScrollFactor(1);
  tree.setDepth(575); // reemplazar por la convención de depth por 'footY' del juego.
  return {tree};
}
