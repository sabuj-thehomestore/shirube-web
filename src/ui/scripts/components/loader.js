import { createElement as h } from 'react'

import IconKali from './icons/icon-kali.js'

const Loader = () => {
  return h('div', { className: 'loader' }, h(IconKali, { className: 'loader__dragon' }))
}

export default Loader
