<template>
  <section id="examples" class="border-t border-ink-rule py-14">
    <h2 class="mb-3 text-2xl font-semibold tracking-tight">
      <span
        class="mr-3 inline-block h-2 w-2 rounded-full bg-brand-green align-middle"
      />
      <span>Run one in your browser</span>
    </h2>
    <p class="mb-7 max-w-3xl text-ink-muted">
      Open a Druxt example on StackBlitz, change its code and see the result.
      The examples use recorded Drupal responses, so there’s nothing to set up.
    </p>

    <div class="mb-4 flex flex-wrap gap-2" role="group" aria-label="Examples">
      <button
        v-for="item of examples"
        :key="item.name"
        type="button"
        data-testid="pick"
        class="rounded-full border px-4 py-2 text-sm font-semibold transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-link"
        :class="
          item === example
            ? 'border-brand-green bg-brand-green text-ink-deep'
            : 'border-ink-rule bg-ink-surface hover:border-brand-green'
        "
        :aria-pressed="String(item === example)"
        @click="pick(item)"
        v-text="item.title"
      />
    </div>

    <!-- While the panel fills the window, this keeps its place on the page. It
         is wider than the text where the window has room, up to 90rem: an
         example gets about two fifths of it, beside its code. -->
    <div
      ref="place"
      class="mx-[calc(50%_-_min(50vw_-_1.5rem,_45rem))]"
      :style="full ? { minHeight: `${held}px` } : null"
    >
      <div
        v-if="full"
        class="fixed inset-0 z-20 bg-ink-deep/80"
        aria-hidden="true"
        @click="restore"
      />
      <!-- Only the classes change between the page and the full window. The
           frame is never moved or made again, so the example keeps running. -->
      <div
        ref="panel"
        class="overflow-hidden rounded-lg border border-ink-rule bg-ink-surface"
        :class="full && 'fixed inset-2 z-30 flex flex-col'"
        :role="full ? 'dialog' : null"
        :aria-modal="full ? 'true' : null"
        :aria-label="full ? example.title : null"
      >
        <!-- The same height with an example running or not, so running one
             moves nothing. -->
        <div
          class="flex flex-col"
          :class="
            full
              ? 'min-h-0 flex-1'
              : 'aspect-[16/9] md:aspect-auto md:h-[760px] md:max-h-[85vh]'
          "
        >
          <div
            v-if="running"
            class="flex flex-none flex-wrap items-center gap-x-5 gap-y-1 border-b border-ink-rule px-4 py-2 text-sm"
          >
            <span class="font-semibold" v-text="example.title" />
            <span class="flex items-center gap-2 text-ink-muted">
              <span
                class="h-2 w-2 rounded-full"
                :class="
                  loaded ? 'bg-brand-green' : 'bg-brand-link animate-pulse'
                "
                aria-hidden="true"
              />
              <span
                role="status"
                v-text="loaded ? 'Open in StackBlitz' : 'Loading'"
              />
            </span>
            <span class="text-ink-muted"
              >The first start can take a minute or two.</span
            >
            <span class="ml-auto flex items-center gap-5 font-medium">
              <a
                class="text-brand-link hover:text-brand-link-hi"
                :href="open"
                target="_blank"
                rel="noopener"
                >Open in a new tab</a
              >
              <button
                type="button"
                class="text-brand-link hover:text-brand-link-hi"
                @click="stop"
              >
                Stop
              </button>
              <button
                ref="size"
                type="button"
                class="rounded-md border border-ink-rule bg-ink-bg px-3 py-1 hover:border-brand-green"
                @click="full ? restore() : fill()"
                v-text="full ? 'Close' : 'Full window'"
              />
            </span>
          </div>
          <!-- Without credentials, a visitor's StackBlitz cookies cannot get
               this page an answer it is not allowed to frame. -->
          <iframe
            v-if="running"
            :key="example.name"
            :src="embed"
            :title="`${example.title} on StackBlitz`"
            class="block min-h-0 w-full flex-1 border-0 bg-ink-shot"
            allow="cross-origin-isolated; clipboard-write"
            credentialless
            @load="loaded = true"
          />
          <div
            v-else
            class="relative min-h-0 flex-1 overflow-hidden bg-ink-shot"
          >
            <NuxtImg
              v-if="example.poster"
              :key="example.name"
              alt=""
              class="h-full w-full object-cover object-top opacity-40"
              height="1080"
              loading="lazy"
              :src="example.poster"
              width="1920"
            />
            <a
              ref="run"
              data-testid="run"
              class="group absolute inset-0 flex items-center justify-center focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-brand-link"
              :href="open"
              target="_blank"
              rel="noopener"
              @click="run"
            >
              <span
                class="rounded-md bg-brand-green px-6 py-3 font-semibold text-ink-deep group-hover:bg-brand-green-hi"
                >Run {{ example.title }}</span
              >
            </a>
          </div>
        </div>

        <div
          v-show="!full"
          class="flex flex-col gap-4 p-6 sm:flex-row sm:items-start sm:justify-between"
        >
          <div class="max-w-2xl">
            <h3 class="mb-1 text-lg font-semibold" v-text="example.title" />
            <p class="text-sm text-ink-muted" v-text="example.description" />
          </div>
          <p class="flex flex-none gap-5 text-sm font-medium">
            <a
              class="text-brand-link hover:text-brand-link-hi"
              :href="open"
              target="_blank"
              rel="noopener"
              >Open in StackBlitz</a
            >
            <a
              class="text-brand-link hover:text-brand-link-hi"
              :href="example.source"
              target="_blank"
              rel="noopener"
              >Source code</a
            >
          </p>
        </div>
      </div>
    </div>
  </section>
