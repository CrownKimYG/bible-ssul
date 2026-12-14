// 성경썰 커뮤니티 게시판. tools/make_site.py 가 site/assets/ 로 옮긴다.
// 글은 Supabase 에 저장한다 (표와 규칙: supabase/schema.sql). 주소와 공개 키는 tools/site_config.json → assets/config.js.
// 설정이 비어 있으면 "준비 중"만 보여 준다.
// 주소: board.html (목록) · board.html?p=12 (글) · board.html?write=1 (글쓰기)
(function () {
  var root = document.getElementById('board'), C = window.SSUL || {};
  if (!root) return;
  var PAGE = 20, db = null, me = null, nick = null, admin = false;
  var q = new URLSearchParams(location.search);
  var postId = parseInt(q.get('p'), 10) || 0, writing = q.get('write') === '1';

  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function link(text, href, cls) { var a = el('a', cls, text); a.href = href; return a; }
  function button(text, cls, fn) { var b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', fn); return b; }
  function day(s) { var d = new Date(s); return isNaN(d) ? '' : d.toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' }); }
  var bar = el('div', 'bd-bar'), msg = el('p', 'bd-msg'), view = el('div', 'bd-view');
  msg.setAttribute('role', 'status');
  function say(text) { msg.textContent = text || ''; }
  function why(error) {
    var t = (error && error.message) || '';
    if (/profiles_nickname_key|duplicate key/.test(t)) return '이미 쓰는 닉네임이야. 다른 이름으로 해 줘.';
    if (/too fast/.test(t)) return '조금 전에 글을 올렸어. 30초 뒤에 다시 올려 줘.';
    if (/nickname required/.test(t)) return '닉네임을 먼저 정해 줘.';
    if (/nickname/.test(t)) return '닉네임은 2~12자로, 앞뒤 빈칸 없이 정해 줘.';
    if (/row-level security|permission denied|JWT/.test(t)) return '권한이 없어. 다시 로그인해 줘.';
    return '잘 안 됐어. 잠시 뒤에 다시 해 줘.';
  }

  if (!C.supabaseUrl || !C.supabaseKey) {
    root.appendChild(el('p', 'bd-empty', '게시판은 아직 준비 중이야.'));
    return;
  }
  root.appendChild(bar); root.appendChild(msg); root.appendChild(view);
  view.textContent = '불러오는 중이야.';
  var lib = document.createElement('script');
  // 버전을 못박고 해시를 붙였다: 파일이 한 글자라도 바뀌면 브라우저가 실행하지 않는다. 버전을 올릴 때는 해시도 같이 바꾼다.
  lib.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/dist/umd/supabase.js';
  lib.integrity = 'sha256-Qdi7c0qBLEG4dqVb60EP6Be185EO/6LAyuUZnv3R5HQ=';
  lib.crossOrigin = 'anonymous';
  lib.onload = start;
  lib.onerror = function () { view.textContent = '게시판을 불러오지 못했어. 잠시 뒤에 새로 고쳐 줘.'; };
  document.head.appendChild(lib);

  function start() {
    db = window.supabase.createClient(C.supabaseUrl, C.supabaseKey);
    var booted = false;
    db.auth.getSession().then(function (r) { return setUser(r.data && r.data.session); }).then(function () { booted = true; route(); });
    db.auth.onAuthStateChange(function (event, session) {
      if (!booted || (event !== 'SIGNED_IN' && event !== 'SIGNED_OUT')) return;     // 처음 한 번은 위에서 그린다
      var id = session && session.user && session.user.id;
      if (id === (me && me.id)) return;
      setTimeout(function () { setUser(session).then(route); }, 0);     // 이 콜백 안에서 바로 Supabase 를 부르면 멈출 수 있다
    });
  }

  function setUser(session) {
    me = (session && session.user) || null; nick = null; admin = false;
    if (!me) return Promise.resolve();
    return Promise.all([
      db.from('profiles').select('nickname').eq('user_id', me.id).maybeSingle(),
      db.from('admins').select('user_id').eq('user_id', me.id).maybeSingle()
    ]).then(function (r) {
      nick = (r[0].data && r[0].data.nickname) || null;
      admin = !!r[1].data;
    });
  }

  // 보여 줄 로그인 버튼은 tools/site_config.json 의 logins 가 정한다 (Supabase 에서 켠 것만 적는다).
  var LOGIN = { google: 'Google로 로그인', kakao: '카카오로 로그인' };
  function login(provider) {
    say('');
    db.auth.signInWithOAuth({ provider: provider, options: { redirectTo: location.origin + location.pathname } })
      .then(function (r) { if (r.error) say('로그인 화면을 열지 못했어. 잠시 뒤에 다시 해 줘.'); });
  }

  function drawBar() {
    bar.textContent = '';
    if (!me) {
      bar.appendChild(el('span', 'bd-who', '글을 쓰려면 로그인해 줘.'));
      (C.logins || ['google']).forEach(function (p) {
        if (LOGIN[p]) bar.appendChild(button(LOGIN[p], 'bd-btn', function () { login(p); }));
      });
      return;
    }
    bar.appendChild(el('span', 'bd-who', nick ? nick + (admin ? ' (운영자)' : '') : '닉네임을 정해 줘.'));
    if (!writing) bar.appendChild(link(nick ? '글쓰기' : '닉네임 정하기', 'board.html?write=1', 'bd-btn main'));
    bar.appendChild(button('로그아웃', 'bd-btn', function () { db.auth.signOut().then(function () { location.href = 'board.html'; }); }));
  }

  function nickForm(then) {
    var form = el('form', 'bd-form');
    var label = el('label', '', '게시판에서 쓸 닉네임 (2~12자)'), input = el('input');
    input.type = 'text'; input.required = true; input.minLength = 2; input.maxLength = 12; input.autocomplete = 'nickname';
    label.appendChild(input); form.appendChild(label);
    form.appendChild(el('p', 'bd-hint', '글과 댓글에는 이 닉네임만 보여. 한번 정하면 바꿀 수 없어.'));
    var go = el('button', 'bd-btn main', '닉네임 정하기'); go.type = 'submit'; form.appendChild(go);
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var v = input.value.trim(); if (v.length < 2) return;
      go.disabled = true; say('');
      db.from('profiles').insert({ nickname: v }).then(function (r) {
        go.disabled = false;
        if (r.error) { say(why(r.error)); return; }
        nick = v; then();
      });
    });
    return form;
  }

  function eraser(table, id, done) {
    var armed = false;
    var b = button('지우기', 'bd-del', function () {
      if (!armed) { armed = true; b.textContent = '한 번 더 누르면 지워져'; setTimeout(function () { armed = false; b.textContent = '지우기'; }, 4000); return; }
      b.disabled = true;
      db.from(table).delete().eq('id', id).then(function (r) { if (r.error) { b.disabled = false; say(why(r.error)); } else done(); });
    });
    return b;
  }
  function mine(row) { return me && (row.user_id === me.id || admin); }

  function list() {
    view.textContent = '';
    var ul = el('ul', 'bd-list'), more = button('더 보기', 'bd-btn', load), from = 0;
    view.appendChild(ul); view.appendChild(more);
    function load() {
      more.disabled = true;
      db.from('posts').select('id, title, author, created_at').order('created_at', { ascending: false }).range(from, from + PAGE - 1)
        .then(function (r) {
          more.disabled = false;
          if (r.error) { say(why(r.error)); return; }
          if (!r.data.length && !from) { more.remove(); view.appendChild(el('p', 'bd-empty', '아직 글이 없어. 첫 글을 남겨 줘.')); return; }
          r.data.forEach(function (row) {
            var li = el('li'), a = link(row.title, 'board.html?p=' + row.id, 'bd-title');
            li.appendChild(a); li.appendChild(el('span', 'bd-meta', row.author + ' · ' + day(row.created_at))); ul.appendChild(li);
          });
          from += r.data.length;
          if (r.data.length < PAGE) more.remove();
        });
    }
    load();
  }

  function post() {
    view.textContent = '불러오는 중이야.';
    Promise.all([
      db.from('posts').select('*').eq('id', postId).maybeSingle(),
      db.from('comments').select('*').eq('post_id', postId).order('created_at', { ascending: true })
    ]).then(function (r) {
      view.textContent = '';
      view.appendChild(link('목록으로', 'board.html', 'bd-back'));
      if (r[0].error || !r[0].data) { view.appendChild(el('p', 'bd-empty', '없는 글이야. 지워졌을 수도 있어.')); return; }
      var row = r[0].data, art = el('article', 'bd-post');
      art.appendChild(el('h2', '', row.title));
      var meta = el('p', 'bd-meta', row.author + ' · ' + day(row.created_at));
      if (mine(row)) meta.appendChild(eraser('posts', row.id, function () { location.href = 'board.html'; }));
      art.appendChild(meta);
      art.appendChild(el('div', 'bd-body', row.body));
      view.appendChild(art);
      var sec = el('section', 'bd-comments'); sec.appendChild(el('h3', '', '댓글'));
      var ul = el('ul', 'bd-clist'); sec.appendChild(ul);
      function add(c) {
        var li = el('li'); li.appendChild(el('p', 'bd-cbody', c.body));
        var m = el('p', 'bd-meta', c.author + ' · ' + day(c.created_at));
        if (mine(c)) m.appendChild(eraser('comments', c.id, function () { li.remove(); }));
        li.appendChild(m); ul.appendChild(li);
      }
      (r[1].data || []).forEach(add);
      if (me && nick) {
        var form = el('form', 'bd-form'), label = el('label', '', '댓글'), ta = el('textarea');
        ta.required = true; ta.maxLength = 1000; ta.rows = 3; label.appendChild(ta); form.appendChild(label);
        var go = el('button', 'bd-btn main', '댓글 남기기'); go.type = 'submit'; form.appendChild(go);
        form.addEventListener('submit', function (ev) {
          ev.preventDefault();
          var v = ta.value.trim(); if (!v) return;
          go.disabled = true; say('');
          db.from('comments').insert({ post_id: postId, body: v }).select('*').single().then(function (x) {
            go.disabled = false;
            if (x.error) { say(why(x.error)); return; }
            ta.value = ''; add(x.data);
          });
        });
        sec.appendChild(form);
      } else if (me) sec.appendChild(nickForm(post));
      else sec.appendChild(el('p', 'bd-hint', '댓글을 남기려면 위에서 로그인해 줘.'));
      view.appendChild(sec);
    });
  }

  function write() {
    view.textContent = '';
    view.appendChild(link('목록으로', 'board.html', 'bd-back'));
    if (!me) { view.appendChild(el('p', 'bd-empty', '글을 쓰려면 위에서 로그인해 줘.')); return; }
    if (!nick) { view.appendChild(nickForm(function () { drawBar(); write(); })); return; }
    var form = el('form', 'bd-form');
    var l1 = el('label', '', '제목'), title = el('input'); title.type = 'text'; title.required = true; title.maxLength = 80; l1.appendChild(title);
    var l2 = el('label', '', '내용'), body = el('textarea'); body.required = true; body.maxLength = 4000; body.rows = 12; l2.appendChild(body);
    var go = el('button', 'bd-btn main', '글 올리기'); go.type = 'submit';
    form.appendChild(l1); form.appendChild(l2); form.appendChild(go);
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var t = title.value.trim(), b = body.value.trim(); if (!t || !b) return;
      go.disabled = true; say('');
      db.from('posts').insert({ title: t, body: b }).select('id').single().then(function (r) {
        if (r.error) { go.disabled = false; say(why(r.error)); return; }
        location.href = 'board.html?p=' + r.data.id;
      });
    });
    view.appendChild(form);
  }

  function route() {
    say(''); drawBar();
    if (postId) post(); else if (writing) write(); else list();
  }
})();
