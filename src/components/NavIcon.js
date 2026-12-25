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
  bars: [['path', { d: 'M6 20v-7M12 20V5M18 20v-10', 'stroke-width': 3.4 }]],
  layers: [
    ['path', { d: 'M12 3 3 7.8l9 4.8 9-4.8z' }],
    ['path', { d: 'M3 12.4l9 4.8 9-4.8M3 17l9 4.8 9-4.8' }]
  ],
  trophy: [
    ['circle', { cx: 9, cy: 8, r: 3.5 }],
    ['path', { d: 'M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6' }],
    ['circle', { cx: 17.5, cy: 9, r: 2.5 }],
    ['path', { d: 'M17 14.2c2.6.3 4.5 2.3 4.5 5.3' }]
  ],
  bolt: [['path', { d: 'M13 2 4.5 13.5H11l-1 8.5L18.5 10.5H12l1-8.5z' }]],
  shield: [
    ['path', { d: 'M4 7h9M19 7h1M4 17h1M11 17h9' }],
    ['circle', { cx: 16, cy: 7, r: 2.6 }],
    ['circle', { cx: 8, cy: 17, r: 2.6 }]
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
