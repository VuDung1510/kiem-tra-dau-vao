/* Lớp dữ liệu: mọi thứ đi qua máy chủ Apps Script. Trình duyệt chỉ giữ bài đang làm dở và phiên đăng nhập. */
(function (root) {
  'use strict';
  const P = 'ktdv1.';
  const lay = (k) => { try { return JSON.parse(localStorage.getItem(P + k)); } catch (e) { return null; } };
  const ghi = (k, v) => { try { localStorage.setItem(P + k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  const xoa = (k) => { try { localStorage.removeItem(P + k); } catch (e) { /* trình duyệt chặn lưu */ } };
  const Kho = { loTrinh: [], de: [], caiDat: { hotline: ['0978 650 726'], xepLop: [] }, lay, ghi, xoa };
  let phien = lay('phien');

  /* Gửi dạng text/plain để Apps Script nhận được mà không bị trình duyệt chặn (CORS) */
  Kho.goi = async function (action, body) {
    let r;
    try {
      const res = await fetch(root.CAU_HINH.api, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ action, token: phien && phien.token }, body)) });
      r = await res.json();
    } catch (e) { throw new Error('Chưa kết nối được. Kiểm tra mạng rồi thử lại.'); }
    if (r.ok) return r.data;
    if (/^AUTH:/.test(r.loi)) { Kho.thoat(); const e = new Error(r.loi.slice(5).trim()); e.auth = true; throw e; }
    throw new Error(r.loi);
  };
  Kho.vai = () => (phien ? phien.vai : '');
  Kho.dangNhap = async (vai, matKhau) => { phien = await Kho.goi('dangNhap', { vai, matKhau }); ghi('phien', phien); };
  Kho.thoat = () => { phien = null; xoa('phien'); };
  Kho.nap = async function () { const d = await Kho.goi('khoiTao'); Kho.loTrinh = d.loTrinh; Kho.de = d.de; Object.assign(Kho.caiDat, d.caiDat); };

  /* Sửa lộ trình, xếp lớp: gom các lần gõ rồi mới gửi */
  const cho = {};
  let xep = Promise.resolve();
  Kho.hen = function (ten, viec, xong) {
    clearTimeout(cho[ten] && cho[ten].t);
    const chay = () => { delete cho[ten]; xep = xep.then(viec).then(() => xong(null), (e) => xong(e)); };
    cho[ten] = { t: setTimeout(chay, 1200) };
  };
  Kho.dangCho = () => Object.keys(cho).length > 0;
  root.Kho = Kho;
})(window);
