import { useCallback, useEffect, useState } from 'react'

import { version } from '../../../../package.json'

import createStorage from '../utils/create-storage.js'

const { get, set } = createStorage(`shirube_theme_${version}`, 'dark')

export default () => {
  const [theme, setThemeState] = useState(() => get() || 'dark')

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    const metaTheme = document.querySelector('meta[name="theme-color"]')
    if (metaTheme != null) {
      metaTheme.setAttribute('content', theme === 'light' ? '#f1f5f9' : '#090d16')
    }
  }, [theme])

  const setTheme = useCallback((nextTheme) => {
    const resolved = nextTheme === 'light' ? 'light' : 'dark'
    set(resolved)
    setThemeState(resolved)
  }, [])

  const toggleTheme = useCallback(() => {
    setThemeState((current) => {
      const next = current === 'dark' ? 'light' : 'dark'
      set(next)
      return next
    })
  }, [])

  return {
    theme,
    setTheme,
    toggleTheme,
  }
}
