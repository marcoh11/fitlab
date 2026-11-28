// SPDX-FileCopyrightText: 2026 Marco Huanca
// SPDX-License-Identifier: AGPL-3.0-or-later
import { atom, map } from 'nanostores';

export type Gender = 'male' | 'female';
export type BodyPreset = 'slim' | 'average' | 'athletic' | 'heavy' | 'curvy';
export type TopFit = 'regular' | 'oversize' | 'boxy';
export type BottomFit = 'slim' | 'straight' | 'baggy';
export type Size = 'S' | 'M' | 'L' | 'XL';

export type TweakAxis = 'shoulders' | 'chest' | 'waist' | 'hips';
export const TWEAK_AXES: TweakAxis[] = ['shoulders', 'chest', 'waist', 'hips'];

export interface Avatar {
  gender: Gender;
  heightCm: number; // 145–200
  preset: BodyPreset;
  /** Fine adjustments added on top of the preset, -1..1. */
  tweaks?: Partial<Record<TweakAxis, number>>;
}

export interface Garment {
  kind: 'top' | 'bottom';
  fit: TopFit | BottomFit;
  size: Size;
  color: string; // hex
}

export interface Outfit {
  avatar: Avatar;
  top?: Garment;
  bottom?: Garment;
}

export const HEIGHT_MIN = 145;
export const HEIGHT_MAX = 200;

export const $avatar = map<Avatar>({ gender: 'male', heightCm: 172, preset: 'average' });
export const $top = map<Garment>({ kind: 'top', fit: 'regular', size: 'M', color: '#2f6fed' });
export const $bottom = map<Garment>({ kind: 'bottom', fit: 'straight', size: 'M', color: '#2b2b33' });

export const DEFAULT_HEIGHT: Record<Gender, number> = { male: 172, female: 160 };

/** Wizard step (0 gender, 1 height, 2 body type) or 'done'. */
export type WizardStep = 0 | 1 | 2 | 'done';
export const $wizardStep = atom<WizardStep>(0);

/** True once the 3D viewer has rendered its first body. */
export const $viewerReady = atom(false);

// Persist the avatar and wizard progress for returning visitors.
const KEY = 'fitlab.v1';

function restore() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return;
    const saved = JSON.parse(raw) as { avatar?: Avatar; wizardDone?: boolean };
    if (saved.avatar) $avatar.set({ ...$avatar.get(), ...saved.avatar });
    if (saved.wizardDone) $wizardStep.set('done');
  } catch {
    /* storage unavailable: start fresh */
  }
}

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify({ avatar: $avatar.get(), wizardDone: $wizardStep.get() === 'done' }));
  } catch {
    /* ignore */
  }
}

if (typeof window !== 'undefined') {
  restore();
  $avatar.listen(persist);
  $wizardStep.listen(persist);
}
