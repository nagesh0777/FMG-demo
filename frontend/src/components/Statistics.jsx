import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
    BarChart3, FileText, CheckCircle2, XCircle, Clock, AlertTriangle,
    TrendingUp, TrendingDown, Send, Eye, Shield, Activity, PieChart,
    ArrowUpRight, ArrowDownRight, Loader2, RefreshCw,
} from 'lucide-react';
import { adminService, formService } from '../services/api';

export default function Statistics() {
    const [stats, setStats] = useState(null);
    const [claims, setClaims] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        setLoading(true);
        try {
            const [statsRes, historyRes] = await Promise.all([
                adminService.getStats(),
                formService.getHistory()
            ]);
            setStats(statsRes.data);
            setClaims(historyRes.data || []);
        } catch (err) {
            console.error('Failed to load statistics', err);
        } finally {
            setLoading(false);
        }
    };

    // Compute analytics from claims data
    const analytics = useMemo(() => {
        if (!claims.length) return null;

        // Status distribution
        const statusCounts = {};
        claims.forEach(c => {
            const s = c.status || 'UNKNOWN';
            statusCounts[s] = (statusCounts[s] || 0) + 1;
        });

        // Monthly trends (last 6 months)						   
        const monthlyData = {};
        const now = new Date();
        for (let i = 5; i >= 0; i--) {
            const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
            const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
            monthlyData[key] = { total: 0, approved: 0, rejected: 0, pending: 0 };
        }
        claims.forEach(c => {
            const date = c.uploadedAt || c.createdAt;
            if (!date) return;
            const d = new Date(date);
            const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
            if (monthlyData[key]) {
                monthlyData[key].total++;
                if (c.status?.includes('APPROVED')) monthlyData[key].approved++;
                else if (c.status?.includes('REJECTED')) monthlyData[key].rejected++;
                else monthlyData[key].pending++;
            }
        });

        // Weekly trend (last 4 weeks)
        const weeklyData = [];
        for (let i = 3; i >= 0; i--) {
            const weekStart = new Date(now);
            weekStart.setDate(weekStart.getDate() - (i * 7 + weekStart.getDay()));
            const weekEnd = new Date(weekStart);
            weekEnd.setDate(weekEnd.getDate() + 6);

            const count = claims.filter(c => {
                const d = new Date(c.uploadedAt || c.createdAt);
                return d >= weekStart && d <= weekEnd;
            }).length;
            weeklyData.push({
                label: `W${4 - i}`,
                count,
                start: weekStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
            });
        }

        // Carrier distribution
        const carrierCounts = {};
        claims.forEach(c => {
            const carrier = c.assignedCarrier || c.carrierName || 'Unassigned';
            if (carrier !== 'Unassigned') {
                carrierCounts[carrier] = (carrierCounts[carrier] || 0) + 1;
            }
        });

        // Average processing time (simulate from data)
        const processedClaims = claims.filter(c =>
            c.status?.includes('APPROVED') || c.status?.includes('REJECTED')
        );

        // TPA recommendation distribution
        const tpaCounts = { APPROVE: 0, REJECT: 0, MANUAL_REVIEW: 0 };
        claims.forEach(c => {
            if (c.tpaRecommendation && tpaCounts[c.tpaRecommendation] !== undefined) {
                tpaCounts[c.tpaRecommendation]++;
            }
        });

        return {
            statusCounts,
            monthlyData,
            weeklyData,
            carrierCounts,
            processedCount: processedClaims.length,
            totalCount: claims.length,
            tpaCounts,
        };
    }, [claims]);

    if (loading) {
        return (
            <div className="flex items-center justify-center py-32">
                <Loader2 size={32} className="animate-spin text-red-600" />
            </div>
        );
    }

    const total = stats?.totalClaims || 0;

    // Status config for charts
    const STATUS_CONFIG = {
        CARRIER_APPROVED: { label: 'Carrier Approved', color: '#059669', icon: CheckCircle2 },
        CARRIER_REJECTED: { label: 'Carrier Rejected', color: '#dc2626', icon: XCircle },
        APPROVED: { label: 'TPA Approved', color: '#16a34a', icon: CheckCircle2 },
        REJECTED: { label: 'TPA Rejected', color: '#ef4444', icon: XCircle },
        PENDING_REVIEW: { label: 'Pending Review', color: '#d97706', icon: Clock },
        MANUAL_REVIEW: { label: 'Manual Review', color: '#0891b2', icon: Eye },
        PENDING_CARRIER_DECISION: { label: 'Pending Carrier', color: '#ea580c', icon: AlertTriangle },
        SUBMITTED_TO_CARRIER: { label: 'Submitted', color: '#7c3aed', icon: Send },
        PROCESSING: { label: 'Processing', color: '#6366f1', icon: Activity },
        COMPLETED: { label: 'Completed', color: '#3b82f6', icon: FileText },
    };

    // ===== DONUT CHART HELPER =====
    const renderDonutChart = (data, size = 200) => {
        const entries = Object.entries(data).filter(([, v]) => v > 0);
        if (!entries.length) return <p className="text-gray-400 text-sm text-center py-8">No data</p>;

        const totalVal = entries.reduce((s, [, v]) => s + v, 0);
        const cx = size / 2, cy = size / 2, r = size * 0.35;
        let cumAngle = -90;

        const arcs = entries.map(([key, val]) => {
            const config = STATUS_CONFIG[key] || { label: key, color: '#94a3b8' };
            const angle = (val / totalVal) * 360;
            const startAngle = cumAngle;
            const endAngle = cumAngle + angle;
            cumAngle = endAngle;

            const largeArc = angle > 180 ? 1 : 0;
            const startRad = (startAngle * Math.PI) / 180;
            const endRad = (endAngle * Math.PI) / 180;
            const x1 = cx + r * Math.cos(startRad);
            const y1 = cy + r * Math.sin(startRad);
            const x2 = cx + r * Math.cos(endRad);
            const y2 = cy + r * Math.sin(endRad);

            return {
                key, val, config, angle,
                d: `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z`
            };
        });

        return (
            <div className="flex flex-col items-center gap-4">
                <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
                    {arcs.map((arc, i) => (
                        <motion.path
                            key={arc.key}
                            d={arc.d}
                            fill={arc.config.color}
                            initial={{ opacity: 0, scale: 0.8 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ delay: i * 0.08, duration: 0.4 }}
                            className="hover:opacity-80 transition-opacity cursor-pointer"
                        />
                    ))}
                    <circle cx={cx} cy={cy} r={r * 0.55} fill="white" />
                    <text x={cx} y={cy - 6} textAnchor="middle" className="text-2xl font-bold" fill="#1f2937">{totalVal}</text>
                    <text x={cx} y={cy + 12} textAnchor="middle" className="text-[10px] uppercase" fill="#9ca3af">Total</text>
                </svg>
                <div className="grid grid-cols-2 gap-x-6 gap-y-1.5 w-full">
                    {arcs.map(arc => (
                        <div key={arc.key} className="flex items-center gap-2">
                            <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: arc.config.color }} />
                            <span className="text-[11px] text-gray-600 truncate">{arc.config.label}</span>
                            <span className="text-[11px] font-bold text-gray-800 ml-auto">{arc.val}</span>
                        </div>
                    ))}
                </div>
            </div>
        );
    };

    // ===== BAR CHART HELPER =====
    const renderBarChart = (data, height = 200) => {
        const entries = Object.entries(data);
        if (!entries.length) return null;

        const maxVal = Math.max(...entries.map(([, v]) => v.total), 1);
        const barWidth = 100 / entries.length;

        return (
            <div className="relative" style={{ height }}>
                {/* Y-axis grid lines */}
                {[0, 0.25, 0.5, 0.75, 1].map((pct) => (
                    <div key={pct} className="absolute left-8 right-0 border-t border-gray-100"
                        style={{ bottom: `${pct * 100}%` }}>
                        <span className="absolute -left-8 -top-2 text-[9px] text-gray-400 w-6 text-right">
                            {Math.round(maxVal * pct)}
                        </span>
                    </div>
                ))}

                <div className="flex items-end h-full gap-1 pl-8">
                    {entries.map(([month, values], i) => {
                        const approvedH = (values.approved / maxVal) * 100;
                        const rejectedH = (values.rejected / maxVal) * 100;
                        const pendingH = (values.pending / maxVal) * 100;
                        const shortMonth = new Date(month + '-01').toLocaleDateString('en', { month: 'short' });

                        return (
                            <div key={month} className="flex-1 flex flex-col items-center gap-1 group relative">
                                {/* Tooltip */}
                                <div className="absolute -top-16 left-1/2 -translate-x-1/2 bg-gray-900 text-white rounded-lg px-3 py-2 text-xs opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10 pointer-events-none">
                                    <p className="font-bold">{shortMonth}: {values.total} claims</p>
                                    <p className="text-emerald-300">Approved: {values.approved}</p>
                                    <p className="text-rose-300">Rejected: {values.rejected}</p>
                                    <p className="text-amber-300">Pending: {values.pending}</p>
                                </div>

                                <div className="w-full flex flex-col items-center" style={{ height: '100%' }}>
                                    <div className="flex-1" />
                                    <div className="w-full max-w-[40px] flex flex-col">
                                        <motion.div
                                            className="rounded-t-sm"
                                            style={{ backgroundColor: '#d97706' }}
                                            initial={{ height: 0 }}
                                            animate={{ height: `${pendingH}%` }}
                                            transition={{ delay: i * 0.08, duration: 0.5 }}
                                        />
                                        <motion.div
                                            style={{ backgroundColor: '#dc2626' }}
                                            initial={{ height: 0 }}
                                            animate={{ height: `${rejectedH}%` }}
                                            transition={{ delay: i * 0.08 + 0.1, duration: 0.5 }}
                                        />
                                        <motion.div
                                            className="rounded-b-sm"
                                            style={{ backgroundColor: '#059669' }}
                                            initial={{ height: 0 }}
                                            animate={{ height: `${approvedH}%` }}
                                            transition={{ delay: i * 0.08 + 0.2, duration: 0.5 }}
                                        />
                                    </div>
                                </div>
                                <span className="text-[10px] text-gray-500 font-medium mt-1">{shortMonth}</span>
                            </div>
                        );
                    })}
                </div>
            </div>
        );
    };

    // ===== METRIC CARD =====
    const MetricCard = ({ label, value, subLabel, icon: Icon, gradient, trend, trendValue }) => (
        <motion.div
            whileHover={{ y: -3, scale: 1.01 }}
            className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm hover:shadow-lg transition-all"
        >
            <div className="flex items-start justify-between">
                <div>
                    <p className="text-[11px] text-gray-400 uppercase tracking-wider font-semibold">{label}</p>
                    <p className="text-4xl font-extrabold mt-2" style={{ background: gradient, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                        {value ?? '—'}
                    </p>
                    {subLabel && <p className="text-xs text-gray-400 mt-1.5">{subLabel}</p>}
                </div>
                <div className="w-14 h-14 rounded-2xl flex items-center justify-center" style={{ background: gradient }}>
                    <Icon className="w-7 h-7 text-white" />
                </div>
            </div>
            {trend !== undefined && (
                <div className={`flex items-center gap-1 mt-3 text-xs font-semibold ${trend >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {trend >= 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
                    {Math.abs(trendValue || trend)}% {trend >= 0 ? 'increase' : 'decrease'}
                </div>
            )}
        </motion.div>
    );

    // Compute rates
    const carrierApprovedCount = stats?.carrierApproved || 0;
    const carrierRejectedCount = stats?.carrierRejected || 0;
    const carrierDecided = carrierApprovedCount + carrierRejectedCount;
    const approvalRate = carrierDecided > 0 ? ((carrierApprovedCount / carrierDecided) * 100).toFixed(1) : 0;
    const rejectionRate = carrierDecided > 0 ? ((carrierRejectedCount / carrierDecided) * 100).toFixed(1) : 0;

    const tpaApproved = stats?.approved || 0;
    const tpaRejected = stats?.rejected || 0;
    const tpaDecided = tpaApproved + tpaRejected;
    const tpaApprovalRate = tpaDecided > 0 ? ((tpaApproved / tpaDecided) * 100).toFixed(1) : 0;

    return (
        <div className="space-y-8">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-3">
                        <BarChart3 size={28} className="text-red-600" />
                        Analytics & Statistics
                    </h2>
                    <p className="text-gray-500 text-sm mt-1">Comprehensive overview of your claims processing pipeline</p>
                </div>
                <button onClick={loadData}
                    className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors">
                    <RefreshCw size={14} /> Refresh
                </button>
            </div>

            {/* Key Metrics Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
                <MetricCard
                    label="Total Claims"
                    value={total}
                    subLabel="All time submissions"
                    icon={FileText}
                    gradient="linear-gradient(135deg, #1e40af, #3b82f6)"
                />
                <MetricCard
                    label="Carrier Approval Rate"
                    value={`${approvalRate}%`}
                    subLabel={`${carrierApprovedCount} of ${carrierDecided} decided`}
                    icon={CheckCircle2}
                    gradient="linear-gradient(135deg, #059669, #10b981)"
                />
                <MetricCard
                    label="Pending Review"
                    value={stats?.pendingReview || 0}
                    subLabel="Awaiting TPA review"
                    icon={Clock}
                    gradient="linear-gradient(135deg, #d97706, #f59e0b)"
                />
                <MetricCard
                    label="Manual Review"
                    value={stats?.manualReview || 0}
                    subLabel="Flagged for manual inspection"
                    icon={Eye}
                    gradient="linear-gradient(135deg, #0891b2, #22d3ee)"
                />
            </div>

            {/* Second Metrics Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
                <MetricCard
                    label="Submitted to Carrier"
                    value={stats?.submitted || 0}
                    subLabel="Forwarded to insurance"
                    icon={Send}
                    gradient="linear-gradient(135deg, #7c3aed, #a78bfa)"
                />
                <MetricCard
                    label="Carrier Approved"
                    value={carrierApprovedCount}
                    subLabel="Final approvals"
                    icon={CheckCircle2}
                    gradient="linear-gradient(135deg, #059669, #34d399)"
                />
                <MetricCard
                    label="Carrier Rejected"
                    value={carrierRejectedCount}
                    subLabel="Final rejections"
                    icon={XCircle}
                    gradient="linear-gradient(135deg, #dc2626, #f87171)"
                />
                <MetricCard
                    label="TPA Approval Rate"
                    value={`${tpaApprovalRate}%`}
                    subLabel={`${tpaApproved} approved of ${tpaDecided}`}
                    icon={Shield}
                    gradient="linear-gradient(135deg, #16a34a, #4ade80)"
                />
            </div>

            {/* Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Claim Status Distribution — Donut */}
                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                    <h3 className="font-semibold text-gray-800 text-sm mb-6 flex items-center gap-2">
                        <PieChart size={16} className="text-red-600" />
                        Claim Status Distribution
                    </h3>
                    {analytics && renderDonutChart(analytics.statusCounts)}
                </div>

                {/* Monthly Trends — Stacked Bar */}
                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                    <h3 className="font-semibold text-gray-800 text-sm mb-2 flex items-center gap-2">
                        <BarChart3 size={16} className="text-blue-600" />
                        Monthly Trend (Last 6 Months)
                    </h3>
                    <div className="flex items-center gap-4 mb-4">
                        <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-emerald-600" /><span className="text-[10px] text-gray-500">Approved</span></div>
                        <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-red-600" /><span className="text-[10px] text-gray-500">Rejected</span></div>
                        <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-amber-600" /><span className="text-[10px] text-gray-500">Pending</span></div>
                    </div>
                    {analytics && renderBarChart(analytics.monthlyData, 220)}
                </div>
            </div>

            {/* Progress Bars Row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Approval / Rejection Rate Bars */}
                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                    <h3 className="font-semibold text-gray-800 text-sm mb-6 flex items-center gap-2">
                        <TrendingUp size={16} className="text-emerald-600" />
                        Decision Rates
                    </h3>
                    <div className="space-y-5">
                        {/* Carrier Approval */}
                        <div>
                            <div className="flex items-center justify-between mb-1.5">
                                <span className="text-xs font-medium text-gray-600">Carrier Approval</span>
                                <span className="text-xs font-bold text-emerald-700">{approvalRate}%</span>
                            </div>
                            <div className="w-full h-3 bg-gray-100 rounded-full overflow-hidden">
                                <motion.div
                                    className="h-full rounded-full"
                                    style={{ background: 'linear-gradient(90deg, #059669, #34d399)' }}
                                    initial={{ width: 0 }}
                                    animate={{ width: `${approvalRate}%` }}
                                    transition={{ duration: 1, ease: 'easeOut' }}
                                />
                            </div>
                        </div>

                        {/* Carrier Rejection */}
                        <div>
                            <div className="flex items-center justify-between mb-1.5">
                                <span className="text-xs font-medium text-gray-600">Carrier Rejection</span>
                                <span className="text-xs font-bold text-rose-700">{rejectionRate}%</span>
                            </div>
                            <div className="w-full h-3 bg-gray-100 rounded-full overflow-hidden">
                                <motion.div
                                    className="h-full rounded-full"
                                    style={{ background: 'linear-gradient(90deg, #dc2626, #f87171)' }}
                                    initial={{ width: 0 }}
                                    animate={{ width: `${rejectionRate}%` }}
                                    transition={{ duration: 1, ease: 'easeOut' }}
                                />
                            </div>
                        </div>

                        {/* TPA Approval */}
                        <div>
                            <div className="flex items-center justify-between mb-1.5">
                                <span className="text-xs font-medium text-gray-600">TPA Approval</span>
                                <span className="text-xs font-bold text-blue-700">{tpaApprovalRate}%</span>
                            </div>
                            <div className="w-full h-3 bg-gray-100 rounded-full overflow-hidden">
                                <motion.div
                                    className="h-full rounded-full"
                                    style={{ background: 'linear-gradient(90deg, #1e40af, #60a5fa)' }}
                                    initial={{ width: 0 }}
                                    animate={{ width: `${tpaApprovalRate}%` }}
                                    transition={{ duration: 1, ease: 'easeOut' }}
                                />
                            </div>
                        </div>

                        {/* Processing Pipeline */}
                        <div>
                            <div className="flex items-center justify-between mb-1.5">
                                <span className="text-xs font-medium text-gray-600">Pipeline Throughput</span>
                                <span className="text-xs font-bold text-purple-700">
                                    {total > 0 ? ((carrierDecided / total) * 100).toFixed(1) : 0}%
                                </span>
                            </div>
                            <div className="w-full h-3 bg-gray-100 rounded-full overflow-hidden">
                                <motion.div
                                    className="h-full rounded-full"
                                    style={{ background: 'linear-gradient(90deg, #7c3aed, #c4b5fd)' }}
                                    initial={{ width: 0 }}
                                    animate={{ width: `${total > 0 ? ((carrierDecided / total) * 100) : 0}%` }}
                                    transition={{ duration: 1, ease: 'easeOut' }}
                                />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Pipeline Funnel */}
                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                    <h3 className="font-semibold text-gray-800 text-sm mb-6 flex items-center gap-2">
                        <Activity size={16} className="text-purple-600" />
                        Claims Pipeline Funnel
                    </h3>
                    <div className="space-y-3">
                        {[
                            { label: 'Total Claims Created', value: total, color: '#3b82f6', pct: 100 },
                            { label: 'TPA Reviewed', value: (stats?.approved || 0) + (stats?.rejected || 0) + (stats?.manualReview || 0), color: '#8b5cf6', pct: total > 0 ? (((stats?.approved || 0) + (stats?.rejected || 0) + (stats?.manualReview || 0)) / total * 100) : 0 },
                            { label: 'Submitted to Carrier', value: stats?.submitted || 0, color: '#7c3aed', pct: total > 0 ? ((stats?.submitted || 0) / total * 100) : 0 },
                            { label: 'Carrier Decided', value: carrierDecided, color: '#059669', pct: total > 0 ? (carrierDecided / total * 100) : 0 },
                            { label: 'Final Approved', value: carrierApprovedCount, color: '#16a34a', pct: total > 0 ? (carrierApprovedCount / total * 100) : 0 },
                        ].map((step, i) => (
                            <motion.div
                                key={step.label}
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: i * 0.1 }}
                                className="flex items-center gap-3"
                            >
                                <div className="w-28 text-right">
                                    <span className="text-[11px] text-gray-500 font-medium">{step.label}</span>
                                </div>
                                <div className="flex-1 h-8 bg-gray-50 rounded-lg overflow-hidden relative">
                                    <motion.div
                                        className="h-full rounded-lg flex items-center justify-end pr-3"
                                        style={{ backgroundColor: step.color + '22', borderLeft: `3px solid ${step.color}` }}
                                        initial={{ width: 0 }}
                                        animate={{ width: `${Math.max(step.pct, 5)}%` }}
                                        transition={{ duration: 0.8, delay: i * 0.15 }}
                                    >
                                        <span className="text-[11px] font-bold" style={{ color: step.color }}>
                                            {step.value}
                                        </span>
                                    </motion.div>
                                </div>
                                <span className="text-[10px] text-gray-400 w-10 text-right font-medium">
                                    {step.pct.toFixed(0)}%
                                </span>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Carrier Performance */}
            {analytics && Object.keys(analytics.carrierCounts).length > 0 && (
                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                    <h3 className="font-semibold text-gray-800 text-sm mb-6 flex items-center gap-2">
                        <Shield size={16} className="text-indigo-600" />
                        Claims by Carrier
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {Object.entries(analytics.carrierCounts)
                            .sort(([, a], [, b]) => b - a)
                            .map(([carrier, count], i) => {
                                const pct = total > 0 ? ((count / total) * 100).toFixed(1) : 0;
                                const colors = ['#1e40af', '#7c3aed', '#059669', '#d97706', '#dc2626', '#0891b2'];
                                const color = colors[i % colors.length];
                                return (
                                    <motion.div
                                        key={carrier}
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ delay: i * 0.05 }}
                                        className="bg-gray-50/50 rounded-xl p-4 border border-gray-100"
                                    >
                                        <div className="flex items-center justify-between mb-2">
                                            <p className="text-sm font-semibold text-gray-800 truncate">{carrier}</p>
                                            <span className="text-lg font-extrabold" style={{ color }}>{count}</span>
                                        </div>
                                        <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
                                            <motion.div
                                                className="h-full rounded-full"
                                                style={{ backgroundColor: color }}
                                                initial={{ width: 0 }}
                                                animate={{ width: `${pct}%` }}
                                                transition={{ duration: 0.8 }}
                                            />
                                        </div>
                                        <p className="text-[10px] text-gray-400 mt-1.5">{pct}% of total claims</p>
                                    </motion.div>
                                );
                            })}
                    </div>
                </div>
            )}

            {/* Summary Stats Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                {[
                    { label: 'Total', value: total, color: '#1e40af' },
                    { label: 'Pending Review', value: stats?.pendingReview || 0, color: '#d97706' },
                    { label: 'Manual Review', value: stats?.manualReview || 0, color: '#0891b2' },
                    { label: 'TPA Approved', value: stats?.approved || 0, color: '#16a34a' },
                    { label: 'Submitted', value: stats?.submitted || 0, color: '#7c3aed' },
                    { label: 'Pending Carrier', value: stats?.pendingCarrier || 0, color: '#ea580c' },
                    { label: 'Carrier Approved', value: carrierApprovedCount, color: '#059669' },
                    { label: 'Carrier Rejected', value: carrierRejectedCount, color: '#dc2626' },
                ].map((item, i) => (
                    <motion.div
                        key={item.label}
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: i * 0.04 }}
                        className="bg-white rounded-xl border border-gray-100 p-4 text-center shadow-sm hover:shadow-md transition-all"
                    >
                        <p className="text-2xl font-extrabold" style={{ color: item.color }}>{item.value}</p>
                        <p className="text-[10px] text-gray-400 uppercase tracking-wider font-semibold mt-1">{item.label}</p>
                    </motion.div>
                ))}
            </div>
        </div>
    );
}
