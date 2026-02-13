import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Building2, CheckCircle2, XCircle, Loader2, AlertTriangle } from 'lucide-react';
import { adminService, formService } from '../services/api';

export default function CarrierSubmitModal({ claimId, claimData, onClose, onSubmitted }) {
    const [carriers, setCarriers] = useState([]);
    const [selectedCarrier, setSelectedCarrier] = useState('');
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [result, setResult] = useState(null);
    const [error, setError] = useState('');

    useEffect(() => {
        loadCarriers();
    }, []);

    const loadCarriers = async () => {
        try {
            const res = await adminService.getCarriers();
            setCarriers(res.data);
            // Auto-select if carrierName matches
            if (claimData?.carrierName) {
                const match = res.data.find(c =>
                    c.name.toLowerCase().includes(claimData.carrierName.toLowerCase()) ||
                    claimData.carrierName.toLowerCase().includes(c.name.toLowerCase())
                );
                if (match) setSelectedCarrier(match.id);
            }
        } catch (err) { console.error(err); }
        finally { setLoading(false); }
    };

    const handleSubmit = async () => {
        if (!selectedCarrier) { setError('Please select a carrier'); return; }
        setSubmitting(true);
        setError('');
        try {
            const res = await formService.submitToCarrier(claimId, selectedCarrier);
            setResult(res.data);
            if (onSubmitted) onSubmitted(res.data);
        } catch (err) {
            setError(err?.response?.data?.error || 'Submission failed');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm" onClick={onClose}>
            <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                onClick={e => e.stopPropagation()}
                className="bg-white rounded-2xl shadow-2xl border border-gray-100 w-full max-w-lg mx-4 overflow-hidden"
            >
                <div className="p-6 border-b border-gray-100"
                    style={{ background: 'linear-gradient(135deg, #fef2f2 0%, #fff1f2 100%)' }}>
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-red-600 to-red-700 flex items-center justify-center">
                            <Send size={18} className="text-white" />
                        </div>
                        <div>
                            <h3 className="font-bold text-gray-800">Submit Claim to Carrier</h3>
                            <p className="text-xs text-gray-500">CLM-{String(claimId).padStart(5, '0')}</p>
                        </div>
                    </div>
                </div>

                <div className="p-6 space-y-5">
                    {result ? (
                        <div className="text-center py-4">
                            <CheckCircle2 size={48} className="mx-auto text-emerald-500 mb-3" />
                            <h4 className="font-bold text-lg text-gray-800">Successfully Submitted</h4>
                            <p className="text-gray-500 text-sm mt-1">
                                Submission ID: <span className="font-mono text-gray-700">{result.submissionId}</span>
                            </p>
                            <p className="text-gray-500 text-sm mt-0.5">
                                Carrier: <span className="font-semibold">{result.carrierName}</span>
                            </p>
                            <button onClick={onClose}
                                className="mt-5 px-6 py-2.5 bg-emerald-600 text-white rounded-lg text-sm font-semibold hover:bg-emerald-700">
                                Done
                            </button>
                        </div>
                    ) : (
                        <>
                            {/* Claim summary */}
                            <div className="bg-gray-50 rounded-xl p-4 space-y-2">
                                <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Claim Summary</h4>
                                <div className="grid grid-cols-2 gap-2 text-sm">
                                    <div><span className="text-gray-400">Patient:</span> <span className="font-medium">{claimData?.patientName || '—'}</span></div>
                                    <div><span className="text-gray-400">Policy:</span> <span className="font-medium">{claimData?.policyNumber || '—'}</span></div>
                                    <div><span className="text-gray-400">Amount:</span> <span className="font-semibold">₹{claimData?.claimedAmount || '—'}</span></div>
                                    <div><span className="text-gray-400">Hospital:</span> <span className="font-medium">{claimData?.hospitalName || '—'}</span></div>
                                </div>
                            </div>

                            {/* Carrier Selection */}
                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                                    <Building2 size={14} /> Select Insurance Carrier
                                </label>
                                <div className="space-y-2">
                                    {carriers.map(c => (
                                        <label key={c.id}
                                            className={`flex items-center gap-3 p-3 rounded-xl border-2 cursor-pointer transition-all ${selectedCarrier === c.id
                                                    ? 'border-red-500 bg-red-50/50'
                                                    : 'border-gray-100 hover:border-red-200 bg-white'
                                                }`}>
                                            <input type="radio" name="carrier" value={c.id}
                                                checked={selectedCarrier === c.id}
                                                onChange={() => setSelectedCarrier(c.id)}
                                                className="accent-red-600" />
                                            <div>
                                                <p className="text-sm font-semibold text-gray-800">{c.name}</p>
                                                <p className="text-[10px] text-gray-400 font-mono">{c.code}</p>
                                            </div>
                                        </label>
                                    ))}
                                </div>
                            </div>

                            {error && (
                                <div className="flex items-center gap-2 text-sm text-red-600 bg-red-50 px-4 py-3 rounded-xl">
                                    <AlertTriangle size={16} /> {error}
                                </div>
                            )}

                            <div className="flex gap-3">
                                <button onClick={handleSubmit} disabled={submitting || !selectedCarrier}
                                    className="flex-1 py-3 rounded-xl text-white font-semibold text-sm transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                                    style={{ background: 'linear-gradient(135deg, #C62828, #E53935)' }}>
                                    {submitting ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
                                    {submitting ? 'Submitting...' : 'Submit to Carrier'}
                                </button>
                                <button onClick={onClose}
                                    className="px-5 py-3 border border-gray-200 text-gray-600 rounded-xl text-sm font-medium hover:bg-gray-50">
                                    Cancel
                                </button>
                            </div>
                        </>
                    )}
                </div>
            </motion.div>
        </div>
    );
}
