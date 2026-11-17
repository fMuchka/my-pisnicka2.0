import { useEffect, useState } from 'react';

/**
 * How many pixels of the layout viewport's bottom the on-screen keyboard covers while `active`.
 * Mobile browsers shrink only the visual viewport for the keyboard, so `position: fixed; bottom: 0`
 * content ends up behind it.
 */
export function useKeyboardInset(active: boolean) {
  const [inset, setInset] = useState(0);

  useEffect(() => {
    const viewport = window.visualViewport;
    if (!active || !viewport) return;

    const update = () => {
      setInset(Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop));
    };

    update();
    viewport.addEventListener('resize', update);
    viewport.addEventListener('scroll', update);

    return () => {
      viewport.removeEventListener('resize', update);
      viewport.removeEventListener('scroll', update);
      setInset(0);
    };
  }, [active]);

  return inset;
}
