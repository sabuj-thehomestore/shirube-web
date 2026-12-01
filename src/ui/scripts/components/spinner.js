import { createElement as h } from 'react'

import IconKali from './icons/icon-kali.js'

const Spinner = () => {
  return h('div', { className: 'spinner' }, h(IconKali, { className: 'spinner__dragon' }))
}

export default Spinner
