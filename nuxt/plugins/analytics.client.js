import {
  canMeasure,
  readConsent,
  start,
  stopWithOtherTabs,
} from '~/lib/analytics'

/**
 * `$track(name, params)` - this site's only GA4 event entry point.
 *
 * Dispatches through the global `gtag()` that lib/analytics.js defines once a
 * visitor allows it, and never by pushing to `window.dataLayer` directly. That
 * distinction is load-bearing rather than stylistic: gtag.js only processes
 * queue entries that are genuine `arguments` objects, so a pushed array
 * literal is enqueued and then silently ignored - the event never reaches
 * GA4, nothing logs an error, and the metric reads as a real zero.
 *
 * `window.gtag` is undefined without a yes, and in dev and on deploy previews,
 * because `analytics` is on only for main. Every call is a no-op there.
 *
 * It also starts the tag for a visitor who allowed it on an earlier visit,
 * and stops it when they say no in another tab.
 *
 * @param {object} context - The Nuxt context.
 * @param {Function} inject - Nuxt's injector, used to expose `$track`.
 */
export default ({ $config }, inject) => {
  if (
    $config.analytics &&
    canMeasure(window) &&
    readConsent(window) === 'granted'
  )
    start(window)
  stopWithOtherTabs(window)

  inject('track', (name, params = {}) => {
    if (typeof window === 'undefined' || typeof window.gtag !== 'function')
      return
    try {
      window.gtag('event', name, params)
    } catch (e) {
      // Analytics must never break the interaction it is measuring.
    }
  })
}
