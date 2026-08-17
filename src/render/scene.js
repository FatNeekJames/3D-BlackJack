import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createActionPlaques, createBetStack, createTable } from './table.js';
import { updateTweens } from './tween.js';

export class CasinoScene {
  constructor(canvas, textures) {
    this.canvas = canvas;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x050907);
    this.scene.fog = new THREE.FogExp2(0x050907, 0.047);

    this.camera = new THREE.PerspectiveCamera(43, 1, 0.1, 60);
    this.camera.position.set(0, 6.4, 7.9);

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.055;
    this.controls.target.set(0, 0.1, 0.2);
    this.controls.minDistance = 7.3;
    this.controls.maxDistance = 11.8;
    this.controls.minPolarAngle = 0.42;
    this.controls.maxPolarAngle = 1.12;
    this.controls.minAzimuthAngle = -0.48;
    this.controls.maxAzimuthAngle = 0.48;
    this.controls.enablePan = false;

    this.scene.add(createTable(textures.back));
    this.betStack = createBetStack();
    this.scene.add(this.betStack);
    const plaques = createActionPlaques();
    this.plaques = plaques.buttons;
    this.scene.add(plaques.group);
    this.setPlaquePhase('betting');

    this.cardRoot = new THREE.Group();
    this.particleRoot = new THREE.Group();
    this.scene.add(this.cardRoot, this.particleRoot);
    this.addEnvironment();

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.hovered = null;
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  addEnvironment() {
    const hemi = new THREE.HemisphereLight(0xffedcf, 0x07130e, 1.25);
    this.scene.add(hemi);
    const key = new THREE.DirectionalLight(0xffe4b2, 3.0);
    key.position.set(-3.5, 8, 4.5);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6 });
    this.scene.add(key);
    const warm = new THREE.PointLight(0xff9d52, 34, 18, 2);
    warm.position.set(-6, 3.2, -4);
    this.scene.add(warm);
    const cool = new THREE.PointLight(0x4b8f78, 22, 16, 2);
    cool.position.set(5, 4, 5);
    this.scene.add(cool);

    const floor = new THREE.Mesh(new THREE.CircleGeometry(18, 64), new THREE.MeshStandardMaterial({ color: 0x090d0b, roughness: 0.95 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.46;
    floor.receiveShadow = true;
    this.scene.add(floor);
  }

  resize() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  }

  setPlaquePhase(phase) {
    for (const plaque of this.plaques) {
      const isDeal = plaque.userData.action === 'deal';
      plaque.visible = phase === 'betting' ? isDeal : phase === 'player' ? !isDeal : false;
    }
  }

  pickAction(event) {
    const rect = this.canvas.getBoundingClientRect();
    this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    return this.raycaster.intersectObjects(this.plaques, false)[0]?.object?.userData?.action ?? null;
  }

  render() {
    updateTweens();
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }

  start() {
    this.renderer.setAnimationLoop(() => this.render());
  }

  stop() {
    this.renderer.setAnimationLoop(null);
  }
}
