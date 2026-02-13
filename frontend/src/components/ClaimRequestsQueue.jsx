import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
    ClipboardList, CheckCircle2, XCircle, Clock, AlertTriangle,
    ChevronRight, Loader2, Shield, Eye, FileText, User, Calendar,
    Building2, DollarSign, RefreshCw
} from 'lucide-react';
import { claimRequestService, adminService } from '../services/api';

export default function ClaimRequestsQueue() {
    const [claims, setClaims] = useState([]);
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(false);
    const [filter, setFilter] = useState('ALL');
    const [selectedClaim, setSelectedClaim] = useState(null);
    const [validating, setValidating] = useState(false);
    const [approving, setApproving] = useState(false);
    const [showRejectInput, setShowRejectInput] = useState(false);
    const [rejectReason, setRejectReason] = useState('');
    const [carriers, setCarriers] = useState([]);
    const [selectedCarrierId, setSelectedCarrierId] = useState('');

    useEffect(() => { loadClaims(); loadStats(); }, [filter]);

    useEffect(() => {
        const loadCarriers = async () => {
            try {
                const res = await adminService.getCarriers();
                setCarriers(res.data);
            } catch (e) { console.error('Failed to load carriers', e); }
        };
        loadCarriers();
    }, []);

    const loadClaims = async () => {
        setLoading(true);
        try {
            const r = await claimRequestService.getAll(filter !== 'ALL' ? filter : null);
            setClaims(r.data);
        } catch (e) { console.error(e); }
        setLoading(false);
    };

    const loadStats = async () => {
        try { const r = await claimRequestService.getStats(); setStats(r.data); } catch (e) { console.error(e); }
    };

    const handleValidate = async (id) => {
        setValidating(true);
        try {
            const r = await claimRequestService.validate(id);
            alert(r.data.message);
            loadClaims();
            loadStats();
            setSelectedClaim(null);
        } catch (e) {
            alert(e.response?.data?.error || 'Validation failed');
        }
        setValidating(false);
    };

    const handleApprove = async (id) => {
        if (!selectedCarrierId) {
            alert('Please select a carrier before approving.');
            return;
        }
        setApproving(true);
        try {
            await claimRequestService.updateStatus(id, {
                tpaStatus: 'SUBMITTED_TO_CARRIER',
                carrierId: selectedCarrierId
            });
            alert('Claim approved and submitted to carrier successfully!');
            setSelectedCarrierId('');
            loadClaims();
            loadStats();
            setSelectedClaim(null);
        } catch (e) {
            alert(e.response?.data?.error || 'Failed to approve claim');
        }
        setApproving(false);
    };

    const handleReject = async (id) => {
        setApproving(true);
        try {
            await claimRequestService.updateStatus(id, {
                tpaStatus: 'FINALIZED',
                carrierDecision: 'REJECTED',
                carrierReasonCode: 'FMG_REJECTED',
                carrierReasonMessage: rejectReason
            });
            alert('Claim rejected by FMG.');
            setRejectReason('');
            setShowRejectInput(false);
            loadClaims();
            loadStats();
            setSelectedClaim(null);
        } catch (e) {
            alert(e.response?.data?.error || 'Failed to reject claim');
        }
        setApproving(false);
    };

    const StatusBadge = ({ status }) => {
        const configs = {
            RECEIVED: { bg: '#eff6ff', color: '#1d4ed8', label: 'Received' },
            UNDER_FMG_REVIEW: { bg: '#fefce8', color: '#a16207', label: 'Under Review' },
            TENURE_REJECTED: { bg: '#fef2f2', color: '#dc2626', label: 'Tenure Rejected' },
            SUBMITTED_TO_CARRIER: { bg: '#faf5ff', color: '#7c3aed', label: 'With Carrier' },
            CARRIER_DECISION_RECEIVED: { bg: '#eef2ff', color: '#4338ca', label: 'Decision Received' },
            FINALIZED: { bg: '#ecfdf5', color: '#059669', label: 'Finalized' },
        };
        const c = configs[status] || { bg: '#f3f4f6', color: '#6b7280', label: status };
        return (
            <span style={{ background: c.bg, color: c.color }}
                className="text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider">{c.label}</span>
        );
    };

    const filters = [
        { key: 'ALL', label: 'All' },
        { key: 'RECEIVED', label: 'Received', count: stats?.received },
        { key: 'UNDER_FMG_REVIEW', label: 'Under Review', count: stats?.underReview },
        { key: 'TENURE_REJECTED', label: 'Tenure Rejected', count: stats?.tenureRejected },
        { key: 'SUBMITTED_TO_CARRIER', label: 'With Carrier', count: stats?.submittedToCarrier },
        { key: 'FINALIZED', label: 'Finalized', count: stats?.finalized },
    ];

    if (selectedClaim) {
        return (
            <div>
                <button onClick={() => setSelectedClaim(null)} className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-4">
                    ← Back to Queue
                </button>
                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                    <div className="flex items-center justify-between mb-6">
                        <div>
                            <h2 className="text-lg font-bold text-gray-800">{selectedClaim.claimId}</h2>
                            <p className="text-xs text-gray-400">Submitted by {selectedClaim.customerName}</p>
                        </div>
                        <StatusBadge status={selectedClaim.tpaProcessingStatus} />
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm mb-6">
                        {[
                            ['Customer', selectedClaim.customerName],
                            ['Policy Number', selectedClaim.policyNumber],
                            ['Product', selectedClaim.productName],
                            ['Coverage Period', `${selectedClaim.coverageStartDate} → ${selectedClaim.coverageEndDate}`],
                            ['Policy Status', selectedClaim.policyStatus],
                            ['Sum Insured', `₹${Number(selectedClaim.sumInsured).toLocaleString()}`],
                            ['Hospital', selectedClaim.hospitalName],
                            ['Admission Date', selectedClaim.admissionDate],
                            ['Discharge Date', selectedClaim.dischargeDate || '—'],
                            ['Diagnosis', selectedClaim.diagnosis || '—'],
                            ['Claimed Amount', selectedClaim.claimedAmount ? `₹${Number(selectedClaim.claimedAmount).toLocaleString()}` : '—'],
                            ['Documents', `${selectedClaim.claimFormFileName}, ${selectedClaim.dischargeBillFileName}`],
                        ].map(([l, v]) => (
                            <div key={l}>
                                <p className="text-gray-400 text-xs mb-0.5">{l}</p>
                                <p className="font-semibold text-gray-700">{v}</p>
                            </div>
                        ))}
                    </div>

                    {selectedClaim.fmgRejectionReason && (
                        <div className="bg-rose-50 border border-rose-200 rounded-lg p-4 mb-4">
                            <p className="text-sm font-semibold text-rose-700 flex items-center gap-2"><XCircle size={16} />Rejection Reason</p>
                            <p className="text-sm text-rose-600 mt-1">{selectedClaim.fmgRejectionReason}</p>
                        </div>
                    )}

                    {selectedClaim.assignedCarrierName && (
                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
                            <p className="text-sm font-semibold text-blue-700 flex items-center gap-2"><Building2 size={16} />Assigned Carrier</p>
                            <p className="text-sm text-blue-600 mt-1">{selectedClaim.assignedCarrierName} ({selectedClaim.assignedCarrierCode})</p>
                            {selectedClaim.carrierDecision && (
                                <p className={`text-sm font-semibold mt-2 ${selectedClaim.carrierDecision === 'APPROVED' ? 'text-emerald-700' : 'text-rose-700'}`}>
                                    Carrier Decision: {selectedClaim.carrierDecision}
                                    {selectedClaim.carrierReasonMessage && <span className="font-normal text-gray-500"> — {selectedClaim.carrierReasonMessage}</span>}
                                </p>
                            )}
                        </div>
                    )}

                    {selectedClaim.tpaProcessingStatus === 'RECEIVED' && (
                        <div className="mt-6 pt-6 border-t border-gray-100">
                            <h3 className="font-semibold text-gray-800 mb-2">Actions</h3>
                            <p className="text-xs text-gray-400 mb-4">Click "Validate Tenure" to check if admission date falls within coverage period. Auto-rejects if invalid.</p>
                            <button onClick={() => handleValidate(selectedClaim.id)} disabled={validating}
                                className="px-6 py-2.5 rounded-xl text-white text-sm font-semibold transition-all disabled:opacity-50"
                                style={{ background: 'linear-gradient(135deg, #1e40af, #3b82f6)' }}>
                                {validating ? <><Loader2 size={16} className="animate-spin inline mr-2" />Validating...</> : <><Shield size={16} className="inline mr-2" />Validate Tenure & Process</>}
                            </button>
                        </div>
                    )}

                    {selectedClaim.tpaProcessingStatus === 'UNDER_FMG_REVIEW' && (
                        <div className="mt-6 pt-6 border-t border-gray-100">
                            <h3 className="font-semibold text-gray-800 mb-2">FMG Review Actions</h3>
                            <p className="text-xs text-gray-400 mb-4">Tenure validation passed. Select a carrier and approve to submit this claim, or reject with a reason.</p>

                            {!showRejectInput ? (
                                <div className="space-y-4">
                                    <div>
                                        <label className="block text-xs font-semibold text-gray-600 mb-1.5">Select Carrier *</label>
                                        <select
                                            value={selectedCarrierId}
                                            onChange={(e) => setSelectedCarrierId(e.target.value)}
                                            className="w-full px-4 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-sm focus:border-blue-400 focus:bg-white outline-none"
                                        >
                                            <option value="">— Choose a carrier —</option>
                                            {carriers.map(c => (
                                                <option key={c.id} value={c.id}>
                                                    {c.name} ({c.code})
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="flex gap-3">
                                        <button onClick={() => handleApprove(selectedClaim.id)} disabled={approving || !selectedCarrierId}
                                            className="px-6 py-2.5 rounded-xl text-white text-sm font-semibold transition-all disabled:opacity-50 flex items-center gap-2"
                                            style={{ background: 'linear-gradient(135deg, #059669, #10b981)' }}>
                                            {approving ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
                                            {approving ? 'Submitting...' : 'Approve & Submit to Carrier'}
                                        </button>
                                        <button onClick={() => setShowRejectInput(true)}
                                            className="px-6 py-2.5 rounded-xl text-white text-sm font-semibold transition-all flex items-center gap-2"
                                            style={{ background: 'linear-gradient(135deg, #dc2626, #ef4444)' }}>
                                            <XCircle size={16} /> Reject Claim
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    <textarea
                                        value={rejectReason}
                                        onChange={(e) => setRejectReason(e.target.value)}
                                        placeholder="Enter rejection reason..."
                                        className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50 text-sm focus:border-red-400 focus:bg-white outline-none resize-none"
                                        rows={3}
                                    />
                                    <div className="flex gap-3">
                                        <button onClick={() => handleReject(selectedClaim.id)} disabled={approving || !rejectReason.trim()}
                                            className="px-6 py-2.5 rounded-xl text-white text-sm font-semibold transition-all disabled:opacity-50 flex items-center gap-2"
                                            style={{ background: 'linear-gradient(135deg, #dc2626, #ef4444)' }}>
                                            {approving ? <Loader2 size={16} className="animate-spin" /> : <XCircle size={16} />}
                                            Confirm Rejection
                                        </button>
                                        <button onClick={() => { setShowRejectInput(false); setRejectReason(''); }}
                                            className="px-5 py-2.5 border border-gray-200 text-gray-600 rounded-xl text-sm font-medium hover:bg-gray-50">
                                            Cancel
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        );
    }

    return (
        <div>
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h2 className="text-xl font-bold text-gray-800">Customer Claim Requests</h2>
                    <p className="text-sm text-gray-400">Incoming claims from customer portal</p>
                </div>
                <button onClick={() => { loadClaims(); loadStats(); }} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white border border-gray-200 text-sm text-gray-600 hover:bg-gray-50">
                    <RefreshCw size={14} />Refresh
                </button>
            </div>

            {/* Stats bar */}
            {stats && (
                <div className="grid grid-cols-3 md:grid-cols-6 gap-3 mb-6">
                    {[
                        { label: 'Received', value: stats.received, color: '#3b82f6' },
                        { label: 'Under Review', value: stats.underReview, color: '#f59e0b' },
                        { label: 'Tenure Rejected', value: stats.tenureRejected, color: '#ef4444' },
                        { label: 'With Carrier', value: stats.submittedToCarrier, color: '#8b5cf6' },
                        { label: 'Finalized', value: stats.finalized, color: '#10b981' },
                        { label: 'Total', value: stats.total, color: '#6b7280' },
                    ].map(s => (
                        <div key={s.label} className="bg-white rounded-xl border border-gray-100 p-3 text-center shadow-sm">
                            <p className="text-2xl font-bold" style={{ color: s.color }}>{s.value}</p>
                            <p className="text-[10px] text-gray-400 uppercase tracking-wider mt-1">{s.label}</p>
                        </div>
                    ))}
                </div>
            )}

            {/* Filters */}
            <div className="flex gap-2 mb-6 flex-wrap">
                {filters.map(f => (
                    <button key={f.key} onClick={() => setFilter(f.key)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${filter === f.key ? 'bg-gray-800 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'}`}>
                        {f.label}{f.count != null ? ` (${f.count})` : ''}
                    </button>
                ))}
            </div>

            {/* Claims list */}
            {loading ? (
                <div className="flex items-center justify-center py-16"><Loader2 size={24} className="animate-spin text-gray-400" /></div>
            ) : claims.length === 0 ? (
                <div className="text-center py-16"><ClipboardList size={48} className="mx-auto text-gray-200 mb-4" /><p className="text-gray-400">No claim requests found</p></div>
            ) : (
                <div className="space-y-3">
                    {claims.map(c => (
                        <motion.div key={c.id} whileHover={{ y: -1 }}
                            onClick={() => setSelectedClaim(c)}
                            className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 hover:shadow-md transition-all cursor-pointer">
                            <div className="flex items-center justify-between mb-2">
                                <div className="flex items-center gap-3">
                                    <h3 className="font-bold text-gray-800 text-sm">{c.claimId}</h3>
                                    <StatusBadge status={c.tpaProcessingStatus} />
                                </div>
                                <ChevronRight size={14} className="text-gray-300" />
                            </div>
                            <div className="grid grid-cols-2 md:grid-cols-6 gap-2 text-xs text-gray-500">
                                <div><span className="text-gray-400">Customer: </span>{c.customerName}</div>
                                <div><span className="text-gray-400">Policy: </span>{c.policyNumber}</div>
                                <div><span className="text-gray-400">Product: </span>{c.productCode}</div>
                                <div><span className="text-gray-400">Hospital: </span>{c.hospitalName}</div>
                                <div><span className="text-gray-400">Admission: </span>{c.admissionDate}</div>
                                <div><span className="text-gray-400">Amount: </span>{c.claimedAmount ? `₹${Number(c.claimedAmount).toLocaleString()}` : '—'}</div>
                            </div>
                        </motion.div>
                    ))}
                </div>
            )}
        </div>
    );
}
