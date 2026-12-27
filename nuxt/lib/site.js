/**
 * The site's identity, in one place.
 *
 * nuxt.config.js and the generated text files both read it, so a change to
 * the name or the description cannot land in one and miss the other.
 */
const site = {
  SITE_ORIGIN: process.env.SITE_ORIGIN || 'https://demo.druxtjs.org',
  SITE_NAME: 'DruxtJS',
  SITE_TITLE: 'Decoupled Drupal demos with Nuxt - DruxtJS',
  SITE_DESCRIPTION:
    'Try live decoupled Drupal demos: a Commerce store, a food magazine and a docs site. Each pairs a Drupal backend with an open source Nuxt frontend.',
  TWITTER_HANDLE: '@DruxtJS',
}

module.exports = { site }
