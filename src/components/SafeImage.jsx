export default function SafeImage({ src, fallbackSrc = '/images/hero-hanoi-winter.jpg', alt, className = '', ...props }) {
  return (
    <img
      src={src || fallbackSrc}
      alt={alt}
      className={className}
      onError={(e) => {
        if (e.currentTarget.dataset.fallbackApplied) return;
        e.currentTarget.dataset.fallbackApplied = 'true';
        e.currentTarget.src = fallbackSrc;
      }}
      {...props}
    />
  );
}
