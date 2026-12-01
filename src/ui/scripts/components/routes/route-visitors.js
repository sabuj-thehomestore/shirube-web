import PropTypes from 'prop-types'
import { Fragment, createElement as h, useState } from 'react'

import useDomains from '../../api/hooks/domains/use-domains.js'
import useVisitors from '../../api/hooks/visitors/use-visitors.js'
import formatNumber from '../../utils/format-number.js'
import relativeDate from '../../utils/relative-date.js'

import Headline from '../headline.js'
import IconNavigation from '../icons/icon-navigation.js'
import Input from '../input.js'
import Select from '../select.js'
import TextBadge from '../text-badge.js'

const getVisitorPopupCloseCount = (visitor) => {
  const entry = (visitor.eventCounts || []).find((item) => item.name === 'popup_close')
  return entry ? entry.count : 0
}

const exportVisitorsCsv = (visitors) => {
  const headers = [
    'visitor_key',
    'google_client_id_ga',
    'gclid',
    'gbraid',
    'wbraid',
    'custom_google_id',
    'gtm_ids',
    'gtag_ids',
    'ga_session_id',
    'meta_fbp',
    'meta_fbc',
    'meta_fbclid',
    'meta_ad_id',
    'meta_adset_id',
    'shirube_id',
    'domains_visited',
    'popup_close_count',
    'total_views',
    'total_events',
    'event_counts_json',
    'last_url',
    'last_seen',
  ]

  const escapeCsv = (cellValue) => {
    if (cellValue == null) return ''
    const text = String(cellValue)
    if (text.includes(',') || text.includes('"') || text.includes('\n')) {
      return `"${text.replaceAll('"', '""')}"`
    }
    return text
  }

  const rows = visitors.map((visitor) => {
    const countsMap = {}
    const eventCounts = visitor.eventCounts || []
    for (const item of eventCounts) {
      countsMap[item.name] = item.count
    }

    return [
      visitor.visitorKey,
      visitor.googleClientId || '',
      visitor.gclid || '',
      visitor.gbraid || '',
      visitor.wbraid || '',
      visitor.customGoogleId || '',
      (visitor.gtmIds || []).join('|'),
      (visitor.gtagIds || []).join('|'),
      visitor.gaSessionId || '',
      visitor.fbp || '',
      visitor.fbc || '',
      visitor.fbclid || '',
      visitor.adId || '',
      visitor.adsetId || '',
      visitor.shirubeId || '',
      (visitor.domains || []).join('|'),
      getVisitorPopupCloseCount(visitor),
      visitor.totalViews,
      visitor.totalEvents,
      JSON.stringify(countsMap),
      visitor.lastUrl || '',
      visitor.lastSeen || '',
    ]
      .map(escapeCsv)
      .join(',')
  })

  const csvContent = [headers.join(','), ...rows].join('\n')
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `shirube-google-meta-ads-visitors-${new Date().toISOString().slice(0, 10)}.csv`
  link.click()
  URL.revokeObjectURL(url)
}

const SummaryCard = (props) => {
  return h(
    'div',
    { className: 'facts__card' },
    h(
      'div',
      { className: 'facts__header' },
      h(
        'div',
        { className: 'facts__titleWrap' },
        h('span', { className: 'facts__iconWrap' }, h(IconNavigation, { name: props.icon, className: 'facts__icon' })),
        h(
          Headline,
          {
            type: 'h2',
            size: 'small',
            className: 'facts__top',
            spacing: false,
          },
          props.title,
        ),
      ),
      props.badge,
    ),
    h(
      'div',
      { className: 'facts__left' },
      h(
        'div',
        { className: 'valueUnit' },
        h(Headline, { type: 'div', spacing: false }, formatNumber(props.value)),
        h('span', { className: 'color-light' }, props.unit),
      ),
    ),
  )
}

