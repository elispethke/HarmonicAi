import { useState, useCallback } from 'react';
import { LoginFormValues, LoginFormErrors } from '../types';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate(values: LoginFormValues): LoginFormErrors {
  const errors: LoginFormErrors = {};

  if (!values.email.trim()) {
    errors.email = 'Email is required';
  } else if (!EMAIL_REGEX.test(values.email.trim())) {
    errors.email = 'Enter a valid email address';
  }

  if (!values.password) {
    errors.password = 'Password is required';
  } else if (values.password.length < 6) {
    errors.password = 'Password must be at least 6 characters';
  }

  return errors;
}

export function useLoginForm() {
  const [values, setValues] = useState<LoginFormValues>({
    email: '',
    password: '',
  });
  const [errors, setErrors] = useState<LoginFormErrors>({});
  const [touched, setTouched] = useState<Partial<Record<keyof LoginFormValues, boolean>>>({});
  const [submitting, setSubmitting] = useState(false);

  const setField = useCallback(
    (field: keyof LoginFormValues, value: string) => {
      setValues((prev) => ({ ...prev, [field]: value }));
      // Clear error on change if field was touched
      if (touched[field]) {
        setErrors((prev) => {
          const next = { ...prev };
          delete next[field];
          return next;
        });
      }
    },
    [touched],
  );

  const touchField = useCallback((field: keyof LoginFormValues) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    setErrors((prev) => {
      const fieldErrors = validate(values);
      return { ...prev, [field]: fieldErrors[field] };
    });
  }, [values]);

  const submit = useCallback(
    async (onSubmit: (values: LoginFormValues) => Promise<void>) => {
      const allTouched = { email: true, password: true };
      setTouched(allTouched);

      const fieldErrors = validate(values);
      setErrors(fieldErrors);

      if (Object.keys(fieldErrors).length > 0) return;

      setSubmitting(true);
      try {
        await onSubmit(values);
      } finally {
        setSubmitting(false);
      }
    },
    [values],
  );

  const isValid = Object.keys(validate(values)).length === 0;

  return { values, errors, touched, submitting, isValid, setField, touchField, submit };
}
