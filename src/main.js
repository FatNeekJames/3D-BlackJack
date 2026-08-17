/**
 * VELVET 21 — 3D BLACKJACK
 *
 * Run locally:
 *   1. `npm install`
 *   2. `npm run dev` and open the printed URL
 *
 * A production bundle is created with `npm run build`. All game art is drawn
 * procedurally at runtime; no image or audio assets are downloaded.
 */

import * as THREE from 'three';
import '../style.css';
import { CasinoAudio } from './audio.js';
import { BlackjackGame, PHASE, RULES, dealerShouldHit, scoreHand } from './game/blackjack.js';
import { CardView, CARD } from './render/card.js';
import { celebrate } from './render/effects.js';
import { CasinoScene } from './render/scene.js';
import { getCardTextures } from './render/textures.js';
import { updateBetStack } from './render/table.js';
import { easing, tween, wait } from './render/tween.js';
import { GameUI } from './ui.js';

// Versioned so this £500 bankroll replaces balances from the previous USD build.
const STORAGE_KEY = 'velvet21.bankroll.gbp.v2';
const DEAL_ORIGIN = new THREE.Vector3(3.12, 0.8, -1.15);

class Velvet21 {
  constructor() {
    const saved = Number(localStorage.getItem(STORAGE_KEY));
    this.game = new BlackjackGame({ bankroll: Number.isFinite(saved) && saved >= 0 ? saved : RULES.startingBankroll });
    this.textures = getCardTextures();
    this.scene = new CasinoScene(document.getElementById('table-canvas'), this.textures);
    this.ui = new GameUI();
    this.audio = new CasinoAudio();
    this.playerViews = [];
    this.dealerViews = [];
    this.busy = false;
    this.pointerDown = null;
    this.bindEvents();
    this.sync();
    this.scene.start();
    this.ui.ready();
  }

  save() {
    localStorage.setItem(STORAGE_KEY, String(this.game.bankroll));
  }

  sync() {
    this.ui.render(this.game, { busy: this.busy });
    updateBetStack(this.scene.betStack, this.game.phase === PHASE.BETTING ? this.game.bet : this.game.stake);
    this.scene.setPlaquePhase(this.game.phase);
  }

  bindEvents() {
    const { el } = this.ui;
    el.chips.forEach((chip) => chip.addEventListener('click', () => this.addBet(Number(chip.dataset.bet))));
    el.clear.addEventListener('click', () => this.clearBet());
    el.deal.addEventListener('click', () => this.deal());
    el.hit.addEventListener('click', () => this.hit());
    el.stand.addEventListener('click', () => this.stand());
    el.double.addEventListener('click', () => this.double());
    el.newRound.addEventListener('click', () => this.nextRound());
    el.sound.addEventListener('click', () => {
      const enabled = this.audio.toggle();
      el.sound.textContent = enabled ? '♪' : '×';
      el.sound.setAttribute('aria-pressed', String(enabled));
      this.ui.toast(enabled ? 'Sound on' : 'Sound off');
    });

    this.scene.canvas.addEventListener('pointerdown', (event) => { this.pointerDown = { x: event.clientX, y: event.clientY }; });
    this.scene.canvas.addEventListener('pointermove', (event) => {
      this.scene.canvas.style.cursor = this.scene.pickAction(event) ? 'pointer' : 'grab';
    });
    this.scene.canvas.addEventListener('pointerup', (event) => {
      if (!this.pointerDown || Math.hypot(event.clientX - this.pointerDown.x, event.clientY - this.pointerDown.y) > 7) return;
      const action = this.scene.pickAction(event);
      if (action === 'deal') this.deal();
      if (action === 'hit') this.hit();
      if (action === 'stand') this.stand();
      if (action === 'double') this.double();
    });

    window.addEventListener('keydown', (event) => {
      if (event.repeat) return;
      const key = event.key.toLowerCase();
      if (key === 'h') this.hit();
      if (key === 's') this.stand();
      if (key === 'd') this.game.phase === PHASE.BETTING ? this.deal() : this.double();
      if (key === 'n') this.nextRound();
    });
  }

  addBet(amount) {
    if (this.busy) return;
    if (this.game.addBet(amount)) {
      this.audio.click();
      this.ui.setStatus('BETTING OPEN', `Bet £${this.game.bet}`, 'Add chips or deal when ready');
      this.sync();
    }
  }

  clearBet() {
    if (this.busy || !this.game.clearBet()) return;
    this.audio.click();
    this.ui.setStatus('BETTING OPEN', 'Place your bet', 'Select a chip, then deal');
    this.sync();
  }

  cardTarget(owner, index, total) {
    const spacing = Math.min(0.55, 2.7 / Math.max(total - 1, 1));
    const x = (index - (total - 1) / 2) * spacing;
    return new THREE.Vector3(x, 0.29 + index * 0.012, owner === 'player' ? 0.95 : -1.0);
  }

  async animateCard(owner, card, faceUp) {
    const list = owner === 'player' ? this.playerViews : this.dealerViews;
    const view = new CardView(card, this.textures);
    view.placeAt(DEAL_ORIGIN, false);
    list.push(view);
    this.scene.cardRoot.add(view.group);
    const cards = this.game[owner];
    const index = list.length - 1;
    for (let i = 0; i < list.length - 1; i += 1) {
      tween(list[i].group.position, this.cardTarget(owner, i, cards.length), { duration: 260, ease: easing.smooth });
    }
    this.audio.deal();
    await view.dealTo(this.cardTarget(owner, index, cards.length), {
      faceUp,
      duration: 610,
      angle: (index - (cards.length - 1) / 2) * 0.045,
    });
    return view;
  }

