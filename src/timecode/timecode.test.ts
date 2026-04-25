import { describe, it, expect } from 'vitest';
import { framesToTimecode, timecodeToFrames, addFrames } from './timecode';
import type { FrameRate } from '../types';

const r24: FrameRate = { fps: 24, dropFrame: false };
const r25: FrameRate = { fps: 25, dropFrame: false };
const r30: FrameRate = { fps: 30, dropFrame: false };
const r2997ndf: FrameRate = { fps: 29.97, dropFrame: false };
const r2997df: FrameRate = { fps: 29.97, dropFrame: true };
const r5994df: FrameRate = { fps: 59.94, dropFrame: true };

describe('framesToTimecode (NDF)', () => {
  it('formats 0 frames', () => {
    expect(framesToTimecode(0, r24)).toBe('00:00:00:00');
  });
  it('formats 1 second at 24fps', () => {
    expect(framesToTimecode(24, r24)).toBe('00:00:01:00');
  });
  it('formats 1 second at 25fps', () => {
    expect(framesToTimecode(25, r25)).toBe('00:00:01:00');
  });
  it('formats 1 minute at 30fps', () => {
    expect(framesToTimecode(30 * 60, r30)).toBe('00:01:00:00');
  });
  it('formats 1 hour at 24fps', () => {
    expect(framesToTimecode(24 * 3600, r24)).toBe('01:00:00:00');
  });
  it('29.97 NDF treats as 30fps non-drop separator', () => {
    expect(framesToTimecode(30, r2997ndf)).toBe('00:00:01:00');
  });
});

describe('timecodeToFrames (NDF)', () => {
  it('parses 00:00:00:00', () => {
    expect(timecodeToFrames('00:00:00:00', r24)).toBe(0);
  });
  it('parses 1s at 24fps', () => {
    expect(timecodeToFrames('00:00:01:00', r24)).toBe(24);
  });
  it('parses 1h at 30fps', () => {
    expect(timecodeToFrames('01:00:00:00', r30)).toBe(30 * 3600);
  });
  it('parses bare integer as frames', () => {
    expect(timecodeToFrames('48', r24)).toBe(48);
  });
  it('returns null for empty', () => {
    expect(timecodeToFrames('', r24)).toBeNull();
  });
  it('returns null for garbage', () => {
    expect(timecodeToFrames('abc', r24)).toBeNull();
  });
  it('returns null when frames exceed fps', () => {
    expect(timecodeToFrames('00:00:00:30', r24)).toBeNull();
  });
  it('returns null when minutes >= 60', () => {
    expect(timecodeToFrames('00:60:00:00', r24)).toBeNull();
  });
});

describe('lenient separators on input', () => {
  it('accepts all colons at NDF rate', () => {
    expect(timecodeToFrames('00:00:01:00', r24)).toBe(24);
  });
  it('accepts trailing semicolon at NDF rate', () => {
    expect(timecodeToFrames('00:00:01;00', r24)).toBe(24);
  });
  it('accepts all semicolons at NDF rate', () => {
    expect(timecodeToFrames('00;00;01;00', r24)).toBe(24);
  });
  it('accepts mixed separators at NDF rate', () => {
    expect(timecodeToFrames('00;00:01;00', r24)).toBe(24);
    expect(timecodeToFrames('00:00;01;00', r24)).toBe(24);
  });
  it('accepts all colons at DF rate (still treated as DF)', () => {
    // 00:01:00:02 at DF → minute 1, frame 2 after the 2-frame drop
    expect(timecodeToFrames('00:01:00:02', r2997df)).toBe(1800);
  });
  it('accepts mixed separators at DF rate', () => {
    expect(timecodeToFrames('00;01:00;02', r2997df)).toBe(1800);
  });
});

describe('NDF round-trip', () => {
  for (const rate of [r24, r25, r30]) {
    it(`round-trips at ${rate.fps}fps`, () => {
      for (const f of [0, 1, 23, 100, 7200, 12345]) {
        const tc = framesToTimecode(f, rate);
        expect(timecodeToFrames(tc, rate)).toBe(f);
      }
    });
  }
});

describe('framesToTimecode (DF 29.97)', () => {
  it('formats 0', () => {
    expect(framesToTimecode(0, r2997df)).toBe('00:00:00;00');
  });
  it('formats 1 second', () => {
    expect(framesToTimecode(30, r2997df)).toBe('00:00:01;00');
  });
  it('skips :00 and :01 at start of minute 1 (drops 2 frames)', () => {
    // At minute 1, the timecodes "00:01:00;00" and "00:01:00;01" are skipped.
    // Frame index for "00:01:00;02" is 30*60 = 1800.
    expect(framesToTimecode(1800, r2997df)).toBe('00:01:00;02');
  });
  it('does NOT skip at minute 10 (every-10th-minute exception)', () => {
    // 10 minutes = 9 minutes that drop * 2 frames = 18 frames dropped
    // So "00:10:00;00" should be at frame 30*60*10 - 18 = 17982.
    expect(framesToTimecode(17982, r2997df)).toBe('00:10:00;00');
  });
  it('1 hour DF', () => {
    // 1 hour at 29.97 DF: drops are 2*(60 - 6) = 108 frames per hour
    // (60 minutes total, 6 of them are tenth-minutes that don't drop)
    expect(framesToTimecode(30 * 3600 - 108, r2997df)).toBe('01:00:00;00');
  });
});

describe('DF round-trip 29.97', () => {
  it('round-trips known points', () => {
    for (const f of [0, 30, 1800, 17982, 30 * 3600 - 108]) {
      const tc = framesToTimecode(f, r2997df);
      expect(timecodeToFrames(tc, r2997df)).toBe(f);
    }
  });
  it('round-trips a swath of values', () => {
    for (let f = 0; f < 2000; f += 17) {
      const tc = framesToTimecode(f, r2997df);
      expect(timecodeToFrames(tc, r2997df)).toBe(f);
    }
  });
});

describe('framesToTimecode (DF 59.94)', () => {
  it('formats 0', () => {
    expect(framesToTimecode(0, r5994df)).toBe('00:00:00;00');
  });
  it('skips 4 frames at start of minute 1', () => {
    // First frame of minute 1 is 60*60 = 3600.
    expect(framesToTimecode(3600, r5994df)).toBe('00:01:00;04');
  });
  it('does not skip at minute 10', () => {
    // 4 frames dropped per minute, 9 dropping minutes per 10 = 36 drops
    expect(framesToTimecode(60 * 60 * 10 - 36, r5994df)).toBe('00:10:00;00');
  });
});

describe('addFrames', () => {
  it('adds positive', () => {
    expect(addFrames(100, 12)).toBe(112);
  });
  it('clamps at 0', () => {
    expect(addFrames(5, -10)).toBe(0);
  });
});
