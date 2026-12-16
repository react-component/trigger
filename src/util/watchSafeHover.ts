import {
  getSafeHoverStartSide,
  isPointInSafeHoverArea,
  type SafeHoverPoint,
} from './safeHover';

type Listener = (safe: boolean) => void;

// The pointer can only cross one gap at a time. A parent popup can follow
// the same crossing as its child, even when they render in separate portals.
const active = new WeakMap<Document, SafeHoverMonitor>();

export interface SafeHoverMonitor {
  target: HTMLElement;
  check: () => boolean;
  leave: VoidFunction;
  subscribe: (trigger: HTMLElement, listener: Listener) => VoidFunction;
}

export const getActiveHover = (target: Element) => {
  return active.get(target?.ownerDocument);
};

const isFrame = (node: EventTarget | null) => {
  return (node as Element)?.nodeName === 'IFRAME';
};

const watchSafeHover = (
  target: HTMLElement,
  popup: HTMLElement,
  event: Pick<MouseEvent, 'clientX' | 'clientY' | 'relatedTarget'>,
): SafeHoverMonitor | null => {
  const origin: SafeHoverPoint = [event.clientX, event.clientY];
  if (
    isFrame(event.relatedTarget) ||
    !getSafeHoverStartSide(
      origin,
      target.getBoundingClientRect(),
      popup.getBoundingClientRect(),
    )
  ) {
    return null;
  }

  const doc = target.ownerDocument;
  const win = doc.defaultView;
  active.get(doc)?.leave();

  const listeners = new Set<Listener>();
  let point = origin;
  let safe = true;

  const update = (next: boolean) => {
    if (safe !== next) {
      safe = next;
      listeners.forEach((listener) => listener(safe));
    }
  };

  const check = () => {
    if (active.get(doc) === monitor) {
      update(
        isPointInSafeHoverArea(
          point,
          origin,
          target.getBoundingClientRect(),
          popup.getBoundingClientRect(),
        ),
      );
    }
    return safe;
  };

  const onMove = (e: MouseEvent) => {
    point = [e.clientX, e.clientY];
    check();
  };

  const onOut = (e: MouseEvent) => {
    if (!e.relatedTarget || isFrame(e.relatedTarget)) {
      leave();
    }
  };

  const leave = () => {
    active.delete(doc);
    doc.removeEventListener('mousemove', onMove, true);
    doc.removeEventListener('mouseout', onOut, true);
    doc.removeEventListener('mouseleave', leave);
    win?.removeEventListener('blur', leave);
    update(false);
  };

  const monitor: SafeHoverMonitor = {
    target,
    check,
    leave,
    subscribe(trigger, listener) {
      listeners.add(listener);
      listener(safe);
      return () => {
        listeners.delete(listener);
        // End the crossing if the child closes or unmounts before its parents.
        if (trigger === target && active.get(doc) === monitor) {
          leave();
        }
      };
    },
  };

  active.set(doc, monitor);
  doc.addEventListener('mousemove', onMove, true);
  doc.addEventListener('mouseout', onOut, true);
  doc.addEventListener('mouseleave', leave);
  win?.addEventListener('blur', leave);
  return monitor;
};

export default watchSafeHover;
