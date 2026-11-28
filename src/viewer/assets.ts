// SPDX-FileCopyrightText: 2026 Marco Huanca
// SPDX-License-Identifier: AGPL-3.0-or-later
// Asset URLs, kept free of three.js imports so UI islands can use them.
import type { Gender } from '../stores/outfit';

export const bodyUrl = (g: Gender) => `/models/body/mannequin-${g}.glb`;

const warmed = new Set<string>();

/** Warms the HTTP cache for a body GLB (e.g. on hover in the wizard). */
export function preloadBody(g: Gender) {
  const url = bodyUrl(g);
  if (warmed.has(url)) return;
  warmed.add(url);
  fetch(url).catch(() => warmed.delete(url));
}
