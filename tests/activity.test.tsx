import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { spyElementPrototypes } from '@rc-component/util/lib/test/domHook';
import React, { Activity } from 'react';
import type { TriggerProps, TriggerRef } from '../src';
import Trigger from '../src';
import { awaitFakeTimer, placementAlignMap } from './util';

describe('Trigger.Activity', () => {
  let rectX = 100;
  let rectY = 100;
  let rectWidth = 100;
  let rectHeight = 100;

  beforeAll(() => {
    spyElementPrototypes(HTMLDivElement, {
      getBoundingClientRect: () => ({
        x: rectX,
        y: rectY,
        left: rectX,
        top: rectY,
        width: rectWidth,
        height: rectHeight,
        right: rectX + rectWidth,
        bottom: rectY + rectHeight,
      }),
    });

    spyElementPrototypes(HTMLElement, {
      offsetParent: {
        get: () => document.body,
      },
    });
  });

  beforeEach(() => {
    rectX = 200;
    rectY = 200;
    rectWidth = 100;
    rectHeight = 100;

    jest.useFakeTimers();
  });

  afterEach(() => {
    cleanup();
    jest.useRealTimers();
  });

  it('should not stick inMotion or reset ready when Activity reconnects while open', async () => {
    const onPopupAlign = jest.fn();
    const triggerRef = React.createRef<TriggerRef>();

    const Demo = ({
      mode,
      ...props
    }: Partial<TriggerProps> & { mode: 'visible' | 'hidden' }) => (
      <Activity mode={mode}>
        <Trigger
          ref={triggerRef}
          popupVisible
          popupPlacement="bottom"
          builtinPlacements={placementAlignMap}
          popupMotion={{
            motionName: 'bamboo',
            motionDeadline: 300,
          }}
          popup={<div className="content">popup</div>}
          onPopupAlign={onPopupAlign}
          {...props}
        >
          <div className="target">target</div>
        </Trigger>
      </Activity>
    );

    const { rerender } = render(<Demo mode="visible" />);
    await awaitFakeTimer();

    const popup = document.querySelector<HTMLElement>('.rc-trigger-popup')!;
    expect(popup).toBeTruthy();
    expect(popup.style.left).not.toBe('-1000vw');
    expect(popup.style.top).not.toBe('-1000vh');
    const alignedLeft = popup.style.left;
    const alignedTop = popup.style.top;

    // Hide and show via Activity (disconnects and reconnects effects while preserving state/refs)
    rerender(<Demo mode="hidden" />);
    await awaitFakeTimer();

    onPopupAlign.mockClear();

    // Immediately after reconnecting, ready should NOT be reset to false (-1000vw/-1000vh)
    rerender(<Demo mode="visible" />);
    expect(popup.style.left).toBe(alignedLeft);
    expect(popup.style.top).toBe(alignedTop);

    await awaitFakeTimer();
    expect(onPopupAlign).toHaveBeenCalled();

    // inMotion should NOT be stuck at true, so forceAlign must still work
    onPopupAlign.mockClear();
    rectX = 300;
    rectY = 300;

    act(() => {
      triggerRef.current!.forceAlign();
    });
    await awaitFakeTimer();

    expect(onPopupAlign).toHaveBeenCalled();
    expect(popup.style.left).not.toBe('-1000vw');
    expect(popup.style.top).not.toBe('-1000vh');
  });

  it('should still reset ready and realign when popupPlacement actually changes', async () => {
    const onPopupAlign = jest.fn();

    const Demo = ({
      mode = 'visible',
      popupPlacement = 'bottom',
    }: {
      mode?: 'visible' | 'hidden';
      popupPlacement?: string;
    }) => (
      <Activity mode={mode}>
        <Trigger
          popupVisible
          popupPlacement={popupPlacement}
          builtinPlacements={placementAlignMap}
          popupMotion={{
            motionName: 'bamboo',
            motionDeadline: 300,
          }}
          popup={<div className="content">popup</div>}
          onPopupAlign={onPopupAlign}
        >
          <div className="target">target</div>
        </Trigger>
      </Activity>
    );

    const { rerender } = render(
      <Demo mode="visible" popupPlacement="bottom" />,
    );
    await awaitFakeTimer();

    const popup = document.querySelector<HTMLElement>('.rc-trigger-popup')!;
    expect(popup).toHaveClass('rc-trigger-popup-placement-bottom');

    // Reconnect via Activity
    rerender(<Demo mode="hidden" popupPlacement="bottom" />);
    await awaitFakeTimer();
    rerender(<Demo mode="visible" popupPlacement="bottom" />);
    await awaitFakeTimer();

    // Changing placement should reset ready before async align completes, then align to new placement
    onPopupAlign.mockClear();
    rerender(<Demo mode="visible" popupPlacement="top" />);
    expect(popup.style.left).toBe('-1000vw');
    expect(popup.style.top).toBe('-1000vh');

    await awaitFakeTimer();
    expect(onPopupAlign).toHaveBeenCalled();
    expect(popup).toHaveClass('rc-trigger-popup-placement-top');
    expect(popup.style.left).not.toBe('-1000vw');
    expect(popup.style.top).not.toBe('-1000vh');
  });

  it('should still run leave motion when closing after Activity reconnect', async () => {
    const afterOpenChange = jest.fn();

    const Demo = ({
      mode,
      popupVisible,
    }: {
      mode: 'visible' | 'hidden';
      popupVisible: boolean;
    }) => (
      <Activity mode={mode}>
        <Trigger
          popupVisible={popupVisible}
          popupPlacement="bottom"
          builtinPlacements={placementAlignMap}
          popupMotion={{
            motionName: 'bamboo',
            motionDeadline: 300,
          }}
          popup={<div className="content">popup</div>}
          afterOpenChange={afterOpenChange}
        >
          <div className="target">target</div>
        </Trigger>
      </Activity>
    );

    const { rerender } = render(<Demo mode="visible" popupVisible />);
    await awaitFakeTimer();

    // Hide and show via Activity
    rerender(<Demo mode="hidden" popupVisible />);
    await awaitFakeTimer();
    rerender(<Demo mode="visible" popupVisible />);
    await awaitFakeTimer();

    afterOpenChange.mockClear();

    // Close popup after reconnect
    rerender(<Demo mode="visible" popupVisible={false} />);
    expect(document.querySelector('.rc-trigger-popup')).toHaveClass(
      'bamboo-leave',
    );

    await awaitFakeTimer();
    expect(afterOpenChange).toHaveBeenCalledWith(false);
    expect(document.querySelector('.rc-trigger-popup')).toHaveClass(
      'rc-trigger-popup-hidden',
    );
  });

  it('should stay closed across Activity reconnect and reopen on click', async () => {
    const Demo = ({ mode }: { mode: 'visible' | 'hidden' }) => (
      <Activity mode={mode}>
        <Trigger
          action={['click']}
          popupPlacement="bottom"
          builtinPlacements={placementAlignMap}
          popupMotion={{
            motionName: 'bamboo',
            motionDeadline: 300,
          }}
          popup={<div className="content">popup</div>}
        >
          <div className="target">target</div>
        </Trigger>
      </Activity>
    );

    const { container, rerender } = render(<Demo mode="visible" />);
    const target = container.querySelector('.target')!;

    // Initially closed: hide and show via Activity should not mount popup
    rerender(<Demo mode="hidden" />);
    await awaitFakeTimer();
    rerender(<Demo mode="visible" />);
    await awaitFakeTimer();
    expect(document.querySelector('.rc-trigger-popup')).toBeFalsy();

    // Open then close
    fireEvent.click(target);
    await awaitFakeTimer();
    const popup = document.querySelector<HTMLElement>('.rc-trigger-popup')!;
    expect(popup).toBeTruthy();
    expect(popup).not.toHaveClass('rc-trigger-popup-hidden');

    fireEvent.click(target);
    await awaitFakeTimer();
    expect(popup).toHaveClass('rc-trigger-popup-hidden');

    // Hide and show via Activity while closed
    rerender(<Demo mode="hidden" />);
    await awaitFakeTimer();
    rerender(<Demo mode="visible" />);
    await awaitFakeTimer();

    expect(popup).toHaveClass('rc-trigger-popup-hidden');

    // Reopen via click
    fireEvent.click(target);
    await awaitFakeTimer();
    expect(popup).not.toHaveClass('rc-trigger-popup-hidden');
    expect(popup.style.left).not.toBe('-1000vw');
    expect(popup.style.top).not.toBe('-1000vh');
  });
});
