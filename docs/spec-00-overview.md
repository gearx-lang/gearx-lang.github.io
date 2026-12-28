# Gear-X — Spesifikasi v0.1 (lapisan bisnis)

Status: **v0.1.0-draft**. Dokumen ini adalah **sumber kebenaran** untuk compiler `rotor` v0.1.
Yang tidak tertulis di sini **tidak ada** di v0.1. Ambiguitas tidak ditebak.

## Tujuan dan domain

Gear-X adalah bahasa sistem tingkat rendah serba guna dengan aturan tanpa magic: biaya dan perilaku program harus bisa dibaca dari
source. Ia dipakai di mana pun C, Zig, dan Rust dipakai: firmware dan bare-metal, kernel dan OS, server dan jaringan, CLI dan tooling.
Hosted (ada OS) dan bare-metal (tanpa OS) sama-sama target kelas satu; Linux x86_64 hanyalah target sertifikasi pertama, bukan batas
bahasa. Gear-X bukan DSL dan bukan bahasa khusus firmware. Memori tidak diatur oleh model bawaan: programmer mengaturnya sendiri lewat
blueprint (arena, pool, region, atau strategi lain). Spesifikasi v0.1 mencakup lapisan bisnis saja (`fn`); blueprint belum ada (`surface` adalah item
biasa, bukan bagian blueprint, §11.5). Aturan yang hanya masuk akal untuk satu domain menjadi profil pilihan proyek, bukan aturan bahasa. Jati diri lengkap dijelaskan dalam dokumen identitas proyek.

**Jaminan keamanan v0.1.** Kode bisnis (`fn`) aman oleh compiler dalam arti: overflow, konversi, indeks, dan error tidak terjadi tanpa
ditulis (§6, §7, §8, §11), dan perilaku tidak bergantung pada mode build selama program tidak melebihi sumber daya lingkungan
(misalnya stack). Compiler dapat menjamin ini karena v0.1 **tidak punya heap dan tidak punya pengelolaan memori**: semua nilai hidup
di stack atau penyimpanan statis, dan `lend` hanyalah aturan akses parameter (§9), bukan kepemilikan. Memori yang diatur programmer
(blueprint) belum ada di v0.1; ketika ada, ia dipercaya, bukan dibuktikan compiler (jaminan dua tingkat, D-005). Gear-X tidak menjanjikan keamanan memori seperti Rust dan tidak memakai pemeriksa kepemilikan sebagai model memori.

Notasi: `MUST` / `MUST NOT` = aturan yang dicek compiler. Setiap pelanggaran punya kode error, dan setiap kesalahan
dilaporkan tepat satu kali (§16).

---

## Isi

- [1. Struktur program dan modul](spec-01-program-structure-and-modules.md)
- [2. Leksikal](spec-02-lexical.md)
- [3. Tipe](spec-03-types.md)
- [4. Deklarasi](spec-04-declarations.md)
- [5. Binding dan visibilitas](spec-05-bindings-and-visibility.md)
- [6. Ekspresi dan operator](spec-06-expressions-and-operators.md)
- [7. Konversi](spec-07-conversions.md)
- [8. Array, slice, indeks](spec-08-arrays-slices-indexing.md)
- [9. Referensi Parameter (lend)](spec-09-parameter-references.md)
- [10. Statement dan kontrol](spec-10-statements-and-control.md)
- [11. Error handling](spec-11-error-handling.md)
- [12. Library standar, test, rotor.toml, CLI](spec-12-stdlib-testing-rotor-toml-cli.md)
- [13. Grammar (EBNF)](spec-13-grammar.md)
- [14. Ditunda dan dicadangkan](spec-14-deferred-and-reserved.md)
- [15. Contoh lengkap](spec-15-complete-examples.md)
- [16. Diagnostik](spec-16-diagnostics.md)
