import { PitchDetail } from '../types';

export interface UmpireCallDetail {
  pitch: PitchDetail;
  inZone: boolean;
  isCorrect: boolean;
}

export interface UmpireAccuracyResult {
  totalCalled: number;
  correct: number;
  incorrect: number;
  percentage: number;
  calls: UmpireCallDetail[];
}

const HALF_PLATE_WIDTH = 17 / 12 / 2; // 0.7083 ft (physical plate half-width)
const BALL_RADIUS = 1.45 / 12; // ~0.1208 ft (baseball radius ~1.45 inches)
const EFFECTIVE_HALF_WIDTH = HALF_PLATE_WIDTH + BALL_RADIUS; // ~0.829 ft

export function isCalledPitch(description: string): boolean {
  return description.includes('Called Strike') || description.includes('Ball');
}

export function isPitchInZone(pX: number, pZ: number, szBot: number, szTop: number): boolean {
  return Math.abs(pX) <= EFFECTIVE_HALF_WIDTH && pZ >= szBot - BALL_RADIUS && pZ <= szTop + BALL_RADIUS;
}

export function isCorrectCall(description: string, inZone: boolean): boolean {
  return (description.includes('Called Strike') && inZone) || (description.includes('Ball') && !inZone);
}

export function calculateUmpireAccuracy(pitches: PitchDetail[]): UmpireAccuracyResult {
  const calledPitches = pitches.filter(p => isCalledPitch(p.description));

  const calls: UmpireCallDetail[] = calledPitches.map(pitch => {
    const inZone = isPitchInZone(pitch.pX, pitch.pZ, pitch.szBot, pitch.szTop);
    const correct = isCorrectCall(pitch.description, inZone);
    return { pitch, inZone, isCorrect: correct };
  });

  const totalCalled = calls.length;
  const correct = calls.filter(c => c.isCorrect).length;
  const incorrect = totalCalled - correct;
  const percentage = totalCalled === 0 ? 0 : Math.round(correct / totalCalled * 1000) / 10;

  return { totalCalled, correct, incorrect, percentage, calls };
}
