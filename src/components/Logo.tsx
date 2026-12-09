interface LogoProps {
  variant?: 'light' | 'dark';
  size?: 'sm' | 'md';
}

const BRAND_LOGO_SRC = '/assets/aistudio/file_000000002bec821090b1e6f99562a6ed_cc938852.webp';

export function Logo({ variant = 'dark', size = 'md' }: LogoProps) {
  const heightClass = size === 'sm' ? 'h-7' : 'h-9';

  if (variant === 'light') {
    return (
      <span className="inline-flex items-center rounded-lg bg-white px-3 py-1.5 whitespace-nowrap shrink-0 select-none">
        <img
          src={BRAND_LOGO_SRC}
          alt="Tuavaga.site"
          className={`${heightClass} w-auto object-contain`}
        />
      </span>
    );
  }

  return (
    <span className="inline-flex items-center whitespace-nowrap shrink-0 select-none">
      <img
        src={BRAND_LOGO_SRC}
        alt="Tuavaga.site"
        className={`${heightClass} w-auto object-contain`}
      />
    </span>
  );
}
