import { PHASE, RULES, cardValue, scoreHand } from './game/blackjack.js';

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 });
const byId = (id) => document.getElementById(id);

export class GameUI {
  constructor() {
    this.el = {
      bankroll: byId('bankroll'), bet: byId('current-bet'), player: byId('player-value'), dealer: byId('dealer-value'),
      status: byId('status'), statusMessage: byId('status-message'), statusDetail: byId('status-detail'),
      betPanel: byId('bet-panel'), playPanel: byId('play-panel'), roundPanel: byId('round-panel'),
      clear: byId('clear-bet'), deal: byId('deal'), hit: byId('hit'), stand: byId('stand'), double: byId('double'),
      newRound: byId('new-round'), sound: byId('sound-toggle'), toast: byId('toast'), loading: byId('loading'),
      chips: [...document.querySelectorAll('[data-bet]')],
    };
    this.dealerRevealed = false;
  }

  render(game, { busy = false } = {}) {
    const { el } = this;
    el.bankroll.textContent = money.format(game.bankroll);
    el.bet.textContent = money.format(game.phase === PHASE.BETTING ? game.bet : game.stake);
    const player = scoreHand(game.player);
    el.player.textContent = game.player.length ? this.scoreLabel(player) : '—';
    if (!game.dealer.length) el.dealer.textContent = '—';
    else if (this.dealerRevealed) el.dealer.textContent = this.scoreLabel(scoreHand(game.dealer));
    else el.dealer.textContent = `${cardValue(game.dealer[0].rank)} + ?`;

    el.betPanel.classList.toggle('hidden', game.phase !== PHASE.BETTING);
    el.playPanel.classList.toggle('hidden', game.phase !== PHASE.PLAYER);
    el.roundPanel.classList.toggle('hidden', game.phase !== PHASE.SETTLED);
    el.clear.disabled = busy || game.bet === 0;
    el.deal.disabled = busy || game.bet < RULES.minimumBet;
    el.hit.disabled = busy || !game.canHit;
    el.stand.disabled = busy;
    el.double.disabled = busy || !game.canDouble;
    for (const chip of el.chips) chip.disabled = busy || game.bet + Number(chip.dataset.bet) > game.bankroll;
    el.newRound.querySelector('span').textContent = game.bankroll < RULES.minimumBet ? 'Start over with $1,000' : 'Deal next hand';
  }

  scoreLabel(score) {
    if (score.blackjack) return '21 · Blackjack';
    if (score.bust) return `${score.total} · Bust`;
    return `${score.total}${score.soft ? ' · Soft' : ''}`;
  }

  setStatus(kicker, message, detail = '', tone = '') {
    this.el.status.querySelector('.status-kicker').textContent = kicker;
    this.el.statusMessage.textContent = message;
    this.el.statusDetail.textContent = detail;
    this.el.status.classList.remove('win', 'loss');
    if (tone) this.el.status.classList.add(tone);
  }

  toast(message) {
    clearTimeout(this.toastTimer);
    this.el.toast.textContent = message;
    this.el.toast.classList.remove('hidden');
    this.toastTimer = setTimeout(() => this.el.toast.classList.add('hidden'), 1700);
  }

  ready() {
    requestAnimationFrame(() => this.el.loading.classList.add('done'));
  }
}
