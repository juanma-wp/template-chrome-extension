import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';

const site = process.env.DOCS_SITE || 'https://{{GITHUB_OWNER}}.github.io';
const base = process.env.DOCS_BASE || '/{{GITHUB_REPO}}';

export default defineConfig({
  site,
  base,
  integrations: [
    starlight({
      title: '{{EXTENSION_NAME}}',
      description: '{{EXTENSION_DESCRIPTION}}',
      social: [
        {
          icon: 'github',
          label: 'GitHub',
          href: 'https://github.com/{{GITHUB_OWNER}}/{{GITHUB_REPO}}',
        },
      ],
      sidebar: [
        { label: 'Getting started', slug: 'getting-started' },
        {
          label: 'Features',
          items: [{ autogenerate: { directory: 'features' } }],
        },
        { label: 'Permissions and privacy', slug: 'permissions-privacy' },
        { label: 'Privacy policy', slug: 'privacy' },
        { label: 'FAQ', slug: 'faq' },
        { label: 'Changelog', slug: 'changelog' },
        {
          label: 'Contributing / Internals',
          items: [
            { label: 'Architecture', slug: 'architecture' },
            { autogenerate: { directory: 'decisions' } },
          ],
        },
      ],
    }),
  ],
});
