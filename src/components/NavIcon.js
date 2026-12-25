import { h } from 'vue'

/**
 * Iconos de las pestañas, compartidos por la navegación y la guía rápida: la
 * guía enseña cada pestaña con el mismo dibujo que el usuario verá luego en la
 * barra, así que no pueden ir cada uno por su lado.
 *
 * La pestaña activa se marca con una píldora verde alrededor, no con el dibujo.
 */
const ICON_PATHS = {
  home: [['path', { d: 'M4 10.5 12 3.5l8 7V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z' }]],
  bars: [
    ['path', { d: 'M4 4v14.5A1.5 1.5 0 0 0 5.5 20H20' }],
    ['path', { d: 'M7.8 15.2l3.4-4.4 3 2.4 5-6.6' }]
  ],
  layers: [
    ['rect', { x: 3.5, y: 4.5, width: 17, height: 6.5, rx: 3.25 }],
    ['circle', { cx: 17, cy: 7.75, r: 1.7, fill: 'currentColor', stroke: 'none' }],
    ['rect', { x: 3.5, y: 13.5, width: 17, height: 6.5, rx: 3.25 }],
    ['circle', { cx: 7, cy: 16.75, r: 1.7, fill: 'currentColor', stroke: 'none' }]
  ],
  trophy: [
    ['circle', { cx: 9, cy: 8, r: 3.5 }],
    ['path', { d: 'M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6' }],
    ['circle', { cx: 17.5, cy: 9, r: 2.5 }],
    ['path', { d: 'M17 14.2c2.6.3 4.5 2.3 4.5 5.3' }]
  ],
  bolt: [
    ['rect', { x: 2.5, y: 4, width: 6.5, height: 6.5, rx: 2 }],
    ['rect', { x: 15, y: 13.5, width: 6.5, height: 6.5, rx: 2 }],
    ['path', { d: 'M9 7.2h5.2a4 4 0 0 1 4 4v2.3' }]
  ],
  shield: [
    ['path', { d: 'M12 2.9l7.9 4.55v9.1L12 21.1l-7.9-4.55v-9.1z' }],
    ['circle', { cx: 12, cy: 12, r: 3.2 }]
  ]
}

const NavIcon = (props) => {
  return h(
    'svg',
    {
      xmlns: 'http://www.w3.org/2000/svg',
      class: props.class || 'h-5 w-5',
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': 2.2,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      'aria-hidden': 'true'
    },
    (ICON_PATHS[props.name] || []).map(([tag, attrs]) => h(tag, attrs))
  )
}
NavIcon.props = ['name', 'active', 'class']

export default NavIcon
