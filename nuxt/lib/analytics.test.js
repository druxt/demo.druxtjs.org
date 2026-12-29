/* global beforeEach, describe, expect, jest, test */

import {
  GA_MEASUREMENT_ID as ID,
  canMeasure,
  readConsent,
  setConsent,
  start,
  stopWithOtherTabs,
} from './analytics'

/** A browser window, as far as analytics reads one. */
const browser = ({ host = 'demo.druxtjs.org', search = '' } = {}) => ({
  location: { hostname: host, search },
  localStorage: window.localStorage,
  document,
})

/** Google's tag, if the page has loaded it. */
const tags = () => document.querySelectorAll('script[src*="/gtag/js"]')

const cookies = () => document.cookie

beforeEach(() => {
  localStorage.clear()
  document.head.innerHTML = ''
})

describe('canMeasure', () => {
  test('is true on the live site only', () => {
    expect(canMeasure(browser())).toBe(true)
    for (const host of [
      'druxtjs-org-demo.netlify.app',
      'localhost',
      'demo.druxtjs.org.example.com',
    ])
      expect(canMeasure(browser({ host }))).toBe(false)
  })

  test('remembers ?no-track=1 until ?no-track=0', () => {
    expect(canMeasure(browser({ search: '?no-track=1' }))).toBe(false)
    expect(canMeasure(browser())).toBe(false)
    expect(canMeasure(browser({ search: '?no-track=0' }))).toBe(true)
    expect(canMeasure(browser())).toBe(true)
  })

  test('honours ?no-track=1 where storage is blocked', () => {
    const blocked = (search) => ({ ...browser({ search }), localStorage: null })
    expect(canMeasure(blocked('?no-track=1'))).toBe(false)
    expect(canMeasure(blocked(''))).toBe(true)
  })
})

describe('readConsent', () => {
  test('is null until the visitor answers, and for a value it never wrote', () => {
    expect(readConsent(browser())).toBe(null)
    localStorage.setItem('druxt_consent', 'maybe')
    expect(readConsent(browser())).toBe(null)
  })

  test('is null where storage is blocked', () => {
    expect(readConsent({ localStorage: null })).toBe(null)
  })
})

describe('start', () => {
  test('loads the tag once, and queues what gtag.js reads', () => {
    const win = browser()
    start(win)
    start(win)
    expect(tags()).toHaveLength(1)
    expect(tags()[0].src).toContain(ID)
    const [name, id, params] = win.dataLayer[1]
    expect([name, id, params]).toEqual([
      'config',
      ID,
      { site_section: 'demos' },
    ])
    // gtag.js ignores an array: the entry has to be an arguments object.
    expect(Array.isArray(win.dataLayer[1])).toBe(false)
  })

  test('counts a page once, however often the visitor allows it', () => {
    const win = browser()
    start(win)
    start(win)
    expect(win.dataLayer.filter(([name]) => name === 'config')).toHaveLength(2)
    expect(win.dataLayer[2][2]).toEqual({
      site_section: 'demos',
      send_page_view: false,
    })
  })
})

describe('stopWithOtherTabs', () => {
  /** A tab that measures, and what it hears of the others' storage. */
  const tab = () => {
    const win = { ...browser(), addEventListener: jest.fn() }
    start(win)
    stopWithOtherTabs(win)
    const [[event, hear]] = win.addEventListener.mock.calls
    expect(event).toBe('storage')
    return { win, hear }
  }

  test('a no in another tab stops this one', () => {
    const { win, hear } = tab()
    hear({ key: 'druxt_consent', newValue: 'denied' })
    expect(win.gtag).toBeUndefined()
    expect(win[`ga-disable-${ID}`]).toBe(true)
  })

  test('nothing else there stops it', () => {
    const { win, hear } = tab()
    hear({ key: 'druxt_consent', newValue: null })
    hear({ key: 'druxt_consent', newValue: 'granted' })
    hear({ key: 'other', newValue: 'denied' })
    expect(typeof win.gtag).toBe('function')
  })
})

describe('setConsent', () => {
  test('a yes is kept, and starts measuring', () => {
    const win = browser()
    setConsent(win, 'granted')
    expect(readConsent(win)).toBe('granted')
    expect(typeof win.gtag).toBe('function')
    expect(tags()).toHaveLength(1)
  })

  test('a no is kept, and loads nothing', () => {
    const win = browser()
    setConsent(win, 'denied')
    expect(readConsent(win)).toBe('denied')
    expect(win.gtag).toBeUndefined()
    expect(tags()).toHaveLength(0)
  })

  test('a no after a yes stops the tag and removes its cookies', () => {
    const win = browser()
    setConsent(win, 'granted')
    document.cookie = '_ga=1; path=/'
    document.cookie = '_ga_ABC=1; path=/'
    document.cookie = 'theme=dark; path=/'
    setConsent(win, 'denied')
    expect(win.gtag).toBeUndefined()
    expect(win[`ga-disable-${ID}`]).toBe(true)
    expect(cookies()).toBe('theme=dark')
  })

  test('a yes after a no measures again', () => {
    const win = browser()
    setConsent(win, 'denied')
    setConsent(win, 'granted')
    expect(win[`ga-disable-${ID}`]).toBe(false)
    expect(typeof win.gtag).toBe('function')
  })

  test('acts on the answer where storage is blocked', () => {
    const win = { ...browser(), localStorage: null }
    expect(() => setConsent(win, 'granted')).not.toThrow()
    expect(typeof win.gtag).toBe('function')
  })
})
