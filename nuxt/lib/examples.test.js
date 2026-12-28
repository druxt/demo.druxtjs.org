/* global describe, expect, test */

import {
  COMMERCE,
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

// Commerce as its own repository describes it, with a path for its picture.
const commerce = example({
  name: 'commerce',
  title: 'Commerce',
  posterWide: 'docs/poster-wide.webp',
})

/** Answers for the registry's lines, and for Commerce's own file. */
const answers = (lines) => (url) => (url === COMMERCE ? commerce : { lines })

describe('readExamples', () => {
  test('adds Commerce after the first while the registry has none', async () => {
    const examples = await readExamples(
      answers([{ examples: [example(), example({ name: 'vue' })] }])
    )
    expect(examples.map((e) => e.name)).toEqual(['haven', 'commerce', 'vue'])
    expect(examples[1].poster).toBe(
      'https://raw.githubusercontent.com/druxt/druxt-example-commerce/1.0.x/docs/poster-wide.webp'
    )
  })

  test('reads the first line of the registry, with what the page needs', async () => {
    const asked = []
    const examples = await readExamples((url) => {
      asked.push(url)
      return {
        lines: [
          { druxt: '1.0.x', examples: [example(), commerce] },
          { druxt: '0.x', examples: [example({ name: 'old' })] },
        ],
      }
    })
    expect(asked).toEqual([REGISTRY])
    expect(examples).toHaveLength(2)
    expect(examples.slice(0, 1)).toEqual([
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

  describe('when GitHub does not answer', () => {
    const answer = answers([{ examples: [example(), commerce] }])
    const failing = (times) => {
      let asked = 0
      return (url) => {
        if (++asked <= times) throw new Error('status code 503')
        return answer(url)
      }
    }

    test('asks again', async () => {
      expect(await readExamples(failing(2), { wait: 0 })).toHaveLength(2)
    })

    test('gives up after three times, and names what it asked for', async () => {
      await expect(readExamples(failing(3), { wait: 0 })).rejects.toThrow(
        `examples: ${REGISTRY}: status code 503`
      )
    })
  })

  test('links to the source of the project StackBlitz runs, whatever else is listed', async () => {
    const links = { repository: 'https://example.com/elsewhere' }
    const [haven] = await readExamples(
      answers([{ examples: [example({ links })] }])
    )
    expect(haven.source).toBe('https://github.com/druxt/druxt-example-haven')
  })

  test('leaves out an example StackBlitz does not run, and a poster there is none of', async () => {
    const examples = await readExamples(() => ({
      lines: [
        {
          examples: [
            example({ stackblitz: undefined }),
            example({ name: 'nodejs', posterWide: undefined }),
            commerce,
          ],
        },
      ],
    }))
    expect(examples.map((e) => [e.name, e.poster])).toContainEqual([
      'nodejs',
      '',
    ])
    expect(examples).toHaveLength(2)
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
