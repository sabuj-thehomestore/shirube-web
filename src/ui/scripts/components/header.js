import cx from 'classnames'
import PropTypes from 'prop-types'
import { Fragment, createElement as h, useRef, useState } from 'react'

import Context, { BUTTON as DROPDOWN_BUTTON, SEPARATOR as DROPDOWN_SEPARATOR } from './context.js'
import IconChevronDown from './icons/icon-chevron-down.js'
import IconKali from './icons/icon-kali.js'
import IconNavigation from './icons/icon-navigation.js'
import KeyHint from './key-hint.js'

const BUTTON = Symbol()
const DROPDOWN = Symbol()

const calculateX = (measurement) => {
  const padding = 12

  return Math.max(
    padding,
    Math.min(measurement.body.width - measurement.element.width - padding, measurement.target.relative.x),
  )
}

const calculateY = (measurement) => {
  return measurement.target.relative.y + measurement.target.height + 8
}

const Spinner = (props) => {
  return h('div', {
    className: cx({
      'header__spinner': true,
      'header__spinner--white': props.color === 'white',
      'header__spinner--primary': props.color === 'primary',
      'header__spinner--visible': props.loading === true,
    }),
  })
}

const Logo = (props) => {
  return h(
    'div',
    {
      className: cx('header__logo', {
        'header__logo--loading': props.loading === true,
      }),
    },
    h(IconKali, {
      className: cx('header__dragon', {
        'header__dragon--loading': props.loading === true,
      }),
    }),
    h(Spinner, { color: 'white', loading: props.loading }),
    h(Spinner, { color: 'primary', loading: props.loading }),
  )
}

const NavItem = (props) => {
  return h(
    'button',
    {
      type: 'button',
      title: props.label,
      className: cx({
        'sidebar__item': true,
        'sidebar__item--active': props.active === true,
        'link': true,
      }),
      onClick: props.onClick,
    },
    h(IconNavigation, {
      name: props.icon || 'overview',
      className: 'sidebar__icon',
    }),
    h('span', { className: 'sidebar__label' }, props.label),
    props.keyHint != null && h(KeyHint, {}, props.keyHint),
  )
}

const DomainSwitcher = (props) => {
  const ref = useRef()
  const [active, setActive] = useState(false)

  const close = () => setActive(false)
  const toggle = () => setActive(!active)

  const activeDomain = props.domains.find((domain) => props.route === `/domains/${domain.id}`)
  const currentLabel = activeDomain == null ? 'All Domains' : activeDomain.title

  const items = [
    createDropdownButton('All Domains (Overview)', '/', props.route, props.setRoute, 'o'),
    ...(props.domains.length > 0 ? [createDropdownSeparator()] : []),
    ...props.domains.map((domain, index) =>
      createDropdownButton(
        domain.title,
        `/domains/${domain.id}`,
        props.route,
        props.setRoute,
        index < 10 ? String(index) : undefined,
      ),
    ),
    ...(props.onAddDomain == null
      ? []
      : [
          createDropdownSeparator(),
          {
            type: DROPDOWN_BUTTON,
            label: '+ New domain…',
            active: false,
            onClick: props.onAddDomain,
          },
        ]),
  ]

  return h(
    Fragment,
    {},
    h(
      'button',
      {
        ref,
        type: 'button',
        className: cx({
          'topbar__switcher': true,
          'topbar__switcher--active': active === true || activeDomain != null,
          'link': true,
        }),
        onClick: toggle,
      },
      h(IconNavigation, { name: 'domain', className: 'topbar__switcherIcon' }),
      h('span', { className: 'topbar__switcherText' }, currentLabel),
      h(IconChevronDown, { className: 'topbar__switcherArrow' }),
    ),
    active === true &&
      h(Context, {
        targetRef: ref,
        fixed: true,
        x: calculateX,
        y: calculateY,
        floating: true,
        items,
        onItemClick: close,
        onAwayClick: close,
      }),
  )
}

