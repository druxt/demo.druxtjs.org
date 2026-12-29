/* global beforeEach, describe, expect, jest, test */

import { shallowMount } from '@vue/test-utils'
import Vue from 'vue'
import ConsentBanner from './ConsentBanner.vue'
import * as analytics from '~/lib/analytics'

jest.mock('~/lib/analytics')

const mount = async ({ enabled = true, can = true, answer = null } = {}) => {
  analytics.canMeasure.mockReturnValue(can)
  analytics.readConsent.mockReturnValue(answer)
  const $nuxt = new Vue()
  const wrapper = shallowMount(ConsentBanner, {
    mocks: { $nuxt, $config: { analytics: enabled } },
  })
  await wrapper.vm.$nextTick()
  return { wrapper, $nuxt }
}

const button = (wrapper, text) =>
  wrapper.findAll('button').filter((b) => b.text() === text)

describe('ConsentBanner', () => {
  beforeEach(() => jest.clearAllMocks())

  test('asks a visitor who has not answered', async () => {
    const { wrapper } = await mount()
    expect(wrapper.text()).toContain('Google Analytics')
    expect(wrapper.find('a').attributes('href')).toBe(
      'https://druxtjs.org/privacy'
    )
  })

  test.each([
    ['a build with no analytics', { enabled: false }],
    ['a host that is not measured', { can: false }],
    ['a visitor who has answered', { answer: 'denied' }],
  ])('does not ask on %s', async (_, options) => {
    const { wrapper } = await mount(options)
    expect(wrapper.find('section').exists()).toBe(false)
  })

  test.each([
    ['Allow', 'granted'],
    ['No thanks', 'denied'],
  ])('%s records %s and stops asking', async (label, choice) => {
    const { wrapper } = await mount()
    await button(wrapper, label).at(0).trigger('click')
    expect(analytics.setConsent).toHaveBeenCalledWith(window, choice)
    expect(wrapper.find('section').exists()).toBe(false)
  })

  test('asks again from Cookie settings', async () => {
    const { wrapper, $nuxt } = await mount({ answer: 'granted' })
    $nuxt.$emit('consent:open')
    await wrapper.vm.$nextTick()
    expect(wrapper.find('section').exists()).toBe(true)
  })

  test.each([
    ['a build with no analytics', { enabled: false }],
    ['a host or a browser that is not measured', { can: false }],
  ])('Cookie settings ask nothing on %s', async (_, options) => {
    const { wrapper, $nuxt } = await mount({ answer: 'granted', ...options })
    $nuxt.$emit('consent:open')
    await wrapper.vm.$nextTick()
    expect(wrapper.find('section').exists()).toBe(false)
  })
})
