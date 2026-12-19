(function () {
  const SEL = 'iframe#miaoda-html-comment, iframe[src*="comment.doubao.link"]';
  const MATCH = (el) =>
    el && el.tagName === 'IFRAME' &&
    (el.id === 'miaoda-html-comment' ||
     (el.getAttribute && (el.getAttribute('src') || '').includes('comment.doubao.link')));

  // 1. 立即清除
  const kill = () => document.querySelectorAll(SEL).forEach(el => el.remove());

  // 2. 拦截插入 —— 尽量不让它进 DOM（防闪烁）
  const origAppend = Node.prototype.appendChild;
  Node.prototype.appendChild = function (n) {
    if (MATCH(n)) return n;
    return origAppend.call(this, n);
  };
  const origInsert = Node.prototype.insertBefore;
  Node.prototype.insertBefore = function (n, ref) {
    if (MATCH(n)) return n;
    return origInsert.call(this, n, ref);
  };

  // 3. 拦截 src 赋值 —— 处理"先插空 iframe 再设 src"的情况
  try {
    const d = Object.getOwnPropertyDescriptor(HTMLIFrameElement.prototype, 'src');
    Object.defineProperty(HTMLIFrameElement.prototype, 'src', {
      configurable: true,
      get() { return d.get.call(this); },
      set(v) {
        if (typeof v === 'string' && v.includes('comment.doubao.link')) return;
        d.set.call(this, v);
      },
    });
  } catch (e) {}

  // 4. 观察者兜底 —— 覆盖 innerHTML / insertAdjacentHTML / 框架注入 / 路由重挂
  new MutationObserver(kill).observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['src', 'id'],
  });

  // 5. 低频兜底 —— 防观察者漏网（如 shadow、异常递归）
  setInterval(kill, 300);

  // 6. 立即执行 + DOM 就绪后再执行
  kill();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', kill);
  }
})();