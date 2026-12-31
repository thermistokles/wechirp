// A small store for snackbar messages. It lives outside React so the query client
// (which isn't a component) can add messages too. Read it with useNotifications().
import { useSyncExternalStore } from 'react';

let notifications = [];
let nextId = 1;
const listeners = new Set();

const emit = () => listeners.forEach((listener) => listener());

// severity: 'error' | 'warning' | 'info' | 'success'
export function notify(message, severity = 'error') {
  // Several requests failing together (e.g. offline) show one message, not a pile
  if (notifications.some((item) => item.message === message)) return;
  notifications = [...notifications, { id: nextId++, message, severity }];
  emit();
}

export function dismiss(id) {
  notifications = notifications.filter((item) => item.id !== id);
  emit();
}

// Removes every message, e.g. between tests
export function dismissAll() {
  notifications = [];
  emit();
}

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

// The waiting messages, oldest first
export const useNotifications = () => useSyncExternalStore(subscribe, () => notifications);
