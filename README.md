# Bacain

Bacain membacakan file Markdown (`.md`) dengan suara Bahasa Indonesia, langsung di browser.

- Sepuluh pembaca gratis, lima perempuan dan lima laki-laki.
- Kalimat yang sedang dibaca disorot.
- Kecepatan, pembaca, dan posisi baca tersimpan sendiri.
- Bisa memuat banyak file sekaligus, atau satu folder.
- Diagram Mermaid dan PlantUML digambar, lalu dijelaskan dengan kalimat.

## Menjalankan di laptop

```bash
git clone https://github.com/nurirppan/project-bacain-file.git
cd project-bacain-file
python3 -m http.server 8000
```

Lalu buka <http://localhost:8000>. Membuka `index.html` dengan klik dua kali tidak cukup, karena browser menolak memuat file suaranya dengan cara itu.

Saat pertama kali memutar, browser mengunduh suara sekitar 120 MB lalu menyimpannya. Kesepuluh pembaca itu bekerja di laptop, jadi isi catatan tidak dikirim ke mana-mana.

## Isi folder

| Bagian | Isinya |
| --- | --- |
| `index.html` | Seluruh aplikasi: tampilan, pembaca Markdown, dan penjelas diagram |
| `suara/ucap.js` | Mengubah angka, tanggal, dan singkatan jadi kata yang enak dibaca |
| `suara/mesin.js` | Menjalankan model suara di latar belakang |
| `suara/model-*.txt` | Model suaranya, dibagi empat |
| `suara/contoh/` | Sapaan tiap pembaca |
| `suara/ort*` | ONNX Runtime Web, mesin hitung untuk modelnya |

Internet tetap dipakai untuk memuat huruf dari Google Fonts dan penggambar diagram Mermaid dari jsDelivr.

## Lisensi pihak lain

Model suaranya Supertonic 3 dari Supertone (Open RAIL-M) dan mesin hitungnya ONNX Runtime Web (MIT). Teks lengkap dan batasan pemakaiannya ada di [`suara/LISENSI.txt`](suara/LISENSI.txt), dan ikut berlaku kalau folder ini disebarkan ulang.
