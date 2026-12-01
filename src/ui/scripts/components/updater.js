import { createElement as h } from 'react'

import IconKali from './icons/icon-kali.js'

const Updater = () => {
  return h('div', { className: 'updater' }, h(IconKali, { className: 'updater__dragon' }))
}

export default Updater
