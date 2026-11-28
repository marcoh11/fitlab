// SPDX-FileCopyrightText: 2026 Marco Huanca
// SPDX-License-Identifier: AGPL-3.0-or-later
import { useStore } from '@nanostores/preact';
import type { Dict } from '../i18n';
import {
  $avatar, $wizardStep, DEFAULT_HEIGHT, HEIGHT_MAX, HEIGHT_MIN, TWEAK_AXES,
  type BodyPreset, type Gender, type TweakAxis,
} from '../stores/outfit';
import { preloadBody } from '../viewer/assets';
import './panel.css';

const GENDERS: Gender[] = ['male', 'female'];
const PRESETS: BodyPreset[] = ['slim', 'average', 'athletic', 'heavy', 'curvy'];

interface Props { t: Dict }

function pickGender(g: Gender) {
  const a = $avatar.get();
  if (a.gender === g) return;
  // Keep a custom height; otherwise use the typical one for that gender.
  const heightCm = a.heightCm === DEFAULT_HEIGHT[a.gender] ? DEFAULT_HEIGHT[g] : a.heightCm;
  $avatar.set({ ...a, gender: g, heightCm });
}

function GenderPicker({ t, big }: Props & { big?: boolean }) {
  const { gender } = useStore($avatar);
  return (
    <div class={big ? 'cards' : 'seg'}>
      {GENDERS.map((g) => (
        <button
          type="button"
          aria-pressed={gender === g}
          onPointerEnter={() => preloadBody(g)}
          onFocus={() => preloadBody(g)}
          onClick={() => pickGender(g)}
        >
          {t[`gender.${g}`]}
        </button>
      ))}
    </div>
  );
}

function HeightPicker({ big }: { big?: boolean }) {
  const { heightCm } = useStore($avatar);
  const set = (v: number) => $avatar.setKey('heightCm', Math.max(HEIGHT_MIN, Math.min(HEIGHT_MAX, v)));
  return (
    <div class={big ? 'height big' : 'height'}>
      {big && <output class="height-value">{heightCm}<small> cm</small></output>}
      <div class="height-row">
        <button type="button" class="step" aria-label="-1 cm" onClick={() => set(heightCm - 1)}>−</button>
        <input
          type="range"
          min={HEIGHT_MIN}
          max={HEIGHT_MAX}
          value={heightCm}
          onInput={(e) => set(Number(e.currentTarget.value))}
        />
        <button type="button" class="step" aria-label="+1 cm" onClick={() => set(heightCm + 1)}>+</button>
      </div>
    </div>
  );
}

function PresetPicker({ t }: Props) {
  const { preset } = useStore($avatar);
  return (
    <div class="chips">
      {PRESETS.map((p) => (
        <button type="button" aria-pressed={preset === p} onClick={() => $avatar.setKey('preset', p)}>
          {t[`bodyType.${p}`]}
        </button>
      ))}
    </div>
  );
}

function FineTune({ t }: Props) {
  const { tweaks = {} } = useStore($avatar);
  const set = (axis: TweakAxis, v: number) =>
    $avatar.setKey('tweaks', { ...$avatar.get().tweaks, [axis]: v });
  return (
    <details class="fine">
      <summary>{t['panel.fineTune']}</summary>
      {TWEAK_AXES.map((axis) => (
        <label class="tweak">
          <span>{t[`tweak.${axis}`]}</span>
          <input
            type="range"
            min={-1}
            max={1}
            step={0.05}
            value={tweaks[axis] ?? 0}
            onInput={(e) => set(axis, Number(e.currentTarget.value))}
          />
        </label>
      ))}
      <button type="button" class="link" onClick={() => $avatar.setKey('tweaks', {})}>
        {t['panel.reset']}
      </button>
    </details>
  );
}

function Wizard({ t, step }: Props & { step: 0 | 1 | 2 }) {
  const titles = [t['wizard.genderTitle'], t['wizard.heightTitle'], t['wizard.bodyTitle']];
  const next = () => $wizardStep.set(step === 2 ? 'done' : ((step + 1) as 1 | 2));
  return (
    <aside class="panel wizard">
      <div class="wizard-head">
        <span class="muted">{t['wizard.step'].replace('{n}', String(step + 1))}</span>
        <button type="button" class="link" onClick={() => $wizardStep.set('done')}>
          {t['wizard.skip']}
        </button>
      </div>
      <div class="dots" aria-hidden="true">
        {[0, 1, 2].map((i) => <span class={i <= step ? 'on' : ''} />)}
      </div>
      <h2>{titles[step]}</h2>
      {step === 0 && <GenderPicker t={t} big />}
      {step === 1 && <HeightPicker big />}
      {step === 2 && <PresetPicker t={t} />}
      <div class="wizard-nav">
        {step > 0 && (
          <button type="button" class="secondary" onClick={() => $wizardStep.set((step - 1) as 0 | 1)}>
            {t['wizard.back']}
          </button>
        )}
        <button type="button" class="primary" onClick={next}>
          {step === 2 ? t['wizard.finish'] : t['wizard.next']}
        </button>
      </div>
    </aside>
  );
}

export default function AvatarWizard({ t }: Props) {
  const step = useStore($wizardStep);
  const { heightCm } = useStore($avatar);

  if (step !== 'done') return <Wizard t={t} step={step} />;

  return (
    <aside class="panel">
      <fieldset>
        <legend>{t['panel.gender']}</legend>
        <GenderPicker t={t} />
      </fieldset>
      <fieldset>
        <legend>
          {t['panel.height']} <output>{heightCm} cm</output>
        </legend>
        <HeightPicker />
      </fieldset>
      <fieldset>
        <legend>{t['panel.bodyType']}</legend>
        <PresetPicker t={t} />
      </fieldset>
      <FineTune t={t} />
      <p class="hint">{t['panel.hint']}</p>
      <button type="button" class="link" onClick={() => $wizardStep.set(0)}>
        {t['panel.restart']}
      </button>
    </aside>
  );
}