</template>

<script>
import { canEmbed, embedUrl, openUrl } from '~/lib/examples'

/**
 * The Druxt examples, one at a time, each run on StackBlitz: in the page where
 * the browser can, and in a tab of its own anywhere else.
 */
export default {
  props: {
    /** From readExamples(). */
    examples: { type: Array, required: true },
  },

  data: ({ examples }) => ({
    example: examples[0],
    running: false,
    /** Whether StackBlitz has answered. The page cannot see any further in. */
    loaded: false,
    /** Whether the running example fills the window, and the height it left. */
    full: false,
    held: 0,
  }),

  computed: {
    embed: ({ example }) => embedUrl(example.stackblitz),
    open: ({ example }) => openUrl(example.stackblitz),
  },

  beforeDestroy() {
    this.restore()
  },

  methods: {
    pick(example) {
      if (example !== this.example) this.running = false
      this.example = example
    },

    async stop() {
      this.restore()
      this.running = false
      await this.$nextTick()
      this.$refs.run.focus()
    },

    fill() {
      this.held = this.$refs.place.offsetHeight
      this.full = true
      document.documentElement.style.overflow = 'hidden'
      document.addEventListener('keydown', this.onKey)
      document.addEventListener('focusin', this.onFocus)
      this.$refs.size.focus()
    },

    restore() {
      if (!this.full) return
      this.full = false
      document.documentElement.style.overflow = ''
      document.removeEventListener('keydown', this.onKey)
      document.removeEventListener('focusin', this.onFocus)
      this.$refs.size.focus()
    },

    onKey({ key }) {
      if (key === 'Escape') this.restore()
    },

    // The page behind the full window takes no focus.
    onFocus({ target }) {
      if (!this.$refs.panel.contains(target)) this.$refs.size.focus()
    },

    // The link opens StackBlitz by itself, so there is nothing to do where the
    // page cannot run the example, or where a key held down asks the browser
    // for a tab or a window.
    run(event) {
      const { altKey, ctrlKey, metaKey, shiftKey } = event
      const held = altKey || ctrlKey || metaKey || shiftKey
      const here = !held && canEmbed(window)
      if (here) {
        event.preventDefault()
        this.loaded = false
        this.running = true
      }
      this.$track('example_run', {
        example: this.example.name,
        where: here ? 'page' : 'tab',
      })
    },
  },
}
</script>
