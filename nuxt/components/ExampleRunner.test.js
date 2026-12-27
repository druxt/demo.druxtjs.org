/* global afterEach, beforeEach, describe, expect, jest, test */

import { shallowMount } from '@vue/test-utils'
import ExampleRunner from './ExampleRunner.vue'
import { canEmbed } from '~/lib/examples'

jest.mock('~/lib/examples', () => ({
  ...jest.requireActual('~/lib/examples'),
  canEmbed: jest.fn(),
}))

const example = (name, poster) => ({
  name,
  title: name.toUpperCase(),
  description: `About ${name}.`,
  poster,
  source: `https://github.com/druxt/${name}`,
  stackblitz: {
    repo: `druxt/${name}`,
    branch: '1.0.x',
    file: 'a.js',
    view: 'both',
  },
})

describe('ExampleRunner', () => {
  let wrapper
  let track
  beforeEach(() => {
    track = jest.fn()
    wrapper = shallowMount(ExampleRunner, {
      propsData: {
        examples: [example('umami', 'https://x/p.webp'), example('nodejs', '')],
      },
      mocks: { $track: track },
      stubs: ['NuxtImg'],
    })
  })
  afterEach(() => wrapper.destroy())

  const run = () => wrapper.find('[data-testid="run"]')
  const pick = (i) => wrapper.findAll('[data-testid="pick"]').at(i)

  test('starts on the first example, with a link that works without JavaScript', () => {
    expect(wrapper.find('h3').text()).toBe('UMAMI')
    expect(run().attributes('href')).toContain(
      'stackblitz.com/github/druxt/umami'
    )
    expect(wrapper.find('iframe').exists()).toBe(false)
  })

  test('shows another example, and says which is shown', async () => {
    await pick(1).trigger('click')
    expect(wrapper.find('h3').text()).toBe('NODEJS')
    expect(pick(1).attributes('aria-pressed')).toBe('true')
    expect(pick(0).attributes('aria-pressed')).toBe('false')
    expect(wrapper.find('nuxtimg-stub').exists()).toBe(false)
  })

  test('runs the example in the page where the browser can', async () => {
    canEmbed.mockReturnValue(true)
    const event = new MouseEvent('click', { cancelable: true, bubbles: true })
    run().element.dispatchEvent(event)
    await wrapper.vm.$nextTick()
    expect(event.defaultPrevented).toBe(true)
    const frame = wrapper.find('iframe')
    expect(frame.attributes('src')).toContain('embed=1')
    expect(frame.attributes('title')).toBe('UMAMI on StackBlitz')
    expect(frame.attributes('allow')).not.toContain('clipboard-read')
    expect(track).toHaveBeenCalledWith('example_run', {
      example: 'umami',
      where: 'page',
    })
  })

  test('leaves the link to open StackBlitz where it cannot', async () => {
    canEmbed.mockReturnValue(false)
    const event = new MouseEvent('click', { cancelable: true, bubbles: true })
    run().element.dispatchEvent(event)
    await wrapper.vm.$nextTick()
    expect(event.defaultPrevented).toBe(false)
    expect(wrapper.find('iframe').exists()).toBe(false)
    expect(track).toHaveBeenCalledWith('example_run', {
      example: 'umami',
      where: 'tab',
    })
  })

  test.each(['ctrlKey', 'metaKey', 'shiftKey', 'altKey'])(
    'leaves a click with %s to the browser',
    async (key) => {
      canEmbed.mockReturnValue(true)
      const event = new MouseEvent('click', {
        cancelable: true,
        bubbles: true,
        [key]: true,
      })
      run().element.dispatchEvent(event)
      await wrapper.vm.$nextTick()
      expect(event.defaultPrevented).toBe(false)
      expect(wrapper.find('iframe').exists()).toBe(false)
      expect(track).toHaveBeenCalledWith('example_run', {
        example: 'umami',
        where: 'tab',
      })
    }
  )

  test('stops a running example when another is picked, and keeps it when it is picked again', async () => {
    canEmbed.mockReturnValue(true)
    await run().trigger('click')
    await pick(0).trigger('click')
    expect(wrapper.find('iframe').exists()).toBe(true)
    await pick(1).trigger('click')
    expect(wrapper.find('iframe').exists()).toBe(false)
  })

  describe('while an example runs', () => {
    const button = (name) =>
      wrapper.findAll('button').wrappers.find((b) => b.text() === name)
    const dialog = () => wrapper.find('[role="dialog"]')

    beforeEach(async () => {
      canEmbed.mockReturnValue(true)
      wrapper.destroy()
      wrapper = shallowMount(ExampleRunner, {
        attachTo: document.body,
        propsData: { examples: [example('umami', ''), example('vue', '')] },
        mocks: { $track: track },
        stubs: ['NuxtImg'],
      })
      expect(button('Full window')).toBeUndefined()
      await run().trigger('click')
    })

    test('says it is loading until StackBlitz answers', async () => {
      expect(wrapper.find('[role="status"]').text()).toBe('Loading')
      await wrapper.find('iframe').trigger('load')
      expect(wrapper.find('[role="status"]').text()).toBe('Open in StackBlitz')
    })

    test('stops, and shows the way to run it again', async () => {
      await button('Stop').trigger('click')
      expect(wrapper.find('iframe').exists()).toBe(false)
      expect(document.activeElement).toBe(run().element)
    })

    test('fills the window and goes back, in the same frame', async () => {
      const frame = wrapper.find('iframe').element
      await button('Full window').trigger('click')
      await wrapper.vm.$nextTick()
      expect(dialog().attributes('aria-label')).toBe('UMAMI')
      expect(document.activeElement).toBe(button('Close').element)
      expect(document.documentElement.style.overflow).toBe('hidden')
      expect(wrapper.find('iframe').element).toBe(frame)

      await button('Close').trigger('click')
      await wrapper.vm.$nextTick()
      expect(dialog().exists()).toBe(false)
      expect(document.activeElement).toBe(button('Full window').element)
      expect(document.documentElement.style.overflow).toBe('')
      expect(wrapper.find('iframe').element).toBe(frame)
    })

    test('leaves the full window on Escape, and keeps the focus in it until then', async () => {
      await button('Full window').trigger('click')
      await wrapper.vm.$nextTick()
      pick(0).element.focus()
      expect(document.activeElement).toBe(button('Close').element)
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
      await wrapper.vm.$nextTick()
      expect(dialog().exists()).toBe(false)
      pick(0).element.focus()
      expect(document.activeElement).toBe(pick(0).element)
    })

    test('lets the page scroll again when it goes away in the full window', async () => {
      await button('Full window').trigger('click')
      wrapper.destroy()
      expect(document.documentElement.style.overflow).toBe('')
    })
  })
})
