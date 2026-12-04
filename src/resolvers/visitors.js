import * as actions from '../database/actions.js'
import * as domains from '../database/domains.js'
import * as events from '../database/events.js'
import * as records from '../database/records.js'
import * as visitors from '../database/visitors.js'
import requireAuth from '../middlewares/require-auth.js'
import identifier from '../utils/identifier.js'
import normalizeUrl from '../utils/normalize-url.js'
import pipe from '../utils/pipe.js'

const safeHostname = (rawUrl) => {
  try {
    return new URL(rawUrl).hostname || 'unknown'
  } catch {
    try {
      return new URL(normalizeUrl(String(rawUrl))).hostname || 'unknown'
    } catch {
      return 'unknown'
    }
  }
}

const safeNormalize = (rawUrl) => {
  if (!rawUrl) return
  try {
    return normalizeUrl(String(rawUrl))
  } catch {
    // Ignore invalid URL
  }
}

export default {
  Query: {
    visitors: pipe(requireAuth, (parent, { domain, search, limit }) => {
      return visitors.all({ domain, search, limit })
    }),
    visitorByShirubeId: pipe(requireAuth, (parent, { shirubeId }) => {
      return visitors.findByShirubeId(shirubeId)
    }),
    visitorSummary: pipe(requireAuth, (parent, { domain }) => {
      return visitors.summary({ domain })
    }),
  },
  Mutation: {
    trackVisitor: async (parent, { input }, { ip, userAgent, isIgnored }) => {
      const normalizedUrl = safeNormalize(input.siteLocation) || input.siteLocation
      const hostname = safeHostname(normalizedUrl)
      const domain = await domains.findOrCreateByTitle(hostname)
      const domainId = domain == null ? 'universal' : domain.id
      const fallbackClientId = identifier(ip, userAgent, domainId)

      let recordId

      if (domain != null && normalizedUrl != null && isIgnored !== true && input.isPageview === true) {
        try {
          const entry = await records.add({
            clientId: fallbackClientId,
            domainId: domain.id,
            siteLocation: normalizedUrl,
            siteReferrer: safeNormalize(input.siteReferrer),
            siteLanguage:
              typeof input.siteLanguage === 'string' && input.siteLanguage.length >= 2
                ? input.siteLanguage.slice(0, 2)
                : undefined,
            source: input.source || undefined,
            screenWidth: input.screenWidth,
            screenHeight: input.screenHeight,
            screenColorDepth: input.screenColorDepth,
            deviceName: input.deviceName || undefined,
            deviceManufacturer: input.deviceManufacturer || undefined,
            osName: input.osName || undefined,
            osVersion: input.osVersion || undefined,
            browserName: input.browserName || undefined,
            browserVersion: input.browserVersion || undefined,
            browserWidth: input.browserWidth,
            browserHeight: input.browserHeight,
          })
          recordId = entry?.id
        } catch {
          // Ignore validation failure on auxiliary record creation so visitor profile tracking always succeeds
        }
      }

      if (isIgnored !== true && input.eventName) {
        try {
          const event = await events.findOrCreateByTitle(input.eventName)
          if (event != null) {
            const actionKey = input.eventLabel ? `${hostname} · ${input.eventLabel}` : hostname
            await actions.add({
              eventId: event.id,
              key: actionKey,
              value: typeof input.eventValue === 'number' && input.eventValue > 0 ? input.eventValue : 1,
              details: JSON.stringify({
                googleClientId: input.googleClientId || null,
                gclid: input.gclid || null,
                domain: hostname,
                url: normalizedUrl,
              }),
            })
          }
        } catch {
          // Ignore auxiliary event chart error
        }
      }

      const visitor = await visitors.upsertTrack({
        googleClientId: input.googleClientId?.trim() || undefined,
        gclid: input.gclid?.trim() || undefined,
        gbraid: input.gbraid?.trim() || undefined,
        wbraid: input.wbraid?.trim() || undefined,
        customGoogleId: input.customGoogleId?.trim() || undefined,
        gtmIds: Array.isArray(input.gtmIds) ? input.gtmIds : undefined,
        gtagIds: Array.isArray(input.gtagIds) ? input.gtagIds : undefined,
        gaSessionId: input.gaSessionId?.trim() || undefined,
        fbp: input.fbp?.trim() || undefined,
        fbc: input.fbc?.trim() || undefined,
        fbclid: input.fbclid?.trim() || undefined,
        adId: input.adId?.trim() || undefined,
        adsetId: input.adsetId?.trim() || undefined,
        shirubeId: input.shirubeId?.trim() || undefined,
        fallbackClientId,
        domain: hostname,
        url: normalizedUrl,
        isPageview: input.isPageview === true,
        eventName: input.eventName?.trim() || undefined,
        eventLabel: input.eventLabel?.trim() || undefined,
        eventValue: input.eventValue,
        browserName: input.browserName?.trim() || undefined,
        osName: input.osName?.trim() || undefined,
        deviceName: input.deviceName?.trim() || undefined,
      })

      return {
        success: true,
        recordId,
        domainId: domain?.id,
        visitor,
      }
    },
  },
}