export const Topbar = (props) => {
  const isLight = props.theme === 'light'

  return h(
    'header',
    { className: 'topbar' },
    h(
      'div',
      { className: 'topbar__left' },
      h(
        'button',
        {
          type: 'button',
          className: 'topbar__iconBtn topbar__mobileToggle link',
          onClick: props.onToggleMobile,
          title: 'Toggle navigation menu',
        },
        h(IconNavigation, { name: 'menu', className: 'topbar__btnIcon' }),
      ),
      h(
        'div',
        { className: 'topbar__titleGroup' },
        h('span', { className: 'topbar__category' }, props.category),
        h('span', { className: 'topbar__divider' }, '/'),
        h('h1', { className: 'topbar__title' }, props.title),
      ),
      h(DomainSwitcher, {
        domains: props.domains,
        route: props.route,
        setRoute: props.setRoute,
        onAddDomain: props.onAddDomain,
      }),
    ),
    h(
      'div',
      { className: 'topbar__right' },
      props.filter,
      h(
        'div',
        {
          className: cx('topbar__status', {
            'topbar__status--loading': props.loading === true,
          }),
          title: props.loading === true ? 'Synchronizing analytics data' : 'Connected & up to date',
        },
        h(IconKali, {
          className: cx('topbar__statusDragon', {
            'topbar__statusDragon--loading': props.loading === true,
          }),
        }),
        h('span', { className: 'topbar__statusLabel' }, props.loading === true ? 'Syncing' : 'Live'),
      ),
      props.onToggleTheme != null &&
        h(
          'button',
          {
            type: 'button',
            className: 'topbar__themeBtn link',
            onClick: props.onToggleTheme,
            title: isLight ? 'Switch to dark mode (T)' : 'Switch to light mode (T)',
          },
          h(IconNavigation, {
            name: isLight ? 'moon' : 'sun',
            className: 'topbar__btnIcon',
          }),
          h('span', { className: 'topbar__themeLabel' }, isLight ? 'Dark' : 'Light'),
        ),
    ),
  )
}

Topbar.propTypes = {
  category: PropTypes.string.isRequired,
  title: PropTypes.string.isRequired,
  domains: PropTypes.arrayOf(PropTypes.object).isRequired,
  route: PropTypes.string.isRequired,
  setRoute: PropTypes.func.isRequired,
  onAddDomain: PropTypes.func,
  loading: PropTypes.bool.isRequired,
  theme: PropTypes.string,
  onToggleTheme: PropTypes.func,
  onToggleMobile: PropTypes.func,
  filter: PropTypes.node,
}

