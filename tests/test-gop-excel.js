const assert=require('assert');const {gop,normSoDen}=require('../gop-excel.js');
let n=0;const o={newId:()=>'id'+(++n),now:()=>'T',normLoai:x=>x.toUpperCase()};
assert.equal(normSoDen(' 0 12 '),'12');assert.equal(normSoDen('12.0'),'12');assert.equal(normSoDen('12A'),'12a');
const cu=[{id:'a',year:2026,soDen:'12',soKyHieu:'132/QĐ',ngayBanHanh:'2026-01-02',noiGui:'TAND KV 5',trichYeu:'Hoãn',kyNhan:'Lan',ghiChu:''},
          {id:'b',year:2026,soDen:'13 ',soKyHieu:'',ngayBanHanh:'',noiGui:'TAND',trichYeu:'X'}];
const rows=[{year:2026,soDen:12,soKyHieu:'132/QĐ',ngayBanHanh:'2026-01-02',noiGui:'TAND KV 5',trichYeu:'Hoãn',kyNhan:'',ghiChu:''}, // trùng, ô trống
 {year:2026,soDen:'012.0',trichYeu:'Khác',ghiChu:'mới'}, // xung đột + điền ghiChu
 {year:2026,soDen:'13',soKyHieu:'5/TB',ngayBanHanh:'2026-02-01'}, // điền thêm
 {year:2026,soDen:'',soKyHieu:'132 / qđ',ngayBanHanh:'2026-01-02',noiGui:'tand kv5'}, // khóa phụ -> trùng
 {year:2026,soDen:'14',loai:'qđ',trichYeu:'Mới'},{year:2026,soDen:'14'}, // mới + trùng trong chính file
 {year:2026,soDen:'',soKyHieu:''}];
const {records,result}=gop(cu,rows,o);console.log(result);
assert.deepEqual(result,{added:1,duplicates:3,filled:2,conflicts:1,skipped:1,overwritten:0});
assert.equal(records.length,3);const a=records.find(r=>r.id==='a');
assert.equal(a.kyNhan,'Lan');assert.equal(a.trichYeu,'Hoãn');assert.equal(a.ghiChu,'mới');
assert.equal(records.find(r=>r.id==='b').soKyHieu,'5/TB');assert.equal(records[2].loai,'QĐ');
assert.equal(cu[0].ghiChu,'');// không sửa mảng gốc (cho hoàn tác)
// Hai số đến khác nhau cùng số ký hiệu + ngày + nơi gửi: là hai dòng riêng
{ let k=0;const o2={newId:()=>'n'+(++k),now:()=>'T',normLoai:x=>x};
  const base=[{id:'a',year:2027,soDen:'93',soKyHieu:'64',ngayBanHanh:'2026-11-30',noiGui:'TAND TPCT',loai:'TB',trichYeu:''}];
  const r2=gop(base,[{year:2027,soDen:'184',soKyHieu:'64',ngayBanHanh:'2026-11-30',noiGui:'TAND TPCT',loai:'TB'}],o2);
  assert.equal(r2.result.added,1);assert.equal(r2.records.length,2);
  // vẫn gộp khi bản cũ chưa có số đến
  const r3=gop([{id:'x',year:2027,soDen:'',soKyHieu:'64',ngayBanHanh:'2026-11-30',noiGui:'TAND TPCT'}],[{year:2027,soDen:'184',soKyHieu:'64',ngayBanHanh:'2026-11-30',noiGui:'TAND TPCT'}],o2);
  assert.equal(r3.result.added,0);assert.equal(r3.records[0].soDen,'184');
  // file thắng khi khác giá trị (chỉ khi bật fileThang); ô trống của file không đè
  const cu2=[{id:'a',year:2027,soDen:'5',soKyHieu:'1/QĐ',ngayBanHanh:'2026-11-30',noiGui:'TAND KV1',loai:'QĐ',trichYeu:'Cũ',nguoiNhan:'P9'}];
  const f1=gop(cu2,[{year:2027,soDen:'5',trichYeu:'Mới',nguoiNhan:'',loai:'TB'}],o2);
  assert.equal(f1.result.conflicts,1);assert.equal(f1.records[0].trichYeu,'Cũ');
  const f2=gop(cu2,[{year:2027,soDen:'5',trichYeu:'Mới',nguoiNhan:'',loai:'TB'}],Object.assign({fileThang:true},o2));
  assert.equal(f2.result.overwritten,1);assert.equal(f2.result.conflicts,0);assert.equal(f2.records[0].trichYeu,'Mới');assert.equal(f2.records[0].loai,'TB');assert.equal(f2.records[0].nguoiNhan,'P9');
}
console.log('TẤT CẢ TEST ĐẠT');
