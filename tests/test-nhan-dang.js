const assert = require("assert");
const sx = require("../sap-xep.js");
global.__svbSapXep = sx;
const N = require("../nhan-dang.js");

const mau = [
  "CỘNG HOÀ XÃ HỘI CHỦ NGHĨA VIỆT NAM",
  "Độc lập - Tự do - Hạnh phúc",
  "TÒA ÁN NHÂN DÂN",
  "THÀNH PHỐ CẦN THƠ",
  "Số: 30/2026/QĐST-DS",
  "Cần Thơ, ngày 30 tháng 11 năm 2026",
  "QUYẾT ĐỊNH",
  "CHUYỂN HỒ SƠ VỤ ÁN DÂN SỰ",
  "TÒA ÁN NHÂN DÂN THÀNH PHỐ CẦN THƠ",
  "Căn cứ vào Điều 35..."
].join("\n");

const f = N.nhanDang(mau);
assert.equal(f.soKyHieu, "30/2026/QĐST-DS");
assert.equal(f.ngayBanHanh, "2026-11-30");
assert.equal(f.loai, "QĐ");
assert.ok(/CHUYỂN HỒ SƠ VỤ ÁN DÂN SỰ/i.test(f.trichYeu), f.trichYeu);
assert.equal(f.noiGui, "TAND TP.CT");
assert.equal(f.soDen, "");
assert.equal(f.ngayNhan, "");

const ocrLoi = "TOA AN NHAN DAN\nTHANH PHO CAN THO\nSo: 30/2026/QDST-DS\nCan Tho, ngay 30 thang 11 nam 2026\nQUYET DINH\nCHUYEN HO SO VU AN DAN SU";
const f2 = N.nhanDang(ocrLoi);
assert.equal(f2.soKyHieu, "30/2026/QĐST-DS");
assert.equal(f2.ngayBanHanh, "2026-11-30");
assert.equal(f2.loai, "QĐ");
assert.equal(f2.noiGui, "TAND TP.CT");

const kv = N.nhanDang("TÒA ÁN NHÂN DÂN KHU VỰC 5\nSố: 12/2026/TB-TAND\nNgày 01 tháng 12 năm 2026\nTHÔNG BÁO\nV/v: chuyển hồ sơ vụ án hình sự\nKính gửi: Phòng 9");
assert.equal(kv.noiGui, "TAND KV5");
assert.equal(kv.loai, "TB");
assert.equal(kv.ngayBanHanh, "2026-12-01");
assert.ok(/chuyển hồ sơ/i.test(kv.trichYeu), kv.trichYeu);
assert.equal(kv.donVi, "P9");

const tay = N.nhanDang("Đến số: 0007\nNgày nhận: 01/12/2026\nTAND TP. Cần Thơ\nSố: 1/2026/CV\nngày 30 tháng 11 năm 2026\nCÔNG VĂN");
assert.equal(tay.soDen, "7");
assert.equal(tay.ngayNhan, "2026-12-01");
assert.equal(tay.loai, "CV");

const tpt = N.nhanDang("Tòa phúc thẩm TANDTC tại TP. Hồ Chí Minh\nSố: 5/2026/QĐ-PT\nngày 02 tháng 01 năm 2026\nQUYẾT ĐỊNH");
assert.equal(tpt.noiGui, "TPT TANDTC tại TP.HCM");


const than = mau + "\nCăn cứ...\nSau khi nghiên cứu hồ sơ vụ án dân sự sơ thẩm thụ lý số: 32/2017/TLST-DS, ngày 28 tháng 04 năm 2017.";
const f3 = N.nhanDang(than);
assert.equal(f3.ngayBanHanh, "2026-11-30", f3.ngayBanHanh);

const noDate = "TÒA ÁN NHÂN DÂN THÀNH PHỐ CẦN THƠ\nSố: 30/2026/QĐST-DS\nQUYẾT ĐỊNH\nCHUYỂN HỒ SƠ VỤ ÁN DÂN SỰ\nthụ lý số: 32/2017/TLST-DS, ngày 28 tháng 04 năm 2017.";
assert.equal(N.nhanDang(noDate).ngayBanHanh, "");
assert.ok(!N.batOcrSau(), "Gemini switch must default off");

const typoThang = "TÒA ÁN NHÂN DÂN THÀNH PHỐ CẦN THƠ\nSố: 30/2026/QĐST-DS                 Cân Thơ, ngày 30 tháng J Ï năm 2026\nQUYẾT ĐỊNH\nCHUYỂN HỒ SƠ VỤ ÁN DÂN SỰ";
assert.equal(N.nhanDang(typoThang).ngayBanHanh, "2026-11-30");
assert.equal(N.nhanDang(typoThang).soKyHieu, "30/2026/QĐST-DS");
console.log("ok nhan-dang");
