// Standar file TTD rapor (v3): PNG berlatar putih, QR persegi pada posisi tetap di kanvas.
export const RAPOR_QR_SIZE = 328;

export const RAPOR_TEMPLATES = {
    walas: { label: 'TTD Wali Kelas', width: 708, height: 394, x: 190, y: 42 },
    kepsek: { label: 'TTD Kepala Sekolah', width: 1427, height: 783, x: 604, y: 253 }
};

export const toRaporPng = (qrCanvas, key) => {
    const t = RAPOR_TEMPLATES[key];
    const canvas = document.createElement('canvas');
    canvas.width = t.width;
    canvas.height = t.height;
    const ctx = canvas.getContext('2d');
    // putih, bukan transparan: e-Rapor menampilkan area transparan sebagai kotak abu-abu
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, t.width, t.height);
    ctx.drawImage(qrCanvas, t.x, t.y, RAPOR_QR_SIZE, RAPOR_QR_SIZE);
    return canvas.toDataURL('image/png');
};