  async deal() {
    if (this.busy || this.game.phase !== PHASE.BETTING) return;
    if (!this.game.beginRound()) {
      this.ui.toast(`Minimum bet is £${RULES.minimumBet}`);
      return;
    }
    this.busy = true;
    this.ui.dealerRevealed = false;
    this.ui.setStatus('NO MORE BETS', 'Dealing…', 'Good luck');
    this.sync();
    const sequence = this.game.dealInitialCards();
    for (const item of sequence) {
      this.game[item.owner].push(item.card);
      await this.animateCard(item.owner, item.card, item.faceUp);
      this.sync();
      await wait(90);
    }
    this.game.phase = PHASE.PLAYER;

    if (this.game.initialOutcomeReady) {
      await this.revealDealer();
      await this.finishRound();
    } else {
      this.busy = false;
      this.ui.setStatus('YOUR TURN', 'Hit, stand, or double', 'Dealer stands on all 17');
      this.sync();
    }
  }

  async hit() {
    if (this.busy || !this.game.canHit) return;
    this.busy = true;
    this.audio.click();
    const card = this.game.hit();
    this.ui.setStatus('YOUR TURN', 'Drawing a card…', '');
    this.sync();
    await this.animateCard('player', card, true);
    const score = scoreHand(this.game.player);
    if (score.bust) {
      await this.revealDealer();
      await this.finishRound();
    } else if (score.total === 21) {
      await this.runDealer();
    } else {
      this.busy = false;
      this.ui.setStatus('YOUR TURN', score.soft ? `Soft ${score.total}` : `${score.total}`, 'Hit, stand, or double');
      this.sync();
    }
  }

  async stand() {
    if (this.busy || this.game.phase !== PHASE.PLAYER) return;
    this.busy = true;
    this.audio.click();
    await this.runDealer();
  }

  async double() {
    if (this.busy || !this.game.canDouble) return;
    this.busy = true;
    this.audio.click();
    const card = this.game.doubleDown();
    this.save();
    this.ui.setStatus('DOUBLE DOWN', `Stake £${this.game.stake}`, 'One final card');
    this.sync();
    await this.animateCard('player', card, true);
    if (scoreHand(this.game.player).bust) {
      await this.revealDealer();
      await this.finishRound();
    } else {
      await this.runDealer();
    }
  }

  async revealDealer() {
    this.ui.dealerRevealed = true;
    if (this.dealerViews[1] && !this.dealerViews[1].faceUp) {
      this.audio.flip();
      await this.dealerViews[1].flip(true);
    }
    this.sync();
  }

  async runDealer() {
    this.game.phase = PHASE.DEALER;
    this.ui.setStatus('DEALER PLAYS', 'Revealing the hole card', '');
    this.sync();
    await this.revealDealer();
    await wait(450);
    while (dealerShouldHit(this.game.dealer)) {
      this.ui.setStatus('DEALER PLAYS', 'Dealer hits', 'Must draw below 17');
      const card = this.game.dealerDraw();
      await this.animateCard('dealer', card, true);
      this.sync();
      await wait(320);
    }
    await this.finishRound();
  }

  async finishRound() {
    const outcome = this.game.settle();
    this.save();
    const messages = {
      blackjack: ['BLACKJACK', 'Blackjack!', `You win £${outcome.profit}`, 'win'],
      win: ['WINNER', scoreHand(this.game.dealer).bust ? 'Dealer busts!' : 'You win!', `Profit £${outcome.profit}`, 'win'],
      push: ['PUSH', 'A perfect tie', 'Your stake is returned', ''],
      bust: ['HAND OVER', 'You bust', `Lost £${this.game.stake}`, 'loss'],
      loss: ['HAND OVER', scoreHand(this.game.dealer).blackjack ? 'Dealer blackjack' : 'Dealer wins', `Lost £${this.game.stake}`, 'loss'],
    };
    const [kicker, title, detail, tone] = messages[outcome.result];
    this.ui.setStatus(kicker, title, detail, tone);
    if (outcome.result === 'win' || outcome.result === 'blackjack') {
      this.audio.win();
      celebrate(this.scene, new THREE.Vector3(0, 0.5, 0.8), outcome.result === 'blackjack');
    } else if (outcome.result === 'loss' || outcome.result === 'bust') {
      this.audio.loss();
    }
    this.busy = false;
    this.sync();
  }

  async nextRound() {
    if (this.busy || this.game.phase !== PHASE.SETTLED) return;
    this.busy = true;
    this.audio.click();
    const views = [...this.playerViews, ...this.dealerViews];
    await Promise.all(views.map((view, index) => view.collect(new THREE.Vector3(-3.25, CARD.thickness, -1.15), index * 22)));
    for (const view of views) {
      this.scene.cardRoot.remove(view.group);
      view.dispose();
    }
    this.playerViews = [];
    this.dealerViews = [];
    this.game.nextRound();
    if (this.game.bankroll < RULES.minimumBet) {
      this.game.resetBankroll();
      this.save();
      this.ui.toast('Fresh bankroll: £500');
    }
    this.ui.dealerRevealed = false;
    this.busy = false;
    this.ui.setStatus('BETTING OPEN', this.game.bet ? `Bet £${this.game.bet}` : 'Place your bet', 'Adjust chips or deal again');
    this.sync();
  }
}

const app = new Velvet21();
window.__velvet21 = app;