const Header = (props) => {
  const navigate = (targetRoute) => {
    props.setRoute(targetRoute)
    if (props.onCloseMobile != null) props.onCloseMobile()
  }

  return h(
    Fragment,
    {},
    props.mobileOpen === true &&
      h('div', {
        className: 'sidebar__backdrop',
        onClick: props.onCloseMobile,
      }),
    h(
      'aside',
      {
        className: cx('sidebar', 'header', {
          'sidebar--collapsed': props.collapsed === true,
          'sidebar--mobile-open': props.mobileOpen === true,
        }),
      },
      h(
        'div',
        { className: 'sidebar__header' },
        h(
          'button',
          {
            type: 'button',
            className: 'sidebar__brand link',
            onClick: () => navigate('/'),
          },
          h(Logo, { loading: props.loading }),
          h(
            'div',
            { className: 'sidebar__brandText' },
            h('span', { className: 'sidebar__brandTitle' }, 'Shirube'),
            h('span', { className: 'sidebar__brandSub' }, 'Analytics'),
          ),
        ),
        props.onToggleCollapse != null &&
          h(
            'button',
            {
              type: 'button',
              className: 'sidebar__collapseBtn link',
              onClick: props.onToggleCollapse,
              title: props.collapsed === true ? 'Expand sidebar' : 'Collapse sidebar',
            },
            h(IconNavigation, { name: 'sidebar', className: 'sidebar__collapseIcon' }),
          ),
      ),
      h(
        'nav',
        { className: 'sidebar__nav header__nav' },
        h(
          'div',
          { className: 'sidebar__section' },
          h(
            'div',
            { className: 'sidebar__sectionHeader' },
            h('span', { className: 'sidebar__sectionTitle' }, 'Workspace'),
          ),
          h(NavItem, {
            label: 'Overview',
            icon: 'overview',
            active: props.route === '/',
            keyHint: 'o',
            onClick: () => navigate('/'),
          }),
        ),
        h(
          'div',
          { className: 'sidebar__section' },
          h(
            'div',
            { className: 'sidebar__sectionHeader' },
            h('span', { className: 'sidebar__sectionTitle' }, 'Domains'),
            props.onAddDomain != null &&
              h(
                'button',
                {
                  type: 'button',
                  className: 'sidebar__sectionAction link',
                  onClick: props.onAddDomain,
                  title: 'Add new domain',
                },
                h(IconNavigation, { name: 'plus', className: 'sidebar__actionIcon' }),
              ),
          ),
          props.domains != null && props.domains.length > 0
            ? props.domains.map((domain, index) =>
                h(NavItem, {
                  key: domain.id,
                  label: domain.title,
                  icon: 'domain',
                  active: props.route === `/domains/${domain.id}`,
                  keyHint: index < 10 ? String(index) : undefined,
                  onClick: () => navigate(`/domains/${domain.id}`),
                }),
              )
            : h(
                'button',
                {
                  type: 'button',
                  className: 'sidebar__emptyDomains link',
                  onClick: props.onAddDomain || (() => navigate('/settings')),
                },
                '+ Add domain',
              ),
        ),
        h(
          'div',
          { className: 'sidebar__section' },
          h(
            'div',
            { className: 'sidebar__sectionHeader' },
            h('span', { className: 'sidebar__sectionTitle' }, 'Traffic & Engagement'),
          ),
          h(NavItem, {
            label: 'Views',
            icon: 'views',
            active: props.route === '/insights/views',
            keyHint: 'v',
            onClick: () => navigate('/insights/views'),
          }),
          h(NavItem, {
            label: 'Pages',
            icon: 'pages',
            active: props.route === '/insights/pages',
            keyHint: 'p',
            onClick: () => navigate('/insights/pages'),
          }),
          h(NavItem, {
            label: 'Referrers',
            icon: 'referrers',
            active: props.route === '/insights/referrers',
            keyHint: 'r',
            onClick: () => navigate('/insights/referrers'),
          }),
          h(NavItem, {
            label: 'Durations',
            icon: 'durations',
            active: props.route === '/insights/durations',
            keyHint: 'd',
            onClick: () => navigate('/insights/durations'),
          }),
          h(NavItem, {
            label: 'Events',
            icon: 'events',
            active: props.route === '/insights/events',
            keyHint: 'e',
            onClick: () => navigate('/insights/events'),
          }),
          h(NavItem, {
            label: 'Google IDs & Users',
            icon: 'visitors',
            active: props.route === '/insights/visitors',
            keyHint: 'g',
            onClick: () => navigate('/insights/visitors'),
          }),
        ),
        h(
          'div',
          { className: 'sidebar__section' },
          h(
            'div',
            { className: 'sidebar__sectionHeader' },
            h('span', { className: 'sidebar__sectionTitle' }, 'Technology & Audience'),
          ),
          h(NavItem, {
            label: 'Systems',
            icon: 'systems',
            active: props.route === '/insights/systems',
            onClick: () => navigate('/insights/systems'),
          }),
          h(NavItem, {
            label: 'Devices',
            icon: 'devices',
            active: props.route === '/insights/devices',
            onClick: () => navigate('/insights/devices'),
          }),
          h(NavItem, {
            label: 'Browsers',
            icon: 'browsers',
            active: props.route === '/insights/browsers',
            onClick: () => navigate('/insights/browsers'),
          }),
          h(NavItem, {
            label: 'Sizes',
            icon: 'sizes',
            active: props.route === '/insights/sizes',
            onClick: () => navigate('/insights/sizes'),
          }),
          h(NavItem, {
            label: 'Languages',
            icon: 'languages',
            active: props.route === '/insights/languages',
            onClick: () => navigate('/insights/languages'),
          }),
        ),
      ),
      h(
        'div',
        { className: 'sidebar__footer' },
        h(NavItem, {
          label: 'Settings',
          icon: 'settings',
          active: props.route === '/settings',
          keyHint: 's',
          onClick: () => navigate('/settings'),
        }),
      ),
    ),
  )
}

Header.propTypes = {
  loading: PropTypes.bool.isRequired,
  items: PropTypes.arrayOf(PropTypes.object),
  domains: PropTypes.arrayOf(PropTypes.object),
  route: PropTypes.string,
  setRoute: PropTypes.func,
  onAddDomain: PropTypes.func,
  collapsed: PropTypes.bool,
  onToggleCollapse: PropTypes.func,
  mobileOpen: PropTypes.bool,
  onCloseMobile: PropTypes.func,
}

export const createButton = (label, targetRoute, currentRoute, setRoute) => ({
  type: BUTTON,
  onClick: () => setRoute(targetRoute),
  active: currentRoute === targetRoute,
  label,
})

export const createDropdown = (label, items) => ({
  type: DROPDOWN,
  items,
  label,
})

export const createDropdownButton = (label, targetRoute, currentRoute, setRoute, keyHint) => ({
  type: DROPDOWN_BUTTON,
  onClick: () => setRoute(targetRoute),
  active: currentRoute === targetRoute,
  label,
  keyHint,
})

export const createDropdownSeparator = () => ({
  type: DROPDOWN_SEPARATOR,
})

export default Header
