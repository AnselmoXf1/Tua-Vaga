import { useEffect, useRef } from 'react';

/**
 * Tag de anúncio Hilltops.
 * Usado na HomePage, JobsListPage e JobDetailPage.
 */
export function HilltopsAd() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = ref.current;
    if (!container) return;
    if (container.querySelector('script')) return;

    const s = document.createElement('script');
    s.src =
      '//repentantcold.com/bEXWVEs.d/Ggl/0BYvWycn/relmh9/uCZNUMlik/P-TvcH4zM/T/YZzIMYjSklt/NBzOgpxHNUjBMdzVMnwf';
    (s as any).settings = {};
    s.async = true;
    s.referrerPolicy = 'no-referrer-when-downgrade';
    container.appendChild(s);

    return () => {
      if (container.contains(s)) container.removeChild(s);
    };
  }, []);

  return <div ref={ref} />;
}
