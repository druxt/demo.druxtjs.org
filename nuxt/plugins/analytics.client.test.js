/* global afterEach, describe, expect, jest, test */

import plugin from './analytics.client.js'
import * as analytics from '~/lib/analytics'

jest.mock('~/lib/analytics')

function install($config = {}) {
  const injected = {}
  plugin({ $config }, (name, fn) => {
    injected[name] = fn
  })
  return injected.track
}

describe('$track', () => {
  afterEach(() => {
    delete window.gtag
  })

  test('is injected as $track', () => {
    expect(typeof install()).toBe('function')
  })

  test('does nothing where the snippet is not loaded', () => {
    const track = install()
    expect(() => track('demo_click', { demo: 'umami' })).not.toThrow()
  })

  test('dispatches through gtag, never the data layer', () => {
    window.gtag = jest.fn()
    install()('demo_click', { demo: 'umami' })
    expect(window.gtag).toHaveBeenCalledWith('event', 'demo_click', {
      demo: 'umami',
    })
  })

  test('defaults the parameters to an empty object', () => {
    window.gtag = jest.fn()
    install()('demo_click')
    expect(window.gtag).toHaveBeenCalledWith('event', 'demo_click', {})
  })

  test('never lets a failing gtag break the interaction', () => {
    window.gtag = () => {
      throw new Error('blocked')
    }
    expect(() => install()('demo_click')).not.toThrow()
  })
})

describe('on load', () => {
  test.each([
    ['starts for an earlier yes', true, true, 'granted', 1],
    ['waits for an answer', true, true, null, 0],
    ['respects a no', true, true, 'denied', 0],
    ['stays off a host that is not measured', true, false, 'granted', 0],
    ['stays off a build with no analytics', false, true, 'granted', 0],
  ])('%s', (_, enabled, can, answer, starts) => {
    jest.clearAllMocks()
    analytics.canMeasure.mockReturnValue(can)
    analytics.readConsent.mockReturnValue(answer)
    install({ analytics: enabled })
    expect(analytics.start).toHaveBeenCalledTimes(starts)
  })

  test('listens for a no in another tab', () => {
    install()
    expect(analytics.stopWithOtherTabs).toHaveBeenCalledWith(window)
  })
})
