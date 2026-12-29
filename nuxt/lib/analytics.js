/**
 * Google Analytics, for the visitors who allow it. Nothing loads from Google
 * before a yes. It works as it does on druxtjs.org, with the same keys in
 * browser storage, but storage belongs to one host, so each site asks.
 */

/** The GA4 property's measurement ID, which druxtjs.org shares. */
export const GA_MEASUREMENT_ID = 'G-Y1ZRHGDGSD'

/** The live site. Its Netlify address serves the same build. */
const HOSTNAME = 'demo.druxtjs.org'

const CONSENT = 'druxt_consent'
const NO_TRACK = 'druxt_no_track'

/**
 * Whether this browser is one to measure, once it consents.
 *
 * `?no-track=1` leaves a browser out until `?no-track=0`, for people who work
 * on the site.
 *
 * @param {Window} win - The browser's window.
 * @returns {boolean} False on any other host, and in a browser left out.
 */
export const canMeasure = (win) => {
  const [, asked] = /[?&]no-track=([01])(?:&|$)/.exec(win.location.search) || []
  let out = asked === '1'
  try {
    if (asked === '1') win.localStorage.setItem(NO_TRACK, '1')
    if (asked === '0') win.localStorage.removeItem(NO_TRACK)
    out = win.localStorage.getItem(NO_TRACK) === '1'
  } catch (e) {
    // Storage can be blocked. The address still counts for this page.
  }
  return win.location.hostname === HOSTNAME && !out
}

/**
 * The visitor's answer.
 *
 * @param {Window} win - The browser's window.
 * @returns {?string} 'granted', 'denied', or null when there isn't one yet.
 */
export const readConsent = (win) => {
  try {
    const stored = win.localStorage.getItem(CONSENT)
    return ['granted', 'denied'].includes(stored) ? stored : null
  } catch (e) {
    return null
  }
}

/**
 * Load Google's tag and measure this page. Call it only after a yes.
 *
 * @param {Window} win - The browser's window.
 */
export const start = (win) => {
  const src = `https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`
  win[`ga-disable-${GA_MEASUREMENT_ID}`] = false
  win.dataLayer = win.dataLayer || []
  win.gtag = function () {
    // gtag.js skips anything in the queue that isn't an arguments object.
    win.dataLayer.push(arguments)
  }
  const loaded = !!win.document.querySelector(`script[src="${src}"]`)
  if (!loaded) {
    const script = win.document.createElement('script')
    script.async = true
    script.src = src
    win.document.head.appendChild(script)
    win.gtag('js', new Date())
  }
  // Each config counts a page view, and a second yes is on the same page.
  win.gtag('config', GA_MEASUREMENT_ID, {
    site_section: 'demos',
    ...(loaded && { send_page_view: false }),
  })
}

/** Stop a tag that can't be unloaded, and expire the cookies it set. */
const stop = (win) => {
  win[`ga-disable-${GA_MEASUREMENT_ID}`] = true
  delete win.gtag
  win.document.cookie
    .split(/;\s*/)
    .map((cookie) => cookie.split('=')[0])
    .filter((name) => /^_ga(_|$)/.test(name))
    .forEach((name) => {
      const expired = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`
      win.document.cookie = expired
      win.document.cookie = `${expired}; domain=.druxtjs.org`
    })
}

/**
 * Record the visitor's answer and act on it now.
 *
 * @param {Window} win - The browser's window.
 * @param {string} choice - 'granted' or 'denied'.
 */
export const setConsent = (win, choice) => {
  try {
    // Removed first, so a yes can't outlive a no that fails to store.
    win.localStorage.removeItem(CONSENT)
    win.localStorage.setItem(CONSENT, choice)
  } catch (e) {
    // Storage can be blocked, so the banner asks again on the next visit.
  }
  if (choice === 'granted') start(win)
  else stop(win)
}

/**
 * Stop here too when the visitor says no in another tab, which only the browser
 * tells this one. The answer is stored already.
 *
 * @param {Window} win - The browser's window.
 */
export const stopWithOtherTabs = (win) =>
  win.addEventListener('storage', ({ key, newValue }) => {
    if (key === CONSENT && newValue === 'denied') stop(win)
  })
