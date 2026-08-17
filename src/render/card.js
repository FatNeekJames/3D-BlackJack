import * as THREE from 'three';
import { easing, tween } from './tween.js';

export const CARD = Object.freeze({ width: 0.72, height: 1.02, thickness: 0.035 });
const EDGE = new THREE.MeshStandardMaterial({ color: 0xe9e2d2, roughness: 0.68 });

export class CardView {
  constructor(card, textures) {
    this.card = card;
    this.group = new THREE.Group();
    const face = new THREE.MeshStandardMaterial({ map: textures.faces.get(card.id), roughness: 0.6 });
    const back = new THREE.MeshStandardMaterial({ map: textures.back, roughness: 0.58 });
    const geometry = new THREE.BoxGeometry(CARD.width, CARD.thickness, CARD.height, 2, 1, 2);
    this.mesh = new THREE.Mesh(geometry, [EDGE, EDGE, face, back, EDGE, EDGE]);
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    this.group.add(this.mesh);
    this.faceUp = false;
  }

  placeAt(position, faceUp = false) {
    this.group.position.copy(position);
    this.group.rotation.set(faceUp ? 0 : Math.PI, 0, 0);
    this.faceUp = faceUp;
  }

  async dealTo(target, { faceUp = true, duration = 650, angle = 0 } = {}) {
    const mid = {
      x: (this.group.position.x + target.x) / 2,
      y: Math.max(this.group.position.y, target.y) + 1.15,
      z: (this.group.position.z + target.z) / 2,
    };
    const spin = this.group.rotation.y + (Math.random() - 0.5) * 0.5;
    await Promise.all([
      tween(this.group.position, mid, { duration: duration * 0.52, ease: easing.out }),
      tween(this.group.rotation, { y: spin }, { duration: duration * 0.52, ease: easing.out }),
    ]);
    await Promise.all([
      tween(this.group.position, target, { duration: duration * 0.48 }),
      tween(this.group.rotation, { y: angle }, { duration: duration * 0.48 }),
    ]);
    if (faceUp) await this.flip(true);
  }

  async flip(faceUp = true) {
    if (this.faceUp === faceUp) return;
    const restY = this.group.position.y;
    await Promise.all([
      tween(this.group.rotation, { x: faceUp ? 0 : Math.PI }, { duration: 430, ease: easing.back }),
      tween(this.group.position, { y: restY + 0.16 }, { duration: 210, ease: easing.out }),
    ]);
    await tween(this.group.position, { y: restY }, { duration: 140, ease: easing.out });
    this.faceUp = faceUp;
  }

  async collect(target, delay = 0) {
    await tween(this.group.position, { x: target.x, y: 0.9, z: target.z }, { duration: 420, delay, ease: easing.smooth });
    this.group.visible = false;
  }

  dispose() {
    this.mesh.geometry.dispose();
    this.mesh.material[2].dispose();
    this.mesh.material[3].dispose();
  }
}

