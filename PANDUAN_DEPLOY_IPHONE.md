# Panduan Deploy & Pasang Darrigo di iPhone 11 & iPhone 11 Pro

Aplikasi **Darrigo** menggunakan sistem **yang sama persis dengan Elfoody**:
- **Sinkronisasi Real-Time 24/7**: memakai **Supabase Cloud** keluarga (tabel khusus `rl_*` agar tidak mengganggu data Elfoody).
- **PIN Khusus Darrigo (`Istri` / `Suami`)**: memakai fungsi **`rl-pin-auth` terpisah** sehingga PIN Darrigo **berbeda dan tidak mengubah PIN Elfoody**.
- **Deploy Otomatis**: **GitHub → Vercel** (otomatis ter-update setiap kali menjalankan `Push-Update-ke-GitHub.bat`).

---

## Langkah 1 — Buat Repository Baru di GitHub (Sekali Saja)
1. Buka **https://github.com/new** menggunakan akun GitHub Anda (`indriatisyahputri`).
2. Beri nama repository: **`Darrigo`** (pilih *Private* atau *Public* bebas).
3. **Jangan** centang README / .gitignore — klik **Create repository**.

## Langkah 2 — Push Proyek Ini ke GitHub (Sekali Saja)
Buka PowerShell di folder proyek ini (`c:\Users\User\OneDrive\Documents\2. indri`) lalu jalankan:

```powershell
git init
git branch -M main
git add .
git commit -m "Initial Darrigo cloud sync"
git remote add origin https://github.com/indriatisyahputri/Darrigo.git
git push -u origin main
```

> Untuk pembaruan berikutnya, cukup **klik dua kali `Push-Update-ke-GitHub.bat`** — persis seperti Elfoody!

## Langkah 3 — Hubungkan ke Vercel (Sekali Saja)
1. Buka **https://vercel.com/new** dan login dengan GitHub.
2. Pilih repository **`Darrigo`** → klik **Import**.
3. Pengaturan sudah otomatis terbaca dari `vercel.json`:
   - Build Command: `npm run build:web`
   - Output Directory: `dist`
4. Klik **Deploy** → tunggu ±30 detik → Anda akan mendapat link permanen (mis. `https://darrigo.vercel.app`).

## Langkah 4 — Pasang Ikon Darrigo di iPhone 11 & iPhone 11 Pro
1. Buka link Vercel di **Safari** pada **iPhone 11** dan **iPhone 11 Pro**.
2. Ketuk ikon **Share** (kotak dengan panah ke atas).
3. Pilih **"Add to Home Screen" (Tambah ke Layar Utama)** → **Add**.
4. Ikon **Darrigo** (monogram huruf **D** cokelat-krem dengan pin rute) tampil di layar utama seperti aplikasi bawaan iPhone dan berjalan layar penuh.
5. Buat/masukkan **PIN 6 digit khusus Darrigo** untuk akun **Istri** / **Suami**.

Sekarang setiap perubahan destinasi, hotel, budget, jadwal, maupun ceklis **"Sudah Sampai"** di iPhone 11 akan otomatis tampil di iPhone 11 Pro (dan laptop) secara real-time!
