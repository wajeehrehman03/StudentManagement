import { DatePipe } from '@angular/common';
import { LOCALE_ID, Pipe, inject } from '@angular/core';

export function parseUtcDate(value: string | Date | null | undefined): Date | null {
  if (value == null || value === '') {
    return null;
  }

  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }

  const isIsoDateTime = /^\d{4}-\d{2}-\d{2}T/i.test(value);
  const hasTimezone = /(?:[zZ]|[+-]\d{2}:?\d{2})$/.test(value);
  const normalizedValue = isIsoDateTime && !hasTimezone ? `${value}Z` : value;
  const date = new Date(normalizedValue);

  return Number.isNaN(date.getTime()) ? null : date;
}

@Pipe({
  name: 'localDate',
  standalone: true,
})
export class LocalDatePipe {
  private readonly datePipe = new DatePipe(inject(LOCALE_ID));
  private readonly timezone = typeof window === 'undefined' ? '+0500' : undefined;

  transform(value: string | Date | null | undefined, format = 'medium'): string | null {
    const date = parseUtcDate(value);
    return date ? this.datePipe.transform(date, format, this.timezone) : null;
  }
}
