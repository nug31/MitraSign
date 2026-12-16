import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../store/authStore';
import { motion, AnimatePresence } from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';
import { History as HistoryIcon, ArrowLeft, ExternalLink, Trash2, Calendar, FileText, School, Search, Loader2, Paperclip, QrCode, X, Download, Pencil, Save } from 'lucide-react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import Footer from '../components/Footer';
import { getCampus } from '../lib/campuses';
import { qrPixels, PRINT_DPI } from '../components/QrSizeControl';
import { pngDataUrlWithDpi } from '../lib/pngDpi';
import { RAPOR_QR_SIZE, toRaporPng } from '../lib/raporTemplate';

export default function History() {
    const { user, profile } = useAuthStore();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const [signatures, setSignatures] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [targetProfile, setTargetProfile] = useState(null);
    const [selectedSig, setSelectedSig] = useState(null);
    const [editSig, setEditSig] = useState(null);
    const [editSubject, setEditSubject] = useState('');
    const [editDate, setEditDate] = useState('');
    const [updating, setUpdating] = useState(false);

    const getLogo = (sig) => {
        const hostProfile = targetProfile || profile;
        return getCampus(sig?.unit_name || hostProfile?.unit_name).logo;
    };

    // Get target user from URL or fallback to current user
    const targetUserId = searchParams.get('user') || user?.id;

    useEffect(() => {
        if (!user) {
            navigate('/login');
            return;
        }
        if (targetUserId) {
            fetchHistory();
            if (targetUserId !== user.id) {
                fetchTargetProfile();
            }
        }
    }, [user, targetUserId, navigate]);

    const fetchTargetProfile = async () => {
        const { data } = await supabase
            .from('profiles')
            .select('id, full_name, nik, unit_name, role, default_class')
            .eq('id', targetUserId)
            .single();
        if (data) setTargetProfile(data);
    };

    const fetchHistory = async () => {
        setLoading(true);
        const { data, error } = await supabase
            .from('signatures')
            .select('*')
            .eq('created_by', targetUserId)
            .order('created_at', { ascending: false });

        if (!error) {
            setSignatures(data);
        }
        setLoading(false);
    };

    const deleteSignature = async (id) => {
        if (!confirm('Yakin ingin menghapus riwayat tanda tangan ini? QR Code yang sudah dicetak tidak akan bisa diverifikasi lagi.')) return;

        const { error, count } = await supabase
            .from('signatures')
            .delete({ count: 'exact' })
            .eq('id', id);

        if (error) {
            alert('Gagal menghapus: ' + error.message);
        } else {
            setSignatures(prev => prev.filter(s => s.id !== id));
        }
    };

    const updateSignature = async () => {
        if (!editSig) return;
        setUpdating(true);

        const { error } = await supabase
            .from('signatures')
            .update({
                subject: editSubject,
                date_signed: editDate
            })
            .eq('id', editSig.id);

        if (error) {
            alert('Gagal memperbarui: ' + error.message);
        } else {
            setSignatures(prev => prev.map(s => s.id === editSig.id ? { ...s, subject: editSubject, date_signed: editDate } : s));
            setEditSig(null);
        }
        setUpdating(false);
    };

    const isAdmin = profile?.role === 'admin';
    const canEdit = (sig) => isAdmin || sig.created_by === user?.id;

    const filteredSignatures = signatures.filter(s =>
        s.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.class_name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const downloadQr = (sig) => {
        const svg = document.getElementById(`qr-${sig.id}`);
        if (!svg) return;

        const svgData = new XMLSerializer().serializeToString(svg);
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const qrImg = new Image();
        const logoImg = new Image();

        let loadedCount = 0;
        const handleLoad = () => {
            loadedCount++;
            if (loadedCount === (sig.signer_unit ? 1 : 2)) {
                // wali kelas: kanvas rapor; lainnya QR saja ukuran cetak 2 cm
                const isWalas = (targetProfile || profile)?.role === 'walas' && !sig.signer_unit;
                const outScale = (isWalas ? RAPOR_QR_SIZE : qrPixels({ unit: 'cm', value: 2 })) / qrImg.naturalWidth;
                canvas.width = qrImg.naturalWidth * outScale;
                canvas.height = qrImg.naturalHeight * outScale;
                ctx.imageSmoothingEnabled = false;
                ctx.fillStyle = 'white';
                ctx.fillRect(0, 0, canvas.width, canvas.height);
                ctx.drawImage(qrImg, 0, 0, canvas.width, canvas.height);
                if (!sig.signer_unit) {
                    const logoSize = 35 * outScale;
                    const x = (canvas.width - logoSize) / 2;
                    const y = (canvas.height - logoSize) / 2;
                    ctx.fillStyle = 'white';
                    ctx.fillRect(x - 4, y - 4, logoSize + 8, logoSize + 8);
                    ctx.drawImage(logoImg, x, y, logoSize, logoSize);
                }

                const pngFile = isWalas ? toRaporPng(canvas, 'walas') : pngDataUrlWithDpi(canvas.toDataURL('image/png'), PRINT_DPI);
                const downloadLink = document.createElement('a');
                downloadLink.download = `QR_History_${sig.subject}.png`;
                downloadLink.href = pngFile;
                downloadLink.click();
            }
        };

        qrImg.onload = handleLoad;
        qrImg.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svgData)));
        if (!sig.signer_unit) {
            logoImg.onload = handleLoad;
            logoImg.src = getLogo(sig);
        }
    };

    return (
        <div className="container mx-auto px-3 sm:px-4 py-4 sm:py-8 max-w-4xl">
            <div className="flex items-center justify-between mb-6 sm:mb-8">
                <button
                    onClick={() => navigate('/')}
                    className="flex items-center gap-1 sm:gap-2 text-sm text-gray-400 hover:text-white transition-colors"
                >
                    <ArrowLeft size={18} />
                    <span className="hidden sm:inline">Kembali ke Dashboard</span>
                    <span className="sm:hidden">Kembali</span>
                </button>
                <h1 className="text-lg sm:text-2xl font-bold text-white flex items-center gap-2 sm:gap-3">
                    <HistoryIcon className="text-accent" size={20} />
                    Riwayat Tanda Tangan
                </h1>
            </div>

            {targetUserId !== user.id && targetProfile && (
                <div className="glass-card mb-6 border-blue-500/30 bg-blue-500/5">
                    <p className="text-blue-400 font-medium flex items-center gap-2">
                        <School size={18} />
                        Menampilkan riwayat milik: <span className="text-white font-bold">{targetProfile.full_name}</span>
                    </p>
                </div>
            )}

            <div className="glass-card mb-6">
                <div className="relative">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={20} />
                    <input
                        type="text"
                        placeholder="Cari perihal atau kelas..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="input-field pl-12 pr-4 bg-white/5"
                    />
                </div>
            </div>

            {loading ? (
                <div className="flex justify-center py-20">
                    <Loader2 className="animate-spin text-accent w-10 h-10" />
                </div>
            ) : filteredSignatures.length > 0 ? (
                <div className="space-y-4">
                    {filteredSignatures.map((sig) => (
                        <motion.div
                            key={sig.id}
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            className="glass-card p-5 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 hover:border-accent/30 transition-all border border-white/5"
                        >
                            <div className="flex-1 space-y-2">
                                <div className="flex items-center gap-2">
                                    <FileText size={16} className="text-accent" />
                                    <h3 className="font-bold text-white">{sig.subject}</h3>
                                </div>
                                <div className="flex flex-wrap gap-4 text-sm text-gray-400">
                                    <div className="flex items-center gap-1">
                                        <School size={14} />
                                        {sig.class_name}
                                    </div>
                                    <div className="flex items-center gap-1">
                                        <Calendar size={14} />
                                        {sig.date_signed}
                                    </div>
                                    {sig.attachment_url && (
                                        <div className="flex items-center gap-1 text-accent font-medium">
                                            <Paperclip size={14} />
                                            Lampiran PDF
                                        </div>
                                    )}
                                </div>
                            </div>
                            <div className="flex items-center gap-2 w-full md:w-auto flex-wrap">
                                {canEdit(sig) && (
                                    <button
                                        onClick={() => {
                                            setEditSig(sig);
                                            setEditSubject(sig.subject);
                                            setEditDate(sig.date_signed);
                                        }}
                                        className="p-2 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 rounded-lg transition-colors border border-blue-500/10"
                                        title="Edit"
                                    >
                                        <Pencil size={15} />
                                    </button>
                                )}
                                <button
                                    onClick={() => setSelectedSig(sig)}
                                    className="flex-1 md:flex-none p-2 bg-accent/10 hover:bg-accent/20 text-accent rounded-lg flex items-center justify-center gap-1 text-xs sm:text-sm px-3 sm:px-4 border border-accent/20"
                                >
                                    <QrCode size={14} />
                                    Lihat QR
                                </button>
                                <button
                                    onClick={() => window.open(`${window.location.origin}/#/verify?id=${sig.id}`, '_blank')}
                                    className="flex-1 md:flex-none p-2 bg-white/5 hover:bg-white/10 text-gray-300 rounded-lg flex items-center justify-center gap-1 text-xs sm:text-sm px-3 sm:px-4"
                                >
                                    <ExternalLink size={14} />
                                    Cek
                                </button>
                                {canEdit(sig) && (
                                    <button
                                        onClick={() => deleteSignature(sig.id)}
                                        className="p-2 bg-red-500/10 hover:bg-red-500/20 text-red-500 rounded-lg transition-colors border border-red-500/10"
                                    >
                                        <Trash2 size={15} />
                                    </button>
                                )}
                            </div>
                        </motion.div>
                    ))}
                </div>
            ) : (
                <div className="text-center py-20 glass-card">
                    <p className="text-gray-500 italic">Belum ada riwayat tanda tangan yang ditemukan.</p>
                </div>
            )}

            <AnimatePresence>
                {/* QR Viewer Modal */}
                {selectedSig && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setSelectedSig(null)}
                            className="absolute inset-0 bg-black/80 backdrop-blur-sm"
                        />
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.9, y: 20 }}
                            className="relative max-w-sm w-full glass-card p-5 sm:p-8 flex flex-col items-center mx-3"
                        >
                            <button
                                onClick={() => setSelectedSig(null)}
                                className="absolute top-3 right-3 p-2 text-gray-500 hover:text-white transition-colors"
                            >
                                <X size={20} />
                            </button>

                            <h3 className="text-base sm:text-xl font-bold text-white mb-1 text-center pr-6">{selectedSig.subject}</h3>
                            <p className="text-xs sm:text-sm text-gray-400 mb-4 sm:mb-6">{selectedSig.class_name} • {selectedSig.date_signed}</p>

                            <div className="bg-white p-3 sm:p-4 rounded-2xl mb-5 sm:mb-8">
                                <QRCodeSVG
                                    id={`qr-${selectedSig.id}`}
                                    value={`${window.location.origin}/#/verify?id=${selectedSig.id}`}
                                    size={Math.min(window.innerWidth - 140, 220)}
                                    level="H"
                                    includeMargin={true}
                                    imageSettings={selectedSig.signer_unit ? undefined : {
                                        src: getLogo(selectedSig),
                                        x: undefined,
                                        y: undefined,
                                        height: 35,
                                        width: 35,
                                        excavate: true,
                                    }}
                                />
                            </div>

                            <button
                                onClick={() => downloadQr(selectedSig)}
                                className="w-full btn-primary flex items-center justify-center gap-2 py-3"
                            >
                                <Download size={18} />
                                Download QR Code
                            </button>
                        </motion.div>
                    </div>
                )}

                {/* Edit Modal */}
                {editSig && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => !updating && setEditSig(null)}
                            className="absolute inset-0 bg-black/80 backdrop-blur-sm"
                        />
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.9, y: 20 }}
                            className="relative max-w-md w-full glass-card p-6 flex flex-col gap-4"
                        >
                            <div className="flex justify-between items-center mb-2">
                                <h3 className="text-xl font-bold text-white">Edit Tanda Tangan</h3>
                                <button
                                    onClick={() => !updating && setEditSig(null)}
                                    className="p-2 text-gray-400 hover:text-white transition-colors"
                                >
                                    <X size={20} />
                                </button>
                            </div>

                            <div className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-400 mb-1">Perihal</label>
                                    <input
                                        type="text"
                                        value={editSubject}
                                        onChange={(e) => setEditSubject(e.target.value)}
                                        className="input-field"
                                        placeholder="Contoh: Rapor Sumatif..."
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-400 mb-1">Tanggal</label>
                                    <input
                                        type="text"
                                        value={editDate}
                                        onChange={(e) => setEditDate(e.target.value)}
                                        className="input-field"
                                        placeholder="Contoh: 12 Maret 2026"
                                    />
                                    <p className="text-[10px] text-gray-500 mt-1 italic">Sesuaikan format tanggal dengan yang diinginkan.</p>
                                </div>
                            </div>

                            <div className="flex gap-3 mt-4">
                                <button
                                    onClick={() => setEditSig(null)}
                                    disabled={updating}
                                    className="flex-1 py-3 bg-white/5 hover:bg-white/10 text-white rounded-xl transition-all font-medium disabled:opacity-50"
                                >
                                    Batal
                                </button>
                                <button
                                    onClick={updateSignature}
                                    disabled={updating || !editSubject || !editDate}
                                    className="flex-1 py-3 bg-accent hover:bg-accent/90 text-white rounded-xl transition-all font-bold flex items-center justify-center gap-2 disabled:opacity-50"
                                >
                                    {updating ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />}
                                    Simpan Perubahan
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
            <Footer />
        </div>
    );
}
