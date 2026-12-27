/**
 * The Druxt examples a visitor can run on StackBlitz, read at build time from
 * the registry the examples publish, and the StackBlitz addresses for one.
 */

/** Every example, with its picture and its StackBlitz project. */
const REGISTRY =
  'https://raw.githubusercontent.com/druxt/druxt-examples/1.0.x/registry.json'

/**
 * Commerce's own entry, for as long as the registry does not list it. A copy,
 * because GitHub refused builds this file while it served them the registry.
 */
const COMMERCE = {
  name: 'commerce',
  title: 'Commerce',
  description:
    "Centarro's Commerce Kickstart shop on Nuxt 2: a catalogue, product pages, a cart and checkout, a blog, and one cart shared live between screens, with a Drupal backend to run it against, styled with UnoCSS.",
  posterWide:
    'https://raw.githubusercontent.com/druxt/druxt-example-commerce/1.0.x/docs/poster-wide.webp',
  stackblitz: {
    repo: 'druxt/druxt-example-commerce',
    branch: '1.0.x',
    file: 'nuxt/components/druxt/entity/product/physical/Full.vue',
    view: 'both',
  },
}

/** Narrower than this, in CSS pixels, an editor beside a preview has no room. */
const EMBED_WIDTH = 768

/**
 * A GET that asks five times. GitHub now and then answers 503 for a while, and
 * that alone should not fail a build.
 *
 * @param {function} get - `async (url) => data`.
 * @param {number} wait - Milliseconds before the second time, doubled after.
 * @returns {function} The same, more patient.
 */
const patient = (get, wait) => async (url) => {
  for (let left = 4, pause = wait; ; left--, pause *= 2) {
    try {
      return await get(url)
    } catch (error) {
      if (!left) throw new Error(`examples: ${url}: ${error.message}`)
      await new Promise((resolve) => setTimeout(resolve, pause))
    }
  }
}

/**
 * The examples of the registry's first line, the current Druxt version's.
 *
 * @param {function} get - `async (url) => data`: a JSON GET.
 * @param {object} [options] - How to ask.
 * @param {number} [options.wait] - Milliseconds before asking a second time.
 * @returns {Promise<object[]>} `{ name, title, description, poster, source, stackblitz }`.
 */
async function readExamples(get, { wait = 5000 } = {}) {
  const ask = patient(get, wait)
  const { lines } = await ask(REGISTRY)
  const listed = [...((lines[0] || {}).examples || [])]
  if (!listed.length)
    throw new Error(`examples: no examples came back from ${REGISTRY}`)
  if (!listed.some(({ name }) => name === COMMERCE.name))
    listed.splice(1, 0, COMMERCE)
  return listed
    .filter((example) => example.stackblitz)
    .map(({ name, title, description, posterWide, stackblitz }) => ({
      name,
      title,
      description,
      poster: posterWide || '',
      // The repository that runs, so the two links cannot disagree.
      source: `https://github.com/${stackblitz.repo}`,
      stackblitz,
    }))
}

/** A project's address, with the options that have a value. */
const address = ({ repo, branch }, options) => {
  const url = new URL(`https://stackblitz.com/github/${repo}/tree/${branch}`)
  for (const [name, value] of Object.entries(options))
    if (value) url.searchParams.set(name, value)
  return url.href
}

/**
 * The address that embeds a project. `corp` asks StackBlitz for a page that a
 * cross-origin isolated one can frame, which its projects need to run here.
 *
 * @param {object} project - An example's `stackblitz`.
 * @returns {string} The iframe's address.
 */
const embedUrl = ({ file, view, ...project }) =>
  address(project, {
    embed: 1,
    corp: 1,
    theme: 'dark',
    hideNavigation: 1,
    file,
    view,
  })

/**
 * The address that opens a project in a tab of its own.
 *
 * @param {object} project - An example's `stackblitz`.
 * @returns {string} The address.
 */
const openUrl = ({ file, ...project }) => address(project, { file })

/**
 * Whether this window can run a project in the page. StackBlitz embeds its
 * projects in Chromium browsers only, and only in a page that is cross-origin
 * isolated, by the headers in static/_headers.
 *
 * @param {object} win - The browser's window.
 * @returns {boolean} False where a link to StackBlitz is the way in.
 */
const canEmbed = (win) =>
  Boolean(
    win.crossOriginIsolated &&
      win.innerWidth >= EMBED_WIDTH &&
      ((win.navigator.userAgentData || {}).brands || []).some(({ brand }) =>
        /Chromium|Google Chrome|Microsoft Edge/.test(brand)
      )
  )

module.exports = {
  REGISTRY,
  canEmbed,
  embedUrl,
  openUrl,
  readExamples,
}
