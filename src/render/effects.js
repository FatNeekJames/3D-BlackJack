import * as THREE from 'three';
import { easing, tween } from './tween.js';

export async function celebrate(scene, origin = new THREE.Vector3(0, 0.5, 0.5), extra = false) {
  const colors = [0xf1d790, 0xe8b652, 0xffffff, 0x78d99b];
  const pieces = [];
  const count = extra ? 54 : 32;
  const flash = new THREE.PointLight(0xf4ce79, 0, 9, 2);
  flash.position.copy(origin).add(new THREE.Vector3(0, 2, 0));
  scene.particleRoot.add(flash);
  tween(flash, { intensity: 42 }, { duration: 130, ease: easing.out }).then(() => tween(flash, { intensity: 0 }, { duration: 500 }));

  for (let i = 0; i < count; i += 1) {
    const geometry = i % 3 === 0 ? new THREE.BoxGeometry(0.035, 0.1, 0.025) : new THREE.SphereGeometry(0.026, 7, 5);
    const piece = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color: colors[i % colors.length], transparent: true }));
    piece.position.copy(origin);
    scene.particleRoot.add(piece);
    pieces.push(piece);
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.25;
    const distance = 1.1 + Math.random() * 2.1;
    const target = {
      x: origin.x + Math.cos(angle) * distance,
      y: origin.y + 1.0 + Math.random() * 2.1,
      z: origin.z + Math.sin(angle) * distance * 0.58,
    };
    tween(piece.position, target, { duration: 650 + Math.random() * 450, ease: easing.out }).then(() =>
      tween(piece.position, { y: 0.24 }, { duration: 700 + Math.random() * 450, ease: (t) => t * t }),
    );
    tween(piece.rotation, { x: Math.random() * 8, y: Math.random() * 8, z: Math.random() * 8 }, { duration: 1300 });
    tween(piece.material, { opacity: 0 }, { duration: 500, delay: 1100 }).then(() => {
      scene.particleRoot.remove(piece);
      piece.geometry.dispose();
      piece.material.dispose();
    });
  }
  setTimeout(() => scene.particleRoot.remove(flash), 800);
}

