import * as THREE from 'three';
import { RANKS, SUITS } from '../game/blackjack.js';

const SUIT = { spades: '♠', hearts: '♥', diamonds: '♦', clubs: '♣' };
const RED = new Set(['hearts', 'diamonds']);
const cache = new Map();

function roundedRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
}

function finishTexture(canvas) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function makeCardFace(rank, suit) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 716;
  const ctx = canvas.getContext('2d');
  const symbol = SUIT[suit];
  const color = RED.has(suit) ? '#b51f32' : '#15191c';

  roundedRect(ctx, 5, 5, 502, 706, 30);
  ctx.fillStyle = '#fbf7ea';
  ctx.fill();
  ctx.lineWidth = 9;
  ctx.strokeStyle = '#d6cfbd';
  ctx.stroke();

  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.font = '700 82px Georgia, serif';
  ctx.fillText(rank, 64, 91);
  ctx.font = '68px Georgia, serif';
  ctx.fillText(symbol, 64, 158);

  ctx.save();
  ctx.translate(448, 625);
  ctx.rotate(Math.PI);
  ctx.font = '700 82px Georgia, serif';
  ctx.fillText(rank, 0, 0);
  ctx.font = '68px Georgia, serif';
  ctx.fillText(symbol, 0, 67);
  ctx.restore();

  if (['J', 'Q', 'K'].includes(rank)) {
    const names = { J: 'JACK', Q: 'QUEEN', K: 'KING' };
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#c8b16f';
    roundedRect(ctx, 112, 132, 288, 452, 22);
    ctx.stroke();
    ctx.fillStyle = '#ede5d1';
    ctx.fillRect(130, 150, 252, 416);
    ctx.fillStyle = color;
    ctx.font = '190px Georgia, serif';
    ctx.fillText(symbol, 256, 376);
    ctx.font = '700 42px Georgia, serif';
    ctx.letterSpacing = '8px';
    ctx.fillText(names[rank], 256, 472);
  } else {
    const count = rank === 'A' ? 1 : Number(rank);
    const layouts = {
      1: [[.5,.5]], 2: [[.5,.28],[.5,.72]], 3: [[.5,.25],[.5,.5],[.5,.75]],
      4: [[.34,.28],[.66,.28],[.34,.72],[.66,.72]],
      5: [[.34,.25],[.66,.25],[.5,.5],[.34,.75],[.66,.75]],
      6: [[.34,.24],[.66,.24],[.34,.5],[.66,.5],[.34,.76],[.66,.76]],
      7: [[.34,.22],[.66,.22],[.5,.37],[.34,.51],[.66,.51],[.34,.78],[.66,.78]],
      8: [[.34,.2],[.66,.2],[.5,.34],[.34,.47],[.66,.47],[.5,.62],[.34,.8],[.66,.8]],
      9: [[.34,.19],[.66,.19],[.34,.39],[.66,.39],[.5,.5],[.34,.61],[.66,.61],[.34,.81],[.66,.81]],
      10: [[.34,.17],[.66,.17],[.5,.29],[.34,.39],[.66,.39],[.34,.61],[.66,.61],[.5,.71],[.34,.83],[.66,.83]],
    };
    ctx.font = `${count === 1 ? 210 : 91}px Georgia, serif`;
    for (const [x, y] of layouts[count]) ctx.fillText(symbol, x * 512, y * 716 + 25);
  }
  return finishTexture(canvas);
}

function makeCardBack() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 716;
  const ctx = canvas.getContext('2d');
  roundedRect(ctx, 5, 5, 502, 706, 30);
  ctx.fillStyle = '#231026';
  ctx.fill();
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#d6bd76';
  ctx.stroke();
  roundedRect(ctx, 23, 23, 466, 670, 22);
  ctx.clip();
  ctx.fillStyle = '#591e40';
  ctx.fillRect(23, 23, 466, 670);
  ctx.strokeStyle = 'rgba(242,215,144,.34)';
  ctx.lineWidth = 3;
  for (let y = -700; y < 1400; y += 34) {
    ctx.beginPath();
    ctx.moveTo(-20, y);
    ctx.lineTo(540, y + 560);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(540, y);
    ctx.lineTo(-20, y + 560);
    ctx.stroke();
  }
  ctx.fillStyle = '#d8b768';
  ctx.beginPath();
  ctx.arc(256, 358, 103, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#431631';
  ctx.beginPath();
  ctx.arc(256, 358, 84, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f0d58d';
  ctx.font = '700 118px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('V', 256, 366);
  return finishTexture(canvas);
}

export function getCardTextures() {
  if (cache.size) return { faces: cache, back: cache.get('back') };
  cache.set('back', makeCardBack());
  for (const suit of SUITS) {
    for (const rank of RANKS) cache.set(`${rank}-${suit}`, makeCardFace(rank, suit));
  }
  return { faces: cache, back: cache.get('back') };
}

export function makeLabelTexture(label, sublabel = '') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 512, 160);
  ctx.fillStyle = '#e8d9a5';
  ctx.textAlign = 'center';
  ctx.font = '700 58px Inter, sans-serif';
  ctx.fillText(label.toUpperCase(), 256, 72);
  ctx.fillStyle = 'rgba(232,217,165,.65)';
  ctx.font = '500 22px Inter, sans-serif';
  ctx.fillText(sublabel.toUpperCase(), 256, 118);
  return finishTexture(canvas);
}

