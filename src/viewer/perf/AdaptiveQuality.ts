// SPDX-FileCopyrightText: 2026 Marco Huanca
// SPDX-License-Identifier: AGPL-3.0-or-later
import type { WebGLRenderer } from 'three';

/**
 * Lowers the pixel ratio when continuous frames are slow.
 * Only measures consecutive frames (on-demand rendering leaves gaps).
 */
export class AdaptiveQuality {
  readonly maxDpr: number;
  private dpr: number;
  private samples: number[] = [];
  private last = 0;

  constructor(private renderer: WebGLRenderer, private onChange: () => void) {
    const mobile = matchMedia('(pointer: coarse)').matches;
    this.maxDpr = Math.min(window.devicePixelRatio, mobile ? 1.5 : 2);
    this.dpr = this.maxDpr;
    renderer.setPixelRatio(this.dpr);
  }

  frame(now: number) {
    const dt = now - this.last;
    this.last = now;
    if (dt > 100) return; // gap between interactions, not a slow frame
    this.samples.push(dt);
    if (this.samples.length < 30) return;
    const avg = this.samples.reduce((a, b) => a + b, 0) / this.samples.length;
    this.samples.length = 0;
    if (avg > 22 && this.dpr > 1) {
      this.dpr = Math.max(1, this.dpr - 0.25);
      this.renderer.setPixelRatio(this.dpr);
      this.onChange();
    }
  }

  get pixelRatio() {
    return this.dpr;
  }
}
