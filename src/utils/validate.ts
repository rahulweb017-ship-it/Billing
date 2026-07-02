// Lightweight validators for Indian billing forms.

const GSTIN_RE = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

export const isValidGstin = (value: string) => GSTIN_RE.test(value.trim().toUpperCase());

export const isValidEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

export const isValidPhone = (value: string) => /^[0-9]{10}$/.test(value.replace(/\D/g, ''));

// GST state code is the first two digits of the GSTIN.
export const stateCodeFromGstin = (value: string) => value.trim().slice(0, 2);
