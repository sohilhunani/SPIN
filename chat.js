/* VTH Spin: live AI chat (global feature G1). Front-end mock, saved in localStorage.
   Pages set window.VTHCHAT = {ctx:'public'|'staff', user:{name,email}|null} before loading this file.
   Handed-over chats are written to localStorage 'vthSpinDemo'.chats, where the staff portal lists them. */
(function(){
  const CFG = window.VTHCHAT || {ctx:'public'};
  const CTX = CFG.ctx === 'staff' ? 'staff' : 'public';
  const KEY = 'vthChat_' + CTX, STORE = 'vthSpinDemo';
  const PROJECT = 'VTH Spin';

  const TOPICS = CTX === 'staff'
    ? ['How do I send a code?', 'Set the odds', 'Recurring spins']
    : ['How do I get a code?', 'How does the spin work?', 'How do I claim my prize?'];

  const ANSWERS = CTX === 'staff' ? [
    [/odds|chance|probab|weight/i, 'Go to Reward settings and press “Set the odds”. Type each prize’s chance; they must add up to 100%. Use “Test spin the wheel” to try it. Test spins aren’t recorded.'],
    [/recurr|repeat|schedul|every (day|week|month)/i, 'Go to Recurring spins → New recurring plan. Choose days, weeks or months, then how many. Each new code is emailed with the Recurring spin email template.'],
    [/request/i, 'Spin requests lists clients who pressed “Request a code”. Press Send code to create and email their code in one step, or decline the request.'],
    [/order|reorder|drag|colou?r|arrow/i, 'On Reward settings, drag a prize card (or use its arrows) to move it. The colours stay in the same pattern round the wheel, so a prize takes the colour of its new spot.'],
    [/send|generat|creat|new code|make a code|code/i, 'Press “Generate spin code” at the top right. Add the client’s name and email, choose 1 or 2 spins, and the code is emailed straight away.'],
    [/template|email/i, 'Email templates holds every email the system sends. Edit the subject, message and sign-off and see a live preview.'],
    [/prompt/i, 'Prompts lists the AI instructions this chat uses. Editing one saves a new version, and you can restore an older one.']
  ] : [
    [/claim|accept|prize|reward|deliver|receive/i, 'After your spin, press Accept. You’ll get a reference number and a confirmation email, and the VTH team will contact you to arrange your reward.'],
    [/used|expired|invalid|not work|doesn.?t work|error|wrong/i, 'Each code works once. If yours says it’s used or expired, press “Talk to a person” and the team will check it for you.'],
    [/term|rule|privacy|data|gdpr/i, 'You can read the Terms & Conditions, Prize Rules and Privacy notice from the links next to the tick box and in the footer.'],
    [/two spins|2 spins|second spin|spin again/i, 'Some codes give two spins. Your second spin replaces the first prize, so you choose which one to keep.'],
    [/code|get one|request/i, 'Codes come from your VTH advisor. No code yet? Press “Request a code” under the code box and the team will email you one.'],
    [/spin|work|wheel|how/i, 'Enter your code, tick the box to agree to the Terms, then press SPIN. Every slice is a prize, hidden until the wheel lands on it.']
  ];
  const PRIORITY = /urgent|emergency|asap|complain|safeguard|unsafe|danger|abuse|harm|hurt|neglect|worrying|worried about|disclos|child in my care|self.?harm|suicid|bully/i;
  const DANGER = 'If anyone is in immediate danger, call 999.';

  /* ---------- state ---------- */
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || null } catch (_) { return null } };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)) } catch (_) {} };
  const getStore = () => { try { return JSON.parse(localStorage.getItem(STORE)) || {} } catch (_) { return {} } };
  const setStore = p => { try { localStorage.setItem(STORE, JSON.stringify(Object.assign(getStore(), p))) } catch (_) {} };
  const fresh = () => ({ open: false, stage: 'ai', msgs: [{ f: 'bot', t: `Hi! I’m the ${PROJECT} assistant. How can I help?`, at: Date.now(), chips: true }], hand: null, name: '', email: '', phone: '', step: null, topic: '', prio: false });
  let S = load() || fresh();

  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const inHours = () => { // Mon–Fri 9–5, UK time (Europe/London)
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', weekday: 'short', hour: 'numeric', hourCycle: 'h23' }).formatToParts(new Date()).map(x => [x.type, x.value]));
    const h = +p.hour; return !['Sat', 'Sun'].includes(p.weekday) && h >= 9 && h < 17 };
  const isPhone = () => innerWidth < 600;

  /* ---------- styles ---------- */
  const css = `
.vc-l{position:fixed;right:20px;bottom:20px;z-index:90;width:56px;height:56px;border-radius:50%;background:var(--violet,#6C4CF1);color:#fff;border:2.5px solid var(--ink,#17142B);box-shadow:3px 3px 0 var(--ink,#17142B);display:grid;place-items:center;cursor:pointer;transition:transform .2s,bottom .2s}
.vc-l:hover{transform:translateY(-2px)}
.vc-l svg{width:26px;height:26px}
.vc-l .dot{position:absolute;top:2px;right:2px;width:14px;height:14px;border-radius:50%;background:var(--mint,#3DDC97);border:2.5px solid var(--ink,#17142B)}
.vc-l[hidden]{display:none}
.vc-p{position:fixed;right:20px;bottom:20px;z-index:91;width:380px;height:560px;max-height:calc(100vh - 40px);display:flex;flex-direction:column;background:var(--paper,#FFFDF9);border:2.5px solid var(--ink,#17142B);border-radius:22px;box-shadow:5px 5px 0 var(--ink,#17142B);overflow:hidden;font:400 .92rem/1.45 var(--sans,system-ui,sans-serif);color:var(--ink,#17142B)}
.vc-p[hidden]{display:none}
.vc-h{display:flex;align-items:center;gap:10px;padding:13px 12px 13px 16px;background:var(--violet,#6C4CF1);color:#fff;border-bottom:2.5px solid var(--ink,#17142B)}
.vc-h .av{width:36px;height:36px;border-radius:50%;background:var(--yellow,#FFD23F);color:var(--ink,#17142B);border:2px solid var(--ink,#17142B);display:grid;place-items:center;flex:none}
.vc-h .av svg{width:18px;height:18px}
.vc-h b{display:block;font:800 1rem/1.15 var(--display,system-ui,sans-serif)}
.vc-h .pr{display:inline-block;margin-left:6px;vertical-align:2px;font:800 .66rem/1 var(--sans,system-ui);letter-spacing:.04em;text-transform:uppercase;background:var(--coral,#FF7A59);color:var(--ink,#17142B);border:1.5px solid var(--ink,#17142B);border-radius:999px;padding:3px 7px}
.vc-h .pr[hidden]{display:none}
.vc-h small{display:flex;align-items:center;gap:6px;font-size:.76rem;opacity:.92}
.vc-h small i{width:8px;height:8px;border-radius:50%;background:var(--mint,#3DDC97);display:inline-block}
.vc-h .bt{margin-left:auto;display:flex;gap:4px}
.vc-h button{width:40px;height:40px;border-radius:10px;display:grid;place-items:center;color:#fff;background:none;border:0;cursor:pointer}
.vc-h button:hover{background:rgba(255,255,255,.16)}
.vc-h button svg{width:18px;height:18px}
.vc-m{flex:1;overflow-y:auto;padding:16px 14px;display:flex;flex-direction:column;gap:10px;background:var(--lav,#F6F3FF)}
.vc-b{max-width:84%;padding:10px 13px;border-radius:16px;border:2px solid var(--ink,#17142B);white-space:pre-wrap;word-wrap:break-word}
.vc-b.bot{background:#fff;align-self:flex-start;border-bottom-left-radius:5px}
.vc-b.staff{background:var(--mint-l,#D4F7E7);align-self:flex-start;border-bottom-left-radius:5px}
.vc-b.user{background:var(--violet,#6C4CF1);color:#fff;align-self:flex-end;border-bottom-right-radius:5px}
.vc-b .who{display:block;font:700 .7rem/1.2 var(--sans,system-ui);letter-spacing:.04em;text-transform:uppercase;opacity:.75;margin-bottom:3px}
.vc-s{align-self:center;text-align:center;font-size:.78rem;color:var(--muted,#575070);max-width:90%}
.vc-c{display:flex;flex-wrap:wrap;gap:7px}
.vc-c button{font:600 .82rem/1.2 var(--sans,system-ui);padding:9px 12px;min-height:40px;border-radius:999px;border:2px solid var(--ink,#17142B);background:#fff;color:var(--ink,#17142B);cursor:pointer}
.vc-c button:hover{background:var(--yellow-l,#FFF4C7)}
.vc-c button.p{background:var(--yellow,#FFD23F)}
.vc-t{display:flex;gap:4px;padding:12px 14px;background:#fff;border:2px solid var(--ink,#17142B);border-radius:16px;border-bottom-left-radius:5px;align-self:flex-start}
.vc-t i{width:7px;height:7px;border-radius:50%;background:var(--muted,#575070);animation:vcd 1s infinite}
.vc-t i:nth-child(2){animation-delay:.15s}.vc-t i:nth-child(3){animation-delay:.3s}
@keyframes vcd{0%,60%,100%{opacity:.3;transform:none}30%{opacity:1;transform:translateY(-3px)}}
.vc-f{background:#fff;border:2px solid var(--ink,#17142B);border-radius:16px;padding:12px;display:grid;gap:8px;align-self:stretch}
.vc-f label{font:700 .78rem/1.2 var(--sans,system-ui)}
.vc-f input{width:100%;border:2px solid var(--ink,#17142B);border-radius:10px;padding:9px 11px;font:inherit;background:#fff;color:inherit}
.vc-f .err{color:#A63A1C;font-size:.78rem;min-height:1em}
.vc-btn{font:700 .86rem/1 var(--sans,system-ui);padding:11px 14px;min-height:42px;border-radius:999px;border:2px solid var(--ink,#17142B);background:var(--coral,#FF7A59);color:var(--ink,#17142B);cursor:pointer;box-shadow:2px 2px 0 var(--ink,#17142B)}
.vc-x{display:flex;gap:8px;align-items:flex-end;padding:10px 12px;border-top:2.5px solid var(--ink,#17142B);background:#fff}
.vc-x textarea{flex:1;resize:none;border:2px solid var(--ink,#17142B);border-radius:14px;padding:10px 12px;font:inherit;max-height:110px;min-height:44px;line-height:1.4;background:#fff;color:inherit}
.vc-x button{width:44px;height:44px;border-radius:50%;flex:none;display:grid;place-items:center;background:var(--violet,#6C4CF1);color:#fff;border:2px solid var(--ink,#17142B);cursor:pointer}
.vc-x button svg{width:18px;height:18px}
.vc-p :focus-visible,.vc-l:focus-visible{outline:3px solid var(--yellow,#FFD23F);outline-offset:2px}
.vc-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
@media (max-width:599px){
  .vc-l{right:16px;bottom:16px}
  .vc-p{inset:0;width:100%;height:100%;max-height:none;border-radius:0;border:0;box-shadow:none}
}
html.vc-lock,html.vc-lock body{overflow:hidden}
@media (prefers-reduced-motion:reduce){.vc-t i{animation:none}.vc-l{transition:none}}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  const ICON = {
    chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.9A8 8 0 1 1 21 12Z"/><path d="M8.5 11h.01M12 11h.01M15.5 11h.01"/>',
    bot: '<rect x="4" y="7" width="16" height="12" rx="3"/><path d="M12 3v4M9 12h.01M15 12h.01M9 16h6"/>',
    min: '<path d="M5 12h14"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', send: '<path d="m4 12 16-8-6 16-2-7Z"/>'
  };
  const ic = n => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n]}</svg>`;

  /* ---------- DOM ---------- */
  const L = document.createElement('button');
  L.className = 'vc-l'; L.type = 'button'; L.setAttribute('aria-label', 'Open chat'); L.setAttribute('aria-haspopup', 'dialog');
  L.innerHTML = ic('chat') + '<span class="dot" aria-hidden="true"></span>';
  const P = document.createElement('div');
  P.className = 'vc-p'; P.hidden = true; P.setAttribute('role', 'dialog'); P.setAttribute('aria-modal', 'false'); P.setAttribute('aria-labelledby', 'vcTitle');
  P.innerHTML = `<div class="vc-h"><span class="av">${ic('bot')}</span><div><b id="vcTitle">${PROJECT} Assistant<span class="pr" id="vcPrio" hidden>Priority</span></b><small><i></i>AI assistant · a person can join</small></div>
    <div class="bt"><button type="button" data-vc="min" aria-label="Minimise chat">${ic('min')}</button><button type="button" data-vc="close" aria-label="Close chat">${ic('x')}</button></div></div>
    <div class="vc-m" id="vcMsgs" aria-live="polite"></div>
    <form class="vc-x" id="vcForm"><label class="vc-sr" for="vcIn">Type your message</label><textarea id="vcIn" rows="1" placeholder="Type your message…"></textarea><button type="submit" aria-label="Send message">${ic('send')}</button></form>`;
  document.body.append(L, P);
  const M = P.querySelector('#vcMsgs'), IN = P.querySelector('#vcIn');
  let typing = false;

  /* handed-over chat: messages live in the shared store so staff replies show here */
  const rec = () => S.hand ? (getStore().chats || []).find(c => c.id === S.hand) : null;
  const allMsgs = () => { const r = rec(); return r ? r.msgs : S.msgs };

  function render() {
    const R = rec(); P.querySelector('#vcPrio').hidden = !(S.prio || (R && R.prio));
    const msgs = allMsgs();
    const last = msgs[msgs.length - 1];
    M.innerHTML = msgs.map(m => m.f === 'sys' ? `<div class="vc-s">${esc(m.t)}</div>`
      : `<div class="vc-b ${m.f}">${m.f === 'staff' ? `<span class="who">${esc(m.by || 'VTH team')}</span>` : ''}${esc(m.t)}</div>`).join('')
      + (S.stage === 'ai' && last && last.chips && !typing ? `<div class="vc-c">${TOPICS.map(t => `<button type="button" data-q="${esc(t)}">${esc(t)}</button>`).join('')}<button type="button" class="p" data-person>Talk to a person</button></div>` : '')
      + (typing ? '<div class="vc-t" aria-label="Assistant is typing"><i></i><i></i><i></i></div>' : '');
    M.querySelectorAll('[data-q]').forEach(b => b.onclick = () => ask(b.dataset.q));
    const pb = M.querySelector('[data-person]'); if (pb) pb.onclick = () => { add('user', 'Talk to a person'); handover('Talk to a person') };
    M.scrollTop = M.scrollHeight;
  }
  function add(f, t, extra) {
    const m = Object.assign({ f, t, at: Date.now() }, extra || {});
    const r = rec();
    if (r) { // after handover every message goes to the staff inbox too
      const store = getStore(), chats = store.chats || [], c = chats.find(x => x.id === S.hand);
      if (c) { c.msgs.push(m); c.last = m.at; if (f === 'user' && c.status === 'waiting') c.status = 'open'; if (f === 'user' && PRIORITY.test(t)) c.prio = true; setStore({ chats }) }
    } else S.msgs.push(m);
    save(); render();
  }
  function reply(q) {
    const hit = ANSWERS.find(a => a[0].test(q));
    typing = true; render();
    setTimeout(() => {
      typing = false;
      if (hit) add('bot', hit[1], { chips: true });
      else { add('bot', 'I’m not sure about that one. I’ll pass this to the team.'); handover(q) }
    }, 800);
  }
  function ask(q) {
    q = q.trim(); if (!q) return;
    if (S.stage === 'ask') { add('user', q); return answer(q) } // name, email, phone: one at a time
    if (!S.topic) S.topic = q;
    const urgent = PRIORITY.test(q), first = urgent && !S.prio;
    if (urgent) S.prio = true;
    add('user', q);
    if (urgent) { // Priority: hand to a person straight away, no AI answer
      if (first) add('bot', 'This sounds important, so I’m passing you to a person now. ' + DANGER);
      if (S.stage === 'ai') { S.topic = q; handover(q) }
      return;
    }
    if (S.stage === 'handed') return; // a person is handling it now
    reply(q);
  }
  function handover(q) {
    if (q && q !== 'Talk to a person') S.topic = q; else if (!S.topic || S.topic === 'Talk to a person') S.topic = (S.msgs.filter(m => m.f === 'user' && m.t !== 'Talk to a person').map(m => m.t)[0] || 'General question');
    const U = typeof CFG.user === 'function' ? CFG.user() : CFG.user;
    if (U && U.email) { S.name = U.name; S.email = U.email; connect() }
    else { S.stage = 'ask'; S.step = 'name'; add('bot', 'Of course. So the team can reply, what’s your name?'); hint(); setTimeout(() => IN.focus(), 30) }
  }
  const STEP_HINT = { name: 'Type your name…', email: 'Type your email address…', phone: 'Type your phone number…' };
  function hint() { IN.placeholder = S.stage === 'ask' ? STEP_HINT[S.step] : 'Type your message…'; IN.setAttribute('inputmode', S.stage === 'ask' && S.step === 'phone' ? 'tel' : S.stage === 'ask' && S.step === 'email' ? 'email' : 'text') }
  function answer(v) {
    if (S.step === 'name') {
      if (v.replace(/[^\p{L}]/gu, '').length < 2) return add('bot', 'Please type your name so the team knows who they’re talking to.');
      S.name = v.replace(/\s+/g, ' '); S.step = 'email'; add('bot', `Thanks, ${S.name.split(' ')[0]}. What’s your email address?`); return hint();
    }
    if (S.step === 'email') {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return add('bot', 'That doesn’t look like an email address. Please type it like name@example.com.');
      S.email = v; S.step = 'phone'; add('bot', 'And your phone number?'); return hint();
    }
    if (S.step === 'phone') {
      const d = v.replace(/\D/g, ''); // count digits only; allow a leading +, spaces, brackets and dashes
      if (!/^\+?[\d\s()\-]+$/.test(v) || d.length < 10 || d.length > 13) return add('bot', 'Please type a phone number of 10 to 13 digits. You can use +, spaces, brackets and dashes.');
      S.phone = v.replace(/\s+/g, ' '); S.step = null; connect(); hint();
    }
  }
  function connect() {
    const id = 'LC-' + Date.now().toString(36).toUpperCase().slice(-6);
    const msgs = S.msgs.concat([
      { f: 'sys', t: `Handed over to the team · ${S.name}`, at: Date.now() },
      { f: 'bot', t: `Thanks, ${S.name.split(/\s+/)[0]}. A member of the team will reply here.`, at: Date.now() + 1 }
    ]);
    if (!inHours()) msgs.push({ f: 'bot', t: 'We’re offline now; we’ll reply by email and here.', at: Date.now() + 2 });
    const store = getStore(), chats = store.chats || [];
    chats.unshift({ id, name: S.name, email: S.email, phone: S.phone || '', ctx: CTX, type: CTX === 'staff' ? 'Staff' : 'Visitor', where: CTX === 'staff' ? 'Staff portal' : 'Spin page', topic: S.topic || 'General question', prio: S.prio || msgs.some(m => m.f === 'user' && PRIORITY.test(m.t)), status: 'new', who: '', at: Date.now() - 1, last: Date.now(), msgs });
    setStore({ chats });
    S.stage = 'handed'; S.hand = id; S.msgs = []; save(); render();
  }

  /* ---------- open / close ---------- */
  function lock(on) { document.documentElement.classList.toggle('vc-lock', on && isPhone()) }
  function open() { S.open = true; save(); P.hidden = false; L.hidden = true; L.setAttribute('aria-expanded', 'true'); lock(true); render(); hint(); setTimeout(() => IN.focus(), 30) }
  function hide(reset) { S.open = false; if (reset) S = fresh(); save(); P.hidden = true; L.hidden = false; L.setAttribute('aria-expanded', 'false'); lock(false); place(); L.focus() }
  L.onclick = open;
  P.querySelector('[data-vc="min"]').onclick = () => hide(false);
  P.querySelector('[data-vc="close"]').onclick = () => hide(true);
  P.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); hide(false) } });
  P.querySelector('#vcForm').onsubmit = e => { e.preventDefault(); const v = IN.value; IN.value = ''; ask(v) };
  IN.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); P.querySelector('#vcForm').requestSubmit() } });
  window.VTHChatOpen = open;
  document.addEventListener('click', e => { const a = e.target.closest('[data-open-chat]'); if (a) { e.preventDefault(); open() } });
  addEventListener('storage', e => { if (e.key === STORE && S.hand && !P.hidden) render() });

  /* ---------- keep the launcher off the page's main buttons ---------- */
  const AVOID = (CFG.avoid || []).join(',');
  function place() {
    if (L.hidden) return;
    const base = isPhone() ? 16 : 20, size = 56, gap = 12;
    let bottom = base;
    const lx1 = innerWidth - base - size, lx2 = innerWidth - base;
    for (let k = 0; k < 3; k++) { // a few passes in case lifting meets another button
      const ly1 = innerHeight - bottom - size, ly2 = innerHeight - bottom;
      for (const el of AVOID ? document.querySelectorAll(AVOID) : []) {
        if (!el.offsetParent) continue;
        const r = el.getBoundingClientRect();
        if (r.right > lx1 - 4 && r.left < lx2 + 4 && r.bottom > ly1 - 4 && r.top < ly2 + 4) bottom = Math.max(bottom, innerHeight - r.top + gap);
      }
    }
    if (bottom > innerHeight - size - base) bottom = base; // no room above: keep the corner
    L.style.bottom = bottom + 'px';
  }
  addEventListener('scroll', place, { passive: true }); addEventListener('resize', () => { place(); lock(!P.hidden) });
  setInterval(place, 600);

  if (S.open) open(); else place();
})();
