import type { MouseEvent } from 'react';
import { petCat } from '../lib/cats';
import { floatHearts } from '../lib/hearts';
import type { SceneId } from '../world/world';
import { useWorld } from './WorldProvider';

interface Props {
  scene: SceneId;
  label: string;
}

/**
 * The cats inside the 3D scenes are clicked on the canvas. This is the same thing
 * for people who use a keyboard or a screen reader: it appears when it has focus.
 */
export function SceneCat({ scene, label }: Props) {
  const world = useWorld();
  const pet = (event: MouseEvent<HTMLButtonElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    world?.withCat(scene)?.petCat();
    petCat();
    floatHearts(box.left + box.width / 2, box.top);
  };
  return (
    <button type="button" className="button button--quiet scene-cat" onClick={pet}>
      {label}
    </button>
  );
}
