import { defineConfig } from 'wxt'

// WXT config: convention-based entrypoints in entrypoints/, shared code in lib/.
// host_permissions <all_urls> lets the background reach any OpenAI-compatible
// endpoint the user configures.
export default defineConfig({
  modules: ['@wxt-dev/module-react'],
  // Persist the dev browser profile so storage.local (e.g. the API key) survives
  // dev restarts. Without this, web-ext uses a throwaway profile each run.
  webExt: {
    chromiumProfile: '.wxt/chrome-profile',
    keepProfileChanges: true,
  },
  manifest: {
    name: 'CocoBits',
    description: 'Bilingual inline web page translation (BYOK, OpenAI-compatible API)',
    permissions: ['activeTab', 'storage', 'scripting'],
    host_permissions: ['<all_urls>'],
  },
})
