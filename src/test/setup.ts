import '@testing-library/jest-dom/vitest';

if (typeof window !== 'undefined' && !window.scrollTo) {
  window.scrollTo = () => {};
}
// jsdom defines window.scrollTo as a throwing stub; override cleanly for tests
if (typeof window !== 'undefined') {
  window.scrollTo = () => {};
}
