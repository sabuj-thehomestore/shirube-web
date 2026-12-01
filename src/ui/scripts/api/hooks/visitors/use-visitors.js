import { gql } from '@apollo/client/core'

import useQuery from '../../utils/use-query.js'

const QUERY = gql`
  query fetchVisitors($domain: String, $search: String, $limit: Int) {
    visitorSummary(domain: $domain) {
      totalVisitors
      withGoogleClientId
      withGclid
      withMetaId
      totalEvents
      topEvents {
        name
        totalCount
        uniqueVisitors
      }
    }
    visitors(domain: $domain, search: $search, limit: $limit) {
      id
      visitorKey
      googleClientId
      gclid
      gbraid
      wbraid
      customGoogleId
      gtmIds
      gtagIds
      gaSessionId
      fbp
      fbc
      fbclid
      adId
      adsetId
      shirubeId
      domains
      totalViews
      totalEvents
      eventCounts {
        name
        count
        lastTriggered
      }
      recentEvents {
        name
        domain
        url
        label
        value
        created
      }
      browserName
      osName
      deviceName
      lastUrl
      firstSeen
      lastSeen
    }
  }
`

export default ({ domain, search, limit = 100 } = {}) => {
  const { status, value } = useQuery(
    QUERY,
    (data) => data,
    (data) => data,
    {
      variables: {
        domain: domain || undefined,
        search: search || undefined,
        limit,
      },
    },
  )

  return {
    status,
    summary: value?.visitorSummary || {
      totalVisitors: 0,
      withGoogleClientId: 0,
      withGclid: 0,
      withMetaId: 0,
      totalEvents: 0,
      topEvents: [],
    },
    visitors: value?.visitors || [],
  }
}
