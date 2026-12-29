import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { LoupeRegistryProvider } from '../runtime/registry';
import { TimelineProvider, useTimeline } from '../runtime/TimelineProvider';
import { AnnotationsProvider } from '../annotations/AnnotationsProvider';
import { LoupePanel } from './LoupePanel';

const CONFIG = {
  id: 'labels-scene',
  label: 'Labels',
  phaseOrder: ['enter', 'hold', 'exit'] as const,
  phaseDurations: { enter: 200, hold: 600, exit: 200 },
};

/**
 * The timeline strip is a flex row, and each phase label sits in a Tooltip.
 * The Tooltip's wrapper is the flex item, so the wrapper is what has to carry
 * the phase's width. With the width on the button inside it, every label
 * shrank to its text and bunched up at the left.
 */
describe('LoupePanel — phase labels span their phase', () => {
  beforeEach(() => window.localStorage.clear());
  afterEach(cleanup);

  let timeline: ReturnType<typeof useTimeline>;
  const Probe = () => {
    timeline = useTimeline();
    return null;
  };
  const mount = () =>
    render(
      <LoupeRegistryProvider>
        <AnnotationsProvider>
          <TimelineProvider config={CONFIG}>
            <Probe />
          </TimelineProvider>
          <LoupePanel />
        </AnnotationsProvider>
      </LoupeRegistryProvider>,
    );

  it('gives each label in the strip its share of the timeline', () => {
    mount();

    const basis = (name: string) => {
      const button = [...document.querySelectorAll('button')].find(
        (b) => b.textContent === name,
      )!;
      // Walk up to the direct child of the strip: the actual flex item.
      let item: HTMLElement = button;
      while (item.parentElement!.style.cursor !== 'ew-resize') item = item.parentElement!;
      return { flex: item.style.flexBasis, button };
    };

    expect(basis('enter').flex).toBe('20%');
    expect(basis('hold').flex).toBe('60%');
    expect(basis('exit').flex).toBe('20%');
    // The button fills its wrapper, so the whole phase is clickable.
    expect(basis('hold').button.style.width).toBe('100%');
  });

  it('leaves the time where a pointer put it, and jumps to the start by keyboard', () => {
    mount();
    const hold = [...document.querySelectorAll('button')].find((b) => b.textContent === 'hold')!;
    act(() => {
      timeline.setPaused(true);
    });
    act(() => {
      timeline.seek(600);
    });

    fireEvent.click(hold, { detail: 1 }); // the click that ends a drag
    expect(timeline.time.get()).toBe(600);

    fireEvent.click(hold, { detail: 0 }); // Enter or Space
    expect(timeline.time.get()).toBe(200);
  });
});
