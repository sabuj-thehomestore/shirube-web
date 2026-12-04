import Visitor from '../models/visitor.js'

const response = (entry) => ({
  id: entry.id,
  visitorKey: entry.visitorKey,
  googleClientId: entry.googleClientId,
  gclid: entry.gclid,
  gbraid: entry.gbraid,
  wbraid: entry.wbraid,
  customGoogleId: entry.customGoogleId,
  gtmIds: entry.gtmIds || [],
  gtagIds: entry.gtagIds || [],
  gaSessionId: entry.gaSessionId,
  fbp: entry.fbp,
  fbc: entry.fbc,
  fbclid: entry.fbclid,
  adId: entry.adId,
  adsetId: entry.adsetId,
  shirubeId: entry.shirubeId,
  domains: entry.domains || [],
  totalViews: entry.totalViews || 0,
  totalEvents: entry.totalEvents || 0,
  eventCounts: (entry.eventCounts || []).map((item) => ({
    name: item.name,
    count: item.count,
    lastTriggered: item.lastTriggered,
  })),
  recentEvents: (entry.recentEvents || []).map((item) => ({
    name: item.name,
    domain: item.domain,
    url: item.url,
    label: item.label,
    value: item.value,
    created: item.created,
  })),
  browserName: entry.browserName,
  osName: entry.osName,
  deviceName: entry.deviceName,
  lastUrl: entry.lastUrl,
  firstSeen: entry.firstSeen,
  lastSeen: entry.lastSeen,
})

const findExistingVisitor = ({ googleClientId, gclid, customGoogleId, fbp, fbc, fbclid, shirubeId, visitorKey }) => {
  const conditions = []

  if (googleClientId) conditions.push({ googleClientId })
  if (customGoogleId) conditions.push({ customGoogleId })
  if (gclid) conditions.push({ gclid })
  if (fbclid) conditions.push({ fbclid })
  if (fbc) conditions.push({ fbc })
  if (fbp) conditions.push({ fbp })
  if (shirubeId) conditions.push({ shirubeId })
  if (visitorKey) conditions.push({ visitorKey })

  if (conditions.length === 0) return null

  return Visitor.findOne({
    $or: conditions,
  })
}

export const findByShirubeId = async (shirubeId) => {
  const cleaned = typeof shirubeId === 'string' ? shirubeId.trim() : ''
  if (!cleaned) return null

  const candidates = await Visitor.find({
    $or: [{ shirubeId: cleaned }, { visitorKey: cleaned }],
  })
    .sort({ lastSeen: -1 })
    .limit(5)

  if (candidates.length === 0) return null

  const best = candidates.find((entry) => entry.fbc || entry.fbclid || entry.fbp) || candidates[0]
  return response(best)
}

export const upsertTrack = async (data) => {
  const now = new Date()
  const primaryKey =
    data.googleClientId ||
    data.customGoogleId ||
    data.gclid ||
    data.fbclid ||
    data.fbc ||
    data.fbp ||
    data.shirubeId ||
    data.fallbackClientId ||
    'anonymous'

  let visitor = await findExistingVisitor({
    googleClientId: data.googleClientId,
    gclid: data.gclid,
    customGoogleId: data.customGoogleId,
    fbp: data.fbp,
    fbc: data.fbc,
    fbclid: data.fbclid,
    shirubeId: data.shirubeId,
    visitorKey: primaryKey,
  })

  if (visitor == null) {
    visitor = new Visitor({
      visitorKey: primaryKey,
      firstSeen: now,
      lastSeen: now,
      domains: [],
      gtmIds: [],
      gtagIds: [],
      totalViews: 0,
      totalEvents: 0,
      eventCounts: [],
      recentEvents: [],
    })
  }

  if (data.googleClientId) visitor.googleClientId = data.googleClientId
  if (data.gclid) visitor.gclid = data.gclid
  if (data.gbraid) visitor.gbraid = data.gbraid
  if (data.wbraid) visitor.wbraid = data.wbraid
  if (data.customGoogleId) visitor.customGoogleId = data.customGoogleId
  if (data.gaSessionId) visitor.gaSessionId = data.gaSessionId
  if (data.fbp) visitor.fbp = data.fbp
  if (data.fbc) visitor.fbc = data.fbc
  if (data.fbclid) visitor.fbclid = data.fbclid
  if (data.adId) visitor.adId = data.adId
  if (data.adsetId) visitor.adsetId = data.adsetId
  if (data.shirubeId) visitor.shirubeId = data.shirubeId

  if (Array.isArray(data.gtmIds)) {
    for (const id of data.gtmIds) {
      const cleaned = String(id || '')
        .trim()
        .toUpperCase()
      if (cleaned && !visitor.gtmIds.includes(cleaned)) {
        visitor.gtmIds.push(cleaned)
      }
    }
  }

  if (Array.isArray(data.gtagIds)) {
    for (const id of data.gtagIds) {
      const cleaned = String(id || '')
        .trim()
        .toUpperCase()
      if (cleaned && !visitor.gtagIds.includes(cleaned)) {
        visitor.gtagIds.push(cleaned)
      }
    }
  }

  if (data.browserName) visitor.browserName = data.browserName
  if (data.osName) visitor.osName = data.osName
  if (data.deviceName) visitor.deviceName = data.deviceName
  if (data.url) visitor.lastUrl = data.url

  if (data.domain && !visitor.domains.includes(data.domain)) {
    visitor.domains.push(data.domain)
  }

  if (data.isPageview === true) {
    visitor.totalViews = (visitor.totalViews || 0) + 1
  }

  if (data.eventName) {
    const increment = typeof data.eventValue === 'number' && data.eventValue > 0 ? data.eventValue : 1
    visitor.totalEvents = (visitor.totalEvents || 0) + 1

    const existingIndex = visitor.eventCounts.findIndex((item) => item.name === data.eventName)
    if (existingIndex === -1) {
      visitor.eventCounts.push({
        name: data.eventName,
        count: increment,
        lastTriggered: now,
      })
    } else {
      visitor.eventCounts[existingIndex].count += increment
      visitor.eventCounts[existingIndex].lastTriggered = now
    }

    visitor.recentEvents.unshift({
      name: data.eventName,
      domain: data.domain,
      url: data.url,
      label: data.eventLabel,
      value: increment,
      created: now,
    })

    if (visitor.recentEvents.length > 50) {
      visitor.recentEvents = visitor.recentEvents.slice(0, 50)
    }
  }

  visitor.lastSeen = now
  await visitor.save()

  return response(visitor)
}

