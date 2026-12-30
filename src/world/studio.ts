import { Color, DoubleSide, Mesh, MeshBasicMaterial, PlaneGeometry, PMREMGenerator, Scene, type Texture, type WebGLRenderer } from 'three';

/** Soft reflections for ivory, lacquer and strings: a few lit panels in a dark room. */
export function studioReflections(renderer: WebGLRenderer): Texture {
  const studio = new Scene();
  const panel = (color: string, power: number, w: number, h: number, x: number, y: number, z: number) => {
    const mesh = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power), side: DoubleSide }));
    mesh.position.set(x, y, z);
    mesh.lookAt(0, 0, 0);
    studio.add(mesh);
  };
  studio.background = new Color('#020a0a');
  panel('#bfe6ec', 5, 4, 9, -9, 7, -9);
  panel('#bfe6ec', 3, 3, 9, 3, 8, -11);
  panel('#ffae62', 2.2, 5, 5, 11, 3, 2);
  panel('#2f7672', 1.2, 14, 4, 0, 9, 8);
  const generator = new PMREMGenerator(renderer);
  const { texture } = generator.fromScene(studio, 0.03);
  generator.dispose();
  return texture;
}