const renderPrimaryIdentity = (visitor) => {
  if (visitor.googleClientId) {
    return h(
      Fragment,
      {},
      h('span', { className: 'visitorCard__idTag visitorCard__idTag--ga' }, 'GA4 _ga'),
      h('code', { className: 'visitorCard__code' }, visitor.googleClientId),
    )
  }

  if (visitor.customGoogleId) {
    return h(
      Fragment,
      {},
      h('span', { className: 'visitorCard__idTag visitorCard__idTag--ga' }, 'Google ID'),
      h('code', { className: 'visitorCard__code' }, visitor.customGoogleId),
    )
  }

  if (visitor.fbp) {
    return h(
      Fragment,
      {},
      h('span', { className: 'visitorCard__idTag visitorCard__idTag--meta' }, 'Meta _fbp'),
      h('code', { className: 'visitorCard__code' }, visitor.fbp),
    )
  }

  return h(
    Fragment,
    {},
    h('span', { className: 'visitorCard__idTag' }, 'First-Party ID'),
    h('code', { className: 'visitorCard__code' }, visitor.shirubeId || visitor.visitorKey),
  )
}

const VisitorRow = (props) => {
  const [expanded, setExpanded] = useState(false)
  const visitor = props.visitor

  const hasAds = Boolean(visitor.gclid || visitor.gbraid || visitor.wbraid)
  const hasGtm = (visitor.gtmIds || []).length > 0
  const hasGtag = (visitor.gtagIds || []).length > 0
  const hasMetaFbp = Boolean(visitor.fbp && (visitor.googleClientId || visitor.customGoogleId))
  const hasMetaClick = Boolean(visitor.fbclid || visitor.fbc)
  const hasMetaAdIds = Boolean(visitor.adId || visitor.adsetId)
  const popupCloses = getVisitorPopupCloseCount(visitor)
  const otherEvents = (visitor.eventCounts || []).filter((item) => item.name !== 'popup_close')

  return h(
    'div',
    { className: `visitorCard ${expanded ? 'visitorCard--expanded' : ''}` },
    h(
      'div',
      {
        className: 'visitorCard__main',
        onClick: () => setExpanded(!expanded),
      },
      h(
        'div',
        { className: 'visitorCard__identities' },
        h('div', { className: 'visitorCard__primaryId' }, renderPrimaryIdentity(visitor)),
        hasAds &&
          h(
            'div',
            { className: 'visitorCard__subId' },
            h('span', { className: 'visitorCard__idTag visitorCard__idTag--ads' }, 'gclid'),
            h('code', { className: 'visitorCard__code' }, visitor.gclid || visitor.gbraid || visitor.wbraid),
          ),
        (hasGtm || hasGtag) &&
          h(
            'div',
            { className: 'visitorCard__subId' },
            hasGtm &&
              h(
                Fragment,
                {},
                h('span', { className: 'visitorCard__idTag visitorCard__idTag--tag' }, 'GTM'),
                h('code', { className: 'visitorCard__code' }, visitor.gtmIds.join(', ')),
              ),
            hasGtag &&
              h(
                Fragment,
                {},
                h('span', { className: 'visitorCard__idTag visitorCard__idTag--tag' }, 'gtag'),
                h('code', { className: 'visitorCard__code' }, visitor.gtagIds.join(', ')),
              ),
          ),
        hasMetaFbp &&
          h(
            'div',
            { className: 'visitorCard__subId' },
            h('span', { className: 'visitorCard__idTag visitorCard__idTag--meta' }, 'Meta _fbp'),
            h('code', { className: 'visitorCard__code' }, visitor.fbp),
          ),
        hasMetaClick &&
          h(
            'div',
            { className: 'visitorCard__subId' },
            h('span', { className: 'visitorCard__idTag visitorCard__idTag--meta' }, 'fbclid'),
            h('code', { className: 'visitorCard__code' }, visitor.fbclid || visitor.fbc),
          ),
        hasMetaAdIds &&
          h(
            'div',
            { className: 'visitorCard__subId' },
            h('span', { className: 'visitorCard__idTag visitorCard__idTag--meta' }, 'Meta Ad'),
            h(
              'code',
              { className: 'visitorCard__code' },
              [visitor.adId && `ad:${visitor.adId}`, visitor.adsetId && `adset:${visitor.adsetId}`]
                .filter(Boolean)
                .join(' · '),
            ),
          ),
        h(
          'div',
          { className: 'visitorCard__meta' },
          (visitor.domains || []).map((domain) =>
            h('span', { key: domain, className: 'visitorCard__domainPill' }, domain),
          ),
          visitor.browserName &&
            h(
              'span',
              { className: 'visitorCard__deviceMeta' },
              `${visitor.browserName}${visitor.osName ? ` · ${visitor.osName}` : ''}`,
            ),
          visitor.lastSeen &&
            h('span', { className: 'visitorCard__timeMeta' }, relativeDate(new Date(visitor.lastSeen))),
        ),
      ),
      h(
        'div',
        { className: 'visitorCard__counters' },
        h(
          'div',
          {
            className: `visitorCard__eventChip ${popupCloses > 0 ? 'visitorCard__eventChip--popup' : 'visitorCard__eventChip--muted'}`,
            title: `This user closed the popup ${popupCloses} time${popupCloses === 1 ? '' : 's'}`,
          },
          h('span', { className: 'visitorCard__eventName' }, 'Popup Closed'),
          h('span', { className: 'visitorCard__eventCount' }, `×${popupCloses}`),
        ),
        otherEvents.map((eventItem) =>
          h(
            'div',
            {
              key: eventItem.name,
              className: 'visitorCard__eventChip',
              title: `Triggered ${eventItem.count} times`,
            },
            h('span', { className: 'visitorCard__eventName' }, eventItem.name),
            h('span', { className: 'visitorCard__eventCount' }, `×${eventItem.count}`),
          ),
        ),
        h(
          'span',
          { className: 'visitorCard__noEvents' },
          `${visitor.totalViews} view${visitor.totalViews === 1 ? '' : 's'}`,
        ),
      ),
    ),
    expanded &&
      h(
        'div',
        { className: 'visitorCard__details' },
        h(
          'div',
          { className: 'visitorCard__detailsGrid' },
          h(
            'div',
            {},
            h('div', { className: 'visitorCard__detailLabel' }, 'GA4 Client ID (_ga)'),
            h('code', { className: 'visitorCard__detailValue' }, visitor.googleClientId || 'Not detected yet'),
          ),
          h(
            'div',
            {},
            h('div', { className: 'visitorCard__detailLabel' }, 'GTM Container ID(s)'),
            h(
              'code',
              { className: 'visitorCard__detailValue' },
              (visitor.gtmIds || []).length > 0 ? visitor.gtmIds.join(', ') : 'None',
            ),
          ),
          h(
            'div',
            {},
            h('div', { className: 'visitorCard__detailLabel' }, 'gtag / GA4 / Ads Tag ID(s)'),
            h(
              'code',
              { className: 'visitorCard__detailValue' },
              (visitor.gtagIds || []).length > 0 ? visitor.gtagIds.join(', ') : 'None',
            ),
          ),
          h(
            'div',
            {},
            h('div', { className: 'visitorCard__detailLabel' }, 'GA4 Session ID'),
            h('code', { className: 'visitorCard__detailValue' }, visitor.gaSessionId || 'None'),
          ),
          h(
            'div',
            {},
            h('div', { className: 'visitorCard__detailLabel' }, 'Google Ads Click ID (gclid)'),
            h(
              'code',
              { className: 'visitorCard__detailValue' },
              visitor.gclid || visitor.gbraid || visitor.wbraid || 'None',
            ),
          ),
          h(
            'div',
            {},
            h('div', { className: 'visitorCard__detailLabel' }, 'Meta Browser ID (_fbp)'),
            h('code', { className: 'visitorCard__detailValue' }, visitor.fbp || 'Not detected yet'),
          ),
          h(
            'div',
            {},
            h('div', { className: 'visitorCard__detailLabel' }, 'Meta Click ID (_fbc / fbclid)'),
            h('code', { className: 'visitorCard__detailValue' }, visitor.fbc || visitor.fbclid || 'None'),
          ),
          h(
            'div',
            {},
            h('div', { className: 'visitorCard__detailLabel' }, 'Meta Ad / AdSet ID'),
            h(
              'code',
              { className: 'visitorCard__detailValue' },
              visitor.adId || visitor.adsetId
                ? `ad_id: ${visitor.adId || '—'} · adset_id: ${visitor.adsetId || '—'}`
                : 'None',
            ),
          ),
          h(
            'div',
            {},
            h('div', { className: 'visitorCard__detailLabel' }, 'First-Party Shirube UID'),
            h('code', { className: 'visitorCard__detailValue' }, visitor.shirubeId || visitor.visitorKey),
          ),
          h(
            'div',
            {},
            h('div', { className: 'visitorCard__detailLabel' }, 'Last Page Visited'),
            h('code', { className: 'visitorCard__detailValue' }, visitor.lastUrl || '—'),
          ),
        ),
        (visitor.recentEvents || []).length > 0 &&
          h(
            'div',
            { className: 'visitorCard__timeline' },
            h('div', { className: 'visitorCard__detailLabel' }, 'Recent Behavioral Event Stream'),
            visitor.recentEvents
              .slice(0, 12)
              .map((eventItem, index) =>
                h(
                  'div',
                  { key: `${eventItem.name}-${index}`, className: 'visitorCard__timelineRow' },
                  h('span', { className: 'visitorCard__timelineEvent' }, eventItem.name),
                  eventItem.label && h('span', { className: 'visitorCard__timelineLabel' }, eventItem.label),
                  eventItem.domain && h('span', { className: 'visitorCard__domainPill' }, eventItem.domain),
                  eventItem.created &&
                    h('span', { className: 'visitorCard__timeMeta' }, relativeDate(new Date(eventItem.created))),
                ),
              ),
          ),
      ),
  )
}

