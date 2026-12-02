/**
 * Smooth wheel scrolling, like the source Surface pages (Lenis, default settings): each wheel
 * step moves a target and the page eases towards it, covering 1 - e^(-6·t) of the remaining
 * distance (about 9% per 60fps frame; a 100px notch glides for roughly 0.9s).
 *
 * Only the mouse wheel / trackpad is smoothed. Touch, keyboard, scrollbar dragging, find-in-page
 * and scripted scrolls (scrollIntoView) stay native; a wheel turn over something that scrolls on
 * its own (an open menu, a dialog, a scrolling list), a horizontal or pinch-zoom gesture, or a
 * page whose scrolling is locked (an open drawer) is left to the browser. Off when the user
 * prefers reduced motion.
 */

const LAMBDA = 6; // per second: Lenis' lerp 0.1 at 60fps
const LINE_HEIGHT = 40; // px per wheel "line" (deltaMode 1, e.g. Firefox)

let target = null;
let current = 0;
let lastSet = null;
let lastTime = 0;
let frame = 0;

const maxScroll = () => document.documentElement.scrollHeight - window.innerHeight;
const clamp = (v) => Math.min(Math.max(v, 0), Math.max(maxScroll(), 0));

function stop() {
  cancelAnimationFrame(frame);
  frame = 0;
  target = null;
  lastSet = null;
}

function step(now) {
  // something else moved the page (scrollbar, keyboard, scrollIntoView): let it win
  if (lastSet !== null && Math.abs(window.scrollY - lastSet) > 2) {
    stop();
    return;
  }
  // the first frame of a glide counts as one 60fps frame (its timestamp can predate the wheel
  // event); later frames use the real frame time, capped after a stall
  const dt = lastTime ? Math.min(Math.max((now - lastTime) / 1000, 0), 0.1) : 1 / 60;
  lastTime = now;
  current += (target - current) * (1 - Math.exp(-LAMBDA * dt));
  if (Math.abs(target - current) < 0.5) current = target;
  window.scrollTo({ top: current, behavior: 'instant' });
  // remember where we put the page without reading it back (a read here would force layout)
  lastSet = current;
  if (current === target) stop();
  else frame = requestAnimationFrame(step);
}

const locked = () => [document.documentElement, document.body]
  .some((el) => /hidden|clip/.test(getComputedStyle(el).overflowY));

/* does an element between the pointer and the page scroll on its own in this direction? */
function scrollsInside(node, dy) {
  for (let el = node; el && el !== document.body && el !== document.documentElement;
    el = el.parentElement) {
    if (el.tagName === 'DIALOG' || el.hasAttribute('data-smooth-scroll-prevent')) return true;
    if (el.scrollHeight > el.clientHeight + 1) {
      const { overflowY } = getComputedStyle(el);
      if (/auto|scroll/.test(overflowY)) {
        const room = dy > 0
          ? el.scrollHeight - el.clientHeight - el.scrollTop > 1
          : el.scrollTop > 1;
        if (room) return true;
      }
    }
  }
  return false;
}

function onWheel(e) {
  if (e.defaultPrevented || e.ctrlKey || e.metaKey) return;
  if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
  let dy = e.deltaY;
  if (e.deltaMode === 1) dy *= LINE_HEIGHT;
  else if (e.deltaMode === 2) dy *= window.innerHeight;
  if (!dy || locked() || scrollsInside(e.target, dy)) return;
  e.preventDefault();
  if (target === null) {
    current = window.scrollY;
    target = current;
  }
  target = clamp(target + dy);
  if (!frame) {
    lastTime = 0;
    lastSet = null;
    frame = requestAnimationFrame(step);
  }
}

export default function initSmoothScroll() {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reduced.matches || window.smoothScrollReady) return;
  window.smoothScrollReady = true;
  window.addEventListener('wheel', onWheel, { passive: false });
  reduced.addEventListener('change', () => {
    if (!reduced.matches) return;
    stop();
    window.removeEventListener('wheel', onWheel);
  });
}
