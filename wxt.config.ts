import { defineConfig } from 'wxt';

// See https://wxt.dev/guide/essentials/config
export default defineConfig({
  srcDir: 'src',
  // Explicit imports keep agent-written code easy to trace. Auto-imports hide
  // where symbols come from and make reviews harder.
  imports: false,
  manifest: {
    name: '{{EXTENSION_NAME}}',
    description: '{{EXTENSION_DESCRIPTION}}',
    // Least privilege: storage for local settings, sidePanel is added by WXT
    // when the side panel entrypoint exists. No host_permissions: the sample
    // content script only needs its declared matches.
    permissions: ['storage'],
    content_security_policy: {
      extension_pages: "script-src 'self'; object-src 'self'",
    },
  },
});
