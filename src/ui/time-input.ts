import { format } from '../domain/format-date';

/** Value for <input type="datetime-local"> in local time. */
export const toLocalInput = (d: Date) => format(d, "yyyy-MM-dd'T'HH:mm");

/** Parses a datetime-local value as local time. Invalid input gives an Invalid Date. */
export const fromLocalInput = (s: string) => (s ? new Date(s) : new Date(NaN));
