import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BlackjackGame,
  PHASE,
  createDeck,
  dealerShouldHit,
  restoreBankroll,
  resolveHand,
  scoreHand,
} from '../src/game/blackjack.js';

const hand = (...ranks) => ranks.map((rank) => ({ rank, suit: 'spades' }));

test('a deck contains exactly 52 unique cards', () => {
  const deck = createDeck(() => 0.5);
  assert.equal(deck.length, 52);
  assert.equal(new Set(deck.map((card) => card.id)).size, 52);
});

test('aces produce correct soft and hard totals', () => {
  assert.deepEqual(scoreHand(hand('A', '6')), { total: 17, soft: true, bust: false, blackjack: false });
  assert.equal(scoreHand(hand('A', 'A', '9')).total, 21);
  assert.equal(scoreHand(hand('A', 'A', 'A', '9')).total, 12);
});

test('dealer stands on soft 17 and hits 16', () => {
  assert.equal(dealerShouldHit(hand('A', '6')), false);
  assert.equal(dealerShouldHit(hand('10', '6')), true);
  assert.equal(dealerShouldHit(hand('10', '7')), false);
});

test('blackjack pays 3:2 and outranks a three-card 21', () => {
  assert.deepEqual(resolveHand(hand('A', 'K'), hand('10', '9'), 20), {
    result: 'blackjack', payout: 50, profit: 30,
  });
  assert.equal(resolveHand(hand('7', '7', '7'), hand('A', 'K'), 20).result, 'loss');
});

test('win, push, loss, and bust settle correctly', () => {
  assert.equal(resolveHand(hand('10', '9'), hand('10', '8'), 10).payout, 20);
  assert.equal(resolveHand(hand('10', '8'), hand('9', '9'), 10).payout, 10);
  assert.equal(resolveHand(hand('10', '7'), hand('10', '8'), 10).payout, 0);
  assert.equal(resolveHand(hand('K', '9', '5'), hand('10', '8'), 10).result, 'bust');
});

test('bet and double down accounting are safe', () => {
  const game = new BlackjackGame({ bankroll: 100, random: () => 0.5 });
  assert.equal(game.addBet(25), true);
  assert.equal(game.beginRound(), true);
  assert.equal(game.bankroll, 75);
  game.player = hand('9', '2');
  game.dealer = hand('7', '10');
  game.phase = PHASE.PLAYER;
  assert.equal(game.canDouble, true);
  assert.ok(game.doubleDown());
  assert.equal(game.bankroll, 50);
  assert.equal(game.stake, 50);
});

test('the default table bankroll starts at five hundred pounds', () => {
  assert.equal(new BlackjackGame().bankroll, 500);
});

test('missing or depleted saved balances restore a playable £500 bankroll', () => {
  assert.equal(restoreBankroll(null), 500);
  assert.equal(restoreBankroll('0'), 500);
  assert.equal(restoreBankroll('not-a-number'), 500);
  assert.equal(restoreBankroll('275'), 275);
});
