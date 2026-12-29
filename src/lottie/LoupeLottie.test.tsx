import { StrictMode } from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { cleanup, render, waitFor } from '@testing-library/react';
import { LoupeRegistryProvider } from '../runtime/registry';
import { TimelineProvider } from '../runtime/TimelineProvider';
import { LoupeLottie } from './LoupeLottie';

const { loadAnimation, destroy } = vi.hoisted(() => {
  const destroy = vi.fn();
  return {
    destroy,
    loadAnimation: vi.fn((_opts: { container: HTMLElement }) => ({
      addEventListener: vi.fn(),
      goToAndStop: vi.fn(),
      totalFrames: 24,
      destroy,
    })),
  };
});
vi.mock('lottie-web', () => ({ default: { loadAnimation } }));
// The lottie entry imports the published package name so it shares one context
// with the app. Point that at the source here, not at whatever is in dist.
vi.mock('@arinze-clinton/loupe', () => import('../runtime/TimelineProvider'));

const CONFIG = {
  id: 'lottie-scene',
  label: 'Lottie',
  phaseOrder: ['play'] as const,
  phaseDurations: { play: 1000 },
};
const DATA = { v: '5' };

const App = () => (
  <LoupeRegistryProvider>
    <TimelineProvider config={CONFIG}>
      <LoupeLottie data={DATA} className="host" />
    </TimelineProvider>
  </LoupeRegistryProvider>
);

/**
 * The host element used to be read from a ref during render, where it is still
 * null the first time. Nothing rendered again once it existed, so the clip
 * stayed blank until something else on the page happened to update.
 */
describe('LoupeLottie', () => {
  beforeEach(() => {
    loadAnimation.mockClear();
    destroy.mockClear();
  });
  afterEach(cleanup);

  it('loads the clip into its host on first load, with no other update', async () => {
    const { container, unmount } = render(<App />);
    await waitFor(() => expect(loadAnimation).toHaveBeenCalledTimes(1));
    expect(loadAnimation.mock.calls[0][0].container).toBe(container.querySelector('.host'));
    unmount();
    expect(destroy).toHaveBeenCalledTimes(1);
  });

  it('leaves exactly one clip running in StrictMode', async () => {
    render(
      <StrictMode>
        <App />
      </StrictMode>,
    );
    await waitFor(() => expect(loadAnimation).toHaveBeenCalled());
    expect(loadAnimation.mock.calls.length - destroy.mock.calls.length).toBe(1);
  });
});
