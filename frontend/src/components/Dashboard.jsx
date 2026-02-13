
import React from 'react';
import {
    LayoutDashboard,
    FileText,
    AlertCircle,
    CheckCircle2,
    Clock,
    TrendingUp,
    Shield,
    Activity,
    PlusCircle,
    Send,
    Building2,
    XCircle,
    Eye,
    Loader2
} from 'lucide-react';
import HistoryList from './HistoryList';

const StatCard = ({ label, value, icon: Icon, color, trend }) => (
    <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
        <div className="flex items-center justify-between mb-4">
            <div className={`p-3 rounded-xl ${color} bg-opacity-10`}>
                <Icon className={`w-6 h-6 ${color.replace('bg-', 'text-')}`} />
            </div>
            {trend && (
                <span className="text-[10px] font-black text-emerald-500 bg-emerald-50 px-2 py-1 rounded-lg">
                    {trend}
                </span>
            )}
        </div>
        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{label}</p>
        <h3 className="text-2xl font-black text-slate-800 mt-1 tracking-tight">{value ?? '—'}</h3>
    </div>
);

export default function Dashboard({ stats, onNewClaim, onViewClaim, onNavigateToHistory, onSubmitToCarrier }) {
    if (!stats) {
        return (
            <div className="flex items-center justify-center h-64">
                <Loader2 size={32} className="animate-spin text-red-600" />
            </div>
        );
    }

    return (
        <div className="space-y-8 animate-fade-in">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-black text-slate-900 tracking-tight uppercase">Intelligence Dashboard</h1>
                    <p className="text-xs text-slate-500 font-medium">Real-time claim processing and AI audit metrics.</p>
                </div>
                <button
                    onClick={onNewClaim}
                    className="flex items-center gap-2 bg-[#C62828] text-white px-6 py-3 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-black transition-all shadow-lg shadow-red-600/20"
                >
                    <PlusCircle className="w-4 h-4" /> New Intake
                </button>
            </div>

            {/* ═══ KPI Grid — 2 rows ═══ */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard
                    label="Total Claims"
                    value={stats.totalClaims ?? 0}
                    icon={FileText}
                    color="bg-blue-500"
                />
                <StatCard
                    label="Pending Review"
                    value={stats.pendingReview ?? 0}
                    icon={Clock}
                    color="bg-amber-500"
                />
                <StatCard
                    label="AI Approved"
                    value={stats.approved ?? 0}
                    icon={CheckCircle2}
                    color="bg-emerald-500"
                />
                <StatCard
                    label="Rejected"
                    value={stats.rejected ?? 0}
                    icon={XCircle}
                    color="bg-rose-500"
                />
                <StatCard
                    label="Manual Review"
                    value={stats.manualReview ?? 0}
                    icon={AlertCircle}
                    color="bg-orange-500"
                />
                <StatCard
                    label="Submitted to Carrier"
                    value={(stats.submitted ?? 0) + (stats.pendingCarrier ?? 0)}
                    icon={Send}
                    color="bg-purple-500"
                />
                <StatCard
                    label="Carrier Approved"
                    value={stats.carrierApproved ?? 0}
                    icon={CheckCircle2}
                    color="bg-teal-500"
                />
                <StatCard
                    label="Carrier Rejected"
                    value={stats.carrierRejected ?? 0}
                    icon={XCircle}
                    color="bg-pink-500"
                />
            </div>

            {/* ═══ Mini Stats Row ═══ */}
            <div className="grid grid-cols-3 gap-4">
                <div className="bg-white rounded-xl p-4 border border-slate-100 shadow-sm flex items-center gap-3">
                    <Building2 className="w-5 h-5 text-purple-600" />
                    <div>
                        <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Total Carriers</p>
                        <p className="text-lg font-black text-slate-800">{stats.totalCarriers ?? 0}</p>
                    </div>
                </div>
                <div className="bg-white rounded-xl p-4 border border-slate-100 shadow-sm flex items-center gap-3">
                    <Shield className="w-5 h-5 text-blue-600" />
                    <div>
                        <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Total Users</p>
                        <p className="text-lg font-black text-slate-800">{stats.totalUsers ?? 0}</p>
                    </div>
                </div>
                <div className="bg-white rounded-xl p-4 border border-slate-100 shadow-sm flex items-center gap-3">
                    <Loader2 className="w-5 h-5 text-sky-600" />
                    <div>
                        <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Processing</p>
                        <p className="text-lg font-black text-slate-800">{stats.processing ?? 0}</p>
                    </div>
                </div>
            </div>

            {/* ═══ Recent Claims Table ═══ */}
            <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
                <div className="p-6 border-b border-slate-50 flex items-center justify-between bg-slate-50/50">
                    <div className="flex items-center gap-3">
                        <Activity className="w-5 h-5 text-[#C62828]" />
                        <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest">Recent Intelligence Log</h3>
                    </div>
                    <button
                        onClick={onNavigateToHistory}
                        className="text-[10px] font-black text-[#C62828] uppercase tracking-widest hover:underline"
                    >
                        View All History
                    </button>
                </div>
                <div className="p-2">
                    <HistoryList
                        onViewClaim={(id) => onViewClaim(id)}
                        onSubmitToCarrier={onSubmitToCarrier}
                        limit={8}
                    />
                </div>
            </div>
        </div>
    );
}
