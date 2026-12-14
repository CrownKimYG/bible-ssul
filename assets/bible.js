// 성경썰 성경 읽기 화면. tools/make_site.py 가 site/assets/ 로 옮긴다.
// 주소: bible.html (책 고르기) · bible.html?b=11 (장 고르기) · bible.html?b=11&c=21 (본문). 본문은 bible/<책>/<장>.json 에서 불러온다.
(function () {
  var B = window.BIBLE, root = document.getElementById('bible');
  if (!B || !root) return;
  var LANGS = [['ko', '개역한글', '개역한글판 (대한성서공회, 1961년). 저작재산권 보호기간이 끝난 번역이야.'],
               ['en', 'WEB', 'World English Bible. 저작권이 없는 현대 영어 번역이야.']];
  var lang = 'ko';
  try { if (localStorage.getItem('ssul-bible') === 'en') lang = 'en'; } catch (e) {}
  var q = new URLSearchParams(location.search);
  var b = parseInt(q.get('b'), 10), c = parseInt(q.get('c'), 10);
  if (!(b >= 1 && b <= B.books.length)) b = 0;
  if (!b || !(c >= 1 && c <= B.books[b - 1][2])) c = 0;

  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function link(text, href, cls) { var a = el('a', cls, text); a.href = href; return a; }
  function url(bb, cc) { return 'bible.html' + (bb ? '?b=' + bb + (cc ? '&c=' + cc : '') : ''); }
  function name(bb) { return B.books[bb - 1][lang === 'ko' ? 0 : 1]; }
  function chapterName(bb, cc) { return lang === 'ko' ? name(bb) + ' ' + cc + '장' : name(bb) + ' ' + cc; }
  function tabs(redraw) {
    var box = el('div', 'psg-tabs');
    LANGS.forEach(function (t) {
      var btn = el('button', 'psg-tab', t[1]); btn.type = 'button'; btn.setAttribute('aria-pressed', t[0] === lang ? 'true' : 'false');
      btn.addEventListener('click', function () { lang = t[0]; try { localStorage.setItem('ssul-bible', lang); } catch (e) {} redraw(); });
      box.appendChild(btn);
    });
    return box;
  }
  function crumbs(items) {
    var p = el('p', 'b-crumb');
    items.forEach(function (it, i) { if (i) p.appendChild(el('span', 'sep', '/')); p.appendChild(it[1] ? link(it[0], it[1]) : el('span', '', it[0])); });
    return p;
  }

  function books() {
    root.textContent = '';
    root.appendChild(el('h1', '', '성경 읽기'));
    root.appendChild(tabs(books));
    [['구약', 0, 39], ['신약', 39, B.books.length]].forEach(function (part) {
      var sec = el('section', 'b-part'); sec.appendChild(el('h2', '', part[0]));
      var grid = el('div', 'b-books');
      for (var i = part[1]; i < part[2]; i++) grid.appendChild(link(name(i + 1), url(i + 1)));
      sec.appendChild(grid); root.appendChild(sec);
    });
    document.title = '성경 읽기 | 성경썰';
  }

  function chapters() {
    root.textContent = '';
    root.appendChild(crumbs([['성경 읽기', url()], [name(b)]]));
    root.appendChild(el('h1', '', name(b)));
    root.appendChild(tabs(chapters));
    var grid = el('div', 'b-chapters');
    for (var i = 1; i <= B.books[b - 1][2]; i++) grid.appendChild(link(String(i), url(b, i)));
    root.appendChild(grid);
    document.title = name(b) + ' | 성경 읽기 | 성경썰';
  }

  var data = null;
  function text() {
    root.textContent = '';
    root.appendChild(crumbs([['성경 읽기', url()], [name(b), url(b)], [lang === 'ko' ? c + '장' : String(c)]]));
    root.appendChild(el('h1', '', chapterName(b, c)));
    root.appendChild(tabs(text));
    var out = el('div', 'b-text'); out.lang = lang; root.appendChild(out);
    if (!data) out.textContent = '본문을 불러오는 중이야.';
    else if (data === 'error') out.textContent = '본문을 불러오지 못했어. 잠시 뒤에 새로 고쳐 줘.';
    else {
      data[lang].forEach(function (t, i) {
        if (!t) return;
        var p = el('p', 'vs'); p.id = 'v' + (i + 1);
        p.appendChild(el('span', 'vn', String(i + 1))); p.appendChild(document.createTextNode(t)); out.appendChild(p);
      });
    }
    root.appendChild(el('p', 'psg-note', LANGS.filter(function (t) { return t[0] === lang; })[0][2]));
    var nav = el('nav', 'b-nav'); nav.setAttribute('aria-label', '앞뒤 장');
    var prev = c > 1 ? [b, c - 1] : b > 1 ? [b - 1, B.books[b - 2][2]] : null;
    var next = c < B.books[b - 1][2] ? [b, c + 1] : b < B.books.length ? [b + 1, 1] : null;
    nav.appendChild(prev ? link('이전 장: ' + chapterName(prev[0], prev[1]), url(prev[0], prev[1]), 'prev') : el('span'));
    nav.appendChild(next ? link('다음 장: ' + chapterName(next[0], next[1]), url(next[0], next[1]), 'next') : el('span'));
    root.appendChild(nav);
    document.title = chapterName(b, c) + ' | 성경 읽기 | 성경썰';
  }

  if (!b) books();
  else if (!c) chapters();
  else {
    text();
    fetch('bible/' + b + '/' + c + '.json').then(function (r) { if (!r.ok) throw new Error(); return r.json(); })
      .then(function (d) {
        data = d; text();
        var m = /^#v(\d+)$/.exec(location.hash), target = m && document.getElementById('v' + m[1]);
        if (target) { target.classList.add('on'); target.scrollIntoView({ block: 'center' }); }
      })
      .catch(function () { data = 'error'; text(); });
  }
})();