const RouteVisitors = () => {
  const [domainFilter, setDomainFilter] = useState('')
  const [search, setSearch] = useState('')
  const [showIntegration, setShowIntegration] = useState(false)

  const domains = useDomains()
  const { summary, visitors } = useVisitors({
    domain: domainFilter,
    search,
    limit: 100,
  })

  const trackerUrl = globalThis.env?.customTracker?.url || '/tracker.js'
  const srcUrl = new URL(trackerUrl, globalThis.location.href).href
  const serverUrl = globalThis.location.origin

  const universalScriptTag = `<script async src="${srcUrl}" data-shirube-server="${serverUrl}"></script>`

  return h(
    Fragment,
    {},
    h(
      'div',
      { className: 'facts' },
      h(SummaryCard, {
        icon: 'visitors',
        title: 'Tracked user profiles',
        value: summary.totalVisitors,
        unit: 'users',
        badge: h(TextBadge, { type: 'positive', value: 'Multi-Domain', isLive: true }),
      }),
      h(SummaryCard, {
        icon: 'domain',
        title: 'Matched GA4 Client IDs',
        value: summary.withGoogleClientId,
        unit: '_ga IDs',
      }),
      h(SummaryCard, {
        icon: 'events',
        title: 'Google Ads Click IDs',
        value: summary.withGclid,
        unit: 'gclid users',
      }),
      h(SummaryCard, {
        icon: 'referrers',
        title: 'Meta Ads & Pixel IDs',
        value: summary.withMetaId || 0,
        unit: '_fbp / fbclid',
      }),
    ),
    h(
      'div',
      { className: 'card card--wide' },
      h(
        'div',
        { className: 'card__inner' },
        h(
          'div',
          { className: 'card__header' },
          h(
            'div',
            { className: 'card__titleBlock' },
            h(Headline, { type: 'h2', size: 'medium' }, 'Universal Multi-Domain, Google & Meta ID Setup'),
            h(
              'p',
              { className: 'visitors__subtitle' },
              'Paste one single script tag across all your domains. It automatically detects each domain by hostname, captures Google (_ga, gclid) & Meta (_fbp, _fbc, fbclid, ad_id) identifiers, and tracks popup closes & button clicks per user.',
            ),
          ),
          h(
            'button',
            {
              type: 'button',
              className: 'card__moreBtn link',
              onClick: () => setShowIntegration(!showIntegration),
            },
            showIntegration ? 'Hide Code ↑' : 'Show Tracking Snippet ↓',
          ),
        ),
        showIntegration &&
          h(
            'div',
            { className: 'visitors__integrationBox' },
            h(
              'div',
              { className: 'visitors__snippetBlock' },
              h(
                'div',
                { className: 'visitors__snippetTitle' },
                '1. Single Universal Script (Paste on all domains — no domain ID needed)',
              ),
              h('input', {
                type: 'text',
                readOnly: true,
                className: 'input visitors__codeInput',
                value: universalScriptTag,
                onFocus: (focusEvent) => focusEvent.target.select(),
              }),
            ),
            h(
              'div',
              { className: 'visitors__snippetGrid' },
              h(
                'div',
                { className: 'visitors__snippetBlock' },
                h(
                  'div',
                  { className: 'visitors__snippetTitle' },
                  '2A. Track Popup Close / Button Click via HTML Attribute',
                ),
                h('input', {
                  type: 'text',
                  readOnly: true,
                  className: 'input visitors__codeInput',
                  value: '<button data-shirube-event="popup_close" data-shirube-label="offer_popup">Close</button>',
                  onFocus: (focusEvent) => focusEvent.target.select(),
                }),
              ),
              h(
                'div',
                { className: 'visitors__snippetBlock' },
                h(
                  'div',
                  { className: 'visitors__snippetTitle' },
                  '2B. Or Trigger via JavaScript / CSS Selector Anywhere',
                ),
                h('input', {
                  type: 'text',
                  readOnly: true,
                  className: 'input visitors__codeInput',
                  value: "window.shirube.track('button_click', { label: 'buy_cta' })",
                  onFocus: (focusEvent) => focusEvent.target.select(),
                }),
              ),
            ),
          ),
      ),
    ),
    (summary.topEvents || []).length > 0 &&
      h(
        'div',
        { className: 'card card--wide' },
        h(
          'div',
          { className: 'card__inner' },
          h(Headline, { type: 'h2', size: 'medium' }, 'Top Tracked User Events Across Domains'),
          h(
            'div',
            { className: 'visitors__topEventsGrid' },
            summary.topEvents.map((eventItem) =>
              h(
                'button',
                {
                  key: eventItem.name,
                  type: 'button',
                  className: `visitors__topEventCard link ${search === eventItem.name ? 'visitors__topEventCard--active' : ''}`,
                  onClick: () => setSearch(search === eventItem.name ? '' : eventItem.name),
                },
                h('div', { className: 'visitors__topEventName' }, eventItem.name),
                h(
                  'div',
                  { className: 'visitors__topEventMetrics' },
                  h('span', { className: 'color-primary' }, `${formatNumber(eventItem.totalCount)} triggers`),
                  h('span', { className: 'color-light' }, `${formatNumber(eventItem.uniqueVisitors)} users`),
                ),
              ),
            ),
          ),
        ),
      ),
    h(
      'div',
      { className: 'card card--wide' },
      h(
        'div',
        { className: 'card__inner' },
        h(
          'div',
          { className: 'visitors__toolbar' },
          h(
            'div',
            { className: 'visitors__toolbarTitle' },
            h(Headline, { type: 'h2', size: 'medium', spacing: false }, 'User Profiles, Google & Meta ID Event Counts'),
          ),
          h(
            'div',
            { className: 'visitors__toolbarControls' },
            h(
              'div',
              { className: 'visitors__searchWrap' },
              h(Input, {
                type: 'text',
                placeholder: 'Search Google (_ga, gclid, GTM-, G-), Meta (_fbp, fbclid), event, or domain…',
                value: search,
                onChange: (changeEvent) => setSearch(changeEvent.target.value),
              }),
            ),
            h(
              'div',
              { className: 'visitors__selectWrap' },
              h(Select, {
                value: domainFilter,
                onChange: (changeEvent) => setDomainFilter(changeEvent.target.value),
                items: [
                  { value: '', label: 'All Domains' },
                  ...domains.value.map((d) => ({ value: d.title, label: d.title })),
                ],
              }),
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'visitors__exportBtn link',
                onClick: () => exportVisitorsCsv(visitors),
                disabled: visitors.length === 0,
              },
              'Export Google & Meta CSV ↓',
            ),
          ),
        ),
        visitors.length === 0
          ? h(
              'div',
              { className: 'visitors__empty' },
              'No user profiles recorded yet. Add the universal script above to any domain or click Show Tracking Snippet to test events.',
            )
          : h(
              'div',
              { className: 'visitors__list' },
              visitors.map((visitor) =>
                h(VisitorRow, {
                  key: visitor.id,
                  visitor,
                }),
              ),
            ),
      ),
    ),
  )
}

RouteVisitors.propTypes = {
  filters: PropTypes.object,
}

export default RouteVisitors
