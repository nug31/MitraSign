// Standar file TTD rapor (v3): PNG berlatar putih, QR persegi pada posisi tetap di kanvas.
export const RAPOR_QR_SIZE = 328;

// x negatif pada walas: tepi putih QR (±22 px) dibuang supaya kotak hitamnya menempel di tepi kiri kanvas
export const RAPOR_TEMPLATES = {
    walas: { label: 'TTD Wali Kelas', width: 708, height: 394, x: -22, y: 42, bg: 'white' },
    // e-Rapor meregangkan gambar ke kotak berukuran tetap, jadi rasio kanvas harus cocok dengan kotak unit itu.
    // 1427x528: terbukti pas di e-Rapor MM2100 (Lispiyatmini), tetapi memanjang di unit 03.
    kepsek528: { label: 'TTD Kepala Sekolah', width: 1427, height: 528, x: 604, y: 100, bg: 'white' },
    // 1427x783 (rasio 1,82): hampir transparan (alpha 1/255) agar tidak menutupi tulisan wali kelas di atasnya.
    kepsek: { label: 'TTD Kepala Sekolah', width: 1427, height: 783, x: 604, y: 253, bg: 'rgba(255,255,255,0.004)' }
};

export const toRaporPng = (qrCanvas, key) => {
    const t = RAPOR_TEMPLATES[key];
    const canvas = document.createElement('canvas');
    canvas.width = t.width;
    canvas.height = t.height;
    const ctx = canvas.getContext('2d');
    // bukan transparan penuh: e-Rapor menampilkan piksel transparan penuh sebagai kotak abu-abu
    ctx.fillStyle = t.bg;
    ctx.fillRect(0, 0, t.width, t.height);
    ctx.drawImage(qrCanvas, t.x, t.y, RAPOR_QR_SIZE, RAPOR_QR_SIZE);
    return canvas.toDataURL('image/png');
};
