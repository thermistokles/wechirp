import { useRef, useState } from 'react';

// Checks form fields in the browser before anything is sent.
// `rules` maps a field name to (value, formData) => error message, or nothing if valid.
// A field is first checked when it loses focus with a value in it, or on submit. From then on
// it is "touched" and checked again on every change in the form, so fixing "password" also
// updates "Passwords do not match".
export function useFormValidation(rules) {
  const [errors, setErrors] = useState({});
  const touched = useRef(new Set());

  const checkTouched = (formElement) => {
    const form = new FormData(formElement);
    const next = {};
    touched.current.forEach((name) => {
      next[name] = rules[name]?.(String(form.get(name) ?? ''), form);
    });
    setErrors(next);
  };

  const fieldHandlers = (name) => ({
    onBlur: (event) => {
      if (!event.target.value || touched.current.has(name)) return;
      touched.current.add(name);
      checkTouched(event.target.form);
    },
    onChange: (event) => {
      if (touched.current.size) checkTouched(event.target.form);
    },
  });

  // Checks every field; returns true if the form can be sent
  const validate = (formElement) => {
    Object.keys(rules).forEach((name) => touched.current.add(name));
    const form = new FormData(formElement);
    const next = Object.fromEntries(
      Object.entries(rules).map(([name, rule]) => [name, rule(String(form.get(name) ?? ''), form)]),
    );
    setErrors(next);
    return Object.values(next).every((message) => !message);
  };

  // Forgets all errors and touched fields, e.g. after the form was sent and cleared
  const reset = () => {
    touched.current.clear();
    setErrors({});
  };

  return { errors, fieldHandlers, validate, reset };
}
