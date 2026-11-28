// SPDX-FileCopyrightText: 2026 Marco Huanca
// SPDX-License-Identifier: AGPL-3.0-or-later
// Maps an Avatar (preset + tweaks + height) to mannequin morph values.
// Morph axes are -1..1 with 0 = neutral MakeHuman body; the GLB exports each
// axis as a pair of morph targets: <axis>_up and <axis>_down.
import type { Avatar, BodyPreset } from '../stores/outfit';

export const MORPH_AXES = ['weight', 'muscle', 'shoulders', 'chest', 'waist', 'hips'] as const;
export type MorphAxis = (typeof MORPH_AXES)[number];
export type Morphs = Record<MorphAxis, number>;

const zero: Morphs = { weight: 0, muscle: 0, shoulders: 0, chest: 0, waist: 0, hips: 0 };

export const presets: Record<BodyPreset, Morphs> = {
  slim: { weight: -0.8, muscle: -0.3, shoulders: -0.2, chest: -0.2, waist: -0.3, hips: -0.2 },
  average: { ...zero },
  athletic: { weight: -0.25, muscle: 0.9, shoulders: 0.6, chest: 0.4, waist: -0.3, hips: 0 },
  heavy: { weight: 0.85, muscle: 0.1, shoulders: 0.2, chest: 0.3, waist: 0.5, hips: 0.3 },
  curvy: { weight: 0.35, muscle: -0.1, shoulders: -0.2, chest: 0.5, waist: -0.45, hips: 0.85 },
};

export interface ShapeState extends Morphs {
  heightCm: number;
}

const clamp = (v: number) => Math.max(-1, Math.min(1, v));

export function targetShape(a: Avatar): ShapeState {
  const s: ShapeState = { ...presets[a.preset], heightCm: a.heightCm };
  for (const [k, v] of Object.entries(a.tweaks ?? {})) {
    s[k as MorphAxis] = clamp(s[k as MorphAxis] + (v ?? 0));
  }
  return s;
}
