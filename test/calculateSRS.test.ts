import { describe, it, expect } from 'vitest';
import { calculateSRS } from '../components/FlashcardDeck';
import { Flashcard } from '../types';

const baseCard: Flashcard = {
  front: 'Q',
  back: 'A',
  interval: 0,
  repetition: 0,
  easeFactor: 2.5,
};

// ---------------------------------------------------------------------------
// Correct responses (quality >= 3)
// ---------------------------------------------------------------------------
describe('calculateSRS – correct responses', () => {
  it('first correct review sets interval to 1', () => {
    const result = calculateSRS(baseCard, 4);
    expect(result.interval).toBe(1);
    expect(result.repetition).toBe(1);
  });

  it('second correct review sets interval to 6', () => {
    const card: Flashcard = { ...baseCard, repetition: 1, interval: 1 };
    const result = calculateSRS(card, 4);
    expect(result.interval).toBe(6);
    expect(result.repetition).toBe(2);
  });

  it('subsequent correct reviews multiply interval by easeFactor', () => {
    const card: Flashcard = { ...baseCard, repetition: 2, interval: 6, easeFactor: 2.5 };
    const result = calculateSRS(card, 4);
    expect(result.interval).toBe(Math.round(6 * 2.5)); // 15
    expect(result.repetition).toBe(3);
  });

  it('quality 5 (easy) increases ease factor', () => {
    const result = calculateSRS(baseCard, 5);
    expect(result.easeFactor).toBeGreaterThan(2.5);
  });

  it('quality 3 (hard) decreases ease factor', () => {
    const result = calculateSRS(baseCard, 3);
    expect(result.easeFactor).toBeLessThan(2.5);
  });
});

// ---------------------------------------------------------------------------
// Incorrect responses (quality < 3)
// ---------------------------------------------------------------------------
describe('calculateSRS – incorrect responses', () => {
  it('resets repetition and interval on failure', () => {
    const card: Flashcard = { ...baseCard, repetition: 5, interval: 30, easeFactor: 2.5 };
    const result = calculateSRS(card, 1);
    expect(result.repetition).toBe(0);
    expect(result.interval).toBe(1);
  });

  it('sets a future dueDate', () => {
    const before = Date.now();
    const result = calculateSRS(baseCard, 4);
    expect(result.dueDate).toBeDefined();
    expect(result.dueDate!).toBeGreaterThanOrEqual(before);
  });
});

// ---------------------------------------------------------------------------
// Ease factor lower bound
// ---------------------------------------------------------------------------
describe('calculateSRS – ease factor bounds', () => {
  it('ease factor never drops below 1.3', () => {
    let card: Flashcard = { ...baseCard, easeFactor: 1.3 };
    // Repeated bad scores should keep easeFactor at 1.3
    for (let i = 0; i < 10; i++) {
      card = calculateSRS(card, 0);
    }
    expect(card.easeFactor).toBe(1.3);
  });
});

// ---------------------------------------------------------------------------
// Defaults when card fields are undefined
// ---------------------------------------------------------------------------
describe('calculateSRS – defaults', () => {
  it('handles card with no SRS fields', () => {
    const card: Flashcard = { front: 'Q', back: 'A' };
    const result = calculateSRS(card, 4);
    expect(result.interval).toBe(1);
    expect(result.repetition).toBe(1);
    expect(result.easeFactor).toBeDefined();
    expect(result.dueDate).toBeDefined();
  });
});
