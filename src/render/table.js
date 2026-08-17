import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { makeLabelTexture } from './textures.js';

function material(color, roughness = 0.65, metalness = 0) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

function tableArtwork() {
  const canvas = document.createElement('canvas');
  canvas.width = 1600;
  canvas.height = 860;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = 'rgba(222,193,117,.52)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(800, 800, 545, 370, 0, Math.PI, Math.PI * 2);
  ctx.stroke();
  ctx.font = '600 42px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(237,217,161,.6)';
  ctx.fillText('BLACKJACK PAYS 3 TO 2', 800, 400);
  ctx.font = '500 24px Inter, sans-serif';
  ctx.letterSpacing = '6px';
  ctx.fillText('DEALER STANDS ON ALL 17', 800, 445);
  ctx.strokeStyle = 'rgba(222,193,117,.27)';
  ctx.lineWidth = 2;
  ctx.strokeRect(582, 115, 436, 212);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function createShoe(backTexture) {
  const group = new THREE.Group();
  const base = new THREE.Mesh(new RoundedBoxGeometry(1.1, 0.18, 1.42, 3, 0.07), material(0x17191b, 0.45, 0.08));
  base.castShadow = true;
  group.add(base);
  const rail = new THREE.Mesh(new RoundedBoxGeometry(1.18, 0.42, 0.12, 3, 0.035), material(0x2b2d31, 0.35, 0.12));
  rail.position.set(0, 0.2, -0.63);
  group.add(rail);
  const cardMaterial = new THREE.MeshStandardMaterial({ map: backTexture, roughness: 0.6 });
  for (let i = 0; i < 28; i += 1) {
    const card = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.018, 1.0), [material(0xe8e1d0), material(0xe8e1d0), cardMaterial, cardMaterial, material(0xe8e1d0), material(0xe8e1d0)]);
    card.position.y = 0.15 + i * 0.011;
    card.position.z = 0.03 + i * 0.003;
    group.add(card);
  }
  group.position.set(3.12, 0.32, -1.18);
  group.rotation.y = -0.08;
  return group;
}

function createChipRack() {
  const group = new THREE.Group();
  const colors = [0x8f2631, 0x276347, 0x315b91, 0x181a1e, 0xe5d8bc];
  colors.forEach((color, column) => {
    for (let row = 0; row < 8; row += 1) {
      const chip = new THREE.Mesh(
        new THREE.CylinderGeometry(0.13, 0.13, 0.034, 24),
        material(color, 0.42),
      );
      chip.rotation.z = Math.PI / 2;
      chip.position.set(-0.3 + row * 0.042, 0.16, -0.32 + column * 0.17);
      chip.castShadow = true;
      group.add(chip);
    }
  });
  group.position.set(-3.25, 0.12, -1.28);
  return group;
}

export function createActionPlaques() {
  const group = new THREE.Group();
  const buttons = [];
  const definitions = [
    ['hit', 'HIT', 'draw a card', -1.45],
    ['stand', 'STAND', 'hold hand', 0],
    ['double', 'DOUBLE', '2× stake', 1.45],
    ['deal', 'DEAL', 'start hand', 0],
  ];
  for (const [action, label, sublabel, x] of definitions) {
    const plaque = new THREE.Mesh(
      new RoundedBoxGeometry(1.15, 0.055, 0.43, 3, 0.05),
      new THREE.MeshStandardMaterial({
        color: action === 'double' || action === 'deal' ? 0x8e6d2e : 0x17251d,
        roughness: 0.48,
        metalness: 0.08,
      }),
    );
    const labelMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.02, 0.32),
      new THREE.MeshBasicMaterial({ map: makeLabelTexture(label, sublabel), transparent: true, depthWrite: false }),
    );
    labelMesh.rotation.x = -Math.PI / 2;
    labelMesh.position.y = 0.032;
    plaque.add(labelMesh);
    plaque.position.set(x, 0.225, 1.72);
    plaque.userData.action = action;
    plaque.userData.baseY = plaque.position.y;
    plaque.castShadow = true;
    group.add(plaque);
    buttons.push(plaque);
  }
  return { group, buttons };
}

export function createTable(backTexture) {
  const group = new THREE.Group();
  const base = new THREE.Mesh(new RoundedBoxGeometry(8.55, 0.48, 4.8, 8, 0.34), material(0x321b10, 0.5, 0.02));
  base.position.y = -0.16;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  const rail = new THREE.Mesh(new RoundedBoxGeometry(8.35, 0.24, 4.6, 8, 0.32), material(0x5a351b, 0.42, 0.03));
  rail.position.y = 0.05;
  rail.castShadow = true;
  group.add(rail);

  const felt = new THREE.Mesh(new RoundedBoxGeometry(7.86, 0.19, 4.12, 8, 0.25), material(0x0f5a3e, 0.92));
  felt.position.y = 0.16;
  felt.receiveShadow = true;
  group.add(felt);

  const artwork = new THREE.Mesh(
    new THREE.PlaneGeometry(7.68, 3.94),
    new THREE.MeshBasicMaterial({ map: tableArtwork(), transparent: true, depthWrite: false }),
  );
  artwork.rotation.x = -Math.PI / 2;
  artwork.position.y = 0.263;
  group.add(artwork);
  group.add(createShoe(backTexture));
  group.add(createChipRack());
  return group;
}

export function createBetStack() {
  const group = new THREE.Group();
  group.position.set(0, 0.3, 0.48);
  return group;
}

export function updateBetStack(group, amount) {
  while (group.children.length) {
    const chip = group.children[0];
    group.remove(chip);
    chip.geometry?.dispose();
    chip.material?.dispose();
  }
  const colors = [0x8f2631, 0x276347, 0x315b91, 0x1b1c20];
  const count = Math.min(28, Math.ceil(amount / 10));
  for (let i = 0; i < count; i += 1) {
    const chip = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.045, 28), material(colors[i % colors.length], 0.42));
    chip.position.set((i % 2) * 0.08 - 0.04, i * 0.041, (i % 3) * 0.035 - 0.035);
    chip.castShadow = true;
    group.add(chip);
  }
}
