// SPDX-FileCopyrightText: 2026 Marco Huanca
// SPDX-License-Identifier: AGPL-3.0-or-later
import { defineConfig } from 'astro/config';
import preact from '@astrojs/preact';

export default defineConfig({
  output: 'static',
  integrations: [preact()],
  i18n: {
    locales: ['es', 'en'],
    defaultLocale: 'es',
    routing: { prefixDefaultLocale: true },
  },
});
