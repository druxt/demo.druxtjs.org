<template>
  <!-- Under an example's full window (z-30), over everything else. -->
  <section
    v-if="open"
    class="fixed inset-x-4 bottom-4 z-20 rounded-lg border border-ink-rule bg-ink-surface p-4 shadow-lg sm:left-auto sm:w-96"
    aria-label="Analytics choice"
  >
    <p class="text-sm leading-relaxed">
      Help us improve these demos? Druxt is a small open source project, and we
      use Google Analytics to see which demos people try. It sets cookies, so it
      stays off unless you allow it.
      <a
        class="text-brand-link underline hover:text-brand-link-hi"
        href="https://druxtjs.org/privacy"
        >Privacy policy</a
      >
    </p>
    <div class="mt-3 grid grid-cols-2 gap-2">
      <button
        v-for="[label, choice] in choices"
        :key="choice"
        class="rounded-md border border-ink-rule px-3 py-2 text-sm font-semibold hover:border-brand-green focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-link"
        type="button"
        @click="choose(choice)"
        v-text="label"
      />
    </div>
  </section>
</template>

<script>
import { canMeasure, readConsent, setConsent } from '~/lib/analytics'

export default {
  data: () => ({
    open: false,
    choices: [
      ['Allow', 'granted'],
      ['No thanks', 'denied'],
    ],
  }),

  mounted() {
    if (readConsent(window) === null) this.show()
    this.$nuxt.$on('consent:open', this.show)
  },

  beforeDestroy() {
    this.$nuxt.$off('consent:open', this.show)
  },

  methods: {
    /**
     * Asks, also from the footer's Cookie settings. Previews, local builds and
     * browsers left out measure nothing, so they never ask.
     */
    show() {
      this.open = !!this.$config.analytics && canMeasure(window)
    },

    /** Records the answer and stops asking. */
    choose(choice) {
      setConsent(window, choice)
      this.open = false
    },
  },
}
</script>
