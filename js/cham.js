/* Chọn đề, chấm điểm, viết nhận xét. Hàm thuần, không đụng giao diện nên thử riêng được bằng Node. */
(function (root) {
  'use strict';
  const LOAI = { LT: 'lý thuyết', TT: 'tính toán', DT: 'đồ thị và thí nghiệm' };
  const so = (x, n = 1) => String(+(+x).toFixed(n)).replace('.', ',');
  const tenBai = (b) => { const t = String(b || '').replace(/^Bài \d+\.\s*/, ''); return t.length > 60 && t.includes('. ') ? t.split('. ')[0] : t.replace(/\. /g, ', '); };
  const hang = (lt, khoi) => lt.filter((r) => r.khoi === khoi);

  /* Ô "Đề dùng" để trống thì lấy đề của bài gần nhất phía trên. */
  function deCua(lt, ma) {
    const r = lt.find((x) => x.ma === ma); if (!r) return '';
    const ds = hang(lt, r.khoi);
    for (let i = ds.indexOf(r); i >= 0; i--) if (ds[i].de) return ds[i].de;
    return '';
  }
  /* Bỏ câu thuộc bài đứng sau bài con chọn. Bài lạ (không có trong lộ trình khối này) thì giữ. */
  function locCau(de, lt, ma, bo) {
    const r = lt.find((x) => x.ma === ma); if (!r) return de.cau.map((_, i) => i);
    const ds = hang(lt, r.khoi), den = ds.indexOf(r), tru = (bo || []).filter((m) => m !== ma);
    return de.cau.map((c, i) => [c, i]).filter(([c]) => [c.bai].concat(c.baiY || []).every((m) => !m || (ds.findIndex((x) => x.ma === m) <= den && !tru.includes(m)))).map(([, i]) => i);
  }
  /* Ngân hàng câu hỏi (mã đề bắt đầu bằng NH-): mỗi lượt bốc một bộ câu. Học 1–2 bài thì đề ngắn 30 phút. */
  const laNganHang = (de) => /^NH-/.test(de.ma);
  function khung(de, ids) {
    const it = new Set(ids.map((i) => de.cau[i].bai)).size <= 2, muon = it ? { 1: 12, 2: 2, 3: 3 } : { 1: 18, 2: 4, 3: 6 };
    const so = [1, 2, 3].reduce((s, p) => s + Math.min(muon[p], ids.filter((i) => de.cau[i].phan === p).length), 0);
    return { muon, so, phut: it ? 30 : 50 };
  }
  function rut(de, ids, ngau) {
    const tron = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(ngau() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const muon = khung(de, ids).muon, out = [];
    [1, 2, 3].forEach((p) => {
      const nhom = {}; ids.filter((i) => de.cau[i].phan === p).forEach((i) => (nhom[de.cau[i].bai] || (nhom[de.cau[i].bai] = [])).push(i));
      const q = tron(Object.values(nhom).map(tron)), lay = [];
      while (lay.length < muon[p] && q.some((g) => g.length)) q.forEach((g) => { if (g.length && lay.length < muon[p]) lay.push(g.pop()); });
      out.push(...tron(lay));
    });
    return out;
  }
  const diemToiDa = (c) => (c.phan === 2 ? 1 : 0.25);
  const phutLam = (de, ids) => {
    const t = de.cau.reduce((s, c) => s + diemToiDa(c), 0), a = ids.reduce((s, i) => s + diemToiDa(de.cau[i]), 0);
    return t === a ? de.phut : Math.max(10, Math.ceil((de.phut * a / t) / 5) * 5);
  };
  /* Bài các trường thường học tới, theo cột Mốc (dd/mm), năm học tính từ 01/06. */
  function goiY(lt, khoi, ngay) {
    const vt = (d, m) => ((m + 6) % 12) * 31 + d; // tháng 6 → 0
    const nay = vt(ngay.getDate(), ngay.getMonth() + 1);
    let kq = null, best = -1;
    hang(lt, khoi).forEach((r) => {
      const x = /^(\d{1,2})\/(\d{1,2})$/.exec(r.moc || ''); if (!x) return;
      const v = vt(+x[1], +x[2]); if (v <= nay && v >= best) { best = v; kq = r.ma; }
    });
    return kq;
  }
  const doc = (s) => { const t = String(s == null ? '' : s).trim().replace(/\s/g, '').replace(',', '.').replace('−', '-'); return t === '' || isNaN(+t) ? null : +t; };
  const trong = (c, a) => (c.phan === 2 ? !a || !/[DS]/.test(a) : a == null || String(a).trim() === '');
  /* Từng ý: true đúng, false sai, null bỏ trống */
  function tungY(c, a) {
    if (c.phan === 2) return [0, 1, 2, 3].map((k) => { const x = (a || '')[k]; return x === 'D' || x === 'S' ? x === c.dapAn[k] : null; });
    if (trong(c, a)) return [null];
    if (c.phan === 1) return [a === c.dapAn];
    return [String(c.dapAn).split('|').some((d) => { const u = doc(d), v = doc(a); return u != null && v != null && Math.abs(u - v) <= (c.saiSo || 1e-9); })];
  }
  function diemCau(c, a) {
    const y = tungY(c, a), d = y.filter((x) => x === true).length;
    return c.phan === 2 ? [0, 0.1, 0.25, 0.5, 1][d] : d * 0.25;
  }
  function cham(de, bl, lt) {
    const bai = {}, loai = {}, cau = []; let d = 0, td = 0, boTrong = 0;
    const phan = { 1: [0, 0], 2: [0, 0], 3: [0, 0] };
    const cong = (o, k, y, lo) => { const x = o[k] || (o[k] = { dung: 0, tong: 0, loai: {} }); x.tong++; if (y) x.dung++; if (lo) { const z = x.loai[lo] || (x.loai[lo] = [0, 0]); z[1]++; if (y) z[0]++; } };
    bl.ids.forEach((i) => {
      const c = de.cau[i], a = bl.ans[i], y = tungY(c, a), di = diemCau(c, a);
      d += di; td += diemToiDa(c); if (trong(c, a)) boTrong++;
      y.forEach((v, k) => { cong(bai, (c.baiY && c.baiY[k]) || c.bai, v === true, c.loai); cong(loai, c.loai, v === true); phan[c.phan][1]++; if (v) phan[c.phan][0]++; });
      cau.push({ i, y, diem: di, tt: trong(c, a) ? 'trong' : di === diemToiDa(c) ? 'dung' : di ? 'motphan' : 'sai' });
    });
    const thu = (ma) => { const k = lt.findIndex((r) => r.ma === ma); return k < 0 ? 999 : k; };
    const dsBai = Object.keys(bai).sort((a, b) => thu(a) - thu(b)).map((ma) => {
      const r = lt.find((x) => x.ma === ma), x = bai[ma], tl = x.dung / x.tong;
      const yeu = Object.entries(x.loai).filter(([, v]) => v[0] / v[1] < 0.6).sort((p, q) => p[1][0] / p[1][1] - q[1][0] / q[1][1])[0];
      return { ma, ten: tenBai(r ? r.bai : ma), dung: x.dung, tong: x.tong, tl, yeuLoai: yeu ? yeu[0] : '' };
    });
    return { diem: td ? Math.round(d / td * 100) / 10 : 0, boTrong, cau, phan, bai: dsBai,
      loai: Object.keys(LOAI).filter((k) => loai[k]).map((k) => ({ ma: k, ten: LOAI[k], ...loai[k], tl: loai[k].dung / loai[k].tong })) };
  }
  const noi = (a) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' và ' + a[a.length - 1]);
  const manh = (kq) => kq.bai.filter((b) => b.tl >= 0.75 && b.tong > 1);
  const yeu = (kq) => kq.bai.filter((b) => b.tl < 0.5 && b.tong > 1).sort((a, b) => a.tl - b.tl);
  const xepLop = (kq, cd) => cd.xepLop.slice().sort((a, b) => b.tu - a.tu).find((x) => kq.diem >= x.tu) || { ten: '' };

  /* Lời nhận xét gửi phụ huynh, theo mẫu câu trong sheet quy trình của trung tâm */
  function nhanXet(bl, kq) {
    const m = manh(kq), y = yeu(kq), giua = kq.bai.filter((b) => !m.includes(b) && !y.includes(b));
    const cau = [];
    if (m.length > 2 && m.length === kq.bai.length) cau.push('Hiện tại con đã nắm chắc cả ' + m.length + ' bài được kiểm tra.');
    else if (m.length) cau.push('Hiện tại con đã nắm chắc phần ' + noi(m.map((b) => b.ten)) + '.');
    if (y.length) {
      const nh = []; y.slice(0, 3).forEach((b) => { const g = nh.find((x) => x[0] === b.yeuLoai); if (g) g[1].push(b.ten); else nh.push([b.yeuLoai, [b.ten]]); });
      cau.push((m.length ? 'Tuy nhiên con còn yếu ' : 'Con còn yếu ') + noi(nh.map(([l, t]) => (l ? 'phần ' + LOAI[l] + ' của bài ' : 'bài ') + noi(t))) + '.');
    }
    if (giua.length && (!y.length || !m.length)) cau.push('Phần ' + noi(giua.map((b) => b.ten)) + ' con đã hiểu ý chính nhưng làm chưa chắc tay.');
    const l = kq.loai.slice().sort((a, b) => a.tl - b.tl);
    if (l.length > 1 && l[l.length - 1].tl - l[0].tl >= 0.25) cau.push('Con làm tốt câu ' + l[l.length - 1].ten + ' hơn câu ' + l[0].ten + '.');
    if (kq.boTrong) cau.push('Con bỏ trống ' + kq.boTrong + ' trên ' + bl.ids.length + ' câu.');
    const mt = +bl.mucTieu, mts = [];
    if (mt) mts.push(kq.diem >= mt ? 'Con đặt mục tiêu ' + so(mt) + ' điểm và đã đạt được ở bài này.' : 'Con đặt mục tiêu ' + so(mt) + ' điểm, hiện còn cách ' + so(mt - kq.diem) + ' điểm.');
    if (bl.kho && bl.kho.length) mts.push('Con tự thấy còn khó ở phần ' + noi(bl.kho.map((x) => x.toLowerCase())) + '.');
    return ['Em chào anh/chị, em gửi anh/chị kết quả bài kiểm tra đầu vào của con ' + bl.ten + ' ạ.',
      '1. Điểm: ' + so(kq.diem) + '/10 (con làm ' + bl.phutLam + ' trên ' + bl.phut + ' phút)',
      '2. Nhận xét: ' + cau.join(' '),
      mts.length ? '3. Mục tiêu: ' + mts.join(' ') : '',
      'Trung tâm sẽ hỏi thăm thêm con trong quá trình con học và xếp lịch kèm bù nếu cần thiết ạ.'].filter(Boolean).join('\n\n');
  }
  /* Điều chỉ tư vấn viên thấy */
  function luuY(bl, kq, lt) {
    const o = [], [a, b] = kq.phan[1], [c, d] = kq.phan[3];
    if (bl.phutLam < bl.phut * 0.35) o.push('Làm rất nhanh: ' + bl.phutLam + ' trên ' + bl.phut + ' phút. Nên hỏi con có làm hết sức không.');
    if (b > 5 && d > 2 && a / b >= 0.6 && c / d < 0.34) o.push('Phần chọn đáp án đúng ' + a + '/' + b + ' nhưng phần tự điền số chỉ đúng ' + c + '/' + d + '. Có thể con đoán một số câu.');
    if (bl.roi > 2) o.push('Rời trang làm bài ' + bl.roi + ' lần.');
    const ch = Object.values(bl.chua || {}).filter(Boolean).length;
    if (ch) o.push('Con báo ' + ch + ' câu chưa được học. Nên kiểm lại bài con đang học ở trường.');
    if (bl.bo && bl.bo.length) o.push('Con bỏ tích (chưa học): ' + bl.bo.map((m) => { const r = lt.find((x) => x.ma === m); return r ? r.bai.split('.')[0] : m; }).join(', ') + '.');
    const g = goiY(lt, bl.khoi, new Date(bl.luc)), ds = hang(lt, bl.khoi), i = ds.findIndex((r) => r.ma === bl.bai), j = ds.findIndex((r) => r.ma === g);
    if (i >= 0 && j >= 0 && j - i >= 3) o.push('Con chọn bài chậm hơn mốc chung ' + (j - i) + ' bài.');
    if (i >= 0 && j >= 0 && i - j >= 3) o.push('Con chọn bài nhanh hơn mốc chung ' + (i - j) + ' bài.');
    return o;
  }
  const api = { LOAI, so, tenBai, hang, deCua, locCau, laNganHang, khung, rut, phutLam, goiY, trong, tungY, diemCau, cham, manh, yeu, noi, xepLop, nhanXet, luuY };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Cham = api;
})(typeof window !== 'undefined' ? window : this);
