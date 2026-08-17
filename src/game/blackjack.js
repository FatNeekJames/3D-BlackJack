export const PHASE = Object.freeze({
  BETTING: 'betting',
  DEALING: 'dealing',
  PLAYER: 'player',
  DEALER: 'dealer',
  SETTLED: 'settled',
});

export const SUITS = Object.freeze(['spades', 'hearts', 'diamonds', 'clubs']);
export const RANKS = Object.freeze(['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']);

export const RULES = Object.freeze({
  startingBankroll: 500,
  minimumBet: 5,
  blackjackPayout: 1.5,
  dealerHitsSoft17: false,
});

/**
 * Restores a playable bankroll. Missing, invalid, or depleted saved values
 * start a fresh £500 session instead of trapping the player at zero.
 */
export function restoreBankroll(storedValue) {
  if (storedValue === null || storedValue === undefined || storedValue === '') return RULES.startingBankroll;
  const amount = Number(storedValue);
  return Number.isFinite(amount) && amount >= RULES.minimumBet ? amount : RULES.startingBankroll;
}

export function createDeck(random = Math.random) {
  const cards = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) cards.push({ rank, suit, id: `${rank}-${suit}` });
  }
  for (let i = cards.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

export function cardValue(rank) {
  if (rank === 'A') return 11;
  if (['J', 'Q', 'K'].includes(rank)) return 10;
  return Number(rank);
}

/** Returns the best legal value plus whether an ace is still counted as eleven. */
export function scoreHand(cards) {
  let total = 0;
  let aces = 0;
  for (const card of cards) {
    total += cardValue(card.rank);
    if (card.rank === 'A') aces += 1;
  }
  while (total > 21 && aces > 0) {
    total -= 10;
    aces -= 1;
  }
  return {
    total,
    soft: aces > 0,
    bust: total > 21,
    blackjack: cards.length === 2 && total === 21,
  };
}

export function dealerShouldHit(cards, hitsSoft17 = RULES.dealerHitsSoft17) {
  const score = scoreHand(cards);
  return score.total < 17 || (hitsSoft17 && score.total === 17 && score.soft);
}

/** Payout is the full amount returned, including the original stake. */
export function resolveHand(playerCards, dealerCards, stake) {
  const player = scoreHand(playerCards);
  const dealer = scoreHand(dealerCards);
  if (player.bust) return { result: 'bust', payout: 0, profit: -stake };
  if (player.blackjack && dealer.blackjack) return { result: 'push', payout: stake, profit: 0 };
  if (player.blackjack) return { result: 'blackjack', payout: stake * 2.5, profit: stake * 1.5 };
  if (dealer.blackjack) return { result: 'loss', payout: 0, profit: -stake };
  if (dealer.bust || player.total > dealer.total) return { result: 'win', payout: stake * 2, profit: stake };
  if (player.total === dealer.total) return { result: 'push', payout: stake, profit: 0 };
  return { result: 'loss', payout: 0, profit: -stake };
}

export class BlackjackGame {
  constructor({ bankroll = RULES.startingBankroll, random = Math.random } = {}) {
    this.random = random;
    this.bankroll = bankroll;
    this.phase = PHASE.BETTING;
    this.bet = 0;
    this.stake = 0;
    this.player = [];
    this.dealer = [];
    this.deck = createDeck(random);
    this.round = 1;
    this.lastResult = null;
  }

  addBet(amount) {
    if (this.phase !== PHASE.BETTING || amount <= 0 || this.bet + amount > this.bankroll) return false;
    this.bet += amount;
    return true;
  }

  clearBet() {
    if (this.phase !== PHASE.BETTING) return false;
    this.bet = 0;
    return true;
  }

  beginRound() {
    if (this.phase !== PHASE.BETTING || this.bet < RULES.minimumBet || this.bet > this.bankroll) return false;
    if (this.deck.length < 15) this.deck = createDeck(this.random);
    this.bankroll -= this.bet;
    this.stake = this.bet;
    this.player = [];
    this.dealer = [];
    this.lastResult = null;
    this.phase = PHASE.DEALING;
    return true;
  }

  draw() {
    if (!this.deck.length) this.deck = createDeck(this.random);
    return this.deck.pop();
  }

  dealInitialCards() {
    if (this.phase !== PHASE.DEALING) throw new Error('Round is not ready to deal');
    const sequence = [
      { owner: 'player', card: this.draw(), faceUp: true },
      { owner: 'dealer', card: this.draw(), faceUp: true },
      { owner: 'player', card: this.draw(), faceUp: true },
      { owner: 'dealer', card: this.draw(), faceUp: false },
    ];
    return sequence;
  }

  hit() {
    if (!this.canHit) return null;
    const card = this.draw();
    this.player.push(card);
    return card;
  }

  doubleDown() {
    if (!this.canDouble) return null;
    this.bankroll -= this.stake;
    this.stake *= 2;
    const card = this.draw();
    this.player.push(card);
    return card;
  }

  dealerDraw() {
    const card = this.draw();
    this.dealer.push(card);
    return card;
  }

  settle() {
    if (this.phase === PHASE.SETTLED && this.lastResult) return this.lastResult;
    const outcome = resolveHand(this.player, this.dealer, this.stake);
    this.bankroll += outcome.payout;
    this.phase = PHASE.SETTLED;
    this.lastResult = outcome;
    return outcome;
  }

  nextRound() {
    if (this.phase !== PHASE.SETTLED) return false;
    this.round += 1;
    this.phase = PHASE.BETTING;
    this.bet = Math.min(this.bet > 0 ? this.bet : RULES.minimumBet, this.bankroll);
    this.stake = 0;
    this.player = [];
    this.dealer = [];
    this.lastResult = null;
    return true;
  }

  resetBankroll() {
    if (this.phase !== PHASE.BETTING) return false;
    this.bankroll = RULES.startingBankroll;
    this.bet = 0;
    return true;
  }

  get canHit() {
    return this.phase === PHASE.PLAYER && scoreHand(this.player).total < 21;
  }

  get canDouble() {
    return this.phase === PHASE.PLAYER && this.player.length === 2 && this.bankroll >= this.stake;
  }

  get initialOutcomeReady() {
    return scoreHand(this.player).blackjack || scoreHand(this.dealer).blackjack;
  }
}
