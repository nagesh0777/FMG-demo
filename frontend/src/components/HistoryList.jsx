import React, { useState, useEffect, useMemo } from 'react';
import { formService } from '../services/api';
import {
    Search,
    Filter,
    ArrowRight,
    Clock,
    User,
    Shield,
    FileText,
    Trash2,
    Send,
    CheckCircle2,
    XCircle,
    AlertTriangle,
    Building2,
    Eye
} from 'lucide-react';
import { motion } from 'framer-motion';

export default function HistoryList({ onViewClaim, onSubmitToCarrier, compact, countOnly, limit, filter = 'ALL', title, subtitle }) {
    const [history, setHistory] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [activeFilter, setActiveFilter] = useState(filter);

    useEffect(() => {
        setActiveFilter(filter);
    }, [filter]);

    const fetchHistory = () => {
        formService.getHistory()
            .then(({ data }) => setHistory(data))
            .catch(err => console.error(err))
            .finally(() => setLoading(false));
    };

    const handleDelete = async (e, id) => {
        e.stopPropagation();
        if (window.confirm('Delete this claim record from the archive?')) {
            try {
                await formService.delete(id);
                fetchHistory();
            } catch (err) {
                console.error("Failed to delete", err);
            }
        }
    };

    useEffect(() => {
        fetchHistory();
        const interval = setInterval(fetchHistory, 10000);
        return () => clearInterval(interval);
    }, []);

    const filteredHistory = useMemo(() => {
        const filtered = history.filter(item => {
            const searchStr = `${item.fileName} ${item.data?.policyNumber || ''} ${item.data?.patientName || ''} ${item.id}`.toLowerCase();
            const matchesSearch = searchStr.includes(searchTerm.toLowerCase());

            let matchesFilter;
            if (activeFilter === 'ALL') {
                matchesFilter = true;
            } else if (activeFilter === 'SUBMITTED') {
                matchesFilter = ['SUBMITTED_TO_CARRIER', 'PENDING_CARRIER_DECISION', 'CARRIER_APPROVED', 'CARRIER_REJECTED'].includes(item.status);
            } else {
                matchesFilter = item.status === activeFilter;
            }

            return matchesSearch && matchesFilter;
        });
        return limit ? filtered.slice(0, limit) : filtered;
    }, [history, searchTerm, activeFilter, limit]);

    if (countOnly) return <span>{history.length}</span>;

    const StatusBadge = ({ status }) => {
        const config = {
            APPROVED: { label: 'Approved', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
            REJECTED: { label: 'Rejected', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
            MANUAL_REVIEW: { label: 'Manual Review', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
            PENDING_REVIEW: { label: 'Pending Review', cls: 'bg-blue-50 text-blue-700 border-blue-200' },
            PROCESSING: { label: 'Processing', cls: 'bg-sky-50 text-sky-700 border-sky-200' },
            PENDING: { label: 'Pending', cls: 'bg-gray-50 text-gray-600 border-gray-200' },
            SUBMITTED_TO_CARRIER: { label: 'Submitted', cls: 'bg-purple-50 text-purple-700 border-purple-200' },
            PENDING_CARRIER_DECISION: { label: 'Carrier Pending', cls: 'bg-orange-50 text-orange-700 border-orange-200' },
            CARRIER_APPROVED: { label: 'Carrier Approved', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
            CARRIER_REJECTED: { label: 'Carrier Rejected', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
            OVERRIDDEN: { label: 'Overridden', cls: 'bg-yellow-50 text-yellow-700 border-yellow-200' },
        };
        const c = config[status] || { label: status, cls: 'bg-gray-50 text-gray-600 border-gray-200' };
        return <span className={`${c.cls} border px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider`}>{c.label}</span>;
    };

    if (loading && history.length === 0) {
        return <div className="p-12 text-center text-slate-500">Loading Claims Archive...</div>;
    }

    const filterOptions = [
        { key: 'ALL', label: 'All' },
        { key: 'PENDING_REVIEW', label: 'Pending Review' },
        { key: 'APPROVED', label: 'Approved' },
        { key: 'REJECTED', label: 'Rejected' },
        { key: 'MANUAL_REVIEW', label: 'Manual Review' },
        { key: 'SUBMITTED_TO_CARRIER', label: 'Submitted' },
        { key: 'PENDING_CARRIER_DECISION', label: 'Carrier Pending' },
        { key: 'CARRIER_APPROVED', label: 'Carrier Approved' },
        { key: 'CARRIER_REJECTED', label: 'Carrier Rejected' },
    ];

    return (
        <div className={compact ? '' : 'space-y-6'}>
            {/* Header — hidden in compact mode */}
            {!compact && (
                <div className="flex flex-col md:flex-row justify-between gap-4">
                    <div>
                        <h2 className="text-xl font-bold text-gray-800">{title || 'Claim History'}</h2>
                        <p className="text-sm text-gray-500 mt-0.5">{subtitle || `${filteredHistory.length} claims found`}</p>
                    </div>
                    <div className="flex items-center gap-3">
                        <div className="relative flex-1 min-w-[200px]">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                            <input
                                type="text"
                                placeholder="Search by Claim ID, Patient, or Policy..."
                                className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-gray-200 bg-white text-sm focus:border-red-300 focus:ring-2 focus:ring-red-100 outline-none"
                                value={searchTerm}
                                onChange={e => setSearchTerm(e.target.value)}
                            />
                        </div>
                    </div>
                </div>
            )}

            {/* Filter tabs — hidden in compact mode */}
            {!compact && (
                <div className="flex flex-wrap gap-2">
                    {filterOptions.map(f => (
                        <button
                            key={f.key}
                            onClick={() => setActiveFilter(f.key)}
                            className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wide transition-all ${activeFilter === f.key
                                ? 'bg-red-600 text-white shadow-sm'
                                : 'bg-white border border-gray-200 text-gray-500 hover:bg-gray-50'
                                }`}
                        >
                            {f.label}
                        </button>
                    ))}
                </div>
            )}

            {/* Table */}
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
                <table className="w-full text-sm">
                    <thead className="bg-gray-50/80 border-b border-gray-100">
                        <tr>
                            <th className="text-left px-5 py-3 font-semibold text-gray-500 text-xs uppercase tracking-wider">Claim ID</th>
                            <th className="text-left px-5 py-3 font-semibold text-gray-500 text-xs uppercase tracking-wider">Patient</th>
                            <th className="text-left px-5 py-3 font-semibold text-gray-500 text-xs uppercase tracking-wider">Policy</th>
                            <th className="text-left px-5 py-3 font-semibold text-gray-500 text-xs uppercase tracking-wider">Amount</th>
                            <th className="text-left px-5 py-3 font-semibold text-gray-500 text-xs uppercase tracking-wider">Status</th>
                            <th className="text-left px-5 py-3 font-semibold text-gray-500 text-xs uppercase tracking-wider">Carrier</th>
                            <th className="text-left px-5 py-3 font-semibold text-gray-500 text-xs uppercase tracking-wider">Date</th>
                            <th className="text-right px-5 py-3 font-semibold text-gray-500 text-xs uppercase tracking-wider">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                        {filteredHistory.map((claim) => (
                            <tr key={claim.id} className="group hover:bg-gray-50/50 transition-colors">
                                <td className="px-5 py-4">
                                    <span className="text-xs font-mono font-semibold text-gray-600">CLM-{String(claim.id).padStart(5, '0')}</span>
                                </td>
                                <td className="px-5 py-4">
                                    <div className="flex items-center gap-3">
                                        <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 text-xs font-bold">
                                            {(claim.data?.patientName || 'U').charAt(0)}
                                        </div>
                                        <span className="text-xs font-semibold text-gray-700">{claim.data?.patientName || 'Unknown'}</span>
                                    </div>
                                </td>
                                <td className="px-5 py-4 text-xs text-gray-600">{claim.data?.policyNumber || 'N/A'}</td>
                                <td className="px-5 py-4 text-xs font-bold text-gray-700 font-mono">
                                    {claim.data?.claimedAmount ? `₹${claim.data.claimedAmount}` : '—'}
                                </td>
                                <td className="px-5 py-4"><StatusBadge status={claim.status} /></td>
                                <td className="px-5 py-4">
                                    {claim.assignedCarrier ? (
                                        <span className="text-xs text-gray-600 flex items-center gap-1">
                                            <Building2 size={12} /> {claim.assignedCarrier.name}
                                        </span>
                                    ) : (
                                        <span className="text-xs text-gray-400">—</span>
                                    )}
                                </td>
                                <td className="px-5 py-4 text-xs text-gray-500">
                                    {new Date(claim.uploadedAt).toLocaleDateString()}
                                </td>
                                <td className="px-5 py-4 text-right">
                                    <div className="flex items-center justify-end gap-1.5">
                                        <button
                                            onClick={() => onViewClaim && onViewClaim(claim.id)}
                                            className="text-xs font-semibold text-blue-600 hover:bg-blue-50 px-2.5 py-1.5 rounded-lg transition-colors inline-flex items-center gap-1"
                                        >
                                            <Eye size={13} /> View
                                        </button>
                                        {/* Show "Submit to Carrier" action for finalized claims without carrier */}
                                        {['PENDING_REVIEW', 'APPROVED', 'MANUAL_REVIEW', 'COMPLETED'].includes(claim.status) && !claim.submissionId && onSubmitToCarrier && (
                                            <button
                                                onClick={(e) => { e.stopPropagation(); onSubmitToCarrier(claim.id, claim.data); }}
                                                className="text-xs font-semibold text-purple-600 hover:bg-purple-50 px-2.5 py-1.5 rounded-lg transition-colors inline-flex items-center gap-1"
                                            >
                                                <Send size={13} /> Submit
                                            </button>
                                        )}
                                        <button
                                            onClick={(e) => handleDelete(e, claim.id)}
                                            className="text-xs text-gray-400 hover:text-red-600 hover:bg-red-50 p-1.5 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                                        >
                                            <Trash2 size={13} />
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                        {filteredHistory.length === 0 && (
                            <tr>
                                <td colSpan="8" className="px-6 py-12 text-center text-sm text-gray-400">
                                    <FileText size={36} className="mx-auto mb-3 opacity-30" />
                                    No claims found matching criteria
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
