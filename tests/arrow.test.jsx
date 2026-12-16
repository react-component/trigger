/* eslint-disable max-classes-per-file */

import { act, cleanup, render } from '@testing-library/react';
import {
  spyElementPrototype,
  spyElementPrototypes,
} from '@rc-component/util/lib/test/domHook';
import Trigger from '../src';
import Arrow from '../src/Popup/Arrow';

describe('Trigger.Arrow', () => {
  beforeAll(() => {
    spyElementPrototypes(HTMLElement, {
      offsetParent: {
        get: () => document.body,
      },
    });
  });

  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    cleanup();
    jest.useRealTimers();
  });

  async function awaitFakeTimer() {
    for (let i = 0; i < 10; i += 1) {
      await act(async () => {
        jest.advanceTimersByTime(100);
        await Promise.resolve();
      });
    }
  }

  it('not show', () => {
    render(
      <Trigger popupVisible popup={<strong>trigger</strong>} arrow>
        <div />
      </Trigger>,
    );
  });

  it('uses default arrow options and position', () => {
    render(
      <Arrow
        prefixCls="rc-trigger-popup"
        align={{ points: ['tl', 'bl'] }}
        arrow={undefined}
        arrowPos={{}}
      />,
    );

    expect(document.querySelector('.rc-trigger-popup-arrow')).toHaveStyle({
      left: 0,
      top: 0,
    });
  });

  describe('direction', () => {
    let divSpy;
    let windowSpy;

    beforeAll(() => {
      divSpy = spyElementPrototype(
        HTMLDivElement,
        'getBoundingClientRect',
        () => ({
          x: 200,
          y: 200,
          left: 200,
          top: 200,
          width: 100,
          height: 50,
        }),
      );

      windowSpy = spyElementPrototypes(Window, {
        clientWidth: {
          get: () => 1000,
        },
        clientHeight: {
          get: () => 1000,
        },
      });
    });

    afterAll(() => {
      divSpy.mockRestore();
      windowSpy.mockRestore();
    });

    function test(name, align, style) {
      it(name, async () => {
        render(
          <Trigger
            popupVisible
            popupAlign={align}
            popup={<strong>trigger</strong>}
            arrow
          >
            <div />
          </Trigger>,
        );

        await awaitFakeTimer();

        expect(document.querySelector('.rc-trigger-popup-arrow')).toHaveStyle(
          style,
        );
      });
    }

    // Top
    test(
      'top',
      {
        points: ['bl', 'tl'],
      },
      {
        bottom: 0,
      },
    );

    // Bottom
    test(
      'bottom',
      {
        points: ['tc', 'bc'],
      },
      {
        top: 0,
      },
    );

    // Left
    test(
      'left',
      {
        points: ['cr', 'cl'],
      },
      {
        right: 0,
      },
    );

    // Right
    test(
      'right',
      {
        points: ['cl', 'cr'],
      },
      {
        left: 0,
      },
    );

    it('not aligned', async () => {
      render(
        <Trigger
          popupVisible
          popupAlign={{
            points: ['cl', 'cr'],
            autoArrow: false,
          }}
          popup={<strong>trigger</strong>}
          arrow
        >
          <div />
        </Trigger>,
      );

      await awaitFakeTimer();

      // Not have other align style
      const { style } = document.querySelector('.rc-trigger-popup-arrow');
      expect(style.position).toBeTruthy();
      expect(style.left).toBeFalsy();
      expect(style.right).toBeFalsy();
      expect(style.top).toBeFalsy();
      expect(style.bottom).toBeFalsy();
    });

    it('arrow classname', async () => {
      render(
        <Trigger
          popupVisible
          popupAlign={{
            points: ['cl', 'cr'],
            autoArrow: false,
          }}
          popup={<strong>trigger</strong>}
          arrow={{
            className: 'abc',
          }}
        >
          <div />
        </Trigger>,
      );

      await awaitFakeTimer();

      const arrowDom = document.querySelector('.rc-trigger-popup-arrow');
      expect(arrowDom.classList.contains('abc')).toBeTruthy();
    });

    it('arrow style', async () => {
      render(
        <Trigger
          popupVisible
          popupAlign={{
            points: ['cl', 'cr'],
            autoArrow: false,
          }}
          popup={<strong>trigger</strong>}
          arrow={{
            style: {
              color: 'red',
              backgroundColor: 'blue',
            },
          }}
        >
          <div />
        </Trigger>,
      );

      await awaitFakeTimer();

      const arrowDom = document.querySelector('.rc-trigger-popup-arrow');
      expect(arrowDom).toHaveStyle({
        color: 'rgb(255, 0, 0)',
        backgroundColor: 'rgb(0, 0, 255)',
      });
    });

    it('arrow style should merge with align style', async () => {
      render(
        <Trigger
          popupVisible
          popupAlign={{
            points: ['cl', 'cr'],
            autoArrow: true,
          }}
          popup={<strong>trigger</strong>}
          arrow={{
            style: {
              color: 'red',
              backgroundColor: 'blue',
            },
          }}
        >
          <div />
        </Trigger>,
      );

      await awaitFakeTimer();

      const arrowDom = document.querySelector('.rc-trigger-popup-arrow');
      // Should have both align style (left: 0) and custom style
      expect(arrowDom).toHaveStyle({
        left: 0,
        color: 'rgb(255, 0, 0)',
        backgroundColor: 'rgb(0, 0, 255)',
      });
    });
  });

  it('content', async () => {
    render(
      <Trigger
        popupVisible
        popupAlign={{
          points: ['cl', 'cr'],
          autoArrow: false,
        }}
        popup={<strong>trigger</strong>}
        arrow={{
          content: <span className="my-content" />,
        }}
      >
        <div />
      </Trigger>,
    );

    await awaitFakeTimer();

    expect(document.querySelector('.my-content')).toBeTruthy();
  });
});
