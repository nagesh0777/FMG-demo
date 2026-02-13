import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    LayoutDashboard, ShieldCheck, FileText, Send, LogOut, User, Bell,
    CheckCircle2, XCircle, Clock, AlertTriangle, ChevronRight, Loader2,
    ShoppingCart, CreditCard, Calendar, Building2, Heart, Zap, Activity,
    Upload, Plus, Eye, Download, ArrowLeft, Shield, TrendingUp, Package
} from 'lucide-react';
import { customerService } from '../services/api';

function CustomerPortal({ currentUser, onLogout }) {
    const [activePage, setActivePage] = useState('dashboard');
    const [stats, setStats] = useState(null);
    const [policies, setPolicies] = useState([]);
    const [claims, setClaims] = useState([]);
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(false);
    const [selectedPolicy, setSelectedPolicy] = useState(null);
    const [selectedClaim, setSelectedClaim] = useState(null);

    // Buy Insurance form
    const [buyForm, setBuyForm] = useState({ productId: '', tenure: '1', sumInsured: '', holderName: '', holderEmail: '', holderPhone: '', holderAddress: '', holderDob: '', nomineeFullName: '', nomineeRelationship: '' });

    // Submit Claim form
    const [claimStep, setClaimStep] = useState(1);
    const [claimForm, setClaimForm] = useState({ policyId: '', hospitalName: '', admissionDate: '', dischargeDate: '', diagnosis: '', claimedAmount: '' });
    const [claimFormFile, setClaimFormFile] = useState(null);
    const [dischargeBillFile, setDischargeBillFile] = useState(null);
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => { loadDashboard(); }, []);

    const loadDashboard = async () => {
        setLoading(true);
        try {
            const [statsRes, polRes, clmRes] = await Promise.all([
                customerService.getDashboardStats(),
                customerService.getMyPolicies(),
                customerService.getMyClaims()
            ]);
            setStats(statsRes.data);
            setPolicies(polRes.data);
            setClaims(clmRes.data);
        } catch (e) { console.error(e); }
        setLoading(false);
    };

    const loadProducts = async () => {
        try { const r = await customerService.getProducts(); setProducts(r.data); } catch (e) { console.error(e); }
    };

    const handleBuyPolicy = async () => {
        setSubmitting(true);
        try {
            await customerService.purchasePolicy({
                ...buyForm,
                productId: parseInt(buyForm.productId),
                tenure: parseInt(buyForm.tenure),
            });
            alert('Policy purchased successfully!');
            setBuyForm({ productId: '', tenure: '1', sumInsured: '', holderName: currentUser?.fullName || '', holderEmail: '', holderPhone: '', holderAddress: '', holderDob: '', nomineeFullName: '', nomineeRelationship: '' });
            loadDashboard();
            setActivePage('my-policies');
        } catch (e) {
            alert(e.response?.data?.error || 'Purchase failed');
        }
        setSubmitting(false);
    };

    const handleSubmitClaim = async () => {
        if (!claimFormFile || !dischargeBillFile) { alert('Both documents are required'); return; }
        setSubmitting(true);
        try {
            const fd = new FormData();
            fd.append('policyId', claimForm.policyId);
            fd.append('hospitalName', claimForm.hospitalName);
            fd.append('admissionDate', claimForm.admissionDate);
            if (claimForm.dischargeDate) fd.append('dischargeDate', claimForm.dischargeDate);
            if (claimForm.diagnosis) fd.append('diagnosis', claimForm.diagnosis);
            if (claimForm.claimedAmount) fd.append('claimedAmount', claimForm.claimedAmount);
            fd.append('claimForm', claimFormFile);
            fd.append('dischargeBill', dischargeBillFile);
            await customerService.submitClaim(fd);
            alert('Claim submitted successfully!');
            setClaimStep(1);
            setClaimForm({ policyId: '', hospitalName: '', admissionDate: '', dischargeDate: '', diagnosis: '', claimedAmount: '' });
            setClaimFormFile(null); setDischargeBillFile(null);
            loadDashboard();
            setActivePage('my-claims');
        } catch (e) {
            alert(e.response?.data?.error || 'Submission failed');
        }
        setSubmitting(false);
    };

    const StatCard = ({ label, value, icon: Icon, color, gradient }) => (
        <motion.div whileHover={{ y: -2 }} className="bg-white rounded-xl border border-gray-100 p-5 shadow-sm">
            <div className="flex items-center justify-between">
                <div>
                    <p className="text-[11px] text-gray-500 uppercase tracking-wider font-medium">{label}</p>
                    <p className="text-3xl font-bold mt-1" style={{ color }}>{value ?? '—'}</p>
                </div>
                <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ background: gradient }}>
                    <Icon className="w-6 h-6 text-white" />
                </div>
            </div>
        </motion.div>
    );

    const StatusBadge = ({ status }) => {
        const configs = {
            RECEIVED: { bg: 'bg-blue-50', text: 'text-blue-700', label: 'Received' },
            UNDER_FMG_REVIEW: { bg: 'bg-amber-50', text: 'text-amber-700', label: 'Under Review' },
            TENURE_REJECTED: { bg: 'bg-rose-50', text: 'text-rose-700', label: 'Tenure Rejected' },
            SUBMITTED_TO_CARRIER: { bg: 'bg-purple-50', text: 'text-purple-700', label: 'With Carrier' },
            CARRIER_DECISION_RECEIVED: { bg: 'bg-indigo-50', text: 'text-indigo-700', label: 'Decision Received' },
            FINALIZED: { bg: 'bg-emerald-50', text: 'text-emerald-700', label: 'Finalized' },
            IN_PROGRESS: { bg: 'bg-amber-50', text: 'text-amber-700', label: 'In Progress' },
            APPROVED: { bg: 'bg-emerald-50', text: 'text-emerald-700', label: 'Approved' },
            REJECTED: { bg: 'bg-rose-50', text: 'text-rose-700', label: 'Rejected' },
            ACTIVE: { bg: 'bg-emerald-50', text: 'text-emerald-700', label: 'Active' },
            EXPIRED: { bg: 'bg-gray-100', text: 'text-gray-600', label: 'Expired' },
        };
        const c = configs[status] || { bg: 'bg-gray-100', text: 'text-gray-600', label: status };
        return <span className={`${c.bg} ${c.text} text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider`}>{c.label}</span>;
    };

    const sidebarItems = [
        { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { key: 'buy-insurance', label: 'Buy Insurance', icon: ShoppingCart },
        { key: 'my-policies', label: 'My Policies', icon: ShieldCheck },
        { key: 'submit-claim', label: 'Submit Claim', icon: Send },
        { key: 'my-claims', label: 'My Claims', icon: FileText },
    ];

    const activePolicies = policies.filter(p => p.status === 'ACTIVE');

    return (
        <div className="flex h-screen bg-gray-50/80">
            {/* Sidebar */}
            <aside className="w-64 bg-white border-r border-gray-100 flex flex-col shadow-sm">
                <div className="p-5 border-b border-gray-100">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #0f766e 0%, #14b8a6 100%)' }}>
                            <Shield className="w-5 h-5 text-white" />
                        </div>
                        <div>
                            <h2 className="font-bold text-sm text-gray-800">Customer Portal</h2>
                            <p className="text-[10px] text-gray-400 uppercase tracking-wider">Insurance Platform</p>
                        </div>
                    </div>
                </div>
                <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
                    {sidebarItems.map(item => (
                        <button key={item.key} onClick={() => { setActivePage(item.key); if (item.key === 'buy-insurance') loadProducts(); if (item.key === 'dashboard') loadDashboard(); }}
                            className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${activePage === item.key ? 'bg-teal-50 text-teal-700 border border-teal-100' : 'text-gray-600 hover:bg-gray-50 border border-transparent'}`}>
                            <item.icon size={18} /><span>{item.label}</span>
                        </button>
                    ))}
                </nav>
                <div className="p-4 border-t border-gray-100">
                    <div className="flex items-center gap-3 px-3 py-2 mb-2">
                        <div className="w-8 h-8 rounded-full bg-teal-100 flex items-center justify-center"><User size={14} className="text-teal-700" /></div>
                        <div className="min-w-0"><p className="text-xs font-semibold text-gray-700 truncate">{currentUser?.fullName}</p><p className="text-[10px] text-gray-400">Customer</p></div>
                    </div>
                    <button onClick={onLogout} className="w-full flex items-center gap-2 px-4 py-2 rounded-lg text-gray-500 hover:text-red-600 hover:bg-red-50 transition-all text-sm"><LogOut size={16} />Sign Out</button>
                </div>
            </aside>

            <main className="flex-1 overflow-y-auto">
                <header className="sticky top-0 z-20 bg-white/80 backdrop-blur-lg border-b border-gray-100 px-8 py-3 flex items-center justify-between">
                    <h1 className="text-lg font-semibold text-gray-800 capitalize">{activePage.replace(/-/g, ' ')}</h1>
                </header>

                <div className="p-8">
                    <AnimatePresence mode="wait">
                        {/* ═══ DASHBOARD ═══ */}
                        {activePage === 'dashboard' && (
                            <motion.div key="dashboard" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                                <div className="mb-8">
                                    <h2 className="text-2xl font-bold text-gray-800">Welcome, {currentUser?.fullName}</h2>
                                    <p className="text-gray-500 text-sm mt-1">Your insurance overview and claims status</p>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-5 mb-8">
                                    <StatCard label="Active Policies" value={stats?.activePolicies} icon={ShieldCheck} color="#0f766e" gradient="linear-gradient(135deg, #0f766e, #14b8a6)" />
                                    <StatCard label="Expired Policies" value={stats?.expiredPolicies} icon={Clock} color="#6b7280" gradient="linear-gradient(135deg, #6b7280, #9ca3af)" />
                                    <StatCard label="Claims Submitted" value={stats?.totalClaims} icon={FileText} color="#1e40af" gradient="linear-gradient(135deg, #1e40af, #3b82f6)" />
                                    <StatCard label="Claims Approved" value={stats?.approvedClaims} icon={CheckCircle2} color="#059669" gradient="linear-gradient(135deg, #059669, #10b981)" />
                                    <StatCard label="Claims Rejected" value={stats?.rejectedClaims} icon={XCircle} color="#dc2626" gradient="linear-gradient(135deg, #dc2626, #ef4444)" />
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
                                    <button onClick={() => { setActivePage('buy-insurance'); loadProducts(); }} className="bg-white rounded-xl border border-gray-100 p-5 shadow-sm hover:shadow-md transition-all text-left group">
                                        <ShoppingCart size={24} className="text-teal-600 mb-3" />
                                        <h4 className="font-semibold text-gray-800 group-hover:text-teal-700">Buy Insurance</h4>
                                        <p className="text-xs text-gray-400 mt-1">Browse plans and purchase coverage</p>
                                    </button>
                                    <button onClick={() => setActivePage('submit-claim')} className="bg-white rounded-xl border border-gray-100 p-5 shadow-sm hover:shadow-md transition-all text-left group">
                                        <Send size={24} className="text-blue-600 mb-3" />
                                        <h4 className="font-semibold text-gray-800 group-hover:text-blue-700">Submit Claim</h4>
                                        <p className="text-xs text-gray-400 mt-1">File a new insurance claim</p>
                                    </button>
                                    <button onClick={() => setActivePage('my-claims')} className="bg-white rounded-xl border border-gray-100 p-5 shadow-sm hover:shadow-md transition-all text-left group">
                                        <Eye size={24} className="text-purple-600 mb-3" />
                                        <h4 className="font-semibold text-gray-800 group-hover:text-purple-700">Track Claims</h4>
                                        <p className="text-xs text-gray-400 mt-1">View status and carrier decisions</p>
                                    </button>
                                </div>
                                {/* Recent Claims */}
                                {claims.length > 0 && (
                                    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                                        <div className="px-6 py-4 border-b border-gray-50 bg-gray-50/50">
                                            <h3 className="text-sm font-bold text-gray-700 uppercase tracking-wider">Recent Claims</h3>
                                        </div>
                                        <div className="divide-y divide-gray-50">
                                            {claims.slice(0, 5).map(c => (
                                                <div key={c.id} onClick={() => { setSelectedClaim(c); setActivePage('claim-detail'); }} className="flex items-center justify-between px-6 py-4 hover:bg-gray-50 cursor-pointer transition-colors">
                                                    <div>
                                                        <p className="text-sm font-semibold text-gray-800">{c.claimId}</p>
                                                        <p className="text-xs text-gray-400">{c.hospitalName} • {c.admissionDate}</p>
                                                    </div>
                                                    <div className="flex items-center gap-3">
                                                        <StatusBadge status={c.finalStatus} />
                                                        <ChevronRight size={14} className="text-gray-300" />
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </motion.div>
                        )}

                        {/* ═══ BUY INSURANCE ═══ */}
                        {activePage === 'buy-insurance' && (
                            <motion.div key="buy" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="max-w-4xl mx-auto">
                                <h2 className="text-xl font-bold text-gray-800 mb-1">Buy Insurance</h2>
                                <p className="text-sm text-gray-500 mb-6">Choose a plan, select tenure, and get covered</p>
                                {/* Product cards */}
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">
                                    {products.map(p => {
                                        const icons = { AD_D: Zap, HAP: Heart, RECUPERATIVE_CARE: Activity };
                                        const colors = { AD_D: '#ea580c', HAP: '#dc2626', RECUPERATIVE_CARE: '#7c3aed' };
                                        const Icon = icons[p.code] || Package;
                                        const selected = buyForm.productId === String(p.id);
                                        return (
                                            <div key={p.id} onClick={() => setBuyForm(f => ({ ...f, productId: String(p.id) }))}
                                                className={`relative bg-white rounded-xl border-2 p-6 shadow-sm cursor-pointer transition-all hover:shadow-md ${selected ? 'border-teal-500 ring-2 ring-teal-100' : 'border-gray-100'}`}>
                                                {selected && <div className="absolute top-3 right-3"><CheckCircle2 size={20} className="text-teal-600" /></div>}
                                                <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-4" style={{ background: `${colors[p.code]}15` }}>
                                                    <Icon size={24} style={{ color: colors[p.code] }} />
                                                </div>
                                                <h3 className="font-bold text-gray-800 mb-1">{p.name}</h3>
                                                <p className="text-xs text-gray-400 mb-3 line-clamp-2">{p.description}</p>
                                                <p className="text-[10px] text-gray-500">Coverage: ₹{Number(p.minCoverage).toLocaleString()} — ₹{Number(p.maxCoverage).toLocaleString()}</p>
                                            </div>
                                        );
                                    })}
                                </div>
                                {buyForm.productId && (
                                    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6 space-y-4">
                                        <h3 className="font-semibold text-gray-800 mb-2">Policy Details</h3>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <div><label className="text-xs text-gray-500 font-medium">Tenure</label>
                                                <select value={buyForm.tenure} onChange={e => setBuyForm(f => ({ ...f, tenure: e.target.value }))} className="w-full mt-1 px-3 py-2 border border-gray-200 rounded-lg text-sm">
                                                    <option value="1">1 Year</option><option value="2">2 Years</option><option value="3">3 Years</option>
                                                </select>
                                            </div>
                                            <div><label className="text-xs text-gray-500 font-medium">Coverage Amount (₹)</label>
                                                <input type="number" value={buyForm.sumInsured} onChange={e => setBuyForm(f => ({ ...f, sumInsured: e.target.value }))} placeholder="e.g. 500000" className="w-full mt-1 px-3 py-2 border border-gray-200 rounded-lg text-sm" />
                                            </div>
                                            <div><label className="text-xs text-gray-500 font-medium">Full Name</label><input type="text" value={buyForm.holderName} onChange={e => setBuyForm(f => ({ ...f, holderName: e.target.value }))} className="w-full mt-1 px-3 py-2 border border-gray-200 rounded-lg text-sm" /></div>
                                            <div><label className="text-xs text-gray-500 font-medium">Email</label><input type="email" value={buyForm.holderEmail} onChange={e => setBuyForm(f => ({ ...f, holderEmail: e.target.value }))} className="w-full mt-1 px-3 py-2 border border-gray-200 rounded-lg text-sm" /></div>
                                            <div><label className="text-xs text-gray-500 font-medium">Phone</label><input type="tel" value={buyForm.holderPhone} onChange={e => setBuyForm(f => ({ ...f, holderPhone: e.target.value }))} className="w-full mt-1 px-3 py-2 border border-gray-200 rounded-lg text-sm" /></div>
                                            <div><label className="text-xs text-gray-500 font-medium">Date of Birth</label><input type="date" value={buyForm.holderDob} onChange={e => setBuyForm(f => ({ ...f, holderDob: e.target.value }))} className="w-full mt-1 px-3 py-2 border border-gray-200 rounded-lg text-sm" /></div>
                                            <div><label className="text-xs text-gray-500 font-medium">Address</label><input type="text" value={buyForm.holderAddress} onChange={e => setBuyForm(f => ({ ...f, holderAddress: e.target.value }))} className="w-full mt-1 px-3 py-2 border border-gray-200 rounded-lg text-sm" /></div>
                                            <div><label className="text-xs text-gray-500 font-medium">Nominee Name</label><input type="text" value={buyForm.nomineeFullName} onChange={e => setBuyForm(f => ({ ...f, nomineeFullName: e.target.value }))} className="w-full mt-1 px-3 py-2 border border-gray-200 rounded-lg text-sm" /></div>
                                            <div><label className="text-xs text-gray-500 font-medium">Nominee Relationship</label>
                                                <select value={buyForm.nomineeRelationship} onChange={e => setBuyForm(f => ({ ...f, nomineeRelationship: e.target.value }))} className="w-full mt-1 px-3 py-2 border border-gray-200 rounded-lg text-sm">
                                                    <option value="">Select</option><option value="Spouse">Spouse</option><option value="Parent">Parent</option><option value="Child">Child</option><option value="Sibling">Sibling</option><option value="Other">Other</option>
                                                </select>
                                            </div>
                                        </div>
                                        <button onClick={handleBuyPolicy} disabled={submitting || !buyForm.sumInsured} className="mt-4 px-6 py-3 rounded-xl text-white font-semibold text-sm transition-all disabled:opacity-50" style={{ background: 'linear-gradient(135deg, #0f766e, #14b8a6)' }}>
                                            {submitting ? <Loader2 size={16} className="animate-spin inline mr-2" /> : <CreditCard size={16} className="inline mr-2" />}Purchase Policy
                                        </button>
                                    </div>
                                )}
                            </motion.div>
                        )}

                        {/* ═══ MY POLICIES ═══ */}
                        {activePage === 'my-policies' && (
                            <motion.div key="policies" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                                <h2 className="text-xl font-bold text-gray-800 mb-6">My Policies</h2>
                                {policies.length === 0 ? (
                                    <div className="text-center py-16"><ShieldCheck size={48} className="mx-auto text-gray-200 mb-4" /><p className="text-gray-400">No policies yet</p>
                                        <button onClick={() => { setActivePage('buy-insurance'); loadProducts(); }} className="mt-4 text-teal-600 font-semibold text-sm hover:underline">Browse Insurance Plans →</button></div>
                                ) : (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                        {policies.map(p => (
                                            <div key={p.id} onClick={() => { setSelectedPolicy(p); setActivePage('policy-detail'); }}
                                                className="bg-white rounded-xl border border-gray-100 shadow-sm p-6 hover:shadow-md transition-all cursor-pointer">
                                                <div className="flex items-center justify-between mb-3">
                                                    <h3 className="font-bold text-gray-800">{p.productName}</h3>
                                                    <StatusBadge status={p.status} />
                                                </div>
                                                <p className="text-xs text-gray-500 font-mono mb-3">{p.policyNumber}</p>
                                                <div className="grid grid-cols-2 gap-y-2 text-xs">
                                                    <div><span className="text-gray-400">Coverage: </span><span className="font-semibold text-gray-700">₹{Number(p.sumInsured).toLocaleString()}</span></div>
                                                    <div><span className="text-gray-400">Tenure: </span><span className="font-semibold text-gray-700">{p.tenureYears} Year(s)</span></div>
                                                    <div><span className="text-gray-400">Start: </span><span className="font-semibold text-gray-700">{p.coverageStartDate}</span></div>
                                                    <div><span className="text-gray-400">End: </span><span className="font-semibold text-gray-700">{p.coverageEndDate}</span></div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </motion.div>
                        )}

                        {/* ═══ POLICY DETAIL ═══ */}
                        {activePage === 'policy-detail' && selectedPolicy && (
                            <motion.div key="pol-detail" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="max-w-3xl mx-auto">
                                <button onClick={() => setActivePage('my-policies')} className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-4"><ArrowLeft size={16} />Back to Policies</button>
                                <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
                                    <div className="flex items-center justify-between mb-6"><h2 className="text-xl font-bold text-gray-800">{selectedPolicy.productName}</h2><StatusBadge status={selectedPolicy.status} /></div>
                                    <div className="grid grid-cols-2 gap-4 text-sm">
                                        {[['Policy Number', selectedPolicy.policyNumber], ['Category', selectedPolicy.category], ['Tenure', `${selectedPolicy.tenureYears} Year(s)`], ['Sum Insured', `₹${Number(selectedPolicy.sumInsured).toLocaleString()}`],
                                        ['Premium', `₹${Number(selectedPolicy.premiumAmount).toLocaleString()}`], ['Coverage Start', selectedPolicy.coverageStartDate], ['Coverage End', selectedPolicy.coverageEndDate],
                                        ['Holder', selectedPolicy.holderName], ['Email', selectedPolicy.holderEmail], ['Phone', selectedPolicy.holderPhone]].map(([l, v]) => (
                                            <div key={l}><p className="text-gray-400 text-xs">{l}</p><p className="font-semibold text-gray-700">{v || '—'}</p></div>
                                        ))}
                                    </div>
                                </div>
                            </motion.div>
                        )}

                        {/* ═══ SUBMIT CLAIM ═══ */}
                        {activePage === 'submit-claim' && (
                            <motion.div key="submit-claim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="max-w-3xl mx-auto">
                                <h2 className="text-xl font-bold text-gray-800 mb-1">Submit Claim</h2>
                                <p className="text-sm text-gray-500 mb-6">File a claim against your active policy</p>
                                <div className="flex items-center gap-3 mb-8">
                                    {['Select Policy & Details', 'Upload Documents', 'Review & Submit'].map((step, i) => (
                                        <div key={i} className={`flex items-center gap-2 ${i < claimStep ? 'text-teal-700' : 'text-gray-400'}`}>
                                            <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${i < claimStep ? 'bg-teal-600 text-white' : 'bg-gray-200 text-gray-500'}`}>{i + 1}</div>
                                            <span className="text-xs font-medium hidden md:inline">{step}</span>
                                            {i < 2 && <ChevronRight size={14} className="text-gray-300" />}
                                        </div>
                                    ))}
                                </div>
                                {claimStep === 1 && (
                                    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6 space-y-4">
                                        <div><label className="text-xs text-gray-500 font-medium">Select Policy</label>
                                            <select value={claimForm.policyId} onChange={e => setClaimForm(f => ({ ...f, policyId: e.target.value }))} className="w-full mt-1 px-3 py-2 border border-gray-200 rounded-lg text-sm">
                                                <option value="">Choose a policy</option>
                                                {activePolicies.map(p => <option key={p.id} value={p.id}>{p.policyNumber} — {p.productName} (₹{Number(p.sumInsured).toLocaleString()})</option>)}
                                            </select>
                                        </div>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div><label className="text-xs text-gray-500 font-medium">Hospital Name *</label><input type="text" value={claimForm.hospitalName} onChange={e => setClaimForm(f => ({ ...f, hospitalName: e.target.value }))} className="w-full mt-1 px-3 py-2 border border-gray-200 rounded-lg text-sm" /></div>
                                            <div><label className="text-xs text-gray-500 font-medium">Admission Date *</label><input type="date" value={claimForm.admissionDate} onChange={e => setClaimForm(f => ({ ...f, admissionDate: e.target.value }))} className="w-full mt-1 px-3 py-2 border border-gray-200 rounded-lg text-sm" /></div>
                                            <div><label className="text-xs text-gray-500 font-medium">Discharge Date</label><input type="date" value={claimForm.dischargeDate} onChange={e => setClaimForm(f => ({ ...f, dischargeDate: e.target.value }))} className="w-full mt-1 px-3 py-2 border border-gray-200 rounded-lg text-sm" /></div>
                                            <div><label className="text-xs text-gray-500 font-medium">Claimed Amount (₹)</label><input type="number" value={claimForm.claimedAmount} onChange={e => setClaimForm(f => ({ ...f, claimedAmount: e.target.value }))} className="w-full mt-1 px-3 py-2 border border-gray-200 rounded-lg text-sm" /></div>
                                        </div>
                                        <div><label className="text-xs text-gray-500 font-medium">Diagnosis</label><input type="text" value={claimForm.diagnosis} onChange={e => setClaimForm(f => ({ ...f, diagnosis: e.target.value }))} className="w-full mt-1 px-3 py-2 border border-gray-200 rounded-lg text-sm" /></div>
                                        <button onClick={() => { if (claimForm.policyId && claimForm.hospitalName && claimForm.admissionDate) setClaimStep(2); else alert('Fill required fields'); }}
                                            className="px-6 py-2.5 rounded-xl text-white text-sm font-semibold" style={{ background: 'linear-gradient(135deg, #0f766e, #14b8a6)' }}>Next: Upload Documents</button>
                                    </div>
                                )}
                                {claimStep === 2 && (
                                    <div className="space-y-4">
                                        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
                                            <h3 className="font-semibold text-gray-800 mb-1">Document 1 — Claim Form <span className="text-red-500">*</span></h3>
                                            <p className="text-xs text-gray-400 mb-3">Upload the filled insurance claim form</p>
                                            <input type="file" accept="image/*,application/pdf" onChange={e => setClaimFormFile(e.target.files[0])} className="text-sm" />
                                            {claimFormFile && <p className="text-xs text-emerald-600 mt-2 flex items-center gap-1"><CheckCircle2 size={12} />{claimFormFile.name}</p>}
                                        </div>
                                        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
                                            <h3 className="font-semibold text-gray-800 mb-1">Document 2 — Discharge Summary + Final Bill <span className="text-red-500">*</span></h3>
                                            <p className="text-xs text-gray-400 mb-3">Combined discharge summary and final bill</p>
                                            <input type="file" accept="image/*,application/pdf" onChange={e => setDischargeBillFile(e.target.files[0])} className="text-sm" />
                                            {dischargeBillFile && <p className="text-xs text-emerald-600 mt-2 flex items-center gap-1"><CheckCircle2 size={12} />{dischargeBillFile.name}</p>}
                                        </div>
                                        <div className="flex gap-3">
                                            <button onClick={() => setClaimStep(1)} className="px-5 py-2.5 rounded-xl border border-gray-200 text-sm text-gray-600">Back</button>
                                            <button onClick={() => { if (claimFormFile && dischargeBillFile) setClaimStep(3); else alert('Both documents required'); }}
                                                className="px-6 py-2.5 rounded-xl text-white text-sm font-semibold" style={{ background: 'linear-gradient(135deg, #0f766e, #14b8a6)' }}>Next: Review</button>
                                        </div>
                                    </div>
                                )}
                                {claimStep === 3 && (
                                    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
                                        <h3 className="font-semibold text-gray-800 mb-4">Review Claim Submission</h3>
                                        <div className="grid grid-cols-2 gap-3 text-sm mb-6">
                                            {[['Policy', activePolicies.find(p => String(p.id) === claimForm.policyId)?.policyNumber], ['Hospital', claimForm.hospitalName], ['Admission', claimForm.admissionDate], ['Discharge', claimForm.dischargeDate || '—'],
                                            ['Diagnosis', claimForm.diagnosis || '—'], ['Amount', claimForm.claimedAmount ? `₹${claimForm.claimedAmount}` : '—'], ['Claim Form', claimFormFile?.name], ['Discharge Bill', dischargeBillFile?.name]].map(([l, v]) => (
                                                <div key={l}><p className="text-gray-400 text-xs">{l}</p><p className="font-semibold text-gray-700">{v}</p></div>
                                            ))}
                                        </div>
                                        <div className="flex gap-3">
                                            <button onClick={() => setClaimStep(2)} className="px-5 py-2.5 rounded-xl border border-gray-200 text-sm text-gray-600">Back</button>
                                            <button onClick={handleSubmitClaim} disabled={submitting} className="px-6 py-2.5 rounded-xl text-white text-sm font-semibold disabled:opacity-50" style={{ background: 'linear-gradient(135deg, #0f766e, #14b8a6)' }}>
                                                {submitting ? <><Loader2 size={16} className="animate-spin inline mr-2" />Submitting...</> : <><Send size={16} className="inline mr-2" />Submit Claim</>}
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </motion.div>
                        )}

                        {/* ═══ MY CLAIMS ═══ */}
                        {activePage === 'my-claims' && (
                            <motion.div key="claims" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                                <h2 className="text-xl font-bold text-gray-800 mb-6">My Claims</h2>
                                {claims.length === 0 ? (
                                    <div className="text-center py-16"><FileText size={48} className="mx-auto text-gray-200 mb-4" /><p className="text-gray-400">No claims submitted yet</p></div>
                                ) : (
                                    <div className="space-y-4">
                                        {claims.map(c => (
                                            <div key={c.id} onClick={() => { setSelectedClaim(c); setActivePage('claim-detail'); }}
                                                className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 hover:shadow-md transition-all cursor-pointer">
                                                <div className="flex items-center justify-between mb-2">
                                                    <div className="flex items-center gap-3">
                                                        <h3 className="font-bold text-gray-800">{c.claimId}</h3>
                                                        <StatusBadge status={c.tpaProcessingStatus} />
                                                    </div>
                                                    <StatusBadge status={c.finalStatus} />
                                                </div>
                                                <div className="grid grid-cols-2 md:grid-cols-5 gap-2 text-xs text-gray-500">
                                                    <div><span className="text-gray-400">Policy: </span>{c.policyNumber}</div>
                                                    <div><span className="text-gray-400">Hospital: </span>{c.hospitalName}</div>
                                                    <div><span className="text-gray-400">Admission: </span>{c.admissionDate}</div>
                                                    <div><span className="text-gray-400">Amount: </span>{c.claimedAmount ? `₹${Number(c.claimedAmount).toLocaleString()}` : '—'}</div>
                                                    <div><span className="text-gray-400">Carrier: </span>{c.carrierDecision || 'Pending'}</div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </motion.div>
                        )}

                        {/* ═══ CLAIM DETAIL ═══ */}
                        {activePage === 'claim-detail' && selectedClaim && (
                            <motion.div key="claim-detail" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="max-w-3xl mx-auto">
                                <button onClick={() => setActivePage('my-claims')} className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-4"><ArrowLeft size={16} />Back to Claims</button>
                                <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6 mb-6">
                                    <div className="flex items-center justify-between mb-6">
                                        <h2 className="text-xl font-bold text-gray-800">{selectedClaim.claimId}</h2>
                                        <StatusBadge status={selectedClaim.finalStatus} />
                                    </div>
                                    <div className="grid grid-cols-2 gap-4 text-sm mb-6">
                                        {[['Policy Number', selectedClaim.policyNumber], ['Product', selectedClaim.productName], ['Hospital', selectedClaim.hospitalName], ['Admission Date', selectedClaim.admissionDate],
                                        ['Discharge Date', selectedClaim.dischargeDate || '—'], ['Diagnosis', selectedClaim.diagnosis || '—'], ['Claimed Amount', selectedClaim.claimedAmount ? `₹${Number(selectedClaim.claimedAmount).toLocaleString()}` : '—'],
                                        ['FMG Status', selectedClaim.tpaProcessingStatus?.replace(/_/g, ' ')], ['Carrier Decision', selectedClaim.carrierDecision || 'Pending'],
                                        ['Decision Reason', selectedClaim.carrierReasonMessage || selectedClaim.fmgRejectionReason || '—']].map(([l, v]) => (
                                            <div key={l}><p className="text-gray-400 text-xs">{l}</p><p className="font-semibold text-gray-700">{v}</p></div>
                                        ))}
                                    </div>
                                    {selectedClaim.fmgRejectionReason && (
                                        <div className="bg-rose-50 border border-rose-200 rounded-lg p-4 mb-4">
                                            <p className="text-sm font-semibold text-rose-700 flex items-center gap-2"><XCircle size={16} />Rejection Reason</p>
                                            <p className="text-sm text-rose-600 mt-1">{selectedClaim.fmgRejectionReason}</p>
                                        </div>
                                    )}
                                    {selectedClaim.carrierDecision === 'APPROVED' && (
                                        <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4 mb-4">
                                            <p className="text-sm font-semibold text-emerald-700 flex items-center gap-2"><CheckCircle2 size={16} />Claim Approved</p>
                                            <p className="text-sm text-emerald-600 mt-1">{selectedClaim.carrierReasonMessage}</p>
                                        </div>
                                    )}
                                </div>
                                {/* Status Timeline */}
                                {selectedClaim.timeline && (
                                    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
                                        <h3 className="font-semibold text-gray-800 mb-4">Status Timeline</h3>
                                        <div className="space-y-4">
                                            {selectedClaim.timeline.map((t, i) => (
                                                <div key={i} className="flex items-start gap-3">
                                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${t.completed ? 'bg-teal-100' : 'bg-gray-100'}`}>
                                                        {t.completed ? <CheckCircle2 size={16} className="text-teal-600" /> : <Clock size={16} className="text-gray-400" />}
                                                    </div>
                                                    <div>
                                                        <p className={`text-sm font-medium ${t.completed ? 'text-gray-800' : 'text-gray-400'}`}>{t.step}</p>
                                                        {t.date && <p className="text-xs text-gray-400">{new Date(t.date).toLocaleString()}</p>}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </main>
        </div>
    );
}

export default CustomerPortal;
