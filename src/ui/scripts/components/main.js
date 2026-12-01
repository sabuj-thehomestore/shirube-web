import { createElement as h } from 'react'

import useAuthenticated from '../hooks/use-authenticated.js'

import Dashboard from './dashboard.js'
import OverlayFailure from './overlays/overlay-failure.js'
import OverlayLogin from './overlays/overlay-login.js'

const Main = (props) => {
  const errors = props.useErrors()
  const authenticated = useAuthenticated(props.token, errors, props.reset)

  const requiresLogin = authenticated === false
  if (requiresLogin)
    return h(OverlayLogin, {
      setToken: props.setToken,
      theme: props.theme,
      toggleTheme: props.toggleTheme,
    })

  const hasErrors = errors.length > 0
  if (hasErrors)
    return h(OverlayFailure, {
      errors,
      reset: props.reset,
    })

  return h(Dashboard, props)
}

export default Main