export const all = async ({ domain, search, limit = 100 } = {}) => {
  const query = {}

  if (domain) {
    query.domains = domain
  }

  if (search) {
    const regex = new RegExp(search.replaceAll(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`), 'i')
    query.$or = [
      { googleClientId: regex },
      { gclid: regex },
      { customGoogleId: regex },
      { gtmIds: regex },
      { gtagIds: regex },
      { gaSessionId: regex },
      { fbp: regex },
      { fbc: regex },
      { fbclid: regex },
      { adId: regex },
      { adsetId: regex },
      { shirubeId: regex },
      { visitorKey: regex },
      { domains: regex },
      { 'eventCounts.name': regex },
    ]
  }

  const entries = await Visitor.find(query).sort({ lastSeen: -1 }).limit(limit)
  return entries.map(response)
}

export const summary = async ({ domain } = {}) => {
  const matchStage = domain ? { $match: { domains: domain } } : { $match: {} }

  const [totals, topEvents] = await Promise.all([
    Visitor.aggregate([
      matchStage,
      {
        $group: {
          _id: null,
          totalVisitors: { $sum: 1 },
          withGoogleClientId: {
            $sum: {
              $cond: [{ $ne: [{ $ifNull: ['$googleClientId', ''] }, ''] }, 1, 0],
            },
          },
          withGclid: {
            $sum: {
              $cond: [
                {
                  $or: [
                    { $ne: [{ $ifNull: ['$gclid', ''] }, ''] },
                    { $ne: [{ $ifNull: ['$gbraid', ''] }, ''] },
                    { $ne: [{ $ifNull: ['$wbraid', ''] }, ''] },
                  ],
                },
                1,
                0,
              ],
            },
          },
          withMetaId: {
            $sum: {
              $cond: [
                {
                  $or: [
                    { $ne: [{ $ifNull: ['$fbp', ''] }, ''] },
                    { $ne: [{ $ifNull: ['$fbc', ''] }, ''] },
                    { $ne: [{ $ifNull: ['$fbclid', ''] }, ''] },
                  ],
                },
                1,
                0,
              ],
            },
          },
          totalEvents: { $sum: '$totalEvents' },
        },
      },
    ]),
    Visitor.aggregate([
      matchStage,
      { $unwind: '$eventCounts' },
      {
        $group: {
          _id: '$eventCounts.name',
          totalCount: { $sum: '$eventCounts.count' },
          uniqueVisitors: { $sum: 1 },
        },
      },
      { $sort: { totalCount: -1 } },
      { $limit: 25 },
    ]),
  ])

  const stats = totals[0] || {
    totalVisitors: 0,
    withGoogleClientId: 0,
    withGclid: 0,
    withMetaId: 0,
    totalEvents: 0,
  }

  return {
    totalVisitors: stats.totalVisitors,
    withGoogleClientId: stats.withGoogleClientId,
    withGclid: stats.withGclid,
    withMetaId: stats.withMetaId,
    totalEvents: stats.totalEvents,
    topEvents: topEvents.map((item) => ({
      name: item._id,
      totalCount: item.totalCount,
      uniqueVisitors: item.uniqueVisitors,
    })),
  }
}
