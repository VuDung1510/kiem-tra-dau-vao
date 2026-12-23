(function () {
  'use strict';
  const C = window.Cham, K = window.Kho, $ = (s, g) => (g || document).querySelector(s), app = $('#app'), hop = $('#hop');
  const h = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const PHAN = { 1: 'Phần 1. Chọn đáp án đúng nhất', 2: 'Phần 2. Đúng hay sai', 3: 'Phần 3. Trả lời ngắn' };
  const KHO = ['Lý thuyết', 'Nhớ công thức', 'Bài tính toán', 'Đọc đồ thị'];
  let S = { khoi: '', bai: '', buoc: 'chon', info: { ten: '', sdt: '', truong: '', mucTieu: '', kho: [] }, lam: null, kq: null };
  let tvId = null, tvCau = null, tv = null, cnDu = false, cn = { tab: 'lt', khoi: '12', de: null }, dongHo = null, vCu = '';

  const row = (ma) => K.loTrinh.find((r) => r.ma === ma);
  const timDe = (ma) => K.de.find((d) => d.ma === ma);
  const url = (u) => (/^(https:\/\/|img\/|data:image\/|blob:)/.test(u || '') ? u : '');
  let baoT; function bao(t) { const b = $('#bao'); b.textContent = t; b.classList.add('on'); clearTimeout(baoT); baoT = setTimeout(() => b.classList.remove('on'), 2600); }
  function chep(t, ok) {
    const cu = () => { const x = document.createElement('textarea'); x.value = t; (hop.open ? hop : document.body).append(x); x.select(); let r = false; try { r = document.execCommand('copy'); } catch (e) { /* bị chặn */ } x.remove(); bao(r ? ok : 'Trình duyệt chặn chép. Hãy bôi đen và chép tay.'); };
    if (navigator.clipboard) navigator.clipboard.writeText(t).then(() => bao(ok), cu); else cu();
  }
  const luu = () => K.ghi('dangLam', S);
  /* Đề con sẽ làm ứng với bài đã chọn */
  function deCho(ma) {
    const d = timDe(C.deCua(K.loTrinh, ma)); if (!d) return null;
    if (d.kieu !== 'web') return d.link ? { d, ids: [], phut: d.phut } : null;
    const ids = C.locCau(d, K.loTrinh, ma, S.bo);
    if (ids.length < K.caiDat.soCauToiThieu) return null;
    const k = C.laNganHang(d) ? C.khung(d, ids) : { so: ids.length, phut: C.phutLam(d, ids) };
    return { d, ids, so: k.so, phut: k.phut };
  }
  const lk = (ma) => location.origin + location.pathname + '#bai-' + ma;

  /* ---------- Nội dung câu hỏi ---------- */
  let katexP;
  function toan(g) { // công thức $…$ chỉ tải KaTeX khi đề có dùng
    const o = [...g.querySelectorAll('[data-t]')].filter((e) => /\$[^$]+\$/.test(e.textContent)); if (!o.length) return;
    katexP = katexP || new Promise((ok, no) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.9/katex.min.css'; document.head.append(l); nap('https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.9/katex.min.js').then(ok, no); });
    katexP.then(() => o.forEach((e) => { e.innerHTML = e.textContent.split(/(\$[^$]+\$)/).map((x) => (/^\$.+\$$/.test(x) ? window.katex.renderToString(x.slice(1, -1), { throwOnError: false }) : h(x))).join(''); }), () => { katexP = null; });
  }
  const nap = (src) => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); });
  function noiDung(c) {
    const o = []; let b = null;
    String(c.noiDung).split('\n').forEach((l) => {
      if (/^\[BẢNG\]/.test(l)) { b = [l.replace(/^\[BẢNG\]\s*/, '')]; o.push(b); }
      else if (b && l.includes('|')) b.push(l); else { b = null; o.push(l); }
    });
    let s = '', p = [];
    const xa = () => { if (p.length) s += '<p class="de" data-t>' + h(p.join('\n')) + '</p>'; p = []; };
    o.forEach((x) => { if (Array.isArray(x)) { xa(); s += '<div class="bang"><table>' + x.map((r) => '<tr>' + r.split('|').map((y) => '<td data-t>' + h(y.trim()) + '</td>').join('') + '</tr>').join('') + '</table></div>'; } else p.push(x); });
    xa();
    if (url(c.hinh)) s += '<figure><img src="' + h(url(c.hinh)) + '" alt="Hình của câu hỏi"></figure>';
    return s;
  }

  /* ---------- Bước 1: chọn lớp, chọn bài ---------- */
  const MECUNG = (() => { // mê cung theo dáng logo, đường đỏ đi vào tâm
    const v = [60, 92, 124, 156, 188], cung = [[20, 110, 150, 250, 275, 350], [40, 130, 170, 262, 282, 372], [12, 95, 125, 215, 285, 345], [55, 160, 185, 258, 280, 400], [-78, 78, 102, 258]];
    const P = (r, a) => [200 + r * Math.cos(a * Math.PI / 180), 205 + r * Math.sin(a * Math.PI / 180)].map((x) => x.toFixed(1)).join(' ');
    let s = ''; v.forEach((r, i) => { for (let k = 0; k < cung[i].length; k += 2) { const a = cung[i][k], b = cung[i][k + 1]; s += '<path d="M' + P(r, a) + 'A' + r + ' ' + r + ' 0 ' + (b - a > 180 ? 1 : 0) + ' 1 ' + P(r, b) + '" stroke="' + (i === 4 ? '#fff' : '#84c340') + '" stroke-width="' + (i === 4 ? 15 : 9) + '"/>'; } });
    [[60, 92, 60], [92, 124, 200], [124, 156, 30], [92, 124, 330], [124, 156, 235], [156, 188, 120], [156, 188, 20], [156, 188, 320], [60, 92, 190]].forEach(([a, b, g]) => { s += '<path d="M' + P(a, g) + 'L' + P(b, g) + '" stroke="#84c340" stroke-width="9"/>'; });
    const di = [[172, 270, 172, 0], [140, 172, 110, 0], [108, 110, 150, 1], [76, 150, 130, 0]].map(([r, tu, den, c]) => 'L' + P(r, tu) + 'A' + r + ' ' + r + ' 0 0 ' + c + ' ' + P(r, den)).join('');
    return '<svg viewBox="0 0 400 420" fill="none" aria-hidden="true">' + s + '<path d="M200 12' + di + 'L200 205" stroke="#ec1d23" stroke-width="7" stroke-linejoin="round"/><circle cx="200" cy="12" r="10" fill="#ec1d23"/><circle cx="200" cy="205" r="14" fill="#fff" stroke="#ec1d23" stroke-width="7"/></svg>';
  })();
  function vChon() {
    const ds = C.hang(K.loTrinh, S.khoi), g = S.khoi ? C.goiY(K.loTrinh, S.khoi, new Date()) : '', iC = ds.findIndex((r) => r.ma === S.bai);
    const nut = (r, i) => '<li class="' + (i === iC ? 'dich' : i < iC ? 'qua' : '') + '"><button data-a="bai" data-x="' + h(r.ma) + '"' + (i === iC ? ' aria-current="true"' : '') + '>' + h(r.bai) + (r.ma === g ? '<span class="the x">Thời điểm này các trường thường học tới đây</span>' : '') + '</button></li>';
    const nhom = []; ds.forEach((r, i) => { const n = nhom[nhom.length - 1]; if (n && n.ten === r.chuong) n.r.push([r, i]); else nhom.push({ ten: r.chuong, r: [[r, i]] }); });
    const moO = S.bai || g;
    let list = '';
    if (S.khoi) list = '<h2 id="hoi-bai">Bài gần nhất con đã học ở trường?</h2><div class="goi"><p class="phu">Bấm vào chương để xem các bài.</p>' + (g ? '<button class="chu" data-a="bai" data-x="' + h(g) + '">Không nhớ, chọn giúp theo thời điểm này</button>' : '') + '</div><div class="duong">' +
      nhom.map((n) => (n.ten ? '<details' + (n.r.some(([r]) => r.ma === moO) ? ' open' : '') + '><summary class="' + (n.r[0][1] <= iC ? 'qua' : '') + '">' + h(n.ten) + '<small>' + n.r.length + ' bài</small></summary><ul>' + n.r.map(([r, i]) => nut(r, i)).join('') + '</ul></details>' : '<ul>' + n.r.map(([r, i]) => nut(r, i)).join('') + '</ul>')).join('') + '</div>';
    app.innerHTML = '<div class="chon"><section class="mo"><h1>Kiểm tra đầu vào</h1><p>Chọn lớp và bài gần nhất con đã học. Con sẽ nhận đúng đề của phần đã học, làm xong có điểm và nhận xét ngay.</p>' + MECUNG + '</section>' +
      '<section class="viec"><h2>Con đang học lớp mấy?</h2><div class="lop">' + ['6', '7', '8', '9', '10', '11', '12'].map((k) => '<button data-a="khoi" data-x="' + k + '" aria-pressed="' + (k === S.khoi) + '" aria-label="Lớp ' + k + '">' + k + '</button>').join('') + '</div>' + list + '</section></div>' + (S.bai ? thanhChon() : '');
  }
  function thanhChon() {
    const r = row(S.bai), x = deCho(S.bai);
    return '<div class="day"><div><p><b>' + h(r.bai) + '</b><span class="phu">' + (x ? (x.ids.length ? 'Đề ' + x.so + ' câu, ' : 'Đề ') + x.phut + ' phút' : 'Phần này chưa có đề sẵn, trung tâm sẽ gửi riêng cho con') + '</span></p><span class="hang">' + (x ? '<button class="nut vien" data-a="gui">Gửi cho con</button>' : '') + '<button class="nut" data-a="tiep">' + (x ? 'Tiếp tục' : 'Để lại số Zalo') + '</button></span></div></div>';
  }

  /* ---------- Bước 2: thông tin ---------- */
  function vThongTin() {
    const r = row(S.bai), x = deCho(S.bai), f = S.info, az = x && !x.ids.length;
    const chip = (ten, ds, kieu, co) => ds.map(([v, t]) => '<label><input type="' + kieu + '" name="' + ten + '" value="' + h(v) + '"' + (co(v) ? ' checked' : '') + '><span>' + h(t) + '</span></label>').join('');
    app.innerHTML = '<div class="hep"><button class="chu" data-a="ve">Chọn lại bài</button><h1>Thông tin của con</h1><div class="tt"><form id="f" novalidate>' +
      chonBai(x) +
      '<label class="dong">Họ và tên học sinh<input class="o" id="ten" name="ten" autocomplete="name" value="' + h(f.ten) + '"></label>' +
      '<label class="dong">Số Zalo của phụ huynh<input class="o" id="sdt" name="sdt" type="tel" inputmode="tel" autocomplete="tel" value="' + h(f.sdt) + '"></label>' +
      '<label class="dong">Số điện thoại học sinh<input class="o" id="sdtHs" name="sdtHs" type="tel" inputmode="tel" value="' + h(f.sdtHs || '') + '"></label>' +
      '<label class="dong">Trường đang học (không bắt buộc)<input class="o" id="truong" name="truong" value="' + h(f.truong) + '"></label>' +
      '<fieldset><legend>Con muốn đạt mấy điểm môn này?</legend><div class="chip">' + chip('mucTieu', [['6.5', '6,5'], ['7', '7'], ['8', '8'], ['9', '9 trở lên']], 'radio', (v) => f.mucTieu === v) + '</div></fieldset>' +
      '<fieldset><legend>Phần nào con thấy khó?</legend><div class="chip">' + chip('kho', KHO.map((k) => [k, k]), 'checkbox', (v) => f.kho.includes(v)) + '</div></fieldset>' +
      '<p class="loi" id="loi" role="alert" hidden></p><p class="phu">Trung tâm chỉ dùng thông tin này để gửi kết quả và tư vấn lớp học.</p>' +
      '<button class="nut">' + (!x ? 'Gửi cho trung tâm' : az ? 'Mở đề trên Azota' : 'Bắt đầu làm bài') + '</button></form>' +
      '<aside class="debai">' + dauDe(r, x) + (x ? '<dl>' + (x.ids.length ? '<div><dt>Số câu</dt><dd>' + x.so + '</dd></div>' : '') + '<div><dt>Thời gian</dt><dd>' + x.phut + ' phút</dd></div></dl><ul><li>Chuẩn bị giấy nháp và máy tính cầm tay.</li><li>Câu nào không biết con cứ bỏ qua, đừng đoán. Như vậy kết quả mới đúng sức của con.</li>' + (az ? '<li>Đề phần này mở trên Azota. Trợ giảng sẽ nhắn kết quả sau.</li>' : '<li>Lỡ thoát ra hay mất mạng, mở lại trang là làm tiếp được.</li>') + '</ul>' : '<p style="margin-top:12px">Trung tâm sẽ chọn đề phù hợp và gửi qua Zalo.</p>') + '</aside></div></div>';
  }
  /* Ngân hàng: con bỏ tích những bài trường chưa dạy */
  function baiNH(x) {
    if (!x || !x.ids.length || !C.laNganHang(x.d)) return [];
    const ds = C.hang(K.loTrinh, S.khoi);
    return ds.slice(0, ds.findIndex((r) => r.ma === S.bai) + 1).filter((r) => x.d.cau.some((c) => c.bai === r.ma || (c.baiY || []).includes(r.ma)));
  }
  /* Tiêu đề khung đề: liệt kê đủ các bài đang được tích */
  function dauDe(r, x) {
    const l = baiNH(x).filter((b) => !(S.bo || []).includes(b.ma));
    if (!l.length) return '<h2>' + h(r.bai) + '</h2>';
    return l.length === 1 ? '<h2>' + h(l[0].bai) + '</h2>' : '<h2>Nội dung kiểm tra</h2><ul style="margin-top:12px">' + l.map((b) => '<li>' + h(b.bai) + '</li>').join('') + '</ul>';
  }
  function chonBai(x) {
    const co = baiNH(x);
    if (co.length < 2) return '';
    return '<fieldset><legend>Đề sẽ hỏi các bài này. Bài nào con chưa học thì bỏ tích.</legend><div class="chip">' + co.map((r) => '<label><input type="checkbox" name="hoc" value="' + h(r.ma) + '"' + ((S.bo || []).includes(r.ma) ? '' : ' checked') + '><span>' + h(r.bai.split('.')[0]) + '</span></label>').join('') + '</div></fieldset>';
  }
  function guiForm() {
    const f = $('#f'), d = new FormData(f), i = S.info; i.ten = d.get('ten').trim().replace(/\s+/g, ' '); i.sdt = d.get('sdt').trim(); i.truong = d.get('truong').trim(); i.sdtHs = d.get('sdtHs').trim(); i.mucTieu = d.get('mucTieu') || ''; i.kho = d.getAll('kho');
    const so = i.sdt.replace(/[^\d+]/g, ''), loi = i.ten.length < 2 ? ['ten', 'Con điền giúp họ và tên nhé.'] : !/^(\+?84|0)\d{9}$/.test(so) ? ['sdt', 'Số Zalo cần đủ 10 chữ số, ví dụ 0912 345 678.'] : !/^(\+?84|0)\d{9}$/.test(i.sdtHs.replace(/[^\d+]/g, '')) ? ['sdtHs', 'Số điện thoại học sinh cần đủ 10 chữ số.'] : null;
    const l = $('#loi'); l.hidden = !loi; if (loi) { l.textContent = loi[1]; $('#' + loi[0]).focus(); return; }
    guiLen($('#f .nut'), l);
  }
  async function guiLen(nut, l) {
    const x = deCho(S.bai), chu = nut.textContent;
    nut.disabled = true; nut.textContent = 'Đang gửi…';
    try {
      if (!x || !x.ids.length) { const r = await K.goi('quanTam', { bai: S.bai, info: S.info }); S.buoc = 'xong'; S.az = r.link; }
      else {
        const r = await K.goi('batDau', { bai: S.bai, info: S.info, bo: S.bo || [] });
        S.lam = { ticket: r.ticket, de: r.de, ids: r.ids, ans: {}, chua: {}, cur: 0, tu: Date.now(), phut: r.phut, roi: 0 }; S.buoc = 'lam';
      }
      luu(); ve();
    } catch (e) { nut.disabled = false; nut.textContent = chu; l.textContent = e.message; l.hidden = false; }
  }
  function vXong() {
    app.innerHTML = '<div class="hep"><h1>' + (S.az ? 'Mở đề để làm bài' : 'Trung tâm đã ghi nhận') + '</h1><p style="margin:12px 0 22px;max-width:56ch">' + (S.az ? 'Con làm bài trên Azota, nhớ điền đúng họ tên ' + h(S.info.ten) + ' để trợ giảng tìm được bài.' : 'Trung tâm sẽ gửi đề cho con qua Zalo ' + h(S.info.sdt) + '.') + '</p><div class="hang">' + (S.az ? '<a class="nut" target="_blank" rel="noopener" href="' + h(url(S.az)) + '">Mở đề Azota</a>' : '') + '<button class="nut vien" data-a="lai">Về trang đầu</button></div></div>';
  }

  /* ---------- Bước 3: làm bài ---------- */
  const conLai = () => S.lam.phut * 60 - Math.floor((Date.now() - S.lam.tu) / 1000);
  const daLam = () => S.lam.ids.filter((i) => !C.trong(S.lam.de.cau[i], S.lam.ans[i])).length;
  function luoi() {
    const d = S.lam.de, L = S.lam; let s = '', p = 0, n = 0;
    L.ids.forEach((i, k) => { const c = d.cau[i]; if (c.phan !== p) { s += (p ? '</div>' : '') + '<h3>Phần ' + c.phan + '</h3><div>'; p = c.phan; n = 0; } n++; const co = !C.trong(c, L.ans[i]); s += '<button data-a="den" data-x="' + k + '" class="' + (co ? 'co ' : '') + (k === L.cur ? 'nay' : '') + '" aria-label="Phần ' + p + ' câu ' + n + (co ? ', đã làm' : '') + '">' + n + '</button>'; });
    return s + '</div>';
  }
  function vLam() {
    const d = S.lam.de, L = S.lam, i = L.ids[L.cur], c = d.cau[i], a = L.ans[i], n = L.ids.slice(0, L.cur + 1).filter((k) => d.cau[k].phan === c.phan).length, cuoi = L.cur === L.ids.length - 1;
    const tl = c.phan === 1 ? '<div class="pa">' + 'ABCD'.split('').map((k, j) => '<button data-a="chon" data-x="' + k + '" aria-pressed="' + (a === k) + '"><b>' + k + '</b><span data-t>' + h(c.pa[j]) + '</span></button>').join('') + '</div>'
      : c.phan === 2 ? '<div class="yds">' + c.pa.map((t, j) => '<div><span><b>' + 'abcd'[j] + '.</b> <span data-t>' + h(t) + '</span></span><span class="ds">' + [['D', 'Đúng'], ['S', 'Sai']].map(([v, u]) => '<button data-a="ds" data-x="' + j + v + '" aria-pressed="' + ((a || '')[j] === v) + '">' + u + '</button>').join('') + '</span></div>').join('') + '</div>'
        : '<label class="dong" for="dien">Đáp án (chỉ điền số)</label><div class="dien" style="margin-top:6px"><button data-a="am" aria-label="Đổi dấu âm dương">±</button><input class="o" id="dien" inputmode="decimal" autocomplete="off" value="' + h(a || '') + '"></div>';
    app.innerHTML = '<div class="thanh"><div><span class="gio" id="gio" role="timer"></span><button class="nut vien nho" data-a="luoi">Đã làm ' + daLam() + '/' + L.ids.length + '</button><button class="nut nho" data-a="nop">Nộp bài</button></div><div class="tien" style="padding:0;max-width:none"><i style="width:' + daLam() / L.ids.length * 100 + '%"></i></div></div>' +
      '<div class="phong"><section class="cau"><h2>Câu ' + n + '</h2><p class="phu">' + PHAN[c.phan] + '</p>' + noiDung(c) + tl + '<label class="chuahoc"><input type="checkbox" id="chua"' + (L.chua[i] ? ' checked' : '') + '>Con chưa học phần này</label><div class="buoc"><button class="nut vien" data-a="lui"' + (L.cur ? '' : ' disabled') + '>Câu trước</button><button class="nut" data-a="' + (cuoi ? 'nop' : 'toi') + '">' + (cuoi ? 'Nộp bài' : 'Câu sau') + '</button></div></section><aside class="luoi">' + luoi() + '</aside></div>';
    toan(app); tich();
  }
  function tich() {
    clearInterval(dongHo); const chay = () => { const g = $('#gio'); if (!g || S.buoc !== 'lam') return clearInterval(dongHo); const t = conLai(); if (t <= 0) { g.textContent = '00:00'; clearInterval(dongHo); if (!S.lam.loiNop) nop(true); return; } g.textContent = String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'); g.classList.toggle('gap', t < 300); };
    dongHo = setInterval(chay, 1000); chay();
  }
  function hoiNop() {
    const con = S.lam.ids.length - daLam();
    moHop('<h2>Nộp bài?</h2><p>' + (con ? 'Con còn ' + con + ' câu chưa làm. Câu nào không biết thì bỏ trống cũng được.' : 'Con đã làm hết các câu.') + '</p><div class="hang"><button class="nut" data-a="nop-that">Nộp bài</button><button class="nut vien" data-a="dong">Làm tiếp</button></div>');
  }
  async function nop(het) {
    const L = S.lam; if (!L || L.dangNop) return;
    L.dangNop = true; clearInterval(dongHo); moHop('<h2>Đang nộp bài…</h2><p>Con chờ vài giây, đừng đóng trang.</p>');
    try {
      const kq = await K.goi('nop', { ticket: L.ticket, ans: L.ans, chua: L.chua, roi: L.roi });
      hop.close(); S.kq = kq; S.lam = null; S.buoc = 'kq'; luu(); ve(); if (het) bao('Hết giờ, bài của con đã được nộp.');
    } catch (e) {
      L.dangNop = false; L.loiNop = true; luu();
      moHop('<h2>Chưa nộp được bài</h2><p>' + h(e.message) + ' Bài làm vẫn được giữ trên máy này.</p><div class="hang"><button class="nut" data-a="nop-that">Nộp lại</button><button class="nut vien" data-a="dong">Đóng</button></div>');
    }
  }

  /* ---------- Bước 4: kết quả cho học sinh, phụ huynh ---------- */
  const vach = (ds) => '<div class="vach">' + ds.map((b) => '<div class="' + (b.tl < 0.5 ? 'y' : '') + '"><span>' + h(b.ten[0].toUpperCase() + b.ten.slice(1)) + '</span><span>đúng ' + b.dung + '/' + b.tong + ' ý</span><i style="--w:' + b.tl * 100 + '%"></i></div>').join('') + '</div>';
  function vKq() {
    const bl = S.kq; if (!bl || !bl.q) { S.buoc = 'chon'; return vChon(); }
    const q = bl.q, m = C.manh(q), y = C.yeu(q), mt = +bl.mucTieu;
    const cau = (m.length > 2 && m.length === q.bai.length ? 'Con đã nắm chắc cả ' + m.length + ' bài được kiểm tra. ' : m.length ? 'Con đã nắm chắc phần ' + C.noi(m.map((b) => b.ten)) + '. ' : '') + (y.length ? 'Phần cần học lại trước: ' + C.noi(y.slice(0, 2).map((b) => b.ten)) + '.' : m.length ? '' : 'Con đã hiểu ý chính của các bài, giờ cần luyện thêm cho chắc.');
    app.innerHTML = '<section class="kq"><div><div class="diem">' + C.so(q.diem) + '<small>trên thang 10' + (mt ? ', mục tiêu ' + C.so(mt) : '') + '</small></div><div><h1>' + h(bl.ten) + '</h1><p>' + h(cau) + '</p></div></div></section><div class="hep"><div class="hai"><section><h2>Theo từng bài</h2>' + vach(q.bai) + '</section><section><h2>Theo loại câu</h2>' + vach(q.loai) + '</section></div>' +
      '<section class="sau"><h2>Việc tiếp theo</h2><p style="margin:10px 0 18px;max-width:60ch">Trung tâm sẽ nhắn nhận xét chi tiết và tư vấn lớp phù hợp qua Zalo ' + h(bl.sdt) + '. Cần trao đổi ngay, phụ huynh gọi ' + h(K.caiDat.hotline[0]) + '.</p><div class="hang"><a class="nut" href="tel:' + K.caiDat.hotline[0].replace(/\s/g, '') + '">Gọi trung tâm</a><button class="nut vien" data-a="lai">Về trang đầu</button></div></section></div>';
  }

  /* ---------- Đăng nhập nội bộ ---------- */
  const thanhNoiBo = (v) => '<nav class="tab noibo" aria-label="Phần nội bộ"><a href="#tu-van" class="' + (v === 'tv' ? 'on' : '') + '">Kết quả</a><a href="#cap-nhat" class="' + (v === 'ql' ? 'on' : '') + '">Cập nhật đề</a><button class="chu" data-a="thoat">Thoát</button></nav>';
  function vDangNhap(vai) {
    app.innerHTML = '<div class="hep"><h1>' + (vai === 'ql' ? 'Cập nhật đề và lộ trình' : 'Dành cho tư vấn viên') + '</h1><form id="dn" data-vai="' + vai + '" style="max-width:340px;margin-top:18px" novalidate><label class="dong">' + (vai === 'ql' ? 'Mật khẩu cập nhật' : 'Mật khẩu tư vấn viên') + '<input class="o" id="mk" type="password" autocomplete="current-password"></label><p class="loi" id="loi" role="alert" hidden></p><button class="nut" style="margin-top:14px">Vào</button></form></div>';
  }
  async function dangNhap(f) {
    const nut = $('button', f), l = $('#loi'); nut.disabled = true; l.hidden = true;
    try { await K.dangNhap(f.dataset.vai, $('#mk').value); tv = null; cnDu = false; ve(); }
    catch (e) { nut.disabled = false; l.textContent = e.message; l.hidden = false; }
  }
  const loiTai = (e) => { if (e.auth) { ve(); return bao(e.message); } app.innerHTML = '<div class="hep"><p>' + h(e.message) + '</p><button class="nut vien" data-a="tai-lai" style="margin-top:14px">Thử lại</button></div>'; };

  /* ---------- Tư vấn viên ---------- */
  const dangXem = () => /^#tu-van/.test(location.hash);
  async function taiDs() {
    app.innerHTML = '<p class="cho">Đang tải danh sách…</p>';
    try { const r = await K.goi('dsKetQua'); K.caiDat.xepLop = r.xepLop; tv = { ds: r.ds, ct: {} }; if (dangXem()) vTuVan(); } catch (e) { loiTai(e); }
  }
  async function taiPhieu(id) {
    try { const bl = await K.goi('ketQua', { id }); if (!tv) return; tv.ct[id] = bl; if (dangXem() && tvId === id) vTuVan(); } catch (e) { loiTai(e); }
  }
  const luc = (t) => new Date(t).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' });
  function phieu(bl) {
    const dau = '<div><h2>' + h(bl.ten) + '</h2><p class="phu">Lớp ' + h(bl.khoi) + (bl.truong ? ', ' + h(bl.truong) : '') + ' · Zalo PH ' + h(bl.sdt) + (bl.sdtHs ? ' · SĐT học sinh ' + h(bl.sdtHs) : '') + ' · học đến ' + h(bl.baiTen) + '</p></div>' +
      '<label class="dong" style="max-width:320px">Người phụ trách<input class="o" id="phuTrach" data-id="' + h(bl.id) + '" maxlength="40" value="' + h(bl.phuTrach || '') + '" placeholder="Tên người đang tư vấn"></label>';
    if (bl.trangThai !== 'đã nộp' || !bl.cau) return '<div class="phieu">' + dau + '<div class="luuy"><h3>' + (bl.trangThai === 'làm Azota' ? 'Con làm đề ' + h(bl.de) + ' trên Azota' : 'Chờ trung tâm gửi đề') + '</h3><p>' + (bl.trangThai === 'làm Azota' ? 'Xem điểm trên Azota rồi nhắn kết quả cho phụ huynh.' : 'Bài này chưa có đề sẵn.') + '</p></div></div>';
    const d = { cau: bl.cau }, q = C.cham(d, bl, K.loTrinh), ly = C.luuY(bl, q, K.loTrinh), dem = {};
    const s4 = [['Điểm', C.so(q.diem)], ['Mục tiêu', bl.mucTieu ? C.so(bl.mucTieu) : 'chưa chọn'], ['Thời gian', bl.phutLam + '/' + bl.phut + ' phút'], ['Gợi ý xếp lớp', C.xepLop(q, K.caiDat).ten]];
    const o = q.cau.map((x) => { const c = d.cau[x.i]; dem[c.phan] = (dem[c.phan] || 0) + 1; return { ...x, c, ten: c.phan + '.' + dem[c.phan] }; }), z = o.find((x) => x.i === tvCau);
    const traLoi = (c, a) => (C.trong(c, a) ? 'bỏ trống' : c.phan === 2 ? [0, 1, 2, 3].map((k) => 'abcd'[k] + ' ' + ({ D: 'Đúng', S: 'Sai' }[a[k]] || 'trống')).join(', ') : a);
    return '<div class="phieu">' + dau + '<div class="so4">' + s4.map(([t, v]) => '<div><small>' + t + '</small><b>' + h(v) + '</b></div>').join('') + '</div>' +
      (ly.length ? '<div class="luuy"><h3>Lưu ý khi tư vấn</h3><ul>' + ly.map((t) => '<li>' + h(t) + '</li>').join('') + '</ul></div>' : '') +
      '<div><label class="dong" for="nx"><span style="font:800 21px Montserrat,sans-serif">Nhận xét gửi phụ huynh</span></label><p class="phu">Máy soạn sẵn, sửa lại nếu cần rồi chép sang Zalo.</p><textarea class="o" id="nx" data-id="' + h(bl.id) + '" rows="13" style="margin:10px 0">' + h(bl.nx || C.nhanXet(bl, q)) + '</textarea><button class="nut" data-a="chep-nx">Chép nhận xét</button></div>' +
      '<div class="hai"><section><h3>Theo từng bài</h3>' + vach(q.bai) + '</section><section><h3>Theo loại câu</h3>' + vach(q.loai) + '</section></div>' +
      '<div><h3>Từng câu</h3><p class="phu">Xanh là đúng, cam là sai, vàng là đúng một phần, viền xám là bỏ trống. Bấm để xem câu.</p><div class="o28">' + o.map((x) => '<button class="' + x.tt + '" data-a="tv-cau" data-x="' + x.i + '" aria-pressed="' + (x === z) + '">' + x.ten + '</button>').join('') + '</div>' +
      (z ? '<div class="cau" style="margin-top:18px">' + noiDung(z.c) + (z.c.pa ? '<ol type="' + (z.c.phan === 2 ? 'a' : 'A') + '">' + z.c.pa.map((t) => '<li data-t>' + h(t) + '</li>').join('') + '</ol>' : '') + '<p>Con trả lời: <b>' + h(traLoi(z.c, bl.ans[z.i])) + '</b><br>Đáp án: <b>' + h(traLoi(z.c, z.c.dapAn)) + '</b>' + (bl.chua && bl.chua[z.i] ? '<br>Con báo chưa học phần này.' : '') + '</p></div>' : '') + '</div></div>';
  }
  function vTuVan() {
    if (!K.vai()) return vDangNhap('tv');
    if (!tv) return taiDs();
    if (!tv.ds.some((x) => x.id === tvId)) tvId = tv.ds[0] ? tv.ds[0].id : null;
    const bl = tv.ct[tvId];
    if (tvId && !bl) taiPhieu(tvId);
    app.innerHTML = '<div class="rong">' + thanhNoiBo('tv') + '<div class="hang"><h1>Kết quả kiểm tra</h1><button class="nut vien nho" data-a="tai-lai">Tải lại</button></div><div class="tv"><nav class="ds-kq" aria-label="Danh sách học sinh">' + tv.ds.map((x) => '<button data-a="tv" data-x="' + h(x.id) + '" aria-pressed="' + (x.id === tvId) + '"><b>' + h(x.ten) + '</b><b>' + (x.trangThai === 'đã nộp' ? C.so(x.diem) : '–') + '</b><small>Lớp ' + h(x.khoi) + ' · ' + luc(x.luc) + (x.trangThai === 'đã nộp' ? '' : ' · ' + h(x.trangThai)) + (x.phuTrach ? ' · ' + h(x.phuTrach) : '') + '</small></button>').join('') + '</nav>' + (bl ? phieu(bl) : '<p>' + (tvId ? 'Đang tải phiếu…' : 'Chưa có bài nào.') + '</p>') + '</div></div>';
    toan(app);
  }
  function suaPhieu(t, khoa, truong) {
    const id = t.dataset.id, bl = tv.ct[id], v = t.value;
    bl[truong] = v; if (truong === 'phuTrach') tv.ds.find((x) => x.id === id).phuTrach = v;
    K.hen(truong + id, () => K.goi('luuKetQua', { id, [khoa]: v }), daLuu);
  }
  const daLuu = (e) => { if (!e) return bao('Đã lưu.'); if (e.auth) { ve(); return bao(e.message); } moHop('<h2>Chưa lưu được</h2><p>' + h(e.message) + '</p><div class="hang"><button class="nut vien" data-a="dong">Đóng</button></div>'); };

  /* ---------- Cập nhật đề, lộ trình ---------- */
  function canXem() {
    const o = [], dung = new Set();
    K.loTrinh.forEach((r) => { const m = C.deCua(K.loTrinh, r.ma), d = timDe(m); if (m) dung.add(m); const t = 'Lớp ' + r.khoi + ', ' + r.bai + ': ';
      if (!m) o.push(t + 'chưa có đề.'); else if (!d) o.push(t + 'không tìm thấy đề ' + m + '.'); else if (d.kieu !== 'web' && !d.link) o.push(t + 'đề ' + m + ' chưa có link.'); else if (d.kieu === 'web' && C.locCau(d, K.loTrinh, r.ma).length < K.caiDat.soCauToiThieu) o.push(t + 'đề ' + m + ' có quá ít câu thuộc phần đã học.'); });
    const thua = K.de.filter((d) => !dung.has(d.ma)).map((d) => d.ma); if (thua.length) o.push('Đề chưa dùng ở bài nào: ' + thua.join(', ') + '.');
    return o;
  }
  const luaDe = (r) => { const ds = C.hang(K.loTrinh, r.khoi), tr = ds[ds.indexOf(r) - 1], ke = tr ? C.deCua(K.loTrinh, tr.ma) : ''; return '<option value="">' + (ke ? 'Như bài trên (' + h(ke) + ')' : 'Chưa có đề') + '</option>' + K.de.filter((d) => d.khoi === r.khoi || d.ma === r.de).map((d) => '<option value="' + h(d.ma) + '"' + (d.ma === r.de ? ' selected' : '') + '>' + h(d.ma) + (d.kieu === 'web' ? ' (chấm trên web)' : ' (Azota)') + '</option>').join(''); };
  async function taiCn() {
    app.innerHTML = '<p class="cho">Đang tải dữ liệu…</p>';
    try { napDu(await K.goi('taiDuLieu')); if (/^#cap-nhat/.test(location.hash)) vCapNhat(); } catch (e) { loiTai(e); }
  }
  function napDu(r) { K.loTrinh = r.loTrinh; K.de = r.de; K.caiDat.xepLop = r.xepLop; cnDu = true; }
  const luuLoTrinh = () => K.hen('lt', () => K.goi('luuLoTrinh', { loTrinh: K.loTrinh }), daLuu);
  function vCapNhat() {
    if (K.vai() !== 'ql') return vDangNhap('ql');
    if (!cnDu) return taiCn();
    const T = [['lt', 'Lộ trình học'], ['de', 'Bộ đề'], ['xl', 'Xếp lớp']];
    let s = '';
    if (cn.de) return vNhap();
    if (cn.tab === 'lt') {
      const ds = C.hang(K.loTrinh, cn.khoi), cx = canXem(); let ch = null;
      s = '<p style="max-width:70ch">Mỗi dòng là một bài học sinh có thể chọn. Cột Đề dùng để trống thì lấy đề của bài phía trên, nên thêm một đề mới chỉ cần chọn ở bài bắt đầu dùng.</p>' + (cx.length ? '<div class="xem"><h3>Chỗ cần xem lại</h3><ul>' + cx.map((t) => '<li>' + h(t) + '</li>').join('') + '</ul></div>' : '') +
        '<div class="lop">' + ['6', '7', '8', '9', '10', '11', '12'].map((k) => '<button data-a="cn-khoi" data-x="' + k + '" aria-pressed="' + (k === cn.khoi) + '" aria-label="Lớp ' + k + '">' + k + '</button>').join('') + '</div><table class="bg"><thead><tr><th>Bài</th><th style="width:130px">Mốc (ngày/tháng)</th><th style="width:270px">Đề dùng</th><th style="width:124px"></th></tr></thead><tbody>' +
        ds.map((r) => { const g = r.chuong !== ch && r.chuong ? '<tr class="chg"><td colspan="4">' + h(r.chuong) + '</td></tr>' : ''; ch = r.chuong; const m = h(r.ma); return g + '<tr><td><input class="o" data-lt="bai" data-m="' + m + '" aria-label="Tên bài" value="' + h(r.bai) + '"></td><td data-l="Mốc (ngày/tháng)"><input class="o" data-lt="moc" data-m="' + m + '" aria-label="Mốc ngày tháng" value="' + h(r.moc) + '"></td><td data-l="Đề dùng"><select class="o" data-lt="de" data-m="' + m + '" aria-label="Đề dùng">' + luaDe(r) + '</select></td><td><span class="cong"><button data-a="len" data-x="' + m + '" aria-label="Chuyển lên">↑</button><button data-a="them" data-x="' + m + '" aria-label="Thêm bài bên dưới">+</button><button data-a="bo" data-x="' + m + '" aria-label="Xoá bài">×</button></span></td></tr>'; }).join('') +
        '</tbody></table><div class="hang" style="margin-top:20px"><button class="nut vien nho" data-a="chep-lt">Chép bảng lớp ' + cn.khoi + '</button><button class="nut vien nho" data-a="dan-lt">Dán bảng từ Google Sheet</button></div>';
    } else if (cn.tab === 'de') {
      s = '<p style="max-width:70ch">Thả file Word theo mẫu đề của trung tâm. Trang tự tách câu, hình và bảng; thầy điền đáp án và chọn bài cho từng câu.</p><label class="tha" id="tha"><b>Thả file .docx vào đây hoặc bấm để chọn</b><span class="phu" id="tha-t">Nhận đủ 3 phần: chọn đáp án, đúng sai, trả lời ngắn</span><input type="file" id="tep" accept=".docx" hidden></label><table class="bg"><thead><tr><th>Mã đề</th><th>Tên đề</th><th>Lớp</th><th>Làm ở đâu</th><th></th></tr></thead><tbody>' +
        K.de.map((d) => '<tr><td><b>' + h(d.ma) + '</b></td><td>' + h(d.ten) + '</td><td data-l="Lớp">' + h(d.khoi) + '</td><td>' + (d.kieu === 'web' ? '<span class="the x">Trên web, ' + d.cau.length + ' câu</span>' : d.link ? '<span class="the">Azota</span>' : '<span class="the c">Chưa có link</span>') + '</td><td>' + (d.kieu === 'web' ? '<button class="nut vien nho" data-a="sua-de" data-x="' + h(d.ma) + '">Sửa</button>' : '') + '</td></tr>').join('') + '</tbody></table>';
    } else s = '<p style="max-width:70ch">Gợi ý xếp lớp chỉ tư vấn viên thấy.</p><table class="bg" style="max-width:640px;margin-top:14px"><thead><tr><th style="width:130px">Từ điểm</th><th>Gợi ý xếp vào</th></tr></thead><tbody>' + K.caiDat.xepLop.map((x, i) => '<tr><td data-l="Từ điểm"><input class="o" data-xl="tu" data-i="' + i + '" inputmode="decimal" aria-label="Từ điểm" value="' + C.so(x.tu) + '"></td><td data-l="Gợi ý xếp vào"><input class="o" data-xl="ten" data-i="' + i + '" aria-label="Tên nhóm" value="' + h(x.ten) + '"></td></tr>').join('') + '</tbody></table>';
    app.innerHTML = '<div class="rong">' + thanhNoiBo('ql') + '<h1>Cập nhật đề và lộ trình</h1><p class="phu" style="margin-top:8px">Sửa xong trang tự lưu vào Google Sheet.</p><div class="tab">' + T.map(([k, t]) => '<button data-a="tab" data-x="' + k + '" aria-pressed="' + (k === cn.tab) + '">' + t + '</button>').join('') + '</div>' + s + '</div>';
    const t = $('#tha'); if (t) { t.ondragover = (e) => { e.preventDefault(); t.classList.add('keo'); }; t.ondragleave = () => t.classList.remove('keo'); t.ondrop = (e) => { e.preventDefault(); t.classList.remove('keo'); if (e.dataTransfer.files[0]) docWord(e.dataTransfer.files[0]); }; }
  }
  async function docWord(f) {
    const t = $('#tha-t'); t.textContent = 'Đang đọc ' + f.name + '…';
    try {
      if (!window.JSZip) await nap('https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js');
      const r = await window.DocxReader.readFile(f.name, new Uint8Array(await f.arrayBuffer()), { JSZip: window.JSZip, Importer: window.Importer });
      const u = {}; await Promise.all((r.images || []).map((im) => new Promise((ok) => { const x = new FileReader(); x.onload = () => { u[im.n] = x.result; ok(); }; x.onerror = ok; x.readAsDataURL(new Blob([im.data], { type: im.mime })); })));
      window.DocxReader.attachImages(r.questions, u);
      if (!r.questions.length) throw new Error('Không tìm thấy câu hỏi nào. Kiểm tra lại file có dòng "Câu 1:", "Câu 2:"… không.');
      const m = /(?:^|\D)(6|7|8|9|10|11|12)(?:\D|$)/.exec(f.name);
      cn.de = { ma: '', ten: f.name.replace(/\.docx$/i, '').replace(/_/g, ' '), khoi: m ? m[1] : '12', kieu: 'web', phut: 50, link: '', moi: true, tuBai: '', cau: r.questions.map((q) => ({ phan: q.phan, noiDung: q.noiDung, hinh: q.hinhAnh || '', ...(q.phan < 3 ? { pa: [q.A, q.B, q.C, q.D] } : {}), dapAn: q.phan === 2 ? String(q.dapAn || '').replace(/Đ/g, 'D') : String(q.dapAn || ''), bai: '', loai: q.phan === 3 ? 'TT' : 'LT', muc: '' })) };
      vNhap();
    } catch (e) { t.textContent = 'Chưa đọc được file: ' + (e && e.message ? e.message : 'không tải được thư viện, thử lại khi có mạng.'); }
  }
  const hienDs = (s) => String(s || '').replace(/D/g, 'Đ');
  function gopDapAn(p) { return cn.de.cau.filter((c) => c.phan === p).map((c) => (p === 2 ? hienDs(c.dapAn) : c.dapAn) || '_').join(p === 1 ? '' : p === 2 ? ' ' : '; '); }
  function vNhap() {
    const d = cn.de, ds = C.hang(K.loTrinh, d.khoi), n = {}, thieu = d.cau.filter((c) => !hopLe(c)).length, cb = d.cau.filter((c) => !c.bai).length;
    const op = (v, tr) => '<option value="">' + tr + '</option>' + ds.map((r) => '<option value="' + h(r.ma) + '"' + (r.ma === v ? ' selected' : '') + '>' + h(r.bai) + '</option>').join('');
    app.innerHTML = '<div class="rong"><button class="chu" data-a="huy-de">Về danh sách đề</button><h1>' + (d.moi ? 'Đề mới từ file Word' : 'Sửa đề ' + h(d.ma)) + '</h1><p style="margin-top:8px">' + d.cau.length + ' câu. <span id="nh-tt">' + ttNhap(thieu, cb) + '</span></p>' +
      '<div class="luoi3"><label class="dong">Mã đề<input class="o" data-de="ma" value="' + h(d.ma) + '"' + (d.moi ? '' : ' readonly') + '></label><label class="dong">Tên đề<input class="o" data-de="ten" value="' + h(d.ten) + '"></label><label class="dong">Thời gian (phút)<input class="o" data-de="phut" inputmode="numeric" value="' + h(d.phut) + '"></label></div>' +
      '<div class="luoi3"><label class="dong">Lớp<select class="o" data-de="khoi">' + ['6', '7', '8', '9', '10', '11', '12'].map((k) => '<option' + (k === d.khoi ? ' selected' : '') + '>' + k + '</option>').join('') + '</select></label><label class="dong" style="grid-column:span 2">Bắt đầu dùng từ bài<select class="o" data-de="tuBai">' + op(d.tuBai, 'Chọn sau ở Lộ trình học') + '</select></label></div>' +
      '<h2>Đáp án</h2><div class="luoi3">' + [[1, 'Phần 1, viết liền', 'BDCA…'], [2, 'Phần 2, cách nhau dấu cách', 'ĐĐSS ĐSĐS'], [3, 'Phần 3, cách nhau dấu ;', '927; 1,8']].map(([p, t, g]) => '<label class="dong">' + t + '<input class="o" data-da="' + p + '" placeholder="' + g + '" value="' + h(d.cau.some((c) => c.phan === p && c.dapAn) ? gopDapAn(p) : '') + '"></label>').join('') + '</div>' +
      '<h2>Câu hỏi thuộc bài nào</h2><table class="bg"><thead><tr><th>Câu</th><th>Nội dung</th><th style="width:70px">Đáp án</th><th style="width:270px">Bài</th><th style="width:150px">Loại</th></tr></thead><tbody>' +
      d.cau.map((c, i) => { n[c.phan] = (n[c.phan] || 0) + 1; return '<tr><td><b>' + c.phan + '.' + n[c.phan] + '</b></td><td>' + h(c.noiDung.replace(/\s+/g, ' ').slice(0, 110)) + (c.noiDung.length > 110 ? '…' : '') + (c.hinh ? ' <span class="the">có hình</span>' : '') + '</td><td data-l="Đáp án" id="da' + i + '">' + h(c.phan === 2 ? hienDs(c.dapAn) : c.dapAn) + '</td><td><select class="o" data-c="bai" data-i="' + i + '" aria-label="Bài">' + op(c.bai, 'Chọn bài') + '</select></td><td><select class="o" data-c="loai" data-i="' + i + '" aria-label="Loại câu">' + Object.entries(C.LOAI).map(([k, t]) => '<option value="' + k + '"' + (k === c.loai ? ' selected' : '') + '>' + t[0].toUpperCase() + t.slice(1) + '</option>').join('') + '</select></td></tr>'; }).join('') +
      '</tbody></table><div class="hang" style="margin-top:22px"><button class="nut" data-a="luu-de">Lưu đề</button><p class="loi" id="loi" role="alert" hidden></p></div></div>';
  }
  const hopLe = (c) => (c.phan === 1 ? /^[ABCD]$/ : c.phan === 2 ? /^[DS]{4}$/ : /^[−-]?\d+([.,]\d+)?$/).test(String(c.dapAn).trim());
  const ttNhap = (t, b) => (t || b ? [t ? t + ' câu chưa có đáp án' : '', b ? b + ' câu chưa chọn bài' : ''].filter(Boolean).join(', ') + '.' : 'Đủ đáp án và bài.');
  function nhapDapAn(p, s) {
    const cs = cn.de.cau.filter((c) => c.phan === p), v = p === 1 ? s.toUpperCase().replace(/[^ABCD_]/g, '').split('') : p === 2 ? s.toUpperCase().replace(/Đ/g, 'D').split(/[^DS]+/).filter(Boolean) : s.split(';').map((x) => x.trim());
    cs.forEach((c, k) => { c.dapAn = v[k] && v[k] !== '_' ? v[k] : ''; }); cn.de.cau.forEach((c, i) => { $('#da' + i).textContent = c.phan === 2 ? hienDs(c.dapAn) : c.dapAn; }); capTt();
  }
  const capTt = () => { $('#nh-tt').textContent = ttNhap(cn.de.cau.filter((c) => !hopLe(c)).length, cn.de.cau.filter((c) => !c.bai).length); };
  async function luuDe() {
    const d = cn.de, l = $('#loi'), t = d.cau.filter((c) => !hopLe(c)).length, b = d.cau.filter((c) => !c.bai).length;
    const loi = !d.ma.trim() ? 'Điền mã đề, ví dụ KLT-102.' : d.moi && timDe(d.ma.trim()) ? 'Mã đề này đã có, chọn mã khác.' : t || b ? 'Còn thiếu: ' + ttNhap(t, b) : !(+d.phut > 0) ? 'Điền thời gian làm bài.' : '';
    l.hidden = !loi; if (loi) { l.textContent = loi; return; }
    const x = { ma: d.ma.trim(), ten: d.ten, khoi: d.khoi, phut: +d.phut, cau: d.cau }, nut = $('[data-a=luu-de]');
    nut.disabled = true; bao('Đang lưu đề…');
    try {
      napDu(await K.goi('luuDe', { de: x, tuBai: d.tuBai }));
      cn.de = null; cn.tab = d.tuBai ? 'lt' : 'de'; cn.khoi = x.khoi; ve(); bao('Đã lưu đề ' + x.ma + '.');
    } catch (e) { nut.disabled = false; l.textContent = e.message; l.hidden = false; }
  }
  const COT = ['khoi', 'chuong', 'ma', 'bai', 'moc', 'de'], TIEU = 'Khối\tChương\tMã bài\tBài\tMốc\tĐề dùng';
  function danLt(t) {
    const rs = window.Importer.parseTsv(t).filter((r) => /^(6|7|8|9|10|11|12)$/.test((r[0] || '').trim()) && (r[3] || '').trim()); if (!rs.length) return 'Chưa thấy dòng nào đúng mẫu. Cột đầu là khối (6 đến 12), cột thứ tư là tên bài.';
    const moi = rs.map((r, i) => { const o = {}; COT.forEach((c, k) => { o[c] = (r[k] || '').trim(); }); if (!o.ma) o.ma = 'L' + o.khoi + 'X' + Date.now().toString(36) + i; return o; });
    if (new Set(moi.map((r) => r.ma)).size < moi.length) return 'Có hai dòng trùng mã bài. Mỗi bài cần một mã riêng.';
    const ks = new Set(moi.map((r) => r.khoi)); K.loTrinh = K.loTrinh.filter((r) => !ks.has(r.khoi)).concat(moi); luuLoTrinh(); return '';
  }

  /* ---------- Điều khiển ---------- */
  function moHop(s) { hop.innerHTML = s; if (!hop.open) hop.showModal(); }
  function traLoi(i, v) { const L = S.lam; if (v === '' || v == null) delete L.ans[i]; else L.ans[i] = v; luu(); }
  function capNhatLam() { const n = daLam(), t = S.lam.ids.length; $('[data-a=luoi]').textContent = 'Đã làm ' + n + '/' + t; $('.tien i').style.width = n / t * 100 + '%'; $('.phong .luoi').innerHTML = luoi(); }
  const A = {
    khoi(x) { S.khoi = x; S.bai = ''; ve(); $('#hoi-bai').scrollIntoView({ block: 'start', behavior: 'smooth' }); },
    bai(x) { const y = scrollY; S.bai = x; S.bo = []; luu(); vChon(); scrollTo(0, y); const b = $('.dich button'); if (b) { const r = b.getBoundingClientRect(); if (r.top < 60 || r.bottom > innerHeight - 170) b.scrollIntoView({ block: 'center' }); b.focus({ preventScroll: true }); } },
    tiep() { S.buoc = 'tt'; luu(); ve(); }, ve() { S.buoc = 'chon'; ve(); },
    lai() { S = { khoi: '', bai: '', buoc: 'chon', info: { ten: '', sdt: '', truong: '', mucTieu: '', kho: [] }, lam: null, kq: null }; K.xoa('dangLam'); ve(); },
    gui() { const r = row(S.bai), t = 'Con làm bài kiểm tra đầu vào ở đây nhé, bài đã chọn sẵn: ' + r.bai + '\n' + lk(S.bai); moHop('<h2>Gửi cho con</h2><p>Con mở link là thấy đúng đề, không phải chọn lại.</p><textarea class="o" id="tin" rows="4" readonly style="margin-top:14px">' + h(t) + '</textarea><div class="hang"><button class="nut" data-a="chep-tin">Chép tin nhắn</button><button class="nut vien" data-a="dong">Đóng</button></div>'); },
    'chep-tin'() { chep($('#tin').value, 'Đã chép, dán vào Zalo cho con.'); }, dong() { hop.close(); },
    chon(x) { const i = S.lam.ids[S.lam.cur]; traLoi(i, S.lam.ans[i] === x ? '' : x); app.querySelectorAll('.pa button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.x === S.lam.ans[i])); capNhatLam(); },
    ds(x) { const i = S.lam.ids[S.lam.cur], a = (S.lam.ans[i] || '____').split(''), j = +x[0]; a[j] = a[j] === x[1] ? '_' : x[1]; traLoi(i, /[DS]/.test(a.join('')) ? a.join('') : ''); app.querySelectorAll('.ds button').forEach((b) => b.setAttribute('aria-pressed', a[+b.dataset.x[0]] === b.dataset.x[1])); capNhatLam(); },
    am() { const e = $('#dien'); e.value = /^[-−]/.test(e.value) ? e.value.slice(1) : '-' + e.value; traLoi(S.lam.ids[S.lam.cur], e.value === '-' ? '' : e.value); capNhatLam(); e.focus(); },
    den(x) { S.lam.cur = +x; if (hop.open) hop.close(); luu(); vLam(); scrollTo(0, 0); }, lui() { A.den(S.lam.cur - 1); }, toi() { A.den(S.lam.cur + 1); },
    luoi() { moHop('<h2>Các câu</h2><div class="luoi">' + luoi() + '</div><div class="hang"><button class="nut vien" data-a="dong">Đóng</button></div>'); },
    nop: hoiNop, 'nop-that'() { nop(false); },
    thoat() { K.thoat(); tv = null; cnDu = false; K.nap().then(ve, ve); }, 'tai-lai'() { tv = null; ve(); },
    tv(x) { tvId = x; tvCau = null; vTuVan(); if (innerWidth < 820 && $('.phieu')) $('.phieu').scrollIntoView(); }, 'tv-cau'(x) { const y = scrollY, nx = $('#nx').value; tvCau = tvCau === +x ? null : +x; vTuVan(); $('#nx').value = nx; scrollTo(0, y); },
    'chep-nx'() { chep($('#nx').value, 'Đã chép nhận xét, dán vào Zalo.'); },
    tab(x) { cn.tab = x; vCapNhat(); }, 'cn-khoi'(x) { cn.khoi = x; vCapNhat(); },
    len(x) { const r = row(x), ds = C.hang(K.loTrinh, r.khoi), t = ds[ds.indexOf(r) - 1]; if (!t) return; const a = K.loTrinh.indexOf(r), b = K.loTrinh.indexOf(t); K.loTrinh[a] = t; K.loTrinh[b] = r; if (r.chuong !== t.chuong) r.chuong = t.chuong; luuLt(); },
    them(x) { const r = row(x); K.loTrinh.splice(K.loTrinh.indexOf(r) + 1, 0, { khoi: r.khoi, chuong: r.chuong, ma: 'L' + r.khoi + 'X' + Date.now().toString(36), bai: 'Bài mới', moc: '', de: '' }); luuLt(); },
    bo(x) { const r = row(x); moHop('<h2>Xoá bài này?</h2><p>' + h(r.bai) + (r.de ? '. Đề ' + h(r.de) + ' vẫn còn trong Bộ đề.' : '') + '</p><div class="hang"><button class="nut" data-a="bo-that" data-x="' + h(x) + '">Xoá</button><button class="nut vien" data-a="dong">Giữ lại</button></div>'); },
    'bo-that'(x) { K.loTrinh = K.loTrinh.filter((r) => r.ma !== x); if (S.bai === x) S.bai = ''; hop.close(); luuLt(); },
    'chep-lt'() { chep([TIEU].concat(C.hang(K.loTrinh, cn.khoi).map((r) => COT.map((c) => r[c]).join('\t'))).join('\n'), 'Đã chép, dán vào Google Sheet.'); },
    'dan-lt'() { moHop('<h2>Dán bảng lộ trình</h2><p>Thứ tự cột: Khối, Chương, Mã bài, Bài, Mốc, Đề dùng. Bảng dán vào thay toàn bộ lộ trình của khối đó.</p><textarea class="o" id="dan" rows="7" style="margin-top:12px"></textarea><p class="loi" id="loi2" role="alert" hidden></p><div class="hang"><button class="nut" data-a="dan-that">Thay lộ trình</button><button class="nut vien" data-a="dong">Thôi</button></div>'); },
    'dan-that'() { const l = danLt($('#dan').value); if (l) { $('#loi2').hidden = false; $('#loi2').textContent = l; return; } if (!row(S.bai)) S.bai = ''; hop.close(); vCapNhat(); bao('Đã thay lộ trình.'); },
    'sua-de'(x) { const d = timDe(x); cn.de = JSON.parse(JSON.stringify(d)); cn.de.tuBai = ''; vNhap(); scrollTo(0, 0); }, 'huy-de'() { cn.de = null; vCapNhat(); }, 'luu-de': luuDe
  };
  function luuLt() { const y = scrollY; luuLoTrinh(); vCapNhat(); scrollTo(0, y); }

  document.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; if (A[b.dataset.a]) A[b.dataset.a](b.dataset.x); });
  document.addEventListener('submit', (e) => { if (e.target.id === 'f') { e.preventDefault(); guiForm(); } else if (e.target.id === 'dn') { e.preventDefault(); dangNhap(e.target); } });
  document.addEventListener('input', (e) => {
    const t = e.target, d = t.dataset;
    if (t.id === 'dien') { traLoi(S.lam.ids[S.lam.cur], t.value.trim()); capNhatLam(); }
    else if (t.id === 'nx') suaPhieu(t, 'nx', 'nx');
    else if (t.id === 'phuTrach') suaPhieu(t, 'phuTrach', 'phuTrach');
    else if (d.lt && d.lt !== 'de') { row(d.m)[d.lt] = t.value.trim(); luuLoTrinh(); }
    else if (d.de && t.tagName === 'INPUT') cn.de[d.de] = t.value;
    else if (d.da) nhapDapAn(+d.da, t.value);
    else if (d.xl) { const x = K.caiDat.xepLop[+d.i]; if (d.xl === 'ten') x.ten = t.value; else { const v = parseFloat(t.value.replace(',', '.')); if (!isNaN(v)) x.tu = v; } K.hen('xl', () => K.goi('luuXepLop', { xepLop: K.caiDat.xepLop }), daLuu); }
    else if (['ten', 'sdt', 'sdtHs', 'truong'].includes(t.name)) { S.info[t.name] = t.value; luu(); if ($('#loi')) $('#loi').hidden = true; }
  });
  document.addEventListener('change', (e) => {
    const t = e.target, d = t.dataset;
    if (t.id === 'chua') { S.lam.chua[S.lam.ids[S.lam.cur]] = t.checked; luu(); }
    else if (t.name === 'mucTieu') { S.info.mucTieu = t.value; luu(); } else if (t.name === 'kho') { S.info.kho = [...document.querySelectorAll('[name=kho]:checked')].map((x) => x.value); luu(); }
    else if (t.name === 'hoc') { if (!$('[name=hoc]:checked')) { t.checked = true; bao('Cần giữ lại ít nhất 1 bài.'); return; } S.bo = [...document.querySelectorAll('[name=hoc]:not(:checked)')].map((x) => x.value); luu(); const y = scrollY; vThongTin(); scrollTo(0, y); }
    else if (d.lt === 'de') { row(d.m).de = t.value; luuLt(); }
    else if (d.de === 'khoi') { cn.de.khoi = t.value; cn.de.tuBai = ''; cn.de.cau.forEach((c) => { c.bai = ''; delete c.baiY; }); vNhap(); } else if (d.de === 'tuBai') cn.de.tuBai = t.value;
    else if (d.c) { const c = cn.de.cau[+d.i]; c[d.c] = t.value; if (d.c === 'bai') delete c.baiY; capTt(); $('#loi').hidden = true; }
    else if (t.id === 'tep' && t.files[0]) docWord(t.files[0]);
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden && S.buoc === 'lam' && S.lam) { S.lam.roi++; luu(); } });

  function ve() {
    const hs = decodeURIComponent(location.hash.slice(1)), v = hs === 'tu-van' || hs === 'cap-nhat' ? hs : 'hoc-sinh';
    const m = /^bai-(.+)$/.exec(hs), r = m && row(m[1]);
    if (r && S.buoc !== 'lam') { S.khoi = r.khoi; S.bai = r.ma; S.buoc = 'tt'; luu(); history.replaceState(null, '', '#hoc-sinh'); }
        document.body.classList.toggle('lam', v === 'hoc-sinh' && S.buoc === 'lam'); clearInterval(dongHo);
    if (v === 'tu-van') vTuVan(); else if (v === 'cap-nhat') vCapNhat();
    else ({ chon: vChon, tt: vThongTin, lam: vLam, kq: vKq, xong: vXong }[S.buoc] || vChon)();
    const k = v + S.buoc; if (k !== vCu) scrollTo(0, 0); vCu = k;
  }
  window.addEventListener('hashchange', ve);
  window.addEventListener('beforeunload', (e) => { if (K.dangCho()) e.preventDefault(); });
  function khoiDong() {
    K.nap().then(() => {
      const x = K.lay('dangLam');
      if (x && x.info && (!x.bai || row(x.bai)) && (!x.lam || (x.lam.de && x.lam.de.cau))) S = x;
      if (S.lam) { S.lam.dangNop = false; S.lam.loiNop = false; }
      ve(); if (S.buoc === 'lam' && x) bao('Con làm tiếp bài đang dở nhé.');
    }, () => { app.innerHTML = '<p class="cho">Chưa tải được đề. Kiểm tra mạng rồi mở lại trang, hoặc gọi 0978 650 726.</p>'; });
  }
  khoiDong();
})();
