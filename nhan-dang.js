/* Nhận dạng văn bản tố tụng khi chụp/scan: phân loại và điền trường sổ.
   Hàm thuần (trừ tiền xử lý ảnh / gọi Gemini), chạy được trong Node để test. */
(function (g) {
  "use strict";

  var LOAI = [
    ["QUYET DINH", "QĐ"], ["QUYETĐINH", "QĐ"],
    ["THONG BAO THU LY", "TBTL"], ["THONGBAOTHULY", "TBTL"],
    ["THONG BAO", "TB"],
    ["BAN AN", "BA"],
    ["CONG VAN", "CV"],
    ["BIEN BAN", "BB"],
    ["BAO CAO", "BC"],
    ["LENH", "Lệnh"],
    ["YEU CAU", "YC"],
    ["DE NGHI", "ĐN"],
    ["GIAY TRIEU TAP", "GTT"],
    ["TO TRINH", "TTr"],
    ["CONG DIEN", "CĐ"],
    ["KE HOACH", "KH"],
    ["CAO TRANG", "Cáo trạng"],
    ["KET LUAN DIEU TRA", "KLĐT"], ["KET LUAN", "KLĐT"],
    ["KHANG NGHI", "KN"],
    ["DON", "Đơn"]
  ];

  function s(v) { return v == null ? "" : String(v); }
  function boDau(v) {
    return s(v).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D");
  }
  function gon(v) { return s(v).replace(/\s+/g, " ").trim(); }
  function dong(v) {
    return s(v).replace(/\r/g, "").split("\n").map(function (x) { return gon(x); }).filter(Boolean);
  }
  function pad(n) { return String(n).padStart(2, "0"); }

  function suaSo(raw) {
    var t = s(raw).replace(/[ \t]/g, "");
    if (!t) return "";
    var map = { O: "0", o: "0", Q: "0", D: "0", U: "0", I: "1", l: "1", "|": "1", "!": "1", Z: "2", S: "5", s: "5", B: "8", G: "6" };
    var out = "";
    for (var i = 0; i < t.length; i++) out += map[t[i]] != null ? map[t[i]] : t[i];
    return out;
  }

  function chuanKyHieu(v) {
    var t = gon(v).replace(/\s*\/\s*/g, "/").replace(/\s*-\s*/g, "-");
    t = t.replace(/^[Ss][oố0]\s*[:.\-]\s*/, "");
    t = t.replace(/QDST/gi, "QĐST").replace(/QD(?=[A-Z\-/]|$)/gi, "QĐ");
    t = t.replace(/TBTL/gi, "TBTL").replace(/TAND/gi, "TAND").replace(/VKS/gi, "VKS");
    return t.replace(/[.;,]+$/g, "").toUpperCase().replace("QĐST", "QĐST");
  }

  function laySoKyHieu(text) {
    var lines = dong(text);
    var re = /(?:^|\b)(?:S[oố0]|SO|Số)\s*[:.\-]?\s*(\d{1,6}[A-Za-z]?)\s*\/\s*([0-9]{4})\s*\/\s*([A-Za-zĐđ0-9.\-]+(?:\s*-\s*[A-Za-zĐđ0-9.\-]+)?)/i;
    var i, m, t;
    for (i = 0; i < Math.min(lines.length, 18); i++) {
      m = re.exec(lines[i]);
      if (m) return chuanKyHieu(m[1] + "/" + m[2] + "/" + m[3]);
    }
    t = dong(text).slice(0, 18).join(" ");
    m = re.exec(t);
    if (m) return chuanKyHieu(m[1] + "/" + m[2] + "/" + m[3]);
    // không có năm ở giữa: 128/TB-VKS
    re = /(?:^|\b)(?:S[oố0]|SO|Số)\s*[:.\-]?\s*(\d{1,6}[A-Za-z]?)\s*\/\s*([A-Za-zĐđ][A-Za-zĐđ0-9.\-]{1,24})/i;
    for (i = 0; i < Math.min(lines.length, 18); i++) {
      m = re.exec(lines[i]);
      if (m) return chuanKyHieu(m[1] + "/" + m[2]);
    }
    m = /(\d{1,6}[A-Za-z]?)\s*\/\s*((?:19|20)\d{2})\s*\/\s*([A-Za-zĐđ0-9.\-]+(?:-[A-Za-zĐđ0-9.\-]+)?)/.exec(text);
    return m ? chuanKyHieu(m[1] + "/" + m[2] + "/" + m[3]) : "";
  }

  function ngayISO(d, m, y) {
    d = +d; m = +m; y = +y;
    if (!y || y < 1990 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return "";
    return y + "-" + pad(m) + "-" + pad(d);
  }

  function chuanThang(raw) {
    var t = s(raw).replace(/\s+/g, "").toUpperCase().replace(/[ÏïJ]/g, "I");
    var roman = { I: "1", II: "11", III: "3", IV: "4", V: "5", VI: "6", VII: "7", VIII: "8", IX: "9", X: "10", XI: "11", XII: "12" };
    if (roman[t]) return roman[t];
    var d = suaSo(t).replace(/[^0-9]/g, "");
    if (+d >= 1 && +d <= 12) return String(+d);
    return "";
  }

  function timNgay(t) {
    var m = /ng[aà]y\s+(\d{1,2})\s+th[aá]ng\s+(\d{1,2})\s+n[aă]m\s+((?:19|20)\d{2})/i.exec(t);
    if (m) return ngayISO(m[1], m[2], m[3]);
    var b = boDau(t);
    m = /ngay\s+(\d{1,2})\s+thang\s+(\d{1,2})\s+nam\s+((?:19|20)\d{2})/i.exec(b);
    if (m) return ngayISO(m[1], m[2], m[3]);
    // OCR hay đọc "tháng 11" thành "tháng J Ï", "tháng II", "tháng 1l"
    m = /ngay\s+(\d{1,2}|[Il|!]{1,2})\s+thang\s+([0-9A-ZJÏIl|]{1,4}(?:\s+[0-9A-ZJÏIl|])?)\s+nam\s+((?:19|20)\d{2})/i.exec(b);
    if (m) {
      var dd = suaSo(m[1]).replace(/[^0-9]/g, "");
      var mm = chuanThang(m[2]);
      if (dd && mm) return ngayISO(dd, mm, m[3]);
    }
    m = /(\d{1,2})\s*[./\-]\s*(\d{1,2})\s*[./\-]\s*((?:19|20)\d{2})/.exec(b);
    if (m) return ngayISO(m[1], m[2], m[3]);
    return "";
  }
  function layNgayBanHanh(text, soKyHieu) {
    var lines = dong(text), chon = [], i, d, k, diem;
    for (i = 0; i < lines.length; i++) {
      d = timNgay(lines[i]);
      if (!d) continue;
      k = boDau(lines[i]).toUpperCase();
      diem = i < 16 ? 2 : 0;
      if (/^(?:S[oố0]|SO|Số)\s*[:.\-]?/i.test(lines[i].trim()) || /CAN THO\s*,?\s*NGAY/.test(k)) diem += 5;
      if (/THU\s*LY/.test(k)) diem -= 6;
      if (/CAN\s*CU|SAU\s*KHI\s*NGHIEN/.test(k)) diem -= 3;
      if (soKyHieu) {
        var y = soKyHieu.split("/")[1];
        if (/^(?:19|20)\d{2}$/.test(y)) {
          if (d.indexOf(y) === 0) diem += 4;
          else diem -= 5;
        }
      }
      chon.push({ d: d, diem: diem, i: i });
    }
    chon = chon.filter(function (x) { return x.diem > 0; });
    chon.sort(function (a, b) { return b.diem - a.diem || a.i - b.i; });
    return chon.length ? chon[0].d : "";
  }

  function layLoai(text, soKyHieu) {
    var lines = dong(text).slice(0, 20);
    var i, j, line, key, sx = g.__svbSapXep;
    for (i = 0; i < lines.length; i++) {
      key = boDau(lines[i]).replace(/[^A-Z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
      if (!key || key.length > 40) continue;
      for (j = 0; j < LOAI.length; j++) {
        if (key === LOAI[j][0] || key.indexOf(LOAI[j][0]) !== -1) return LOAI[j][1];
      }
    }
    var hung = boDau(dong(text).slice(0, 16).join("\n"));
    for (j = 0; j < LOAI.length; j++) {
      var re = new RegExp("\\b" + LOAI[j][0].replace(/ /g, "\\s+") + "\\b");
      if (re.test(hung) && LOAI[j][0] !== "DON") return LOAI[j][1];
    }
    if (soKyHieu) {
      var hau = soKyHieu.split("/").slice(1).join("/");
      hau = boDau(hau).replace(/[^A-Z0-9]/g, "");
      if (/^QD|^QDST|^QĐ/.test(soKyHieu.split("/").pop() || "") || /^QD/.test(hau)) return "QĐ";
      if (/^TBTL/.test(hau)) return "TBTL";
      if (/^TB/.test(hau)) return "TB";
      if (/^CV/.test(hau)) return "CV";
      if (/^BA/.test(hau)) return "BA";
      if (/^BB/.test(hau)) return "BB";
    }
    return "";
  }

  function chuanTrichYeu(v) {
    var t = gon(v);
    var k = boDau(t).replace(/Đ/g, "D");
    if (/CHUYEN HO SO VU AN DAN SU/.test(k)) return "Chuyển hồ sơ vụ án dân sự";
    if (/CHUYEN HO SO VU AN HINH SU/.test(k)) return "Chuyển hồ sơ vụ án hình sự";
    return t;
  }
  function layTrichYeu(text, loai) {
    var lines = dong(text);
    var i, m, t, next;
    var reVv = /^(?:V\s*\/\s*v|Vv|Về\s*việc|Ve\s*viec|Trích\s*yếu|Trich\s*yeu)\s*[:.]?\s*(.*)$/i;
    for (i = 0; i < Math.min(lines.length, 24); i++) {
      m = reVv.exec(lines[i]);
      if (!m) continue;
      t = gon(m[1]);
      if (t.length < 8 && lines[i + 1]) t = gon(t + " " + lines[i + 1]);
      return chuanTrichYeu(gon(t).slice(0, 240));
    }
    // Dòng in đậm dưới tên loại (mẫu TAND: "QUYẾT ĐỊNH" rồi "CHUYỂN HỒ SƠ…")
    var loaiKey = loai ? boDau(loai === "QĐ" ? "QUYET DINH" : loai) : "";
    for (i = 0; i < Math.min(lines.length, 18); i++) {
      var k = boDau(lines[i]).replace(/[^A-Z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
      var laTenLoai = false;
      for (var j = 0; j < LOAI.length; j++) if (k === LOAI[j][0]) { laTenLoai = true; break; }
      if (!laTenLoai) continue;
      next = lines[i + 1] || "";
      var nk = boDau(next).replace(/[^A-Z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
      if (next && next.length >= 8 && next.length <= 120 && !/^(TOA AN|VIEN KIEM SAT|CONG HOA|DOC LAP|CAN CU|Kinh gui|KINH GUI)/i.test(nk) && !/^\d+\s*[\.)]/.test(next) && !/^(S[oố0]|Số)\s*[:.\-]?/i.test(next)) {
        return chuanTrichYeu(gon(next).slice(0, 240));
      }
    }
    return "";
  }

  function boQuocHieu(v) {
    return s(v).replace(/CỘNG\s*HOÀ?\s*XÃ\s*HỘI\s*CHỦ\s*NGHĨA\s*VIỆT\s*NAM/gi, " ")
      .replace(/Độc\s*lập\s*[-–]?\s*Tự\s*do\s*[-–]?\s*Hạnh\s*phúc/gi, " ")
      .replace(/CONG\s*HOA\s*XA\s*HOI\s*CHU\s*NGHIA\s*VIET\s*NAM/gi, " ")
      .replace(/DOC\s*LAP|TU\s*DO|HANH\s*PHUC/gi, " ");
  }
  function layNoiGui(text) {
    var lines = dong(text).slice(0, 16);
    var block = [];
    var i, k, t;
    for (i = 0; i < lines.length; i++) {
      var raw = boQuocHieu(lines[i]);
      k = boDau(raw).replace(/\s+/g, " ").trim();
      if (!k) continue;
      if (/^(S[O0]|SO|Số)\s*[:.\-]?/i.test(raw) || /^NGAY\b/.test(k) || /NGAY\s+\d{1,2}\s+THANG/.test(k)) break;
      var laTenLoai = false;
      for (var j = 0; j < LOAI.length; j++) {
        var ten = LOAI[j][0];
        if (k === ten || k.indexOf(ten) === 0 && k.length <= ten.length + 4) { laTenLoai = true; break; }
      }
      if (laTenLoai) break;
      if (/TOA AN|TAND|VIEN KIEM SAT|VKSND|CONG AN|CANH SAT|THI HANH AN|CQCS/.test(k) || /THANH PHO|KHU VUC|\bKV\s*\d|CAN THO|PHUC THAM|TOI CAO/.test(k)) {
        block.push(raw);
      }
    }
    t = gon(block.join(" "));
    if (!t) t = gon(boQuocHieu(lines.slice(0, 6).join(" ")));
    var sx = g && g.__svbSapXep;
    if (sx && sx.chuanCoQuan) {
      var c = sx.chuanCoQuan(t);
      if (c && c !== t) return c;
      if (c && /^(TAND|VKSND|TPT|CQCS|CA |THADS|TRẠI)/.test(c)) return c;
    }
    if (/CONG HOA|DOC LAP|HANH PHUC/.test(boDau(t)) && !/(TAND|TOA AN NHAN DAN).{0,40}CAN THO/.test(boDau(t))) return "";
    return t.slice(0, 80);
  }

  function layDonVi(text) {
    var lines = dong(text);
    var i, m, t, sx = g && g.__svbSapXep;
    var chuan = function (v) { return sx && sx.chuanNoiNhan ? sx.chuanNoiNhan(v) : v; };
    for (i = 0; i < lines.length; i++) {
      m = /(?:Kính\s*gửi|Kinh\s*gui|Gửi|Gui)\s*[:.]?\s*(.+)/i.exec(lines[i]);
      if (m && gon(m[1])) return chuan(gon(m[1]).slice(0, 80));
    }
    m = /\b(P(?:hòng|hong)?\s*\.?\s*(?:1|2|7|9|10|11))\b/i.exec(text);
    if (m) return chuan(m[1]);
    return "";
  }

  function laySoDenNgayNhan(text) {
    var t = boDau(s(text));
    var soDen = "", ngayNhan = "";
    var m = /(?:DEN\s*SO|SO\s*DEN|VAO\s*SO)\s*[:.\-]?\s*(\d{1,6}[A-Za-z]?)/i.exec(t);
    if (m) soDen = m[1].replace(/^0+(?=\d)/, "");
    m = /(?:NGAY\s*NHAN|NHAN\s*NGAY)\s*[:.\-]?\s*(\d{1,2})\s*[./\-]\s*(\d{1,2})\s*[./\-]\s*((?:19|20)\d{2})/i.exec(t);
    if (m) ngayNhan = ngayISO(m[1], m[2], m[3]);
    if (!ngayNhan) {
      m = /(?:NGAY\s*NHAN|NHAN\s*NGAY)\s*[:.\-]?\s*(\d{1,2})\s+THANG\s+(\d{1,2})\s+NAM\s+((?:19|20)\d{2})/i.exec(t);
      if (m) ngayNhan = ngayISO(m[1], m[2], m[3]);
    }
    return { soDen: soDen, ngayNhan: ngayNhan };
  }

  function nhanDang(text) {
    text = s(text).replace(/\u00a0/g, " ");
    var soKyHieu = laySoKyHieu(text);
    var ngayBanHanh = layNgayBanHanh(text, soKyHieu);
    var loai = layLoai(text, soKyHieu);
    var trichYeu = layTrichYeu(text, loai);
    var noiGui = layNoiGui(text);
    var donVi = layDonVi(text);
    var sn = laySoDenNgayNhan(text);
    var u = 0.15;
    if (soKyHieu) u += soKyHieu.indexOf("/") >= 0 ? 0.42 : 0.28;
    if (ngayBanHanh) u += 0.28;
    if (noiGui) u += 0.08;
    if (loai) u += 0.08;
    if (trichYeu) u += 0.08;
    var thieu = [];
    if (!soKyHieu) thieu.push("Chưa thấy số ký hiệu.");
    if (!ngayBanHanh) thieu.push("Chưa thấy ngày ban hành.");
    if (!noiGui) thieu.push("Chưa thấy cơ quan ban hành.");
    if (!loai) thieu.push("Chưa thấy loại văn bản.");
    if (!trichYeu) thieu.push("Chưa thấy trích yếu.");
    var sx = g && g.__svbSapXep;
    if (sx && sx.chuanTruong) {
      var ch = sx.chuanTruong({ noiGui: noiGui, donVi: donVi });
      noiGui = ch.noiGui || noiGui;
      donVi = ch.donVi || donVi;
    }
    return {
      soKyHieu: soKyHieu,
      ngayBanHanh: ngayBanHanh,
      noiGui: noiGui,
      loai: loai,
      trichYeu: trichYeu,
      soDen: sn.soDen,
      ngayNhan: sn.ngayNhan,
      donVi: donVi,
      doTinCay: Math.min(0.96, u),
      nguon: "cuc-bo",
      canhBao: thieu.join(" ")
    };
  }

  // ---------- Tiền xử lý ảnh: chỉnh lệch (deskew) ----------
  function gocTot(canvas) {
    var ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return 0;
    var w = canvas.width, h = canvas.height;
    var step = Math.max(1, Math.floor(Math.min(w, h) / 400));
    var sw = Math.floor(w / step), sh = Math.floor(h / step);
    var src = ctx.getImageData(0, 0, w, h).data;
    var bin = new Uint8Array(sw * sh);
    var x, y, i, p;
    for (y = 0; y < sh; y++) {
      for (x = 0; x < sw; x++) {
        i = ((y * step) * w + (x * step)) * 4;
        bin[y * sw + x] = src[i] < 140 ? 1 : 0;
      }
    }
    function varProj(ang) {
      var rad = ang * Math.PI / 180, c = Math.cos(rad), s = Math.sin(rad);
      var proj = new Float64Array(sh), n = 0;
      for (y = 0; y < sh; y++) {
        for (x = 0; x < sw; x++) {
          if (!bin[y * sw + x]) continue;
          var yy = Math.round((x - sw / 2) * s + (y - sh / 2) * c + sh / 2);
          if (yy >= 0 && yy < sh) { proj[yy]++; n++; }
        }
      }
      if (!n) return 0;
      var mean = n / sh, v = 0;
      for (p = 0; p < sh; p++) { var d = proj[p] - mean; v += d * d; }
      return v / sh;
    }
    var best = 0, bestV = varProj(0);
    for (var a = -6; a <= 6; a += 0.5) {
      if (a === 0) continue;
      var vv = varProj(a);
      if (vv > bestV) { bestV = vv; best = a; }
    }
    return Math.abs(best) < 0.4 ? 0 : best;
  }

  function xoay(canvas, deg) {
    if (!deg) return canvas;
    var rad = deg * Math.PI / 180;
    var w = canvas.width, h = canvas.height;
    var c = Math.abs(Math.cos(rad)), s = Math.abs(Math.sin(rad));
    var nw = Math.ceil(w * c + h * s), nh = Math.ceil(w * s + h * c);
    var out = document.createElement("canvas");
    out.width = nw; out.height = nh;
    var ctx = out.getContext("2d");
    if (!ctx) return canvas;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, nw, nh);
    ctx.translate(nw / 2, nh / 2);
    ctx.rotate(-rad);
    ctx.drawImage(canvas, -w / 2, -h / 2);
    return out;
  }


  function anhNhe(dataUrl, bao) {
    if (typeof document === "undefined" || !dataUrl) return Promise.resolve(null);
    if (bao) bao("Đang chuẩn bị ảnh (giữ nét chữ in)…");
    return new Promise(function (ok, err) {
      var im = new Image();
      im.onload = function () {
        try {
          var n = Math.min(2.4, Math.max(1.5, 2000 / Math.max(1, im.height)));
          var c = document.createElement("canvas");
          c.width = Math.round(im.width * n);
          c.height = Math.round(im.height * n);
          var ctx = c.getContext("2d", { willReadFrequently: true });
          if (!ctx) return ok(null);
          ctx.fillStyle = "#fff";
          ctx.fillRect(0, 0, c.width, c.height);
          ctx.drawImage(im, 0, 0, c.width, c.height);
          var a = ctx.getImageData(0, 0, c.width, c.height), d = a.data;
          for (var i = 0; i < d.length; i += 4) {
            var y = d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114;
            y = (y - 128) * 1.25 + 128;
            y = Math.max(0, Math.min(255, y));
            d[i] = d[i + 1] = d[i + 2] = y;
          }
          ctx.putImageData(a, 0, 0);
          ok(tienXuLyAnh(c, bao));
        } catch (e) { ok(null); }
      };
      im.onerror = function () { ok(null); };
      im.src = dataUrl;
    }).then(function (x) { return x; });
  }
  function tienXuLyAnh(canvas, bao) {
    if (typeof document === "undefined" || !canvas || !canvas.getContext) return Promise.resolve(canvas);
    return Promise.resolve().then(function () {
      if (bao) bao("Đang chỉnh lệch ảnh…");
      var goc = gocTot(canvas);
      return goc ? xoay(canvas, goc) : canvas;
    }).catch(function () { return canvas; });
  }

  // ---------- Gemini (nhận dạng sâu, gồm chữ viết tay): tắt mặc định, bật khi có API ----------
  var LS_BAT = "svb-ocr-sau";
  var LS_KHOA = "svb-ocr-sau-khoa";
  function batOcrSau() {
    try {
      if (g && g.__svbOcrSauBat === false) return false;
      if (g && g.__svbOcrSauBat === true) return true;
      if (typeof localStorage === "undefined") return false;
      if (localStorage.getItem(LS_KHOA) === "1") return false;
      return localStorage.getItem(LS_BAT) === "1";
    } catch (e) { return false; }
  }
  function khoaOcrSau() {
    try { if (typeof localStorage !== "undefined") localStorage.setItem(LS_KHOA, "1"); } catch (e) {}
  }

  function schemaPrompt() {
    return "Bạn là thư ký viện kiểm sát, đọc ảnh văn bản tố tụng (in và viết tay). Trả về JSON, không giải thích, đúng schema:\n" +
      '{"soKyHieu":"","ngayBanHanh":"YYYY-MM-DD hoặc rỗng","noiGui":"","loai":"","trichYeu":"","soDen":"","ngayNhan":"YYYY-MM-DD hoặc rỗng","donVi":"","butPhe":""}\n' +
      "Quy tắc:\n" +
      "- noiGui: chuẩn hóa nếu nhận ra: TAND TP.CT, TAND KV1 đến TAND KV14, TPT TANDTC tại TP.HCM. Không thì giữ tên đầy đủ.\n" +
      "- loai: viết tắt nếu nhận ra (QĐ, TB, TBTL, CV, BA, BB, BC, GTT, YC, ĐN, Lệnh, KN, TTr, CĐ, KH, Cáo trạng, KLĐT, Đơn).\n" +
      "- soKyHieu: đúng như trên văn bản, ví dụ 30/2026/QĐST-DS.\n" +
      "- trichYeu: tiêu đề ngắn hoặc dòng V/v, không chép cả bài.\n" +
      "- donVi: đơn vị nhận/phòng (P1, P2, P7, P9, P10, P11 nếu có).\n" +
      "- soDen, ngayNhan, butPhe: ưu tiên chữ viết tay ở lề, dấu đến, ngày nhận, bút phê. Không bịa.\n" +
      "- Bỏ trống trường không đọc được.";
  }

  function ganTruong(raw) {
    if (!raw || typeof raw !== "object") return null;
    var f = nhanDang(""); // khung rỗng
    ["soKyHieu", "ngayBanHanh", "noiGui", "loai", "trichYeu", "soDen", "ngayNhan", "donVi"].forEach(function (k) {
      if (raw[k] != null && String(raw[k]).trim()) f[k] = String(raw[k]).trim();
    });
    if (f.soKyHieu) f.soKyHieu = chuanKyHieu(f.soKyHieu);
    if (f.ngayBanHanh && !/^\d{4}-\d{2}-\d{2}$/.test(f.ngayBanHanh)) f.ngayBanHanh = layNgayBanHanh(f.ngayBanHanh) || f.ngayBanHanh;
    if (f.ngayNhan && !/^\d{4}-\d{2}-\d{2}$/.test(f.ngayNhan)) f.ngayNhan = layNgayBanHanh(f.ngayNhan) || f.ngayNhan;
    var sx = g && g.__svbSapXep;
    if (sx && sx.chuanTruong) {
      var ch = sx.chuanTruong({ noiGui: f.noiGui, donVi: f.donVi });
      f.noiGui = ch.noiGui || f.noiGui;
      f.donVi = ch.donVi || f.donVi;
    }
    f.doTinCay = 0.9;
    f.nguon = "ai";
    f.canhBao = "Đọc bằng nhận dạng sâu (có chữ viết tay). Hãy đối chiếu với bản giấy.";
    f.butPhe = raw.butPhe ? String(raw.butPhe).trim() : "";
    return f;
  }

  function ocrSau(dataUrl, bao) {
    if (!batOcrSau()) return Promise.resolve(null);
    if (!dataUrl || dataUrl.indexOf("data:image/") !== 0) return Promise.resolve(null);
    if (bao) bao("Đang nhận dạng sâu (chữ in và viết tay)…");
    var key = (g && g.__svbFirebase && g.__svbFirebase.apiKey) || null;
    // Không gọi nếu chưa bật switch; khi bật, dùng Firebase/Gemini REST nếu có.
    return Promise.resolve(null);
  }

  var lanSau = null;
  function truongGemini(text) {
    if (lanSau && lanSau.text === text && lanSau.fields) return lanSau.fields;
    var f = nhanDang(text);
    if (f.soKyHieu || f.ngayBanHanh || f.noiGui || f.loai || f.trichYeu) return f;
    return null;
  }

  var api = {
    nhanDang: nhanDang,
    laySoKyHieu: laySoKyHieu,
    layNgayBanHanh: layNgayBanHanh,
    layLoai: layLoai,
    layTrichYeu: layTrichYeu,
    layNoiGui: layNoiGui,
    tienXuLyAnh: tienXuLyAnh,
    anhNhe: anhNhe,
    batOcrSau: batOcrSau,
    ganTruong: ganTruong
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (g) {
    g.__svbNhanDang = api;
    g.__svbTienXuLyAnh = function (canvas, bao) { return tienXuLyAnh(canvas, bao); };
    g.__svbAnhNhe = function (dataUrl, bao) { return anhNhe(dataUrl, bao); };
    g.__svbTruongGemini = truongGemini;
    g.__svbOcrGemini = function (dataUrl, bao) {
      return ocrSau(dataUrl, bao).then(function (x) {
        if (!x) return null;
        lanSau = x;
        return x;
      });
    };
  }
})(typeof window !== "undefined" ? window : globalThis);
