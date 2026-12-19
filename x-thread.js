/* Genuine X-hosted cards: progressive loading, per-post retries, and a complete
   alternative reader. A failure never removes any successfully rendered card. */
(() => {
  const section = document.getElementById('x-thread');
  const list = document.getElementById('native-x-thread');
  const alternate = document.getElementById('x-thread-alternative');
  const status = document.getElementById('x-thread-status');
  if (!section || !list || !alternate || !status) return;
  const slots = [...list.querySelectorAll('.native-x-post')];
  if (!slots.length) return;
  const reader = alternate.querySelector('iframe[data-reader-src]');
  const trustedOrigins = new Set(['https://platform.twitter.com', 'https://platform.x.com']);
  const frames = new Map(), entries = new Map();
  const probes = slots.slice(0, 3);
  const retryAll = document.createElement('button');
  retryAll.type = 'button';
  retryAll.className = 'x-retry-all';
  retryAll.textContent = 'Retry X posts';
  retryAll.hidden = true;
  status.after(retryAll);
  let remainingStarted = false, observer;
  function showReader() {
    alternate.open = true;
    if (reader && !reader.getAttribute('src')) reader.src = reader.dataset.readerSrc;
  }
  alternate.open = false;
  alternate.addEventListener('toggle', () => {
    if (alternate.open && reader && !reader.getAttribute('src')) reader.src = reader.dataset.readerSrc;
  });
  list.hidden = false;
  status.hidden = false;
  status.textContent = 'Loading original X posts…';
  function refreshStatus() {
    const all = [...entries.values()];
    const countReady = all.filter(e => e.state === 'ready').length;
    const countFailed = all.filter(e => e.state === 'failed').length;
    const initialFailed = probes.every(slot => entries.get(slot)?.state === 'failed');
    if (!countReady && initialFailed && !remainingStarted) {
      // Only hide the empty probe list; do not remove frames or reject a late X response.
      list.hidden = true;
      status.hidden = false;
      status.textContent = 'X has not loaded the initial posts. The complete thread is shown in the alternative reader below.';
      retryAll.hidden = false;
      showReader();
    } else {
      list.hidden = false;
      retryAll.hidden = true;
      status.hidden = !!countReady && !countFailed;
      status.textContent = countReady
        ? 'Some X posts did not load. The other posts remain visible; retry individual posts or use the complete alternative reader.'
        : 'Loading original X posts…';
    }
  }
  function beginRemaining() {
    if (remainingStarted) return;
    remainingStarted = true;
    list.classList.add('native-x-thread-ready');
    if ('IntersectionObserver' in window) {
      observer = new IntersectionObserver(items => {
        for (const item of items) if (item.isIntersecting) {
          observer.unobserve(item.target);
          start(item.target);
        }
      }, {rootMargin:'500px 0px'});
      for (const slot of slots.slice(probes.length)) observer.observe(slot);
    } else {
      // Older browsers: all posts still have their official X frames.
      for (const slot of slots.slice(probes.length)) start(slot);
    }
  }
  function ready(entry) {
    if (entries.get(entry.slot) !== entry || entry.state === 'ready') return;
    clearTimeout(entry.timer);
    entry.state = 'ready';
    entry.slot.classList.remove('x-post-failed');
    entry.slot.classList.add('x-post-ready');
    entry.slot.querySelector('.native-x-placeholder')?.remove();
    entry.slot.querySelector('.x-post-failure')?.remove();
    beginRemaining();
    refreshStatus();
  }
  function failed(entry, confirmed = false) {
    if (entries.get(entry.slot) !== entry || entry.state === 'failed') return;
    // A timeout cannot invalidate a card that has already rendered or provided its dimensions.
    if (entry.state === 'ready' && (!confirmed || entry.rendered)) return;
    clearTimeout(entry.timer);
    entry.state = 'failed';
    entry.slot.classList.remove('x-post-ready');
    entry.slot.classList.add('x-post-failed');
    entry.slot.querySelector('.native-x-placeholder')?.remove();
    const box = document.createElement('div');
    box.className = 'x-post-failure';
    const message = document.createElement('p');
    message.textContent = 'Post ' + (entry.index + 1) + ' could not be loaded.';
    const retry = document.createElement('button');
    retry.type = 'button'; retry.className = 'x-retry-post'; retry.textContent = 'Retry post';
    retry.addEventListener('click', () => start(entry.slot, true));
    const direct = document.createElement('a');
    direct.href = 'https://x.com/naval/status/' + entry.id;
    direct.textContent = 'View original on X';
    box.append(message, retry, direct);
    entry.slot.append(box);
    // Keep a timed-out frame alive, allowing a genuine late rendering signal to restore this post.
    refreshStatus();
  }
  function start(slot, retry = false) {
    const previous = entries.get(slot);
    if (previous && !retry) return;
    if (previous) {
      clearTimeout(previous.timer);
      frames.delete(previous.iframe.contentWindow);
      previous.iframe.remove();
      previous.slot.querySelector('.x-post-failure')?.remove();
    }
    const index = Number(slot.dataset.postNumber) - 1;
    const id = slot.dataset.postId;
    if (!/^\d{18,20}$/.test(id)) return;
    slot.classList.remove('x-post-failed','x-post-ready');
    if (!slot.querySelector('.native-x-placeholder')) {
      const placeholder = document.createElement('p');
      placeholder.className = 'native-x-placeholder'; placeholder.textContent = 'Loading post…';
      placeholder.setAttribute('aria-hidden','true'); slot.append(placeholder);
    }
    const iframe = document.createElement('iframe');
    const embedId = 'naval-embed-' + id;
    iframe.id = embedId;
    iframe.title = 'Original X post ' + (index + 1) + ' by Naval Ravikant';
    iframe.className = 'native-x-frame';
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';
    iframe.setAttribute('sandbox','allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox');
    iframe.setAttribute('scrolling','auto');
    iframe.allowFullscreen = true;
    const url = new URL('https://platform.twitter.com/embed/Tweet.html');
    for (const [k,v] of Object.entries({id,embedId,theme:'light',lang:'en',dnt:'true',hideThread:'true',hideMedia:'false'})) url.searchParams.set(k,v);
    slot.append(iframe);
    const entry = {slot,iframe,index,id,embedId,state:'pending',rendered:false,timer:null};
    entries.set(slot,entry);
    frames.set(iframe.contentWindow,entry);
    iframe.addEventListener('error',()=>failed(entry),{once:true});
    entry.timer = setTimeout(()=>failed(entry),20000);
    iframe.src = url.href;
    refreshStatus();
  }
  retryAll.addEventListener('click', () => {
    for (const slot of probes) if (entries.get(slot)?.state === 'failed') start(slot, true);
  });
  window.addEventListener('message', event => {
    if (!trustedOrigins.has(event.origin)) return;
    const entry = frames.get(event.source);
    if (!entry || entries.get(entry.slot) !== entry) return;
    let message=event.data;
    if (typeof message==='string') { try { message=JSON.parse(message); } catch { return; } }
    const rpc=message && message['twttr.embed'];
    if (!rpc || (rpc.id && rpc.id!==entry.embedId)) return;
    const detail=Array.isArray(rpc.params) ? rpc.params[0] || {} : {};
    if (rpc.method==='twttr.private.no_results') { failed(entry, true); return; }
    if (rpc.method==='twttr.private.resize') {
      const height=Number(detail.height);
      if (Number.isFinite(height) && height>=80 && height<=1800) {
        entry.iframe.style.height=Math.ceil(height)+8+'px';
        entry.iframe.setAttribute('scrolling','no');
        // Real X frames may report their content height without a separate rendered event.
        ready(entry);
      }
    }
    if (rpc.method==='twttr.private.rendered') { entry.rendered = true; ready(entry); }
  });
  for (const slot of probes) start(slot);
})();
