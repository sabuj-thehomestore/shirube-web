export const universalTrackerCode = String.raw`
;(function () {
  if (typeof window === 'undefined' || typeof document === 'undefined') return
  if (window.__SHIRUBE_UNIVERSAL_LOADED__ === true) return
  window.__SHIRUBE_UNIVERSAL_LOADED__ = true

  var STORAGE_KEYS = {
    uid: 'shirube_uid',
    ga: 'shirube_ga_cid',
    gclid: 'shirube_gclid',
    gbraid: 'shirube_gbraid',
    wbraid: 'shirube_wbraid',
    customGoogleId: 'shirube_custom_gid',
    fbp: 'shirube_fbp',
    fbc: 'shirube_fbc',
    fbclid: 'shirube_fbclid',
    adId: 'shirube_ad_id',
    adsetId: 'shirube_adset_id'
  }

  function safeGetStorage(key) {
    try {
      return window.localStorage.getItem(key) || undefined
    } catch (e) {
      return undefined
    }
  }

  function safeSetStorage(key, value) {
    if (!value) return
    try {
      window.localStorage.setItem(key, value)
    } catch (e) {}
  }

  function getCookie(name) {
    try {
      var match = document.cookie.match(new RegExp('(?:^|;\\s*)' + name + '=([^;]*)'))
      return match ? decodeURIComponent(match[1]) : undefined
    } catch (e) {
      return undefined
    }
  }

  function generateUid() {
    var existing = safeGetStorage(STORAGE_KEYS.uid)
    if (existing) return existing
    var uid = 'shr_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 10)
    safeSetStorage(STORAGE_KEYS.uid, uid)
    return uid
  }

  function extractTagIds(extraText) {
    var gtmSet = {}
    var gtagSet = {}
    var gaSessionId = undefined

    function addGtm(id) {
      if (!id) return
      var cleaned = String(id).trim().toUpperCase()
      if (/^GTM-[A-Z0-9]{4,}$/.test(cleaned)) gtmSet[cleaned] = true
    }

    function addGtag(id) {
      if (!id) return
      var cleaned = String(id).trim().toUpperCase()
      if (/^(?:G|AW|GT|DC)-[A-Z0-9]{4,}$/.test(cleaned) || /^UA-\d{4,}-\d+$/.test(cleaned)) {
        gtagSet[cleaned] = true
      }
    }

    function scanText(text) {
      if (!text || typeof text !== 'string') return
      var gtmMatches = text.match(/\bGTM-[A-Z0-9]{4,}\b/gi) || []
      for (var i = 0; i < gtmMatches.length; i++) addGtm(gtmMatches[i])
      var gtagMatches = text.match(/\b(?:G|AW|GT|DC)-[A-Z0-9]{4,}\b|\bUA-\d{4,}-\d+\b/gi) || []
      for (var j = 0; j < gtagMatches.length; j++) addGtag(gtagMatches[j])
    }

    try {
      if (extraText) scanText(extraText)

      if (window.google_tag_manager && typeof window.google_tag_manager === 'object') {
        var gtmKeys = Object.keys(window.google_tag_manager)
        for (var k = 0; k < gtmKeys.length; k++) {
          addGtm(gtmKeys[k])
          addGtag(gtmKeys[k])
        }
      }

      if (Array.isArray(window.dataLayer)) {
        for (var d = 0; d < window.dataLayer.length; d++) {
          var entry = window.dataLayer[d]
          if (!entry) continue
          if ((entry[0] === 'config' || entry[0] === 'set') && typeof entry[1] === 'string') {
            addGtag(entry[1])
          }
        }
      }

      var scripts = document.querySelectorAll('script')
      for (var s = 0; s < scripts.length; s++) {
        var sc = scripts[s]
        var src = sc.getAttribute('src') || ''
        if (src.indexOf('googletagmanager.com') !== -1) {
          scanText(src)
        } else if (!src && sc.textContent) {
          var body = sc.textContent
          if (body.indexOf('googletagmanager') !== -1 || body.indexOf('gtag(') !== -1 || body.indexOf('dataLayer') !== -1) {
            scanText(body)
          }
        }
      }

      var iframes = document.querySelectorAll('iframe[src*="googletagmanager.com"]')
      for (var f = 0; f < iframes.length; f++) {
        scanText(iframes[f].getAttribute('src') || '')
      }

      var cookies = (document.cookie || '').split(';')
      for (var c = 0; c < cookies.length; c++) {
        var parts = cookies[c].trim().split('=')
        var name = parts[0]
        var val = parts.slice(1).join('=')
        if (name && name.indexOf('_ga_') === 0 && name.length > 4) {
          addGtag('G-' + name.slice(4))
          if (!gaSessionId && val) {
            var v2Match = val.match(/\.s(\d+)/)
            if (v2Match) {
              gaSessionId = v2Match[1]
            } else {
              var v1Parts = val.split('.')
              if (v1Parts.length >= 3 && /^\d+$/.test(v1Parts[2])) {
                gaSessionId = v1Parts[2]
              }
            }
          }
        }
      }
    } catch (e) {}

    return {
      gtmIds: Object.keys(gtmSet),
      gtagIds: Object.keys(gtagSet),
      gaSessionId: gaSessionId
    }
  }

  function extractGoogleIds() {
    var params = new URLSearchParams(window.location.search || '')

    var urlGclid = params.get('gclid')
    var urlGbraid = params.get('gbraid')
    var urlWbraid = params.get('wbraid')
    var urlCustomGid = params.get('google_id') || params.get('gid') || params.get('cid')
    var urlFbclid = params.get('fbclid')
    var urlAdId = params.get('ad_id')
    var urlAdsetId = params.get('adset_id')

    var fbpCookie = getCookie('_fbp')
    var fbcCookie = getCookie('_fbc')

    if (!urlFbclid && fbcCookie) {
      var fbcParts = fbcCookie.split('.')
      if (fbcParts.length >= 4) {
        urlFbclid = fbcParts.slice(3).join('.')
      }
    }

    var resolvedFbc = fbcCookie || (urlFbclid ? 'fb.1.' + Date.now() + '.' + urlFbclid : undefined)

    var gclAwCookie = getCookie('_gcl_aw')
    if (!urlGclid && gclAwCookie) {
      var gclParts = gclAwCookie.split('.')
      if (gclParts.length >= 3) {
        urlGclid = gclParts.slice(2).join('.')
      }
    }

    var gaCookie = getCookie('_ga')
    var gaClientId = undefined
    if (gaCookie) {
      var gaParts = gaCookie.split('.')
      if (gaParts.length >= 4) {
        gaClientId = gaParts.slice(2).join('.')
      } else {
        gaClientId = gaCookie
      }
    }

    if (urlGclid) safeSetStorage(STORAGE_KEYS.gclid, urlGclid)
    if (urlGbraid) safeSetStorage(STORAGE_KEYS.gbraid, urlGbraid)
    if (urlWbraid) safeSetStorage(STORAGE_KEYS.wbraid, urlWbraid)
    if (gaClientId) safeSetStorage(STORAGE_KEYS.ga, gaClientId)
    if (urlCustomGid) safeSetStorage(STORAGE_KEYS.customGoogleId, urlCustomGid)
    if (fbpCookie) safeSetStorage(STORAGE_KEYS.fbp, fbpCookie)
    if (resolvedFbc) safeSetStorage(STORAGE_KEYS.fbc, resolvedFbc)
    if (urlFbclid) safeSetStorage(STORAGE_KEYS.fbclid, urlFbclid)
    if (urlAdId) safeSetStorage(STORAGE_KEYS.adId, urlAdId)
    if (urlAdsetId) safeSetStorage(STORAGE_KEYS.adsetId, urlAdsetId)

    var tagInfo = extractTagIds()

    return {
      googleClientId: gaClientId || safeGetStorage(STORAGE_KEYS.ga),
      gclid: urlGclid || safeGetStorage(STORAGE_KEYS.gclid),
      gbraid: urlGbraid || safeGetStorage(STORAGE_KEYS.gbraid),
      wbraid: urlWbraid || safeGetStorage(STORAGE_KEYS.wbraid),
      customGoogleId: window.SHIRUBE_GOOGLE_ID || urlCustomGid || safeGetStorage(STORAGE_KEYS.customGoogleId),
      gtmIds: tagInfo.gtmIds,
      gtagIds: tagInfo.gtagIds,
      gaSessionId: tagInfo.gaSessionId,
      fbp: fbpCookie || safeGetStorage(STORAGE_KEYS.fbp),
      fbc: resolvedFbc || safeGetStorage(STORAGE_KEYS.fbc),
      fbclid: urlFbclid || safeGetStorage(STORAGE_KEYS.fbclid),
      adId: urlAdId || safeGetStorage(STORAGE_KEYS.adId),
      adsetId: urlAdsetId || safeGetStorage(STORAGE_KEYS.adsetId),
      shirubeId: generateUid()
    }
  }

  function detectDeviceAttributes() {
    var ua = navigator.userAgent || ''
    var browserName = 'Browser'
    if (/Edg\//i.test(ua)) browserName = 'Edge'
    else if (/OPR\/|Opera/i.test(ua)) browserName = 'Opera'
    else if (/Chrome\//i.test(ua)) browserName = 'Chrome'
    else if (/Firefox\//i.test(ua)) browserName = 'Firefox'
    else if (/Safari\//i.test(ua)) browserName = 'Safari'

    var osName = 'OS'
    if (/Windows/i.test(ua)) osName = 'Windows'
    else if (/Android/i.test(ua)) osName = 'Android'
    else if (/iPhone|iPad|iPod/i.test(ua)) osName = 'iOS'
    else if (/Mac OS X|Macintosh/i.test(ua)) osName = 'macOS'
    else if (/Linux/i.test(ua)) osName = 'Linux'

    var isMobile = /Mobi|Android|iPhone|iPad/i.test(ua)

    return {
      siteLanguage: (navigator.language || 'en').slice(0, 2).toLowerCase(),
      screenWidth: window.screen ? window.screen.width : undefined,
      screenHeight: window.screen ? window.screen.height : undefined,
      screenColorDepth: window.screen ? window.screen.colorDepth : undefined,
      browserName: browserName,
      osName: osName,
      deviceName: isMobile ? 'Mobile' : 'Desktop',
      browserWidth: window.innerWidth || undefined,
      browserHeight: window.innerHeight || undefined
    }
  }

  function findScriptElement() {
    if (document.currentScript) return document.currentScript
    var scripts = document.querySelectorAll('script[data-shirube-server], script[data-ackee-server], script[src*="tracker.js"]')
    return scripts.length > 0 ? scripts[scripts.length - 1] : null
  }

  var scriptEl = findScriptElement()

  function resolveServerOrigin() {
    if (window.SHIRUBE_SERVER) return window.SHIRUBE_SERVER.replace(/\/+$/, '')
    if (scriptEl) {
      var attrServer = scriptEl.getAttribute('data-shirube-server') || scriptEl.getAttribute('data-ackee-server')
      if (attrServer) return attrServer.replace(/\/+$/, '')
      if (scriptEl.src) {
        try {
          return new URL(scriptEl.src, window.location.href).origin
        } catch (e) {}
      }
    }
    return window.location.origin
  }

  var serverOrigin = resolveServerOrigin()
  var apiEndpoint = serverOrigin + '/api'

  function sendGraphQL(query, variables, callback) {
    try {
      var xhr = new XMLHttpRequest()
      xhr.open('POST', apiEndpoint)
      xhr.setRequestHeader('Content-Type', 'application/json;charset=UTF-8')
      xhr.withCredentials = serverOrigin === window.location.origin
      xhr.onreadystatechange = function () {
        if (xhr.readyState === 4 && callback) {
          try {
            callback(JSON.parse(xhr.responseText))
          } catch (e) {}
        }
      }
      xhr.send(JSON.stringify({ query: query, variables: variables }))
    } catch (e) {}
  }

  var TRACK_MUTATION =
    'mutation trackVisitor($input: TrackVisitorInput!) { trackVisitor(input: $input) { success recordId domainId } }'
  var UPDATE_RECORD_MUTATION =
    'mutation updateRecord($id: ID!) { updateRecord(id: $id) { success } }'

  function buildPayload(extra) {
    var ids = extractGoogleIds()
    var device = detectDeviceAttributes()
    var params = new URLSearchParams(window.location.search || '')
    var source = params.get('utm_source') || params.get('source') || params.get('ref') || undefined

    return Object.assign(
      {
        siteLocation: window.location.href,
        siteReferrer: document.referrer || undefined,
        source: source
      },
      device,
      ids,
      extra || {}
    )
  }

  function track(eventName, options) {
    if (!eventName || typeof eventName !== 'string') return
    var label = undefined
    var value = 1

    if (typeof options === 'string') {
      label = options
    } else if (typeof options === 'number') {
      value = options
    } else if (options && typeof options === 'object') {
      label = options.label || options.button || options.target || undefined
      if (typeof options.value === 'number') value = options.value
    }

    var input = buildPayload({
      isPageview: false,
      eventName: eventName,
      eventLabel: label,
      eventValue: value
    })

    sendGraphQL(TRACK_MUTATION, { input: input })
  }

  function trackPageview() {
    var hasLegacyDomainId =
      scriptEl &&
      scriptEl.getAttribute('data-ackee-domain-id') &&
      scriptEl.getAttribute('data-ackee-domain-id') !== 'auto' &&
      scriptEl.getAttribute('data-ackee-domain-id') !== 'universal'

    var input = buildPayload({
      isPageview: !hasLegacyDomainId
    })

    sendGraphQL(TRACK_MUTATION, { input: input }, function (res) {
      var recordId = res && res.data && res.data.trackVisitor && res.data.trackVisitor.recordId
      if (recordId) {
        setInterval(function () {
          if (document.hidden !== true) {
            sendGraphQL(UPDATE_RECORD_MUTATION, { id: recordId })
          }
        }, 15000)
      }
    })
  }

  var customRules = []

  function watch(selector, eventName, label) {
    if (!selector || !eventName) return
    customRules.push({ selector: selector, eventName: eventName, label: label })
  }

  var DEFAULT_POPUP_CLOSE_SELECTORS =
    '[data-popup-close], [data-modal-close], .popup-close, .modal-close, .close-popup, .close-modal, .btn-close, button[aria-label="Close"], button[aria-label="close"]'

  document.addEventListener(
    'click',
    function (event) {
      var target = event.target
      if (!target || typeof target.closest !== 'function') return

      var explicitEl = target.closest('[data-shirube-event], [data-ackee-event]')
      if (explicitEl) {
        var evtName =
          explicitEl.getAttribute('data-shirube-event') || explicitEl.getAttribute('data-ackee-event')
        var evtLabel =
          explicitEl.getAttribute('data-shirube-label') ||
          explicitEl.getAttribute('id') ||
          (explicitEl.textContent || '').trim().slice(0, 80) ||
          undefined
        var rawVal = explicitEl.getAttribute('data-shirube-value')
        var evtValue = rawVal ? Number(rawVal) || 1 : 1
        track(evtName, { label: evtLabel, value: evtValue })
        return
      }

      for (var i = 0; i < customRules.length; i++) {
        var rule = customRules[i]
        var matched = target.closest(rule.selector)
        if (matched) {
          var ruleLabel =
            rule.label || matched.getAttribute('id') || (matched.textContent || '').trim().slice(0, 80) || undefined
          track(rule.eventName, { label: ruleLabel })
          return
        }
      }

      var autoPopupEnabled = !scriptEl || scriptEl.getAttribute('data-shirube-track-popups') !== 'false'
      if (autoPopupEnabled) {
        var popupCloseEl = target.closest(DEFAULT_POPUP_CLOSE_SELECTORS)
        if (popupCloseEl) {
          var popupLabel =
            popupCloseEl.getAttribute('data-shirube-label') ||
            popupCloseEl.getAttribute('id') ||
            popupCloseEl.getAttribute('aria-label') ||
            'popup_close_button'
          track('popup_close', { label: popupLabel })
        }
      }
    },
    true
  )

  window.shirube = {
    track: track,
    watch: watch,
    getGoogleIds: extractGoogleIds,
    setGoogleId: function (id) {
      if (!id) return
      window.SHIRUBE_GOOGLE_ID = String(id)
      safeSetStorage(STORAGE_KEYS.customGoogleId, String(id))
      sendGraphQL(TRACK_MUTATION, { input: buildPayload({ isPageview: false }) })
    }
  }

  var autoPageview = !scriptEl || scriptEl.getAttribute('data-shirube-auto-pageview') !== 'false'
  if (autoPageview && scriptEl) {
    trackPageview()
    setTimeout(function () {
      var ids = extractGoogleIds()
      if (
        ids.googleClientId ||
        ids.gclid ||
        ids.fbp ||
        ids.fbc ||
        ids.fbclid ||
        (ids.gtmIds && ids.gtmIds.length > 0) ||
        (ids.gtagIds && ids.gtagIds.length > 0)
      ) {
        sendGraphQL(TRACK_MUTATION, { input: buildPayload({ isPageview: false }) })
      }
    }, 2500)
  }
})()
`
