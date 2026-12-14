// 성경썰 팝업: 인물·지명 설명과 성경 본문. tools/make_site.py 가 만든다.
(function () {
  var L = window.LEX, dlg = document.getElementById('lex');
  if (!dlg || !dlg.showModal) return;
  var body = dlg.querySelector('.lex-body'), here = dlg.dataset.here, base = dlg.dataset.bible, after = [];
  var LANGS = [['ko', '개역한글', '개역한글판 (대한성서공회, 1961년). 저작재산권 보호기간이 끝난 번역이야.'],
               ['en', 'WEB', 'World English Bible. 저작권이 없는 현대 영어 번역이야.']];
  var lang = 'ko', chapters = {};
  try { if (localStorage.getItem('ssul-bible') === 'en') lang = 'en'; } catch (e) {}
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function link(text, href, cls) { var a = el('a', cls, text); a.href = href; if (/^https:/.test(href)) a.rel = 'noopener'; return a; }
  function chapter(b, c) {
    var k = b + '/' + c;
    if (!chapters[k]) chapters[k] = fetch(base + k + '.json').then(function (r) { if (!r.ok) throw new Error(k); return r.json(); });
    chapters[k].catch(function () { delete chapters[k]; });
    return chapters[k];
  }
  // 성경 본문 한 덩어리. segs = [[책, 장, 첫 절, 끝 절], …]
  function passage(segs) {
    var box = el('div', 'psg'), tabs = el('div', 'psg-tabs'), out = el('div', 'psg-text', '본문을 불러오는 중이야.'), note = el('p', 'psg-note'), data = null;
    LANGS.forEach(function (t) { var b = el('button', 'psg-tab', t[1]); b.type = 'button'; b.dataset.lang = t[0]; tabs.appendChild(b); });
    function draw() {
      Array.prototype.forEach.call(tabs.children, function (b) { b.setAttribute('aria-pressed', b.dataset.lang === lang ? 'true' : 'false'); });
      note.textContent = LANGS.filter(function (t) { return t[0] === lang; })[0][2];
      if (!data) return;
      out.textContent = ''; out.lang = lang;
      segs.forEach(function (s, i) {
        var ch = data[i], vs = ch[lang];
        if (segs.length > 1) out.appendChild(el('p', 'psg-ch', lang === 'ko' ? ch.b + ' ' + ch.c + '장' : ch.e + ' ' + ch.c));
        for (var v = s[2]; v <= s[3] && v <= vs.length; v++) {
          if (!vs[v - 1]) continue;
          var p = el('p', 'vs'); p.appendChild(el('span', 'vn', String(v))); p.appendChild(document.createTextNode(vs[v - 1])); out.appendChild(p);
        }
      });
    }
    tabs.addEventListener('click', function (ev) {
      var b = ev.target.closest('.psg-tab'); if (!b) return;
      lang = b.dataset.lang; try { localStorage.setItem('ssul-bible', lang); } catch (e) {}
      draw();
    });
    box.appendChild(tabs); box.appendChild(out); box.appendChild(note);
    draw();
    Promise.all(segs.map(function (s) { return chapter(s[0], s[1]); })).then(function (d) { data = d; draw(); })
      .catch(function () { out.textContent = '본문을 불러오지 못했어. 잠시 뒤에 다시 눌러 줘.'; });
    return box;
  }
  function show() { if (!dlg.open) dlg.showModal(); body.scrollTop = 0; after.forEach(function (f) { f(); }); }
  function openCite(ref, segs) {
    body.textContent = ''; after = [];
    body.appendChild(el('h2', 'cite-h', ref));
    body.appendChild(passage(segs));
    show();
  }
  function nameNode(name, linked) {
    var e = linked && L.entries[name];
    if (!e) return el('span', 'kname', name);
    var b = el('button', 'nm ' + e.k, name); b.type = 'button'; b.dataset.name = name; return b;
  }
  function section(title) { var s = el('section', 'lex-sec'); s.appendChild(el('h3', '', title)); body.appendChild(s); return s; }
  function facts(sec, items) {
    var ul = el('ul', 'facts');
    items.forEach(function (it) {
      var li = el('li'); li.appendChild(el('span', 'fact', it[0]));
      if (!it[2]) { li.appendChild(el('span', 'ref', it[1])); ul.appendChild(li); return; }
      var b = el('button', 'ref', it[1]), psg = null; b.type = 'button'; b.setAttribute('aria-expanded', 'false');
      b.addEventListener('click', function () {
        if (psg) { psg.remove(); psg = null; b.setAttribute('aria-expanded', 'false'); return; }
        psg = passage(it[2]); li.appendChild(psg); b.setAttribute('aria-expanded', 'true');
      });
      li.appendChild(b); ul.appendChild(li);
    });
    sec.appendChild(ul);
  }
  function kbox(rel, name, linked, self) {
    var b = el('div', 'kbox' + (self ? ' self' : ''));
    if (rel) b.appendChild(el('span', 'rel', rel));
    b.appendChild(self ? el('span', 'kname', name) : nameNode(name, linked));
    return b;
  }
  function kin(sec, name, k) {
    var rows = [k.up.map(function (r) { return kbox(r[0], r[1], r[2]); }),
                [kbox('', name, false, true)].concat(k.side.map(function (r) { return kbox(r[0], r[1], r[2]); })),
                k.down.map(function (r) { return kbox(r[0], r[1], r[2]); })];
    if (k.up.length || k.side.length || k.down.length) {
      rows.forEach(function (boxes) { if (!boxes.length) return; var row = el('div', 'krow'); boxes.forEach(function (b) { row.appendChild(b); }); sec.appendChild(row); });
    }
    if (k.note) sec.appendChild(el('p', 'knote', k.note));
  }
  function map(sec, m, note) {
    var M = L.map, win = el('div', 'mapwin'), img = el('img');
    img.src = M.src; img.alt = '옛 성경 지도'; img.width = M.w; img.height = M.h; win.appendChild(img);
    var pin = m.pin ? el('span', 'pin') : null; if (pin) win.appendChild(pin);
    sec.appendChild(win);
    function place() {
      var w = win.clientWidth, h = win.clientHeight;
      var left = Math.min(0, Math.max(w - M.w, w / 2 - m.x)), top = Math.min(0, Math.max(h - M.h, h / 2 - m.y));
      img.style.left = left + 'px'; img.style.top = top + 'px';
      if (pin) { pin.style.left = (m.x + left) + 'px'; pin.style.top = (m.y + top) + 'px'; }
    }
    after.push(place);
    var cap = el('p', 'lex-cap', (m.en ? '지도에 적힌 이름은 ' + m.en + '. ' : '') + (note || ''));
    sec.appendChild(cap);
    var credit = el('p', 'lex-cap', M.credit + ' ');
    credit.appendChild(link('지도 전체 보기', M.page));
    sec.appendChild(credit);
  }
  function photo(sec, p) {
    var img = el('img', 'lex-photo'); img.src = p.src; img.alt = p.caption; img.loading = 'lazy'; sec.appendChild(img);
    sec.appendChild(el('p', 'lex-cap', p.caption));
    var c = el('p', 'lex-cap');
    if (p.by) c.appendChild(document.createTextNode('사진 ' + p.by + ', '));
    if (p.licence_url) c.appendChild(link(p.licence, p.licence_url)); else c.appendChild(document.createTextNode(p.licence === 'CC0' ? 'CC0' : '퍼블릭 도메인'));
    c.appendChild(document.createTextNode(', '));
    c.appendChild(link('출처', p.page));
    sec.appendChild(c);
  }
  function open(name) {
    var e = L && L.entries[name]; if (!e) return;
    body.textContent = ''; after = [];
    body.appendChild(el('h2', e.k, name));
    body.appendChild(el('p', 'lex-line', e.line));
    if (e.k === 'who') {
      facts(section('생애'), e.items);
      kin(section('가계도'), name, e.kin);
    } else {
      facts(section('이야기 속에서'), e.items);
      if (e.map) map(section('지도'), e.map, e.note);
      else if (e.note) section('지도').appendChild(el('p', 'lex-cap', e.note));
      if (e.photo) photo(section('사진'), e.photo);
    }
    if (e.eps.length) {
      var p = el('p', 'lex-eps');
      e.eps.forEach(function (x) { p.appendChild(x[0] === here ? el('span', 'cur', x[1]) : link(x[1], x[0] + '.html')); });
      section('나오는 회차').appendChild(p);
    }
    show();
  }
  document.addEventListener('click', function (ev) {
    var t = ev.target.closest ? ev.target : null; if (!t) return;
    var b = t.closest('button.nm');
    if (b) { open(b.dataset.name); return; }
    b = t.closest('button.cite');
    if (b) { openCite(b.dataset.ref, JSON.parse(b.dataset.segs)); return; }
    if (t === dlg || t.closest('.lex-close')) dlg.close();
  });
  window.addEventListener('resize', function () { if (dlg.open) after.forEach(function (f) { f(); }); });
})();
