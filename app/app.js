// 같이 읽는 성경: 모두가 같은 날 같은 본문(약 30분)을 읽고 한 줄을 남긴다. tools/make_app.py 가 app/ 로 옮긴다.
// 본문은 day/<번호>.json, 한 줄은 Supabase 의 daily_lines (supabase/daily_lines.sql). 표가 없으면 읽기만 된다.
(function () {
  var C = window.APP, root = document.getElementById('app'), $ = function (id) { return document.getElementById(id); };
  var T = {
    ko: { name: '같이 읽는 성경', other: 'English', size: '글자 크기 바꾸기', about: '약 30분', listen: '듣기', stop: '멈추기', resume: '읽던 곳으로', toLines: '남긴 한 줄 보기', prev: '어제 본문', next: '오늘 본문으로',
      loading: '본문을 불러오는 중이야.', fail: '본문을 불러오지 못했어. 잠시 뒤에 새로 고쳐 줘.', ask: '오늘 읽은 곳에서 마음에 남은 한 줄은?', hint: '본문에서 절을 누르면 그 절에 남길 수 있어.', at: '에 남겨', off: '절 빼기',
      post: '한 줄 남기기', only: '읽었다고만 남기기', login: '남기려면 Google 로그인이 필요해. 쓴 글은 그대로 둘게.', go: 'Google로 로그인', out: '로그아웃', nick: '사람들에게 보일 닉네임 (2~12자, 한번 정하면 바꿀 수 없어)', nickGo: '이 이름으로 남기기',
      count: function (n) { return n ? '함께 읽은 사람 ' + n + '명' : '아직 아무도 남기지 않았어. 첫 줄을 남겨 줘.'; }, done: '남겼어. 내일 또 같이 읽자.', mine: '이날은 이미 남겼어.', more: '더 보기', del: '지우기', sure: '한 번 더 누르면 지워져', rep: '신고', repd: '신고했어', reps: '신고 ',
      soon: '한 줄 나눔은 아직 준비 중이야.', off2: '한 줄을 불러오지 못했어. 잠시 뒤에 새로 고쳐 줘.', invite: '같이 읽자고 보내기', copied: '주소를 복사했어.', inviteText: '하루 30분, 같은 곳을 같이 읽자.', noVoice: '이 기기에는 읽어 주는 목소리가 없어.',
      taken: '이미 쓰는 닉네임이야.', badNick: '닉네임은 2~12자로 정해 줘.', link: '한 줄에는 주소를 넣을 수 없어.', err: '잘 안 됐어. 잠시 뒤에 다시 해 줘.', rec: '내 목소리로 녹음', reRec: '다시 녹음', hearMe: '내 목소리 듣기', file: '파일로 저장', recOn: ' 녹음 중', pause: '잠깐 멈추기', cont: '이어서 녹음', save: '다 읽었어', cancel: '취소', listening: '듣는 중', noMic: '마이크를 쓸 수 없어. 브라우저에서 마이크를 허용해 줘.', recFail: '녹음을 저장하지 못했어. 저장 공간을 확인해 줘.', recNote: '녹음은 이 기기에만 저장돼. 다른 사람에게는 들리지 않아.', src: '개역한글판 (대한성서공회, 1961년)', policy: '개인정보처리방침' },
    en: { name: 'Read the Bible Together', other: '한국어', size: 'Change text size', about: 'about 30 min', listen: 'Listen', stop: 'Stop', resume: 'Back to where I was', toLines: 'See what others wrote', prev: 'Yesterday', next: 'Back to today',
      loading: 'Loading the text.', fail: 'The text did not load. Please refresh in a moment.', ask: 'Which line stayed with you today?', hint: 'Tap a verse above to attach your line to it.', at: '', off: 'Remove verse',
      post: 'Share my line', only: 'Just say I read it', login: 'Sign in with Google to share. Your line will be kept.', go: 'Sign in with Google', out: 'Sign out', nick: 'Nickname others will see (2–12 characters, cannot be changed later)', nickGo: 'Share with this name',
      count: function (n) { return n ? n + (n === 1 ? ' person' : ' people') + ' read this together' : 'No one has written yet. Be the first.'; }, done: 'Shared. See you tomorrow.', mine: 'You already shared for this day.', more: 'Show more', del: 'Delete', sure: 'Tap again to delete', rep: 'Report', repd: 'Reported', reps: 'Reports ',
      soon: 'Sharing is not open yet.', off2: 'The lines did not load. Please refresh in a moment.', invite: 'Invite someone to read', copied: 'Link copied.', inviteText: 'Let’s read the same passage, 30 minutes a day.', noVoice: 'This device has no voice for reading aloud.',
      taken: 'That nickname is taken.', badNick: 'Use 2–12 characters.', link: 'Links are not allowed in a line.', err: 'That did not work. Please try again in a moment.', rec: 'Record my voice', reRec: 'Record again', hearMe: 'Hear my voice', file: 'Save as file', recOn: ' – recording', pause: 'Pause', cont: 'Resume', save: 'Done reading', cancel: 'Cancel', listening: 'Listening', noMic: 'The microphone is not available. Please allow it in your browser.', recFail: 'The recording could not be saved. Check your storage space.', recNote: 'Recordings stay on this device. No one else can hear them.', src: 'World English Bible (public domain)', policy: 'Privacy (Korean)' }
  };
  function load(s, k) { try { return JSON.parse(s.getItem(k)) || {}; } catch (e) { return {}; } }
  function save(s, k, v) { try { s.setItem(k, JSON.stringify(v)); } catch (e) {} }
  var set = load(localStorage, 'ssul-app'), draft = load(sessionStorage, 'ssul-app-draft');
  if (!T[set.lang]) set.lang = /^ko/i.test(navigator.language || 'ko') ? 'ko' : 'en';
  var t, data = null, back = 0, db = null, me = null, nick = null, admin = false, state = 'wait', rows = [], total = 0, posted = false, step = '', note = '', loadNo = 0;

  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function btn(text, cls, fn) { var b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', fn); return b; }
  function add(p) { for (var i = 1; i < arguments.length; i++) if (arguments[i]) p.appendChild(arguments[i]); return p; }
  function date() { var d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate() - back); }
  function key(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function dayNo(k) { var n = Math.round((Date.parse(k) - Date.parse(C.start)) / 864e5) % C.days; return (n + C.days) % C.days + 1; }
  function bookOf(b) { return C.books[b - 1][set.lang === 'ko' ? 0 : 1]; }
  function chName(c) { var p = c.split(':'); return bookOf(+p[0]) + ' ' + p[1] + (set.lang === 'ko' ? '장' : ''); }
  function refText(v) { var p = v.split(':'); return bookOf(+p[0]) + ' ' + p[1] + ':' + p[2]; }
  function title() {
    var a = data.ch[0], z = data.ch[data.ch.length - 1], ko = set.lang === 'ko', u = ko ? '장' : '';
    if (a.b === z.b) return bookOf(a.b) + ' ' + a.c + (a.c === z.c ? '' : '–' + z.c) + u;
    return bookOf(a.b) + ' ' + a.c + u + ' – ' + bookOf(z.b) + ' ' + z.c + u;
  }
  function keep() { save(sessionStorage, 'ssul-app-draft', draft); }

  // ── 본문 ──
  function open() {
    var k = key(date()), no = ++loadNo; hush(); data = null; rows = []; total = 0; posted = false; step = ''; note = '';
    if (draft.day !== k) draft = { day: k };
    draw();
    fetch('day/' + dayNo(k) + '.json').then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .then(function (d) { if (no !== loadNo) return; data = d; draw(); loadVoices(no); if (draft.back) { draft.back = 0; keep(); $('share').scrollIntoView(); } })
      .catch(function () { if (no === loadNo) { data = 'x'; draw(); } });
    lines(true);
  }
  function go(v) { var n = $('v' + v); if (n) n.scrollIntoView({ block: 'center' }); return n; }
  function draw() {
    t = T[set.lang]; document.documentElement.lang = set.lang; document.documentElement.dataset.size = set.size || 1; document.title = t.name;
    $('name').textContent = t.name; $('lang').textContent = t.other; $('lang').lang = set.lang === 'ko' ? 'en' : 'ko';
    $('size').textContent = set.lang === 'ko' ? '가' : 'Aa'; $('size').setAttribute('aria-label', t.size);
    var f = $('foot'), pol = el('a', '', t.policy); pol.href = 'privacy.html'; f.textContent = ''; add(f, el('p', '', t.src), add(el('p'), pol));
    root.textContent = '';
    if (!data || data === 'x') { root.appendChild(el('p', 'date', data ? t.fail : t.loading)); return; }
    var when = date().toLocaleDateString(set.lang === 'ko' ? 'ko-KR' : 'en-US', { month: 'long', day: 'numeric', weekday: 'long' });
    add(root, el('p', 'date', when + ' · ' + t.about), el('h1', '', title()));
    var acts = el('div', 'acts'), hear = btn(t.listen, 'main', function () { listen(); }); hear.id = 'hear';
    var mark = set.pos && set.pos.day === key(date()) ? set.pos.v : '';
    add(acts, hear, mark && btn(t.resume, 'text', function () { go(mark); }), btn(t.toLines, 'text', function () { $('share').scrollIntoView(); }),
      (back || key(date()) > C.start) && btn(back ? t.next : t.prev, 'text', function () { if (rec) return; back = back ? 0 : 1; open(); scrollTo(0, 0); }));
    root.appendChild(acts);
    data.ch.forEach(function (ch) {
      var head = el('h2', '', chName(ch.b + ':' + ch.c)), tools = el('div', 'row voice');
      head.id = 'h' + ch.b + ':' + ch.c; tools.id = 'r' + ch.b + ':' + ch.c; add(root, head, tools); voiceRow(ch.b + ':' + ch.c);
      ch[set.lang].forEach(function (s, i) {
        if (!s) return;
        var v = ch.b + ':' + ch.c + ':' + (i + 1), p = el('p', 'v' + (draft.verse === v ? ' on' : '')), num = el('button', '', String(i + 1));
        p.id = 'v' + v; p.dataset.c = ch.b + ':' + ch.c; num.type = 'button'; num.setAttribute('aria-label', refText(v)); num.setAttribute('aria-pressed', draft.verse === v ? 'true' : 'false');
        p.addEventListener('click', function () { if (String(getSelection())) return; pick(draft.verse === v ? '' : v); });
        add(p, num, document.createTextNode(s)); root.appendChild(p);
      });
    });
    var sec = el('section', 'share'); sec.id = 'share'; root.appendChild(sec); share();
  }
  function pick(v) {
    if (draft.verse) mark(draft.verse, false);
    draft.verse = v; keep(); if (v) mark(v, true); share();
  }
  function mark(v, on) { var p = $('v' + v); if (p) { p.classList.toggle('on', on); p.firstChild.setAttribute('aria-pressed', String(on)); } }

  // ── 듣기: 녹음한 장은 내 목소리로, 나머지는 기기의 목소리로 한 절씩 ──
  var run = 0, talking = false, au = new Audio();
  var HUSH = 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQIAAACAgA==';
  function unmark() { var n = document.querySelector('.now'); if (n) n.classList.remove('now'); }
  function hush() { run++; talking = false; au.onended = au.onerror = null; au.pause(); if (window.speechSynthesis) speechSynthesis.cancel(); unmark(); var h = $('hear'); if (h) h.textContent = t.listen; if (!rec) bar(); }
  function listen(only) {
    if (rec) return;
    if (talking && !only) { hush(); return; }
    hush();
    var S = window.speechSynthesis, all = S ? S.getVoices().filter(function (v) { return v.lang.slice(0, 2).toLowerCase() === set.lang; }) : [];
    var can = S && (!S.getVoices().length || all.length), list = [].slice.call(document.querySelectorAll('.v'));
    if (only) list = list.filter(function (p) { return p.dataset.c === only; });
    if (!can && !list.some(function (p) { return mine(p.dataset.c); })) { alert(t.noVoice); return; }
    var voice = all.filter(function (v) { return v.localService; })[0] || all[0], my = ++run;
    var i = only || !set.pos || set.pos.day !== key(date()) ? 0 : Math.max(0, list.indexOf($('v' + set.pos.v)));
    talking = true; $('hear').textContent = t.stop; bar();
    if (list[i] && !mine(list[i].dataset.c)) { au.src = HUSH; au.play().catch(function () {}); }     // 휴대폰은 누른 순간에 한 번 틀어 둔 소리만 나중에 이어서 튼다
    function bad() { if (my === run) { hush(); alert(t.noVoice); } }
    (function say() {
      if (my !== run) return;
      unmark();
      while (i < list.length && !can && !mine(list[i].dataset.c)) i++;
      if (i >= list.length) { hush(); if (!only) $('share').scrollIntoView(); return; }
      var p = list[i], c = p.dataset.c, src = mine(c), h = $('h' + c);
      if (src) {
        while (i < list.length && list[i].dataset.c === c) i++;
        h.classList.add('now'); h.scrollIntoView({ block: 'center' });
        au.src = src.url; au.onended = say; au.onerror = bad; au.play().catch(bad); return;
      }
      i++; p.classList.add('now'); p.scrollIntoView({ block: 'center' });
      var u = new SpeechSynthesisUtterance(p.lastChild.textContent);
      u.lang = set.lang === 'ko' ? 'ko-KR' : 'en-US'; if (voice) u.voice = voice; u.rate = .95;
      u.onend = say; u.onerror = bad;
      window.ssulNow = u; S.speak(u);     // 잡아 두지 않으면 일부 브라우저가 중간에 onend 를 잃는다
    })();
  }

  // ── 녹음: 장마다 하나, 이 기기(IndexedDB)에만 둔다 ──
  var voices = {}, rec = null;
  function vkey(c) { return set.lang + ':' + c; }
  function mine(c) { return voices[vkey(c)]; }
  function store(mode, work) {
    return new Promise(function (ok, no) {
      var o = indexedDB.open('ssul-voice', 1);
      o.onupgradeneeded = function () { o.result.createObjectStore('v'); };
      o.onerror = function () { no(o.error); };
      o.onsuccess = function () {
        var tx = o.result.transaction('v', mode), q = work(tx.objectStore('v'));
        tx.oncomplete = function () { o.result.close(); ok(q.result); };
        tx.onerror = tx.onabort = function () { o.result.close(); no(tx.error); };
      };
    });
  }
  function keepVoice(k, blob) { if (voices[k]) URL.revokeObjectURL(voices[k].url); if (blob) voices[k] = { url: URL.createObjectURL(blob), type: blob.type }; else delete voices[k]; }
  function loadVoices(no) {
    Object.keys(voices).forEach(function (k) { keepVoice(k); });
    data.ch.forEach(function (ch) { ['ko', 'en'].forEach(function (l) {
      var c = ch.b + ':' + ch.c;
      store('readonly', function (s) { return s.get(l + ':' + c); }).then(function (b) { if (b && no === loadNo) { keepVoice(l + ':' + c, b); voiceRow(c); } }, function () {});
    }); });
  }
  function voiceRow(c) {
    var r = $('r' + c), v = mine(c); if (!r) return; r.textContent = '';
    if (!window.MediaRecorder || !navigator.mediaDevices || !window.indexedDB) return;
    if (!v) { add(r, btn(t.rec, 'text', function () { record(c); })); return; }
    var f = el('a', 'text', t.file); f.href = v.url; f.download = chName(c) + (/mp4/.test(v.type) ? '.m4a' : /ogg/.test(v.type) ? '.ogg' : '.webm');
    var d = btn(t.del, 'text', function () {
      if (rec) return;
      if (!d.armed) { d.armed = true; d.textContent = t.sure; setTimeout(function () { d.armed = false; d.textContent = t.del; }, 4000); return; }
      var k = vkey(c); hush(); store('readwrite', function (s) { return s.delete(k); }).then(function () { keepVoice(k); voiceRow(c); }, function () { alert(t.err); });
    });
    add(r, btn(t.hearMe, 'text', function () { listen(c); }), btn(t.reRec, 'text', function () { record(c); }), f, d);
  }
  function record(c) {
    if (rec) return;
    hush(); var me = rec = { c: c, k: vkey(c), chunks: [], ms: 0 };
    navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1 } }).then(function (stream) {
      var type = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'].filter(function (x) { return MediaRecorder.isTypeSupported(x); })[0];
      var m = me.m = new MediaRecorder(stream, type ? { mimeType: type, audioBitsPerSecond: 48000 } : {});
      m.ondataavailable = function (e) { if (e.data.size) me.chunks.push(e.data); };
      m.onstart = m.onresume = function () { me.from = Date.now(); bar(); };
      m.onpause = function () { me.ms += Date.now() - me.from; me.from = 0; bar(); };
      m.onstop = function () {     // 전화가 와서 끊겨도 그때까지 읽은 것은 남긴다
        stream.getTracks().forEach(function (x) { x.stop(); }); clearInterval(me.tick); if (me.lock) me.lock.release().catch(function () {});
        var blob = new Blob(me.chunks, { type: (m.mimeType || type || '').split(';')[0] });
        rec = null; bar();
        if (me.drop || !blob.size) return;
        store('readwrite', function (s) { return s.put(blob, me.k); }).then(function () {
          keepVoice(me.k, blob); voiceRow(c); if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});
        }, function () { keepVoice(me.k, blob); voiceRow(c); alert(t.recFail); });
      };
      m.start(1000); me.tick = setInterval(function () { var n = $('clock'); if (n) n.textContent = clock(me); }, 500);
      if (navigator.wakeLock) navigator.wakeLock.request('screen').then(function (l) { if (rec === me) me.lock = l; else l.release(); }, function () {});
      $('h' + c).scrollIntoView();
    }).catch(function () { if (rec === me) rec = null; bar(); alert(t.noMic); });
  }
  function clock(r) { var s = Math.floor((r.ms + (r.from ? Date.now() - r.from : 0)) / 1000); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
  function bar() {
    var b = $('dock'); if (!b) { b = el('div', 'dock'); b.id = 'dock'; document.body.appendChild(b); }
    b.textContent = ''; b.hidden = !(talking || (rec && rec.m)); if (b.hidden) return;
    var r = rec;
    if (!r) { add(b, el('span', 'what', t.listening), btn(t.stop, 'main', hush)); return; }
    var paused = r.m.state === 'paused', c = el('span', 'time', clock(r)); c.id = 'clock';
    add(b, add(el('span', 'what'), el('span', '', chName(r.c) + t.recOn + ' '), c, el('small', '', t.recNote)),
      btn(t.cancel, 'text', function () { r.drop = true; r.m.stop(); }), btn(paused ? t.cont : t.pause, 'text', function () { if (r.m.state === 'paused') r.m.resume(); else r.m.pause(); }),
      btn(t.save, 'main', function () { r.m.stop(); }));
  }
  addEventListener('beforeunload', function (e) { if (rec && rec.m) { e.preventDefault(); e.returnValue = ''; } });

  // ── 한 줄 ──
  function share() {
    var s = $('share'); if (!s) return; s.textContent = '';
    if (state === 'soon' || state === 'off') { add(s, el('p', 'count', state === 'soon' ? t.soon : t.off2)); invite(s); return; }
    if (posted) add(s, el('h2', '', t.mine)); else form(s);
    var m = el('p', 'msg', note); m.setAttribute('role', 'status'); s.appendChild(m);
    if (state === 'ok') s.appendChild(el('p', 'count', t.count(total)));
    var ul = el('ul', 'lines'); rows.forEach(function (r) { if (r.body) ul.appendChild(item(r)); }); s.appendChild(ul);
    if (rows.more) s.appendChild(btn(t.more, 'text', function () { lines(false); }));
    invite(s);
    if (me) s.lastChild.appendChild(btn(t.out, 'text', function () { db.auth.signOut(); }));
  }
  function invite(s) {
    var b = btn(t.invite, 'text', function () {
      var url = location.origin + location.pathname;
      if (navigator.share) navigator.share({ title: t.name, text: t.inviteText, url: url }).catch(function () {});
      else if (navigator.clipboard) navigator.clipboard.writeText(url).then(function () { b.textContent = t.copied; }, function () {});
    });
    s.appendChild(add(el('div', 'row'), b));
  }
  function form(s) {
    var f = el('form'), lab = el('label'), inp = el('input'), naming = step === 'nick';
    s.appendChild(el('h2', '', t.ask));
    if (naming) { lab.textContent = t.nick; inp.minLength = 2; inp.maxLength = 12; inp.required = true; inp.autocomplete = 'nickname'; }
    else { inp.maxLength = 200; inp.value = draft.text || ''; inp.setAttribute('aria-label', t.ask); inp.addEventListener('input', function () { draft.text = inp.value; keep(); }); }
    add(lab, inp);
    var ref = el('p', 'ref', draft.verse ? refText(draft.verse) + t.at + ' ' : t.hint);
    if (draft.verse) ref.appendChild(btn(t.off, 'text', function () { pick(''); }));
    var send = el('button', 'main', step === 'login' ? t.go : naming ? t.nickGo : t.post); send.type = 'submit';
    var only = step ? null : btn(t.only, 'text', function () { submit(true); });
    if (state !== 'ok') { send.disabled = true; if (only) only.disabled = true; }
    if (step === 'login') add(f, el('p', 'ref', t.login), send); else add(f, lab, naming ? null : ref, add(el('div', 'row'), send, only));
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (step === 'login') { draft.back = 1; keep(); db.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname } }).then(function (r) { if (r.error) tell(t.err); }); return; }
      if (naming) { send.disabled = true; var v = inp.value.trim(); if (v.length < 2) { tell(t.badNick); return; }
        db.from('profiles').insert({ nickname: v }).then(function (r) { if (r.error) { tell(/duplicate/.test(r.error.message) ? t.taken : t.err); return; } nick = v; step = ''; submit(draft.only); }); return; }
      if (!(draft.text || '').trim()) { inp.focus(); return; }
      submit(false);
    });
    s.appendChild(f);
  }
  function tell(x) { note = x; share(); }
  var sending = false;
  function submit(only) {
    draft.only = !!only; keep(); note = '';
    var body = only ? '' : (draft.text || '').trim();
    if (/https?:|www\./i.test(body)) { tell(t.link); return; }
    if (!me) { step = 'login'; share(); return; }
    if (!nick) { step = 'nick'; share(); return; }
    if (sending) return; sending = true;
    db.from('daily_lines').insert({ day: draft.day, lang: set.lang, verse: only ? null : draft.verse || null, body: body }).then(function (r) {
      sending = false;
      if (r.error && !/duplicate/.test(r.error.message)) { tell(t.err); return; }
      if (draft.verse) mark(draft.verse, false);
      draft = { day: draft.day }; keep(); note = r.error ? '' : t.done; lines(true);
    });
  }
  function item(r) {
    var li = el('li'), m = el('div', 'meta', null), p = el('p', '', r.body); p.lang = r.lang;
    add(m, el('span', '', r.author), r.verse && btn(refText(r.verse), '', function () { var n = go(r.verse); if (n) { n.classList.add('now'); setTimeout(function () { n.classList.remove('now'); }, 2500); } }));
    if (admin && r.reports) m.appendChild(el('span', '', t.reps + r.reports));
    if (me && (r.user_id === me.id || admin)) {
      var d = btn(t.del, '', function () {
        if (!d.armed) { d.armed = true; d.textContent = t.sure; setTimeout(function () { d.armed = false; d.textContent = t.del; }, 4000); return; }
        db.from('daily_lines').delete().eq('id', r.id).then(function (x) { if (x.error) tell(t.err); else { note = ''; lines(true); } });
      }); m.appendChild(d);
    }
    if (me && r.user_id !== me.id) {
      var q = btn(t.rep, '', function () { q.disabled = true; db.from('line_reports').insert({ line_id: r.id }).then(function (x) { if (x.error && !/duplicate/.test(x.error.message)) { q.disabled = false; tell(t.err); } else q.textContent = t.repd; }); });
      m.appendChild(q);
    }
    return add(li, p, m);
  }
  function lines(fresh) {
    if (!db) return;
    var k = key(date()), no = loadNo, from = fresh ? 0 : rows.length, PAGE = 50;
    var jobs = [
      db.from('daily_lines').select('id, user_id, author, lang, verse, body').eq('day', k).neq('body', '').order('id', { ascending: false }).range(from, from + PAGE - 1),
      db.from('daily_lines').select('id', { count: 'exact', head: true }).eq('day', k),
      me ? db.from('daily_lines').select('id').eq('day', k).eq('user_id', me.id).maybeSingle() : { data: null }
    ];
    Promise.all(jobs).then(function (r) {
      if (no !== loadNo) return;
      if (r[0].error) { state = /PGRST205|42P01/.test(r[0].error.code) ? 'soon' : 'off'; share(); return; }
      state = 'ok'; rows = fresh ? r[0].data : rows.concat(r[0].data); rows.more = r[0].data.length === PAGE; total = r[1].count || 0; posted = !!r[2].data;
      if (!admin || !rows.length) { share(); return; }
      db.from('line_reports').select('line_id').in('line_id', rows.map(function (x) { return x.id; })).then(function (x) {
        if (no !== loadNo) return;
        rows.forEach(function (y) { y.reports = (x.data || []).filter(function (z) { return z.line_id === y.id; }).length; }); share();
      });
    });
  }
  function user(s) {
    me = (s && s.user) || null; nick = null; admin = false;
    if (!me) return Promise.resolve();
    return Promise.all([db.from('profiles').select('nickname').eq('user_id', me.id).maybeSingle(), db.from('admins').select('user_id').eq('user_id', me.id).maybeSingle()])
      .then(function (r) { nick = (r[0].data && r[0].data.nickname) || null; admin = !!r[1].data; });
  }

  // ── 시작 ──
  $('lang').addEventListener('click', function () { if (rec) return; hush(); note = ''; set.lang = set.lang === 'ko' ? 'en' : 'ko'; save(localStorage, 'ssul-app', set); var y = first(); draw(); if (y && scrollY > 200) go(y); });
  $('size').addEventListener('click', function () { var y = first(); set.size = (set.size || 1) % 3 + 1; save(localStorage, 'ssul-app', set); document.documentElement.dataset.size = set.size; if (y && scrollY > 200) go(y); });
  function first() { var l = document.querySelectorAll('.v'); for (var i = 0; i < l.length; i++) { var r = l[i].getBoundingClientRect(); if (r.bottom > 70) return r.top < innerHeight ? l[i].id.slice(1) : ''; } return ''; }
  var timer; addEventListener('scroll', function () { clearTimeout(timer); timer = setTimeout(function () { var v = scrollY > 400 && first(); if (v) { set.pos = { day: key(date()), v: v }; save(localStorage, 'ssul-app', set); } }, 400); }, { passive: true });
  var shown = key(date()); document.addEventListener('visibilitychange', function () { if (!document.hidden && !back && !rec && key(date()) !== shown && !draft.text) { shown = key(date()); open(); scrollTo(0, 0); } });
  addEventListener('pagehide', function () { if (window.speechSynthesis) speechSynthesis.cancel(); });
  if (window.speechSynthesis) speechSynthesis.getVoices();

  if (!C.supabaseUrl || !C.supabaseKey) state = 'soon';
  t = T[set.lang]; open();
  if (state === 'soon') return;
  var lib = document.createElement('script');
  // 버전과 해시를 못박았다 (게시판과 같은 파일). 버전을 올릴 때는 해시도 같이 바꾼다.
  lib.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/dist/umd/supabase.js';
  lib.integrity = 'sha256-Qdi7c0qBLEG4dqVb60EP6Be185EO/6LAyuUZnv3R5HQ='; lib.crossOrigin = 'anonymous';
  lib.onerror = function () { state = 'off'; share(); };
  lib.onload = function () {
    db = window.supabase.createClient(C.supabaseUrl, C.supabaseKey);
    db.auth.getSession().then(function (r) { return user(r.data && r.data.session); }).then(function () { lines(true); });
    db.auth.onAuthStateChange(function (ev, s) {
      if (ev !== 'SIGNED_IN' && ev !== 'SIGNED_OUT') return;
      if ((s && s.user && s.user.id) === (me && me.id || undefined)) return;
      setTimeout(function () { user(s).then(function () { step = ''; note = ''; lines(true); }); }, 0);
    });
  };
  document.head.appendChild(lib);
})();
