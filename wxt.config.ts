import { defineConfig } from 'wxt'

// WXT config: convention-based entrypoints in entrypoints/, shared code in lib/.
// host_permissions <all_urls> lets the background reach any OpenAI-compatible
// endpoint the user configures.
export default defineConfig({
  modules: ['@wxt-dev/module-react'],
  manifest: {
    name: 'CocoBits',
    description: 'Bilingual inline web page translation (BYOK, OpenAI-compatible API)',
    permissions: ['activeTab', 'storage', 'scripting'],
    host_permissions: ['<all_urls>'],
  },
})
