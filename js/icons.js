// Small line icons for the sound and reading controls.
const svg = (d) => `<svg class="ico-svg" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const speaker = '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/>';
export const ICONS = {
  sound: svg(speaker + '<path d="M15.5 9a4.2 4.2 0 0 1 0 6M18.3 6.5a8 8 0 0 1 0 11"/>'),
  muted: svg(speaker + '<path d="M16 9.5l5 5M21 9.5l-5 5"/>'),
  read: svg('<path d="M4 5h16v11h-9l-4 4v-4H4zM8 9h8M8 12h5"/>'),
};
