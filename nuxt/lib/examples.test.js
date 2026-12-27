/* global describe, expect, test */

import {
  REGISTRY,
  canEmbed,
  embedUrl,
  openUrl,
  readExamples,
} from './examples'

const example = (over = {}) => ({
  name: 'haven',
  title: 'Drupal CMS Haven',
  description: 'Canvas pages on Nuxt 2.',
  posterWide: 'https://raw.githubusercontent.com/druxt/x/abc/docs/wide.webp',
  links: { repository: 'https://github.com/druxt/druxt-example-haven' },
  stackblitz: {
    repo: 'druxt/druxt-example-haven',
    branch: '1.0.x',
    file: 'components/Heading.vue',
    view: 'both',
  },
  ...over,
})

describe('readExamples', () => {
  test('reads the first line of the registry, with what the page needs', async () => {
    const asked = []
    const examples = await readExamples((url) => {
      asked.push(url)
      return {
        lines: [
          { druxt: '1.0.x', examples: [example()] },
          { druxt: '0.x', examples: [example({ name: 'old' })] },
        ],
      }
    })
    expect(asked).toEqual([REGISTRY])
    expect(examples).toEqual([
      {
        name: 'haven',
        title: 'Drupal CMS Haven',
        description: 'Canvas pages on Nuxt 2.',
        poster: 'https://raw.githubusercontent.com/druxt/x/abc/docs/wide.webp',
        source: 'https://github.com/druxt/druxt-example-haven',
        stackblitz: example().stackblitz,
      },
    ])
  })

  test('leaves out an example StackBlitz does not run, and a poster there is none of', async () => {
    const examples = await readExamples(() => ({
      lines: [
        {
          examples: [
            example({ stackblitz: undefined }),
            example({ name: 'nodejs', posterWide: undefined }),
          ],
        },
      ],
    }))
    expect(examples.map((e) => [e.name, e.poster])).toEqual([['nodejs', '']])
  })

  test('fails the build when the registry lists nothing', async () => {
    await expect(readExamples(() => ({ lines: [] }))).rejects.toThrow(
      /no examples/
    )
  })
})

describe('the StackBlitz addresses', () => {
  test('embeds the project isolated, at its file and view', () => {
    const url = new URL(embedUrl(example().stackblitz))
    expect(url.origin + url.pathname).toBe(
      'https://stackblitz.com/github/druxt/druxt-example-haven/tree/1.0.x'
    )
    expect(Object.fromEntries(url.searchParams)).toEqual({
      embed: '1',
      corp: '1',
      theme: 'dark',
      hideNavigation: '1',
      file: 'components/Heading.vue',
      view: 'both',
    })
  })

  test('opens the project in a tab at the same file', () => {
    expect(openUrl(example().stackblitz)).toBe(
      'https://stackblitz.com/github/druxt/druxt-example-haven/tree/1.0.x?file=components%2FHeading.vue'
    )
  })
})

describe('canEmbed', () => {
  const win = (over = {}) => ({
    crossOriginIsolated: true,
    innerWidth: 1280,
    navigator: { userAgentData: { brands: [{ brand: 'Chromium' }] } },
    ...over,
  })

  test('takes an isolated page in a wide Chromium window', () => {
    expect(canEmbed(win())).toBe(true)
  })

  test.each([
    ['a page that is not isolated', { crossOriginIsolated: false }],
    ['a phone', { innerWidth: 390 }],
    ['a browser StackBlitz does not embed in', { navigator: {} }],
  ])('refuses %s', (name, over) => {
    expect(canEmbed(win(over))).toBe(false)
  })
})
