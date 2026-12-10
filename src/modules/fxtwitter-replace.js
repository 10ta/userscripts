/*
 * Turn the timestamp link of X / Twitter posts (the post's permalink) into an
 * fxtwitter.com link without tracking parameters:
 *
 * - Plain left click (or Enter) on the timestamp copies the fxtwitter link and
 *   floats a small "copied" bubble next to it, instead of opening the post.
 * - The href itself is rewritten just in time (pointer / focus), so "Copy link
 *   address", middle-click, Ctrl/Cmd-click and dragging also give the fxtwitter URL.
 * No DOM scanning or observers: everything reacts to events on the timestamp link.
 *
 * Robustness notes (earlier versions silently did nothing once X changed its markup):
 * - Elements are recognised by duck typing, not `instanceof Element`: in Firefox
 *   the script can run in a sandbox whose Element is not the page's.
 * - Listeners sit on window in the capture phase, the earliest point an event
 *   can be seen, so no page handler can stop or navigate it first.
 * - Copying tries the page Clipboard API (inside the click, so it has user
 *   activation), then GM_setClipboard. The bubble only says "copied" when one
 *   of them did; otherwise it says it failed and the reason goes to the console.
 * - The bubble is styled inline and animated with the Web Animations API, so it
 *   does not depend on GM_addStyle reaching the page.
 */
const FX_HOST = 'fxtwitter.com';
const STATUS_PATH = /^\/([^/]+)\/status\/(\d+)/;
const STATUS_ONLY = /^\/[^/]+\/status\/\d+\/?$/;

function toFx(href) {
  let url;
  try { url = new URL(href); } catch { return null; }
  const m = url.pathname.match(STATUS_PATH);
  return m ? `https://${FX_HOST}/${m[1]}/status/${m[2]}` : null;
}

register({
  id: 'fxtwitter-link',
  name: '点时间戳复制 fxtwitter 链接',
  description: 'Click a post timestamp on X/Twitter to copy its fxtwitter.com link (tracking parameters removed).',
  enabledByDefault: true,
  match: [/(^|\.)x\.com$/, /(^|\.)twitter\.com$/],
  run(ctx) {
    // The post's timestamp link. X used to wrap it in <time>; since late 2026 it is
    // a bare text link to /<user>/status/<id>. Other links to that exact URL
    // ("Show more", "Show this thread", ...) have no digits, and media links have
    // a longer path (/photo/1, /analytics, /quotes), so a short text with a digit
    // ("12:13 AM · Nov 4, 2025", "5h", "11月4日") marks the timestamp.
    const timestampLink = e => {
      const t = e.target;
      const a = t && typeof t.closest === 'function' ? t.closest('a[href]') : null;
      if (!a) return null;
      if (a.querySelector('time')) return a;
      let path;
      try { path = new URL(a.href).pathname; } catch { return null; }
      if (!STATUS_ONLY.test(path) || a.querySelector('img, svg, video')) return null;
      const text = a.textContent.trim();
      return text.length <= 60 && /\d/.test(text) ? a : null;
    };

    const rewrite = e => {
      const a = timestampLink(e);
      const fx = a && toFx(a.href);
      if (fx && a.href !== fx) a.setAttribute('href', fx);
    };
    for (const type of ['pointerover', 'focusin', 'contextmenu', 'mousedown']) {
      window.addEventListener(type, rewrite, true);
    }

    const copy = async text => {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (err) {
        ctx.log('navigator.clipboard failed, trying GM_setClipboard', err);
      }
      try {
        GM_setClipboard(text, 'text');
        return true;
      } catch (err) {
        console.error('[toolkit:fxtwitter-link] GM_setClipboard failed', err);
        return false;
      }
    };

    // Small bubble above the clicked point that floats up and fades out.
    let bubble;
    const float = (text, ok, x, y) => {
      if (bubble) bubble.remove();
      bubble = document.createElement('div');
      bubble.textContent = text;
      Object.assign(bubble.style, {
        position: 'fixed',
        left: `${Math.min(Math.max(x, 90), innerWidth - 90)}px`,
        top: `${Math.max(y - 10, 40)}px`,
        zIndex: '2147483647',
        padding: '6px 12px',
        borderRadius: '999px',
        background: ok ? 'rgb(0, 186, 124)' : 'rgb(244, 33, 46)',
        color: '#fff',
        font: '600 13px/1.4 system-ui, -apple-system, "Segoe UI", sans-serif',
        whiteSpace: 'nowrap',
        boxShadow: '0 4px 14px rgba(0, 0, 0, .35)',
        pointerEvents: 'none',
        transform: 'translate(-50%, -100%)',
      });
      document.documentElement.appendChild(bubble);
      const el = bubble;
      el.animate([
        { opacity: 0, transform: 'translate(-50%, -60%) scale(.9)' },
        { opacity: 1, transform: 'translate(-50%, -100%) scale(1)', offset: 0.15 },
        { opacity: 1, transform: 'translate(-50%, -130%)', offset: 0.75 },
        { opacity: 0, transform: 'translate(-50%, -170%)' },
      ], { duration: 1600, easing: 'ease-out', fill: 'forwards' })
        .finished.then(() => el.remove(), () => {});
    };

    window.addEventListener('click', e => {
      if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      const a = timestampLink(e);
      const fx = a && toFx(a.href);
      if (!fx) return;
      e.preventDefault();
      e.stopImmediatePropagation();

      // Mouse clicks: show at the pointer. Keyboard (Enter, detail 0): at the link.
      let { clientX: x, clientY: y } = e;
      if (!e.detail) {
        const r = a.getBoundingClientRect();
        x = r.left + r.width / 2;
        y = r.top;
      }
      copy(fx).then(ok => {
        ctx.log(ok ? 'copied' : 'copy failed', fx);
        float(ok ? '✓ 已复制 fxtwitter 链接' : '✗ 复制失败（详情见控制台）', ok, x, y);
      });
    }, true);
  },
});

/*
 * Hide the Share button in X / Twitter post action bars. Pure CSS.
 * (Its main use, copying the post link, is covered above: click the timestamp.)
 *
 * X has no data-testid on the Share button, and its aria-label depends on the UI
 * language, so it is located by position: the action right after the Bookmark
 * button (in timelines and on the post page alike). The English label is a
 * fallback in case the order changes.
 */
// Buttons other scripts build by cloning the Share button (so they carry its
// aria-label) stay visible, e.g. Twitter Media Downloader's `.tmd-down`.
const KEEP = '.tmd-down';

register({
  id: 'x-hide-share',
  name: '隐藏分享按钮',
  parent: 'fxtwitter-link',
  description: 'Hide the Share button under posts on X/Twitter.',
  enabledByDefault: true,
  match: [/(^|\.)x\.com$/, /(^|\.)twitter\.com$/],
  run(ctx) {
    ctx.addStyle(`
      [role="group"] > :has([data-testid="bookmark"], [data-testid="removeBookmark"]) + :not(${KEEP}),
      [role="group"] button[aria-label="Share post"]:not(${KEEP}, ${KEEP} *) {
        display: none !important;
      }
    `);
  },
});