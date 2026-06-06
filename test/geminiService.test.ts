import { describe, it, expect } from 'vitest';
import { startChat, encode, decode } from '../services/geminiService';

// ---------------------------------------------------------------------------
// startChat – pure greeting logic (no API call for empty history)
// ---------------------------------------------------------------------------
describe('startChat', () => {
  it('returns empty string when history is non-empty', async () => {
    const history = [
      { id: '1', text: 'hi', sender: 'user' as const, timestamp: 1 },
    ];
    const result = await startChat(history, 'English', false, true);
    expect(result).toBe('');
  });

  it('returns tutor greeting for a student', async () => {
    const result = await startChat([], 'English', true, true);
    expect(result).toContain('Prof. Planify');
    expect(result).toContain('student');
  });

  it('returns tutor greeting for a professional', async () => {
    const result = await startChat([], 'English', true, false);
    expect(result).toContain('Prof. Planify');
    expect(result).toContain('upskill');
  });

  it('returns planner greeting for a student', async () => {
    const result = await startChat([], 'English', false, true);
    expect(result).toContain('Planify');
    expect(result).toContain('academic');
  });

  it('returns planner greeting for a professional', async () => {
    const result = await startChat([], 'English', false, false);
    expect(result).toContain('Planify');
    expect(result).toContain('productivity');
  });
});

// ---------------------------------------------------------------------------
// encode / decode – base64 roundtrip
// ---------------------------------------------------------------------------
describe('encode / decode', () => {
  it('roundtrips an empty buffer', () => {
    const original = new Uint8Array([]);
    const encoded = encode(original);
    const decoded = decode(encoded);
    expect(decoded).toEqual(original);
  });

  it('roundtrips a simple byte array', () => {
    const original = new Uint8Array([0, 1, 127, 128, 255]);
    const encoded = encode(original);
    const decoded = decode(encoded);
    expect(decoded).toEqual(original);
  });

  it('roundtrips a longer buffer', () => {
    const original = new Uint8Array(256);
    for (let i = 0; i < 256; i++) original[i] = i;
    const encoded = encode(original);
    const decoded = decode(encoded);
    expect(decoded).toEqual(original);
  });

  it('encode produces valid base64', () => {
    const encoded = encode(new Uint8Array([72, 101, 108, 108, 111])); // "Hello"
    expect(encoded).toBe(btoa('Hello'));
  });
});
