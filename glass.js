// Source: https://reactbits.dev
(() => {
  const glass = document.querySelector('.glass-surface');
  if (!glass) return;
  const borderWidth = 0.07, brightness = 50, opacity = 0.93, blur = 11, mixBlendMode = 'difference';

  const ua = navigator.userAgent;
  const probe = document.createElement('div');
  probe.style.backdropFilter = 'url(#glass-filter)';
  const svg = !(/Safari/.test(ua) && !/Chrome/.test(ua)) && !/Firefox/.test(ua) && probe.style.backdropFilter !== '';
  glass.classList.add(svg ? 'glass-surface--svg' : 'glass-surface--fallback');
  if (!svg) return;

  const image = glass.querySelector('feImage');
  function draw() {
    const { width: w, height: h } = glass.getBoundingClientRect();
    if (!w || !h) return;
    const r = parseFloat(getComputedStyle(glass).borderTopLeftRadius) || 0;
    const edge = Math.min(w, h) * (borderWidth * 0.5);
    const map = `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="red" x1="100%" y1="0%" x2="0%" y2="0%"><stop offset="0%" stop-color="#0000"/><stop offset="100%" stop-color="red"/></linearGradient>
        <linearGradient id="blue" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="#0000"/><stop offset="100%" stop-color="blue"/></linearGradient>
        <filter id="soft" filterUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="${blur}"/></filter>
      </defs>
      <rect x="0" y="0" width="${w}" height="${h}" fill="black"/>
      <rect x="0" y="0" width="${w}" height="${h}" rx="${r}" fill="url(#red)"/>
      <rect x="0" y="0" width="${w}" height="${h}" rx="${r}" fill="url(#blue)" style="mix-blend-mode: ${mixBlendMode}"/>
      <rect x="${edge}" y="${edge}" width="${w - edge * 2}" height="${h - edge * 2}" rx="${r}" fill="hsl(0 0% ${brightness}% / ${opacity})" filter="url(#soft)"/>
    </svg>`;
    image.setAttribute('href', `data:image/svg+xml,${encodeURIComponent(map)}`);
  }
  new ResizeObserver(draw).observe(glass);
})();
