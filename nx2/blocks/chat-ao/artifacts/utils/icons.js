// Minimal stroke icons on a 20px grid, drawn for EW artifacts (Spectrum-like, not Spectrum assets).
const PATHS = {
  Add: ['M10 4v12', 'M4 10h12'],
  AlertDiamond: ['M10 2.5 17.5 10 10 17.5 2.5 10z', 'M10 6.5v4.5', 'M10 13.2v.3'],
  AlertTriangle: ['M10 3 2.5 16.5h15z', 'M10 8v4', 'M10 14.2v.3'],
  Calendar: ['M3.5 5h13v11.5h-13z', 'M3.5 8.5h13', 'M7 3v3', 'M13 3v3'],
  Checkmark: ['M4 10.5 8 14.5 16 5.5'],
  CheckmarkCircle: ['M10 2.75a7.25 7.25 0 1 0 0 14.5a7.25 7.25 0 1 0 0-14.5z', 'M6.5 10.2l2.5 2.5 4.5-5'],
  Close: ['M5 5l10 10', 'M15 5 5 15'],
  Delete: ['M4 5.5h12', 'M8 5.5V3.5h4v2', 'M5.5 5.5l.8 11h7.4l.8-11'],
  Download: ['M10 3.5v9', 'M6 8.5l4 4 4-4', 'M4 16.5h12'],
  Edit: ['M13.5 3.5l3 3L7 16H4v-3z'],
  Folder: ['M2.5 5.5h5l1.5 1.5h8.5v9h-15z'],
  InfoCircle: ['M10 2.75a7.25 7.25 0 1 0 0 14.5a7.25 7.25 0 1 0 0-14.5z', 'M10 9v5', 'M10 6v.3'],
  Layers: ['M10 3 2.5 7 10 11l7.5-4z', 'M2.5 10.5 10 14.5l7.5-4', 'M2.5 13.5 10 17.5l7.5-4'],
  More: ['M4.5 10h.01', 'M10 10h.01', 'M15.5 10h.01'],
  OpenIn: ['M11 3.5h5.5V9', 'M16.5 3.5 9 11', 'M14 12v4.5H3.5V6H8'],
  RemoveCircle: ['M10 2.75a7.25 7.25 0 1 0 0 14.5a7.25 7.25 0 1 0 0-14.5z', 'M6.5 10h7'],
  RocketQuickActions: ['M11.5 3.5c3-1 5 1 5 1s2 2 1 5l-5.5 5.5-6-6z', 'M6 9 3.5 9.5 2.5 12l3-.5', 'M11 14l-.5 2.5-2.5 1 .5-3', 'M12.5 7.5h.01'],
  Star: ['M10 2.8l2.2 4.6 5 .6-3.7 3.5 1 5L10 14l-4.5 2.5 1-5L2.8 8l5-.6z'],
  User: ['M10 3.5a3 3 0 1 0 0 6a3 3 0 1 0 0-6z', 'M4 16.5c.5-3 3-4.5 6-4.5s5.5 1.5 6 4.5'],
  ViewGrid: ['M3.5 3.5h5v5h-5z', 'M11.5 3.5h5v5h-5z', 'M3.5 11.5h5v5h-5z', 'M11.5 11.5h5v5h-5z'],
  ViewList: ['M7 5h10', 'M7 10h10', 'M7 15h10', 'M3 5h.01', 'M3 10h.01', 'M3 15h.01'],
};

export const ICON_NAMES = Object.freeze(Object.keys(PATHS));

export const hasIcon = (name) => typeof name === 'string' && Object.hasOwn(PATHS, name);

const SVG_NS = 'http://www.w3.org/2000/svg';

/** A new SVG element for a known icon, or null. Built as DOM: the Lit bundle has no `svg` tag. */
export function createIcon(name, { size = 20, className = 'ui-artifact-icon-svg' } = {}) {
  if (!hasIcon(name)) return null;
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 20 20');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.setAttribute('class', className);
  PATHS[name].forEach((d) => {
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', d);
    svg.append(path);
  });
  return svg;
}
