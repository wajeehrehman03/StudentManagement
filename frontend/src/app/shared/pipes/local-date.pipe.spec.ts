import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { LocalDatePipe } from './local-date.pipe';

describe('LocalDatePipe', () => {
  let pipe: LocalDatePipe;
  const format = 'yyyy-MM-dd HH:mm';

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [LocalDatePipe] });
    pipe = TestBed.inject(LocalDatePipe);
  });

  it('treats ISO date-times without a timezone as UTC', () => {
    expect(pipe.transform('2025-01-15T08:30:00', format)).toBe(
      pipe.transform('2025-01-15T08:30:00Z', format),
    );
  });

  it('preserves explicit timezone offsets and date-only values', () => {
    expect(pipe.transform('2025-01-15T08:30:00+05:00', format)).toBe(
      pipe.transform('2025-01-15T03:30:00Z', format),
    );
    expect(pipe.transform('2025-01-15', format)).toBe(
      pipe.transform('2025-01-15T00:00:00Z', format),
    );
  });

  it('returns null for nullish or invalid input', () => {
    expect(pipe.transform(null)).toBeNull();
    expect(pipe.transform(undefined)).toBeNull();
    expect(pipe.transform('not-a-date')).toBeNull();
  });
});
