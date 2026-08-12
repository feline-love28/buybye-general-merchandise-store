import type { CheckoutFormValues } from '@/types';

export interface FieldErrors {
  [key: string]: string;
}

const EMAIL_RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
const PHONE_RE = /^[0-9+\-\s()]{7,20}$/;
const POSTAL_RE = /^[A-Za-z0-9\s-]{3,12}$/;

export function validateCheckout(values: CheckoutFormValues): FieldErrors {
  const errors: FieldErrors = {};

  if (!values.customer_name.trim()) {
    errors.customer_name = 'Full name is required';
  } else if (values.customer_name.trim().length < 2) {
    errors.customer_name = 'Please enter your full name';
  }

  if (!values.email.trim()) {
    errors.email = 'Email is required';
  } else if (!EMAIL_RE.test(values.email.trim())) {
    errors.email = 'Please enter a valid email address';
  }

  if (!values.phone.trim()) {
    errors.phone = 'Phone number is required';
  } else if (!PHONE_RE.test(values.phone.trim())) {
    errors.phone = 'Please enter a valid phone number';
  }

  if (!values.address.trim()) {
    errors.address = 'Street address is required';
  } else if (values.address.trim().length < 5) {
    errors.address = 'Please enter a complete street address';
  }

  if (!values.city.trim()) {
    errors.city = 'City is required';
  }

  if (!values.state.trim()) {
    errors.state = 'State is required';
  }

  if (!values.postal_code.trim()) {
    errors.postal_code = 'Postal code is required';
  } else if (!POSTAL_RE.test(values.postal_code.trim())) {
    errors.postal_code = 'Please enter a valid postal code';
  }

  return errors;
}
