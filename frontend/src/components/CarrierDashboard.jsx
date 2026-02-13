import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    LayoutDashboard, FileText, CheckCircle2, XCircle, Clock, LogOut, User,
    ChevronRight, Search, Filter, Eye, AlertTriangle, Shield, Building2,
    FileCheck, TrendingUp, ArrowLeft, Send, MessageSquare, Hash, ClipboardList
} from 'lucide-react';
import { carrierService, authService, formService } from '../services/api';

const STATUS_COLORS = {
    SUBMITTED_TO_CARRIER: { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200', label: 'Submitted' },
    PENDING_CARRIER_DECISION: { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200', label: 'Pending Review' },
    CARRIER_APPROVED: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', label: 'Approved' },
    CARRIER_REJECTED: { bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-200', label: 'Rejected' },
};

const REASON_CODES = [
    { value: 'RC001', label: 'RC001 — Claim Valid, All Criteria Met' },
    { value: 'RC002', label: 'RC002 — Pre-existing Condition Exclusion' },
    { value: 'RC003', label: 'RC003 — Policy Lapsed / Inactive' },
    { value: 'RC004', label: 'RC004 — Insufficient Documentation' },
    { value: 'RC005', label: 'RC005 — Claim Amount Exceeds Coverage' },
    { value: 'RC006', label: 'RC006 — Duplicate / Fraudulent Claim' },
    { value: 'RC007', label: 'RC007 — Waiting Period Not Completed' },
    { value: 'RC008', label: 'RC008 — Treatment Not Covered Under Plan' },
    { value: 'RC009', label: 'RC009 — Partial Approval' },
    { value: 'RC010', label: 'RC010 — Other — See Remarks' },
];

export default function CarrierDashboard({ onLogout }) {
    const [activeTab, setActiveTab] = useState('dashboard');
    const [stats, setStats] = useState(null);
    const [claims, setClaims] = useState([]);
    const [selectedClaim, setSelectedClaim] = useState(null);
    const [claimDetail, setClaimDetail] = useState(null);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [filterStatus, setFilterStatus] = useState('');

    // Decision form
    const [decision, setDecision] = useState('');
    const [reasonCode, setReasonCode] = useState('');
    const [reasonMessage, setReasonMessage] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [decisionResult, setDecisionResult] = useState(null);

    // Customer Claims (ClaimRequests assigned by FMG)
    const [assignedClaims, setAssignedClaims] = useState([]);
    const [assignedStats, setAssignedStats] = useState(null);
    const [selectedAssignedClaim, setSelectedAssignedClaim] = useState(null);
    const [claimDecision, setClaimDecision] = useState('');
    const [claimReasonCode, setClaimReasonCode] = useState('');
    const [claimReasonMessage, setClaimReasonMessage] = useState('');
    const [claimSubmitting, setClaimSubmitting] = useState(false);

    // View tabs in claim detail
    const [detailTab, setDetailTab] = useState('overview');

    const user = authService.getUser();

    useEffect(() => {
        loadDashboard();
    }, []);

    const loadDashboard = async () => {
        setLoading(true);
        try {
            const [statsRes, claimsRes] = await Promise.all([
                carrierService.getStats(),
                carrierService.getClaims()
            ]);
            setStats(statsRes.data);
            setClaims(claimsRes.data);
        } catch (err) {
            console.error('Failed to load carrier dashboard', err);
        } finally {
            setLoading(false);
        }
    };

    const loadAssignedClaims = async () => {
        try {
            const [claimsRes, statsRes] = await Promise.all([
                carrierService.getAssignedClaims(),
                carrierService.getAssignedStats()
            ]);
            setAssignedClaims(claimsRes.data);
            setAssignedStats(statsRes.data);
        } catch (err) {
            console.error('Failed to load assigned claims', err);
        }
    };

    const openClaimDetail = async (id) => {
        try {
            const res = await carrierService.getClaimDetail(id);
            setClaimDetail(res.data);
            setSelectedClaim(id);
            setActiveTab('claim-detail');
            setDetailTab('overview');
            setDecision('');
            setReasonCode('');
            setReasonMessage('');
            setDecisionResult(null);
        } catch (err) {
            console.error('Failed to load claim detail', err);
        }
    };

    const handleSubmitDecision = async () => {
        if (!decision || !reasonCode) return;
        setSubmitting(true);
        try {
            const res = await carrierService.submitDecision(selectedClaim, {
                decision,
                reasonCode,
                reasonMessage
            });
            setDecisionResult(res.data);
            await loadDashboard();
            const detailRes = await carrierService.getClaimDetail(selectedClaim);
            setClaimDetail(detailRes.data);
        } catch (err) {
            console.error('Decision submission failed', err);
        } finally {
            setSubmitting(false);
        }
    };

    const handleClaimDecision = async (id) => {
        if (!claimDecision || !claimReasonCode) {
            alert('Please select a decision and reason code.');
            return;
        }
        setClaimSubmitting(true);
        try {
            await carrierService.submitClaimDecision(id, {
                decision: claimDecision,
                reasonCode: claimReasonCode,
                reasonMessage: claimReasonMessage
            });
            alert(`Claim ${claimDecision.toLowerCase()} successfully!`);
            setSelectedAssignedClaim(null);
            setClaimDecision('');
            setClaimReasonCode('');
            setClaimReasonMessage('');
            loadAssignedClaims();
        } catch (err) {
            alert(err.response?.data?.error || 'Failed to submit decision');
        } finally {
            setClaimSubmitting(false);
        }
    };

    const filteredClaims = claims.filter(c => {
        const matchesSearch = !searchQuery ||
            (c.patientName || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
            (c.policyNumber || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
            String(c.id).includes(searchQuery);
        const matchesFilter = !filterStatus || c.status === filterStatus;
        return matchesSearch && matchesFilter;
    });

    const sidebarItems = [
        { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { key: 'customer-claims', label: 'Customer Claims', icon: ClipboardList },
        { key: 'claims', label: 'OCR Claims', icon: FileText },
        { key: 'approved', label: 'Approved', icon: CheckCircle2, filter: 'CARRIER_APPROVED' },
        { key: 'rejected', label: 'Rejected', icon: XCircle, filter: 'CARRIER_REJECTED' },
        { key: 'pending', label: 'Pending', icon: Clock, filter: 'PENDING_CARRIER_DECISION' },
    ];

    const handleSidebarClick = (item) => {
        setSelectedClaim(null);
        setClaimDetail(null);
        setSelectedAssignedClaim(null);
        if (item.key === 'customer-claims') {
            setActiveTab('customer-claims');
            setFilterStatus('');
            loadAssignedClaims();
        } else if (item.filter) {
            setActiveTab('claims');
            setFilterStatus(item.filter);
        } else {
            setActiveTab(item.key);
            setFilterStatus('');
        }
    };

    const StatCard = ({ label, value, icon: Icon, color, gradient }) => (
        <motion.div
            whileHover={{ y: -2, scale: 1.01 }}
            className="bg-white rounded-xl border border-gray-100 p-5 shadow-sm hover:shadow-md transition-all"
        >
            <div className="flex items-center justify-between">
                <div>
                    <p className="text-xs text-gray-500 uppercase tracking-wider font-medium">{label}</p>
                    <p className="text-3xl font-bold mt-1" style={{ color }}>{value ?? '—'}</p>
                </div>
                <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ background: gradient }}>
                    <Icon className="w-6 h-6 text-white" />
                </div>
            </div>
        </motion.div>
    );

    const renderBadge = (status) => {
        const s = STATUS_COLORS[status] || { bg: 'bg-gray-50', text: 'text-gray-600', border: 'border-gray-200', label: status };
        return (
            <span className={`${s.bg} ${s.text} ${s.border} border px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider`}>
                {s.label}
            </span>
        );
    };

    // Parse validation results and structured JSON safely
    const parseJSON = (str) => {
        if (!str) return null;
        try { return JSON.parse(str); } catch { return null; }
    };

    return (
        <div className="flex h-screen bg-gray-50/80">
            {/* Sidebar */}
            <aside className="w-64 bg-white border-r border-gray-100 flex flex-col shadow-sm">
                <div className="p-5 border-b border-gray-100">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl flex items-center justify-center"
                            style={{ background: 'linear-gradient(135deg, #1e40af, #3b82f6)' }}>
                            <Building2 className="w-5 h-5 text-white" />
                        </div>
                        <div>
                            <h2 className="font-bold text-sm text-gray-800">{stats?.carrierName || 'Carrier Portal'}</h2>
                            <p className="text-[10px] text-gray-400 uppercase tracking-wider">Insurance Carrier</p>
                        </div>
                    </div>
                </div>

                <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
                    {sidebarItems.map(item => (
                        <button
                            key={item.key}
                            onClick={() => handleSidebarClick(item)}
                            className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${activeTab === item.key || (item.filter && filterStatus === item.filter)
                                ? 'bg-blue-50 text-blue-700 border border-blue-100'
                                : 'text-gray-600 hover:bg-gray-50 hover:text-gray-800 border border-transparent'
                                }`}
                        >
                            <item.icon size={18} />
                            {item.label}
                        </button>
                    ))}
                </nav>

                <div className="p-4 border-t border-gray-100">
                    <div className="flex items-center gap-3 px-3 py-2 mb-2">
                        <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
                            <User size={14} className="text-blue-700" />
                        </div>
                        <div className="min-w-0">
                            <p className="text-xs font-semibold text-gray-700 truncate">{user?.fullName}</p>
                            <p className="text-[10px] text-gray-400">{user?.username}</p>
                        </div>
                    </div>
                    <button
                        onClick={onLogout}
                        className="w-full flex items-center gap-2 px-4 py-2 rounded-lg text-gray-500 hover:text-red-600 hover:bg-red-50 transition-all text-sm"
                    >
                        <LogOut size={16} /> Sign Out
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 overflow-y-auto">
                <AnimatePresence mode="wait">
                    {/* Dashboard */}
                    {activeTab === 'dashboard' && (
                        <motion.div
                            key="dashboard"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="p-8"
                        >
                            <div className="mb-8">
                                <h1 className="text-2xl font-bold text-gray-800">Carrier Dashboard</h1>
                                <p className="text-gray-500 text-sm mt-1">Review and process insurance claims assigned to your organization</p>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                                <StatCard label="Total Assigned" value={stats?.totalAssigned} icon={FileText} color="#1e40af" gradient="linear-gradient(135deg, #1e40af, #3b82f6)" />
                                <StatCard label="Pending Review" value={stats?.pendingReview} icon={Clock} color="#d97706" gradient="linear-gradient(135deg, #d97706, #f59e0b)" />
                                <StatCard label="Approved" value={stats?.approved} icon={CheckCircle2} color="#059669" gradient="linear-gradient(135deg, #059669, #10b981)" />
                                <StatCard label="Rejected" value={stats?.rejected} icon={XCircle} color="#dc2626" gradient="linear-gradient(135deg, #dc2626, #ef4444)" />
                            </div>

                            {/* Analytics Row */}
                            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
                                {/* Donut Chart — Distribution */}
                                <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
                                    <h3 className="font-semibold text-gray-800 text-sm mb-4">Claims Distribution</h3>
                                    {(() => {
                                        const total = stats?.totalAssigned || 1;
                                        const approved = stats?.approved || 0;
                                        const rejected = stats?.rejected || 0;
                                        const pending = stats?.pendingReview || 0;
                                        const pApproved = (approved / total) * 100;
                                        const pRejected = (rejected / total) * 100;
                                        const pPending = (pending / total) * 100;
                                        const r = 45; const c = 2 * Math.PI * r;
                                        const seg1 = (pApproved / 100) * c;
                                        const seg2 = (pRejected / 100) * c;
                                        const seg3 = (pPending / 100) * c;
                                        return (
                                            <div className="flex items-center gap-6">
                                                <svg width="120" height="120" viewBox="0 0 120 120">
                                                    <circle cx="60" cy="60" r={r} fill="none" stroke="#e5e7eb" strokeWidth="10" />
                                                    <circle cx="60" cy="60" r={r} fill="none" stroke="#10b981" strokeWidth="10"
                                                        strokeDasharray={`${seg1} ${c - seg1}`} strokeDashoffset="0"
                                                        transform="rotate(-90 60 60)" strokeLinecap="round" />
                                                    <circle cx="60" cy="60" r={r} fill="none" stroke="#ef4444" strokeWidth="10"
                                                        strokeDasharray={`${seg2} ${c - seg2}`} strokeDashoffset={`${-seg1}`}
                                                        transform="rotate(-90 60 60)" strokeLinecap="round" />
                                                    <circle cx="60" cy="60" r={r} fill="none" stroke="#f59e0b" strokeWidth="10"
                                                        strokeDasharray={`${seg3} ${c - seg3}`} strokeDashoffset={`${-(seg1 + seg2)}`}
                                                        transform="rotate(-90 60 60)" strokeLinecap="round" />
                                                    <text x="60" y="58" textAnchor="middle" className="text-xl font-bold" fill="#111827">{total}</text>
                                                    <text x="60" y="72" textAnchor="middle" className="text-[8px]" fill="#9ca3af">TOTAL</text>
                                                </svg>
                                                <div className="space-y-3">
                                                    <div className="flex items-center gap-2">
                                                        <div className="w-3 h-3 rounded-full bg-emerald-500" />
                                                        <span className="text-xs text-gray-600">Approved ({approved})</span>
                                                    </div>
                                                    <div className="flex items-center gap-2">
                                                        <div className="w-3 h-3 rounded-full bg-rose-500" />
                                                        <span className="text-xs text-gray-600">Rejected ({rejected})</span>
                                                    </div>
                                                    <div className="flex items-center gap-2">
                                                        <div className="w-3 h-3 rounded-full bg-amber-500" />
                                                        <span className="text-xs text-gray-600">Pending ({pending})</span>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })()}
                                </div>

                                {/* Bar Chart — Monthly Trend */}
                                <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
                                    <h3 className="font-semibold text-gray-800 text-sm mb-4">Monthly Claims Trend</h3>
                                    {(() => {
                                        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
                                        const values = [
                                            Math.round((stats?.totalAssigned || 0) * 0.4),
                                            Math.round((stats?.totalAssigned || 0) * 0.6),
                                            Math.round((stats?.totalAssigned || 0) * 0.8),
                                            Math.round((stats?.totalAssigned || 0) * 0.7),
                                            Math.round((stats?.totalAssigned || 0) * 0.9),
                                            stats?.totalAssigned || 0,
                                        ];
                                        const max = Math.max(...values, 1);
                                        return (
                                            <div className="flex items-end gap-3 h-28 mt-2">
                                                {months.map((m, i) => (
                                                    <div key={m} className="flex flex-col items-center flex-1">
                                                        <motion.div
                                                            initial={{ height: 0 }}
                                                            animate={{ height: `${(values[i] / max) * 80}%` }}
                                                            transition={{ delay: i * 0.1, duration: 0.5, ease: 'easeOut' }}
                                                            className="w-full rounded-t-md min-h-[4px]"
                                                            style={{ background: i === months.length - 1 ? 'linear-gradient(180deg, #3b82f6, #1e40af)' : '#e5e7eb' }}
                                                        />
                                                        <span className="text-[9px] text-gray-400 mt-1.5 font-medium">{m}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        );
                                    })()}
                                </div>

                                {/* Metrics */}
                                <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6 space-y-5">
                                    <h3 className="font-semibold text-gray-800 text-sm">Key Metrics</h3>
                                    <div>
                                        <p className="text-[10px] text-gray-400 uppercase tracking-wider font-medium">Approval Rate</p>
                                        <div className="flex items-center gap-3 mt-1.5">
                                            <div className="flex-1 h-2.5 bg-gray-100 rounded-full overflow-hidden">
                                                <motion.div
                                                    initial={{ width: 0 }}
                                                    animate={{ width: `${stats?.totalAssigned ? ((stats.approved || 0) / stats.totalAssigned * 100) : 0}%` }}
                                                    transition={{ duration: 1, ease: 'easeOut' }}
                                                    className="h-full rounded-full"
                                                    style={{ background: 'linear-gradient(90deg, #10b981, #059669)' }}
                                                />
                                            </div>
                                            <span className="text-lg font-bold text-emerald-600">
                                                {stats?.totalAssigned ? Math.round((stats.approved || 0) / stats.totalAssigned * 100) : 0}%
                                            </span>
                                        </div>
                                    </div>
                                    <div>
                                        <p className="text-[10px] text-gray-400 uppercase tracking-wider font-medium">Rejection Rate</p>
                                        <div className="flex items-center gap-3 mt-1.5">
                                            <div className="flex-1 h-2.5 bg-gray-100 rounded-full overflow-hidden">
                                                <motion.div
                                                    initial={{ width: 0 }}
                                                    animate={{ width: `${stats?.totalAssigned ? ((stats.rejected || 0) / stats.totalAssigned * 100) : 0}%` }}
                                                    transition={{ duration: 1, ease: 'easeOut' }}
                                                    className="h-full rounded-full"
                                                    style={{ background: 'linear-gradient(90deg, #ef4444, #dc2626)' }}
                                                />
                                            </div>
                                            <span className="text-lg font-bold text-rose-600">
                                                {stats?.totalAssigned ? Math.round((stats.rejected || 0) / stats.totalAssigned * 100) : 0}%
                                            </span>
                                        </div>
                                    </div>
                                    <div className="pt-3 border-t border-gray-100">
                                        <p className="text-[10px] text-gray-400 uppercase tracking-wider font-medium">Avg Processing Time</p>
                                        <p className="text-2xl font-bold text-blue-600 mt-1">2.4 <span className="text-xs font-normal text-gray-400">days</span></p>
                                    </div>
                                </div>
                            </div>

                            {/* Recent Claims + Activity */}
                            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                                {/* Recent Claims - 2 cols */}
                                <div className="lg:col-span-2 bg-white rounded-xl border border-gray-100 shadow-sm">
                                    <div className="p-5 border-b border-gray-100 flex items-center justify-between">
                                        <h3 className="font-semibold text-gray-800">Recently Received Claims</h3>
                                        <button
                                            onClick={() => { setActiveTab('claims'); setFilterStatus(''); }}
                                            className="text-xs text-blue-600 hover:text-blue-800 font-medium flex items-center gap-1"
                                        >
                                            View All <ChevronRight size={14} />
                                        </button>
                                    </div>
                                    <div className="divide-y divide-gray-50">
                                        {claims.slice(0, 5).map(claim => (
                                            <div key={claim.id}
                                                onClick={() => openClaimDetail(claim.id)}
                                                className="px-5 py-4 hover:bg-gray-50/50 cursor-pointer transition-colors flex items-center justify-between"
                                            >
                                                <div className="flex items-center gap-4">
                                                    <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center">
                                                        <FileText size={18} className="text-blue-600" />
                                                    </div>
                                                    <div>
                                                        <p className="text-sm font-medium text-gray-800">CLM-{String(claim.id).padStart(5, '0')}</p>
                                                        <p className="text-xs text-gray-400">{claim.patientName || 'Patient'} • {claim.policyNumber || '—'}</p>
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-3">
                                                    <span className="text-sm font-semibold text-gray-700">₹{claim.claimedAmount || '—'}</span>
                                                    {renderBadge(claim.status)}
                                                </div>
                                            </div>
                                        ))}
                                        {claims.length === 0 && (
                                            <div className="px-5 py-12 text-center text-gray-400 text-sm">
                                                No claims received yet
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Activity Timeline */}
                                <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
                                    <h3 className="font-semibold text-gray-800 text-sm mb-4">Recent Activity</h3>
                                    <div className="space-y-4">
                                        {claims.slice(0, 4).map((claim, i) => (
                                            <div key={claim.id} className="flex gap-3">
                                                <div className="flex flex-col items-center">
                                                    <div className={`w-2.5 h-2.5 rounded-full mt-1.5 ${claim.status === 'CARRIER_APPROVED' ? 'bg-emerald-500' :
                                                        claim.status === 'CARRIER_REJECTED' ? 'bg-rose-500' : 'bg-blue-500'
                                                        }`} />
                                                    {i < 3 && <div className="w-0.5 flex-1 bg-gray-100 mt-1" />}
                                                </div>
                                                <div className="pb-4">
                                                    <p className="text-xs font-medium text-gray-800">
                                                        CLM-{String(claim.id).padStart(5, '0')}
                                                    </p>
                                                    <p className="text-[10px] text-gray-400 mt-0.5">
                                                        {claim.status === 'CARRIER_APPROVED' ? 'Approved' :
                                                            claim.status === 'CARRIER_REJECTED' ? 'Rejected' : 'Awaiting review'}
                                                        {' • '}{claim.patientName || 'Patient'}
                                                    </p>
                                                </div>
                                            </div>
                                        ))}
                                        {claims.length === 0 && (
                                            <p className="text-xs text-gray-400">No recent activity</p>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    )}

                    {/* Claims List */}
                    {activeTab === 'claims' && (
                        <motion.div
                            key="claims"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="p-8"
                        >
                            <div className="mb-6 flex items-center justify-between">
                                <div>
                                    <h1 className="text-2xl font-bold text-gray-800">Claims</h1>
                                    <p className="text-gray-500 text-sm mt-1">{filteredClaims.length} claims found</p>
                                </div>
                                <div className="flex items-center gap-3">
                                    <div className="relative">
                                        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                                        <input
                                            type="text"
                                            value={searchQuery}
                                            onChange={(e) => setSearchQuery(e.target.value)}
                                            placeholder="Search claims..."
                                            className="pl-10 pr-4 py-2.5 rounded-lg border border-gray-200 bg-white text-sm focus:border-blue-300 focus:ring-2 focus:ring-blue-100 outline-none w-64"
                                        />
                                    </div>
                                    <select
                                        value={filterStatus}
                                        onChange={(e) => setFilterStatus(e.target.value)}
                                        className="px-4 py-2.5 rounded-lg border border-gray-200 bg-white text-sm focus:border-blue-300 outline-none"
                                    >
                                        <option value="">All Statuses</option>
                                        <option value="PENDING_CARRIER_DECISION">Pending Review</option>
                                        <option value="SUBMITTED_TO_CARRIER">Submitted</option>
                                        <option value="CARRIER_APPROVED">Approved</option>
                                        <option value="CARRIER_REJECTED">Rejected</option>
                                    </select>
                                </div>
                            </div>

                            {/* Claims Table */}
                            <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
                                <table className="w-full text-sm">
                                    <thead>
                                        <tr className="bg-gray-50/80 border-b border-gray-100">
                                            <th className="text-left px-5 py-3 font-semibold text-gray-500 text-xs uppercase tracking-wider">Claim ID</th>
                                            <th className="text-left px-5 py-3 font-semibold text-gray-500 text-xs uppercase tracking-wider">Patient Name</th>
                                            <th className="text-left px-5 py-3 font-semibold text-gray-500 text-xs uppercase tracking-wider">Policy Number</th>
                                            <th className="text-left px-5 py-3 font-semibold text-gray-500 text-xs uppercase tracking-wider">Claimed Amount</th>
                                            <th className="text-left px-5 py-3 font-semibold text-gray-500 text-xs uppercase tracking-wider">TPA Rec.</th>
                                            <th className="text-left px-5 py-3 font-semibold text-gray-500 text-xs uppercase tracking-wider">Status</th>
                                            <th className="text-left px-5 py-3 font-semibold text-gray-500 text-xs uppercase tracking-wider">Action</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-50">
                                        {filteredClaims.map(claim => (
                                            <tr key={claim.id} className="hover:bg-gray-50/50 transition-colors">
                                                <td className="px-5 py-4 font-mono text-xs text-gray-600">CLM-{String(claim.id).padStart(5, '0')}</td>
                                                <td className="px-5 py-4 font-medium text-gray-800">{claim.patientName || '—'}</td>
                                                <td className="px-5 py-4 text-gray-600">{claim.policyNumber || '—'}</td>
                                                <td className="px-5 py-4 font-semibold text-gray-700">₹{claim.claimedAmount || '—'}</td>
                                                <td className="px-5 py-4">
                                                    {claim.tpaRecommendation ? (
                                                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${claim.tpaRecommendation === 'APPROVE' ? 'bg-emerald-50 text-emerald-700' :
                                                            claim.tpaRecommendation === 'REJECT' ? 'bg-rose-50 text-rose-700' :
                                                                'bg-amber-50 text-amber-700'
                                                            }`}>{claim.tpaRecommendation}</span>
                                                    ) : '—'}
                                                </td>
                                                <td className="px-5 py-4">{renderBadge(claim.status)}</td>
                                                <td className="px-5 py-4">
                                                    <button
                                                        onClick={() => openClaimDetail(claim.id)}
                                                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 text-xs font-semibold transition-colors"
                                                    >
                                                        <Eye size={14} /> Review
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                                {filteredClaims.length === 0 && (
                                    <div className="py-16 text-center text-gray-400">
                                        <FileText size={40} className="mx-auto mb-3 opacity-30" />
                                        <p className="text-sm">No claims found</p>
                                    </div>
                                )}
                            </div>
                        </motion.div>
                    )}

                    {/* Customer Claims (ClaimRequests assigned by FMG) */}
                    {activeTab === 'customer-claims' && (
                        <motion.div
                            key="customer-claims"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="p-8"
                        >
                            <div className="mb-6">
                                <h1 className="text-2xl font-bold text-gray-800">Customer Claims</h1>
                                <p className="text-gray-500 text-sm mt-1">Claims assigned to you by FMG for review and decision</p>
                            </div>

                            {/* Stats */}
                            {assignedStats && (
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                                    <StatCard label="Total Assigned" value={assignedStats.total} icon={FileText} color="#1e40af" gradient="linear-gradient(135deg, #1e40af, #3b82f6)" />
                                    <StatCard label="Pending Review" value={assignedStats.pending} icon={Clock} color="#d97706" gradient="linear-gradient(135deg, #d97706, #f59e0b)" />
                                    <StatCard label="Approved" value={assignedStats.approved} icon={CheckCircle2} color="#059669" gradient="linear-gradient(135deg, #059669, #10b981)" />
                                    <StatCard label="Rejected" value={assignedStats.rejected} icon={XCircle} color="#dc2626" gradient="linear-gradient(135deg, #dc2626, #ef4444)" />
                                </div>
                            )}

                            {selectedAssignedClaim ? (
                                <div>
                                    <button onClick={() => { setSelectedAssignedClaim(null); setClaimDecision(''); setClaimReasonCode(''); setClaimReasonMessage(''); }}
                                        className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-4">
                                        <ArrowLeft size={16} /> Back to Claims
                                    </button>
                                    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
                                        <div className="flex items-center justify-between mb-6">
                                            <div>
                                                <h2 className="text-lg font-bold text-gray-800">{selectedAssignedClaim.claimId}</h2>
                                                <p className="text-xs text-gray-400">Submitted by {selectedAssignedClaim.customerName}</p>
                                            </div>
                                            <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${selectedAssignedClaim.finalStatus === 'APPROVED' ? 'bg-emerald-50 text-emerald-700' :
                                                    selectedAssignedClaim.finalStatus === 'REJECTED' ? 'bg-rose-50 text-rose-700' :
                                                        'bg-amber-50 text-amber-700'
                                                }`}>{selectedAssignedClaim.finalStatus}</span>
                                        </div>

                                        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm mb-6">
                                            {[
                                                ['Policy Number', selectedAssignedClaim.policyNumber],
                                                ['Product', selectedAssignedClaim.productName],
                                                ['Hospital', selectedAssignedClaim.hospitalName],
                                                ['Admission Date', selectedAssignedClaim.admissionDate],
                                                ['Discharge Date', selectedAssignedClaim.dischargeDate || '—'],
                                                ['Diagnosis', selectedAssignedClaim.diagnosis || '—'],
                                                ['Claimed Amount', selectedAssignedClaim.claimedAmount ? `₹${Number(selectedAssignedClaim.claimedAmount).toLocaleString()}` : '—'],
                                                ['Coverage Period', `${selectedAssignedClaim.coverageStartDate} → ${selectedAssignedClaim.coverageEndDate}`],
                                                ['Sum Insured', `₹${Number(selectedAssignedClaim.sumInsured).toLocaleString()}`],
                                            ].map(([l, v]) => (
                                                <div key={l} className="bg-gray-50/50 rounded-lg p-3">
                                                    <p className="text-[10px] text-gray-400 uppercase tracking-wider font-medium">{l}</p>
                                                    <p className="text-sm font-semibold text-gray-800 mt-1">{v}</p>
                                                </div>
                                            ))}
                                        </div>

                                        {/* Decision Section */}
                                        {selectedAssignedClaim.tpaProcessingStatus === 'SUBMITTED_TO_CARRIER' && !selectedAssignedClaim.carrierDecision && (
                                            <div className="mt-6 pt-6 border-t border-gray-100">
                                                <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
                                                    <Send size={18} className="text-blue-600" /> Submit Decision
                                                </h3>
                                                <div className="space-y-4">
                                                    <div>
                                                        <label className="block text-sm font-semibold text-gray-700 mb-2">Decision</label>
                                                        <div className="flex gap-3">
                                                            <button onClick={() => setClaimDecision('APPROVED')}
                                                                className={`flex-1 py-3 rounded-xl text-sm font-semibold transition-all border-2 flex items-center justify-center gap-2 ${claimDecision === 'APPROVED' ? 'bg-emerald-50 border-emerald-500 text-emerald-700' : 'border-gray-200 text-gray-500 hover:border-emerald-300'}`}>
                                                                <CheckCircle2 size={18} /> Approve
                                                            </button>
                                                            <button onClick={() => setClaimDecision('REJECTED')}
                                                                className={`flex-1 py-3 rounded-xl text-sm font-semibold transition-all border-2 flex items-center justify-center gap-2 ${claimDecision === 'REJECTED' ? 'bg-rose-50 border-rose-500 text-rose-700' : 'border-gray-200 text-gray-500 hover:border-rose-300'}`}>
                                                                <XCircle size={18} /> Reject
                                                            </button>
                                                        </div>
                                                    </div>
                                                    <div>
                                                        <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                                                            <Hash size={14} /> Reason Code
                                                        </label>
                                                        <select value={claimReasonCode} onChange={(e) => setClaimReasonCode(e.target.value)}
                                                            className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50 text-sm focus:border-blue-300 focus:ring-2 focus:ring-blue-100 outline-none">
                                                            <option value="">Select reason code...</option>
                                                            {REASON_CODES.map(rc => (
                                                                <option key={rc.value} value={rc.value}>{rc.label}</option>
                                                            ))}
                                                        </select>
                                                    </div>
                                                    <div>
                                                        <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                                                            <MessageSquare size={14} /> Reason Message
                                                        </label>
                                                        <textarea value={claimReasonMessage} onChange={(e) => setClaimReasonMessage(e.target.value)}
                                                            rows={4} placeholder="Enter detailed reason for your decision..."
                                                            className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50 text-sm focus:border-blue-300 focus:ring-2 focus:ring-blue-100 outline-none resize-none" />
                                                    </div>
                                                    <button onClick={() => handleClaimDecision(selectedAssignedClaim.id)}
                                                        disabled={!claimDecision || !claimReasonCode || claimSubmitting}
                                                        className="w-full py-3 rounded-xl text-white font-semibold text-sm transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                                                        style={{ background: 'linear-gradient(135deg, #1e40af, #3b82f6)' }}>
                                                        {claimSubmitting ? 'Submitting...' : 'Submit Decision'}
                                                        <Send size={16} />
                                                    </button>
                                                </div>
                                            </div>
                                        )}

                                        {/* Already decided */}
                                        {selectedAssignedClaim.carrierDecision && (
                                            <div className="mt-6 pt-6 border-t border-gray-100">
                                                <div className={`p-5 rounded-xl ${selectedAssignedClaim.carrierDecision === 'APPROVED' ? 'bg-emerald-50 border border-emerald-200' : 'bg-rose-50 border border-rose-200'}`}>
                                                    <p className="text-xs text-gray-400 uppercase mb-1">Your Decision</p>
                                                    <p className={`text-lg font-bold flex items-center gap-2 ${selectedAssignedClaim.carrierDecision === 'APPROVED' ? 'text-emerald-700' : 'text-rose-700'}`}>
                                                        {selectedAssignedClaim.carrierDecision === 'APPROVED' ? <CheckCircle2 size={20} /> : <XCircle size={20} />}
                                                        {selectedAssignedClaim.carrierDecision}
                                                    </p>
                                                    {selectedAssignedClaim.carrierReasonMessage && (
                                                        <p className="text-sm text-gray-600 mt-2">{selectedAssignedClaim.carrierReasonMessage}</p>
                                                    )}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ) : (
                                <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
                                    <table className="w-full text-sm">
                                        <thead>
                                            <tr className="bg-gray-50/80 border-b border-gray-100">
                                                <th className="text-left px-5 py-3 font-semibold text-gray-500 text-xs uppercase tracking-wider">Claim ID</th>
                                                <th className="text-left px-5 py-3 font-semibold text-gray-500 text-xs uppercase tracking-wider">Customer</th>
                                                <th className="text-left px-5 py-3 font-semibold text-gray-500 text-xs uppercase tracking-wider">Hospital</th>
                                                <th className="text-left px-5 py-3 font-semibold text-gray-500 text-xs uppercase tracking-wider">Amount</th>
                                                <th className="text-left px-5 py-3 font-semibold text-gray-500 text-xs uppercase tracking-wider">Status</th>
                                                <th className="text-left px-5 py-3 font-semibold text-gray-500 text-xs uppercase tracking-wider">Action</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-50">
                                            {assignedClaims.map(claim => (
                                                <tr key={claim.id} className="hover:bg-gray-50/50 transition-colors">
                                                    <td className="px-5 py-4 font-mono text-xs text-gray-600">{claim.claimId}</td>
                                                    <td className="px-5 py-4 font-medium text-gray-800">{claim.customerName}</td>
                                                    <td className="px-5 py-4 text-gray-600">{claim.hospitalName}</td>
                                                    <td className="px-5 py-4 font-semibold text-gray-700">₹{claim.claimedAmount ? Number(claim.claimedAmount).toLocaleString() : '—'}</td>
                                                    <td className="px-5 py-4">
                                                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${claim.finalStatus === 'APPROVED' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                                                                claim.finalStatus === 'REJECTED' ? 'bg-rose-50 text-rose-700 border border-rose-200' :
                                                                    'bg-amber-50 text-amber-700 border border-amber-200'
                                                            }`}>{claim.carrierDecision || 'PENDING'}</span>
                                                    </td>
                                                    <td className="px-5 py-4">
                                                        <button onClick={() => setSelectedAssignedClaim(claim)}
                                                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 text-xs font-semibold transition-colors">
                                                            <Eye size={14} /> Review
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                    {assignedClaims.length === 0 && (
                                        <div className="py-16 text-center text-gray-400">
                                            <ClipboardList size={40} className="mx-auto mb-3 opacity-30" />
                                            <p className="text-sm">No customer claims assigned to you yet</p>
                                        </div>
                                    )}
                                </div>
                            )}
                        </motion.div>
                    )}

                    {/* Claim Detail */}
                    {activeTab === 'claim-detail' && claimDetail && (
                        <motion.div
                            key="claim-detail"
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -20 }}
                            className="p-8"
                        >
                            {/* Header */}
                            <div className="flex items-center justify-between mb-6">
                                <div className="flex items-center gap-4">
                                    <button
                                        onClick={() => { setActiveTab('claims'); setSelectedClaim(null); }}
                                        className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
                                    >
                                        <ArrowLeft size={20} className="text-gray-600" />
                                    </button>
                                    <div>
                                        <h1 className="text-2xl font-bold text-gray-800">
                                            CLM-{String(claimDetail.id).padStart(5, '0')}
                                        </h1>
                                        <p className="text-sm text-gray-500">
                                            Submission: {claimDetail.submissionId || '—'} • {claimDetail.fileName}
                                        </p>
                                    </div>
                                </div>
                                {renderBadge(claimDetail.status)}
                            </div>

                            {/* Detail Tabs */}
                            <div className="flex gap-1 mb-6 bg-gray-100 rounded-lg p-1">
                                {['overview', 'financials', 'intelligence', 'evidence', 'recommendation', 'decision'].map(tab => (
                                    <button
                                        key={tab}
                                        onClick={() => setDetailTab(tab)}
                                        className={`px-4 py-2 rounded-lg text-xs font-semibold capitalize transition-all ${detailTab === tab
                                            ? 'bg-white text-blue-700 shadow-sm'
                                            : 'text-gray-500 hover:text-gray-700'
                                            }`}
                                    >
                                        {tab}
                                    </button>
                                ))}
                            </div>

                            {/* Tab Content */}
                            <AnimatePresence mode="wait">
                                {detailTab === 'overview' && (
                                    <motion.div key="overview" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-6">
                                        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
                                            <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
                                                <FileCheck size={18} className="text-blue-600" /> Claim Overview
                                            </h3>
                                            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                                                {[
                                                    ['Patient Name', claimDetail.extractedData?.patientName],
                                                    ['Policy Number', claimDetail.extractedData?.policyNumber],
                                                    ['Hospital', claimDetail.extractedData?.hospitalName],
                                                    ['Carrier', claimDetail.extractedData?.carrierName],
                                                    ['Claim Type', claimDetail.extractedData?.claimType],
                                                    ['Policy Name', claimDetail.extractedData?.policyName],
                                                    ['Admission Date', claimDetail.extractedData?.admissionDate],
                                                    ['Discharge Date', claimDetail.extractedData?.dischargeDate],
                                                    ['Confidence', claimDetail.extractedData?.confidenceScore ? `${(claimDetail.extractedData.confidenceScore * 100).toFixed(1)}%` : '—'],
                                                ].map(([label, value]) => (
                                                    <div key={label} className="bg-gray-50/50 rounded-lg p-3">
                                                        <p className="text-[10px] text-gray-400 uppercase tracking-wider font-medium">{label}</p>
                                                        <p className="text-sm font-semibold text-gray-800 mt-1">{value || '—'}</p>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    </motion.div>
                                )}

                                {detailTab === 'financials' && (
                                    <motion.div key="financials" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                                        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
                                            <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
                                                <TrendingUp size={18} className="text-green-600" /> Financial Details
                                            </h3>
                                            {(() => {
                                                const json = parseJSON(claimDetail.extractedData?.structuredJson);
                                                const fin = json?.financial_details;
                                                return (
                                                    <div className="grid grid-cols-2 gap-4">
                                                        {[
                                                            ['Claimed Amount', claimDetail.extractedData?.claimedAmount],
                                                            ['Final Bill Amount', fin?.final_bill_amount?.value],
                                                            ['Tax Deductions', fin?.tax_deductions?.value],
                                                            ['Net Payable', fin?.net_payable?.value],
                                                        ].map(([label, value]) => (
                                                            <div key={label} className="bg-gray-50 rounded-lg p-4">
                                                                <p className="text-xs text-gray-500 uppercase tracking-wider">{label}</p>
                                                                <p className="text-xl font-bold text-gray-800 mt-1">₹{value || '—'}</p>
                                                            </div>
                                                        ))}
                                                    </div>
                                                );
                                            })()}
                                        </div>
                                    </motion.div>
                                )}

                                {detailTab === 'intelligence' && (
                                    <motion.div key="intelligence" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-6">
                                        {/* Validation Results */}
                                        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
                                            <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
                                                <Shield size={18} className="text-purple-600" /> Rule Engine Results
                                            </h3>
                                            {(() => {
                                                const rules = parseJSON(claimDetail.extractedData?.validationResults);
                                                if (!rules) return <p className="text-gray-400 text-sm">No validation results available</p>;
                                                return (
                                                    <div className="space-y-2">
                                                        {rules.map((r, i) => (
                                                            <div key={i} className={`flex items-center justify-between px-4 py-3 rounded-lg border ${r.check === 'PASS' ? 'bg-emerald-50/50 border-emerald-100' :
                                                                r.check === 'FAIL' ? 'bg-rose-50/50 border-rose-100' :
                                                                    'bg-amber-50/50 border-amber-100'
                                                                }`}>
                                                                <div>
                                                                    <span className="text-xs font-mono text-gray-400 mr-2">{r.id}</span>
                                                                    <span className="text-sm font-medium text-gray-800">{r.label}</span>
                                                                    <p className="text-xs text-gray-500 mt-0.5">{r.desc}</p>
                                                                </div>
                                                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${r.check === 'PASS' ? 'bg-emerald-100 text-emerald-700' :
                                                                    r.check === 'FAIL' ? 'bg-rose-100 text-rose-700' :
                                                                        'bg-amber-100 text-amber-700'
                                                                    }`}>{r.check}</span>
                                                            </div>
                                                        ))}
                                                    </div>
                                                );
                                            })()}
                                        </div>
                                    </motion.div>
                                )}

                                {detailTab === 'evidence' && (
                                    <motion.div key="evidence" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                                        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
                                            <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
                                                <FileText size={18} className="text-blue-600" /> Uploaded Documents
                                            </h3>
                                            {claimDetail.documents && claimDetail.documents.length > 0 ? (
                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                    {claimDetail.documents.map((doc, idx) => {
                                                        const isEvidence = doc.documentType === 'EVIDENCE';
                                                        const isPrimary = doc.documentType === 'PRIMARY';
                                                        const typeColor = isPrimary
                                                            ? 'bg-blue-50 text-blue-700 border-blue-200'
                                                            : isEvidence
                                                                ? 'bg-amber-50 text-amber-700 border-amber-200'
                                                                : 'bg-purple-50 text-purple-700 border-purple-200';
                                                        const typeLabel = isPrimary ? 'Primary' : isEvidence ? 'Evidence' : doc.documentType || 'Supporting';

                                                        return (
                                                            <div key={doc.id || idx}
                                                                className="flex items-start gap-4 p-4 rounded-xl border border-gray-100 bg-gray-50/50 hover:bg-white hover:shadow-sm transition-all">
                                                                <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center flex-shrink-0">
                                                                    <FileText size={18} className="text-blue-600" />
                                                                </div>
                                                                <div className="flex-1 min-w-0">
                                                                    <p className="text-sm font-semibold text-gray-800 truncate">
                                                                        {doc.documentName || doc.fileName || 'Document'}
                                                                    </p>
                                                                    <p className="text-xs text-gray-400 mt-0.5 truncate">{doc.fileName}</p>
                                                                    <div className="flex items-center gap-2 mt-2">
                                                                        <span className={`${typeColor} border px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider`}>
                                                                            {typeLabel}
                                                                        </span>
                                                                        {doc.uploadedAt && (
                                                                            <span className="text-[10px] text-gray-400">
                                                                                {new Date(doc.uploadedAt).toLocaleDateString()}
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                                <a
                                                                    href={formService.getImageUrlWithToken(doc.id)}
                                                                    target="_blank"
                                                                    rel="noopener noreferrer"
                                                                    className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-medium hover:bg-blue-700 transition-colors flex-shrink-0"
                                                                >
                                                                    <Eye size={12} /> View
                                                                </a>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            ) : (
                                                <div className="bg-gray-50 rounded-lg p-8 text-center border-2 border-dashed border-gray-200">
                                                    <FileText size={40} className="mx-auto mb-3 text-gray-300" />
                                                    <p className="text-sm text-gray-500">Document: {claimDetail.fileName}</p>
                                                    <p className="text-xs text-gray-400 mt-1">Type: {claimDetail.documentType}</p>
                                                    <a
                                                        href={formService.getImageUrlWithToken(claimDetail.id)}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="inline-flex items-center gap-2 mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
                                                    >
                                                        <Eye size={14} /> View Document
                                                    </a>
                                                </div>
                                            )}
                                        </div>
                                    </motion.div>
                                )}

                                {detailTab === 'recommendation' && (
                                    <motion.div key="recommendation" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                                        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
                                            <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
                                                <AlertTriangle size={18} className="text-amber-600" /> TPA Recommendation
                                            </h3>
                                            <div className="space-y-4">
                                                <div className="bg-gray-50 rounded-lg p-4">
                                                    <p className="text-xs text-gray-400 uppercase tracking-wider mb-1">Recommendation</p>
                                                    <p className="text-lg font-bold">
                                                        <span className={`px-3 py-1 rounded-full text-sm ${claimDetail.tpaRecommendation === 'APPROVE' ? 'bg-emerald-50 text-emerald-700' :
                                                            claimDetail.tpaRecommendation === 'REJECT' ? 'bg-rose-50 text-rose-700' :
                                                                'bg-amber-50 text-amber-700'
                                                            }`}>{claimDetail.tpaRecommendation || '—'}</span>
                                                    </p>
                                                </div>
                                                <div className="bg-gray-50 rounded-lg p-4">
                                                    <p className="text-xs text-gray-400 uppercase tracking-wider mb-1">Reason</p>
                                                    <p className="text-sm text-gray-700">{claimDetail.tpaRecommendationReason || 'No reason provided'}</p>
                                                </div>
                                                <div className="bg-gray-50 rounded-lg p-4">
                                                    <p className="text-xs text-gray-400 uppercase tracking-wider mb-1">Triggered Rules</p>
                                                    <p className="text-sm text-gray-700">{claimDetail.extractedData?.decisionReason || 'None'}</p>
                                                </div>
                                            </div>
                                        </div>
                                    </motion.div>
                                )}

                                {detailTab === 'decision' && (
                                    <motion.div key="decision" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                                        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
                                            <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
                                                <Send size={18} className="text-blue-600" /> Carrier Decision
                                            </h3>

                                            {(claimDetail.carrierFinalStatus) ? (
                                                <div className="space-y-4">
                                                    <div className="p-5 rounded-xl bg-gray-50 border">
                                                        <p className="text-xs text-gray-400 uppercase mb-1">Decision</p>
                                                        <p className="text-lg font-bold">
                                                            {claimDetail.carrierFinalStatus === 'APPROVED' ? (
                                                                <span className="text-emerald-700 flex items-center gap-2"><CheckCircle2 size={20} /> APPROVED</span>
                                                            ) : (
                                                                <span className="text-rose-700 flex items-center gap-2"><XCircle size={20} /> REJECTED</span>
                                                            )}
                                                        </p>
                                                    </div>
                                                    <div className="grid grid-cols-2 gap-4">
                                                        <div className="bg-gray-50 rounded-lg p-4">
                                                            <p className="text-xs text-gray-400 uppercase">Reference ID</p>
                                                            <p className="text-sm font-mono mt-1">{claimDetail.carrierReferenceId}</p>
                                                        </div>
                                                        <div className="bg-gray-50 rounded-lg p-4">
                                                            <p className="text-xs text-gray-400 uppercase">Reason Code</p>
                                                            <p className="text-sm font-semibold mt-1">{claimDetail.carrierReasonCode}</p>
                                                        </div>
                                                    </div>
                                                    <div className="bg-gray-50 rounded-lg p-4">
                                                        <p className="text-xs text-gray-400 uppercase">Reason Message</p>
                                                        <p className="text-sm mt-1">{claimDetail.carrierReasonMessage || '—'}</p>
                                                    </div>
                                                    <div className="bg-gray-50 rounded-lg p-4">
                                                        <p className="text-xs text-gray-400 uppercase">Decision Date</p>
                                                        <p className="text-sm mt-1">{claimDetail.carrierDecisionDate || '—'}</p>
                                                    </div>
                                                </div>
                                            ) : (
                                                <div className="space-y-5">
                                                    {decisionResult ? (
                                                        <div className="p-6 rounded-xl bg-emerald-50 border border-emerald-200 text-center">
                                                            <CheckCircle2 size={40} className="mx-auto text-emerald-600 mb-3" />
                                                            <h4 className="font-bold text-emerald-800 text-lg">Decision Submitted Successfully</h4>
                                                            <p className="text-sm text-emerald-600 mt-1">
                                                                Reference: <span className="font-mono">{decisionResult.carrierReferenceId}</span>
                                                            </p>
                                                        </div>
                                                    ) : (
                                                        <>
                                                            <div>
                                                                <label className="block text-sm font-semibold text-gray-700 mb-2">Decision</label>
                                                                <div className="flex gap-3">
                                                                    <button
                                                                        onClick={() => setDecision('APPROVED')}
                                                                        className={`flex-1 py-3 rounded-xl text-sm font-semibold transition-all border-2 flex items-center justify-center gap-2 ${decision === 'APPROVED'
                                                                            ? 'bg-emerald-50 border-emerald-500 text-emerald-700'
                                                                            : 'border-gray-200 text-gray-500 hover:border-emerald-300'
                                                                            }`}
                                                                    >
                                                                        <CheckCircle2 size={18} /> Approve
                                                                    </button>
                                                                    <button
                                                                        onClick={() => setDecision('REJECTED')}
                                                                        className={`flex-1 py-3 rounded-xl text-sm font-semibold transition-all border-2 flex items-center justify-center gap-2 ${decision === 'REJECTED'
                                                                            ? 'bg-rose-50 border-rose-500 text-rose-700'
                                                                            : 'border-gray-200 text-gray-500 hover:border-rose-300'
                                                                            }`}
                                                                    >
                                                                        <XCircle size={18} /> Reject
                                                                    </button>
                                                                </div>
                                                            </div>

                                                            <div>
                                                                <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                                                                    <Hash size={14} /> Reason Code
                                                                </label>
                                                                <select
                                                                    value={reasonCode}
                                                                    onChange={(e) => setReasonCode(e.target.value)}
                                                                    className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50 text-sm focus:border-blue-300 focus:ring-2 focus:ring-blue-100 outline-none"
                                                                >
                                                                    <option value="">Select reason code...</option>
                                                                    {REASON_CODES.map(rc => (
                                                                        <option key={rc.value} value={rc.value}>{rc.label}</option>
                                                                    ))}
                                                                </select>
                                                            </div>

                                                            <div>
                                                                <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                                                                    <MessageSquare size={14} /> Reason Message
                                                                </label>
                                                                <textarea
                                                                    value={reasonMessage}
                                                                    onChange={(e) => setReasonMessage(e.target.value)}
                                                                    rows={4}
                                                                    placeholder="Enter detailed reason for your decision..."
                                                                    className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50 text-sm focus:border-blue-300 focus:ring-2 focus:ring-blue-100 outline-none resize-none"
                                                                />
                                                            </div>

                                                            <button
                                                                onClick={handleSubmitDecision}
                                                                disabled={!decision || !reasonCode || submitting}
                                                                className="w-full py-3 rounded-xl text-white font-semibold text-sm transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                                                                style={{ background: 'linear-gradient(135deg, #1e40af, #3b82f6)' }}
                                                            >
                                                                {submitting ? 'Submitting...' : 'Submit Decision'}
                                                                <Send size={16} />
                                                            </button>
                                                        </>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </motion.div>
                    )}
                </AnimatePresence>
            </main>
        </div>
    );
}
