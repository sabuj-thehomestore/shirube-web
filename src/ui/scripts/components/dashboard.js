import { createElement as h, useState } from 'react'

import useDomains from '../api/hooks/domains/use-domains.js'
import { MODALS_DOMAIN_ADD } from '../constants/modals.js'
import * as routes from '../constants/routes.js'
import useHotkey from '../hooks/use-hotkey.js'
import useRoute from '../hooks/use-route.js'

import Filter from './filter.js'
import Header, { Topbar } from './header.js'
import Modals from './modals/modals.js'

import RouteBrowsers from './routes/route-browsers.js'
import RouteDevices from './routes/route-devices.js'
import RouteDomain from './routes/route-domain.js'
import RouteDurations from './routes/route-durations.js'
import RouteEvents from './routes/route-events.js'
import RouteLanguages from './routes/route-languages.js'
import RouteOverview from './routes/route-overview.js'
import RoutePages from './routes/route-pages.js'
import RouteReferrers from './routes/route-referrers.js'
import RouteSettings from './routes/route-settings.js'
import RouteSizes from './routes/route-sizes.js'
import RouteSystems from './routes/route-systems.js'
import RouteViews from './routes/route-views.js'
import RouteVisitors from './routes/route-visitors.js'

const routeComponents = {
  [routes.OVERVIEW]: RouteOverview,
  [routes.DOMAIN]: RouteDomain,
  [routes.VIEWS]: RouteViews,
  [routes.PAGES]: RoutePages,
  [routes.REFERRERS]: RouteReferrers,
  [routes.DURATIONS]: RouteDurations,
  [routes.EVENTS]: RouteEvents,
  [routes.VISITORS]: RouteVisitors,
  [routes.SYSTEMS]: RouteSystems,
  [routes.DEVICES]: RouteDevices,
  [routes.BROWSERS]: RouteBrowsers,
  [routes.SIZES]: RouteSizes,
  [routes.LANGUAGES]: RouteLanguages,
  [routes.SETTINGS]: RouteSettings,
}

const routeMetadata = {
  [routes.OVERVIEW]: { category: 'Workspace', title: 'Overview' },
  [routes.VIEWS]: { category: 'Insights', title: 'Views' },
  [routes.PAGES]: { category: 'Insights', title: 'Pages' },
  [routes.REFERRERS]: { category: 'Insights', title: 'Referrers' },
  [routes.DURATIONS]: { category: 'Insights', title: 'Durations' },
  [routes.EVENTS]: { category: 'Insights', title: 'Events' },
  [routes.VISITORS]: { category: 'Google Ads & Users', title: 'Google IDs & Event Profiles' },
  [routes.SYSTEMS]: { category: 'Insights', title: 'Systems' },
  [routes.DEVICES]: { category: 'Insights', title: 'Devices' },
  [routes.BROWSERS]: { category: 'Insights', title: 'Browsers' },
  [routes.SIZES]: { category: 'Insights', title: 'Sizes' },
  [routes.LANGUAGES]: { category: 'Insights', title: 'Languages' },
  [routes.SETTINGS]: { category: 'Workspace', title: 'Settings' },
}

const gotoDomainWhenDefined = (domains, setRoute, index) => {
  const domain = domains[index]
  if (domain != null) setRoute(`/domains/${domain.id}`)
}

const Dashboard = (props) => {
  const currentRoute = useRoute(props.route)
  const domains = useDomains()

  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  useHotkey('o', () => props.setRoute('/'))
  useHotkey('v', () => props.setRoute('/insights/views'))
  useHotkey('p', () => props.setRoute('/insights/pages'))
  useHotkey('r', () => props.setRoute('/insights/referrers'))
  useHotkey('d', () => props.setRoute('/insights/durations'))
  useHotkey('e', () => props.setRoute('/insights/events'))
  useHotkey('g', () => props.setRoute('/insights/visitors'))
  useHotkey('s', () => props.setRoute('/settings'))
  useHotkey('t', () => {
    if (props.toggleTheme != null) props.toggleTheme()
  })
  useHotkey('0,1,2,3,4,5,6,7,8,9', (event, { key }) => gotoDomainWhenDefined(domains.value, props.setRoute, key), {}, [
    domains.value,
  ])

  const activeDomain =
    currentRoute.key === routes.DOMAIN
      ? domains.value.find((domain) => domain.id === currentRoute.params.domainId)
      : undefined

  const meta =
    currentRoute.key === routes.DOMAIN
      ? {
          category: 'Domains',
          title: activeDomain == null ? 'Domain Overview' : activeDomain.title,
        }
      : routeMetadata[currentRoute.key] || { category: 'Workspace', title: 'Overview' }

  const onAddDomain = () => props.addModal(MODALS_DOMAIN_ADD)

  const filterNode = h(Filter, {
    filters: props.filters,
    setSortingFilter: props.setSortingFilter,
    setRangeFilter: props.setRangeFilter,
    setIntervalFilter: props.setIntervalFilter,
    setViewsTypeFilter: props.setViewsTypeFilter,
    setReferrersTypeFilter: props.setReferrersTypeFilter,
    setDevicesTypeFilter: props.setDevicesTypeFilter,
    setBrowsersTypeFilter: props.setBrowsersTypeFilter,
    setSizesTypeFilter: props.setSizesTypeFilter,
    setSystemsTypeFilter: props.setSystemsTypeFilter,
    route: props.route,
  })

  return h(
    'div',
    { className: 'appShell' },
    h(Modals, {
      modals: props.modals,
      removeModal: props.removeModal,
    }),
    h(Header, {
      loading: props.loading,
      domains: domains.value,
      route: props.route,
      setRoute: props.setRoute,
      onAddDomain,
      collapsed,
      onToggleCollapse: () => setCollapsed(!collapsed),
      mobileOpen,
      onCloseMobile: () => setMobileOpen(false),
    }),
    h(
      'div',
      { className: 'workspace' },
      h(Topbar, {
        category: meta.category,
        title: meta.title,
        domains: domains.value,
        route: props.route,
        setRoute: props.setRoute,
        onAddDomain,
        loading: props.loading,
        theme: props.theme,
        onToggleTheme: props.toggleTheme,
        onToggleMobile: () => setMobileOpen(!mobileOpen),
        filter: filterNode,
      }),
      h(
        'main',
        { className: 'content' },
        h(routeComponents[currentRoute.key], {
          reset: props.reset,
          route: props.route,
          setRoute: props.setRoute,
          token: props.token,
          addModal: props.addModal,
          filters: props.filters,
        }),
      ),
    ),
  )
}

export default Dashboard
