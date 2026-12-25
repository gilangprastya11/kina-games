// A button only a grown-up will manage: it has to be held for 1.5 seconds.
export function holdButton(text, action) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'for-parents';
  b.style.isolation = 'isolate';
  b.textContent = text;
  let timer;
  const start = () => {
    b.classList.add('holding');
    clearTimeout(timer);
    timer = setTimeout(() => {
      stop();
      action();
    }, 1500);
  };
  const stop = () => {
    clearTimeout(timer);
    b.classList.remove('holding');
  };
  b.addEventListener('pointerdown', start);
  for (const e of ['pointerup', 'pointerleave', 'pointercancel', 'blur', 'keyup'])
    b.addEventListener(e, stop);
  b.addEventListener('keydown', (e) => {
    if (!e.repeat && (e.key === 'Enter' || e.key === ' ')) start();
  });
  return b;
}
