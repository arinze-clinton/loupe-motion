import { describe, it, expect } from 'vitest';
import { act, render } from '@testing-library/react';
import { LoupeRegistryProvider, useLoupeRegistry } from '../runtime/registry';
import { SampleScene, SAMPLE_SCENE_ID } from './SampleScene';

/**
 * Regression: the sample is rendered by LoupePanel, which re-renders whenever
 * the registry changes. If the sample's config is a new object on each render,
 * TimelineProvider registers it again, that changes the registry, and the two
 * go round forever. React 19 stops it by unmounting the whole host app
 * ("Maximum update depth exceeded"); React 18 just keeps spinning.
 */
describe('SampleScene', () => {
  it('does not register itself again when its parent re-renders', async () => {
    let scenes: ReturnType<typeof useLoupeRegistry>['scenes'] = [];
    function Probe() {
      scenes = useLoupeRegistry().scenes;
      return null;
    }
    const app = () => (
      <LoupeRegistryProvider>
        <Probe />
        <SampleScene onDismiss={() => {}} />
      </LoupeRegistryProvider>
    );

    const view = render(app());
    await act(async () => {});
    expect(scenes.map((s) => s.id)).toEqual([SAMPLE_SCENE_ID]);

    // Every registration publishes a new `scenes` array.
    const registered = scenes;
    view.rerender(app());
    await act(async () => {});
    expect(scenes).toBe(registered);
    view.unmount();
  });
});
