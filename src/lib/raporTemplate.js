// Standar file TTD rapor (v3): PNG berlatar putih, QR persegi pada posisi tetap di kanvas.
export const RAPOR_QR_SIZE = 328;

export const RAPOR_TEMPLATES = {
    walas: { label: 'TTD Wali Kelas', width: 708, height: 394, x: 190, y: 42, bg: 'white' },
    // e-Rapor meregangkan gambar ke kotak rasio ~1,8:1, jadi rasio kanvas (lebar:tinggi) tidak boleh diubah.
    // Kepsek hampir transparan (alpha 1/255, RGB putih) agar tidak menutupi tulisan wali kelas di atasnya.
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
