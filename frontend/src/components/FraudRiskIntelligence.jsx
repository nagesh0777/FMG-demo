import React, { useMemo, useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Shield, AlertTriangle, CheckCircle2, XCircle, TrendingUp, TrendingDown,
    Eye, Zap, Activity, Target, Crosshair, BarChart3, PieChart,
    AlertCircle, FileSearch, Fingerprint, Brain, Radar, Flame,
    ArrowRight, ChevronDown, ChevronUp, Info, Clock, DollarSign,
    Calendar, User, Building, Stethoscope, FileText, Scale
} from 'lucide-react';

// ============================================================
// Fraud Risk Intelligence Engine
// ============================================================

function computeFraudRiskAnalysis(structured, crossDocReport, extractionSummary) {
    if (!structured) return null;

    const riskFactors = [];
    let totalRiskPoints = 0;
    let maxRiskPoints = 0;

    // Helper to get field value
    const getVal = (section, key) => {
        const s = structured[section];
        if (!s || !s[key]) return null;
        return typeof s[key] === 'object' ? s[key].value : s[key];
    };

    const getConfidence = (section, key) => {
        const s = structured[section];
        if (!s || !s[key]) return null;
        return typeof s[key] === 'object' ? (s[key].confidence_score || 0) : 0.5;
    };

    // ── 1. Cross-Document Consistency Risk ──
    maxRiskPoints += 30;
    if (crossDocReport?.comparisons) {
        const comparisons = Object.entries(crossDocReport.comparisons);
        const mismatches = comparisons.filter(([, v]) => v?.status === 'MISMATCH');
        const partials = comparisons.filter(([, v]) => v?.status === 'PARTIAL');
        const mismatchRisk = mismatches.length * 8;
        const partialRisk = partials.length * 3;
        const crossRisk = Math.min(mismatchRisk + partialRisk, 30);
        totalRiskPoints += crossRisk;

        if (mismatches.length > 0) {
            riskFactors.push({
                id: 'cross_doc_mismatch',
                category: 'Document Consistency',
                severity: mismatches.length >= 3 ? 'CRITICAL' : mismatches.length >= 2 ? 'HIGH' : 'MEDIUM',
                title: `${mismatches.length} Cross-Document Mismatch${mismatches.length > 1 ? 'es' : ''}`,
                description: `Fields differ between claim form and hospital document: ${mismatches.map(([k]) => k.replace(/_/g, ' ')).join(', ')}`,
                points: crossRisk,
                icon: 'GitCompare',
                fields: mismatches.map(([k]) => k)
            });
        }
        if (partials.length > 0) {
            riskFactors.push({
                id: 'cross_doc_partial',
                category: 'Document Consistency',
                severity: 'LOW',
                title: `${partials.length} Partial Match${partials.length > 1 ? 'es' : ''}`,
                description: `Fields partially match: ${partials.map(([k]) => k.replace(/_/g, ' ')).join(', ')}`,
                points: partialRisk,
                icon: 'AlertCircle',
                fields: partials.map(([k]) => k)
            });
        }
    }

    // ── 2. Amount Anomaly Detection ──
    maxRiskPoints += 25;
    const claimedAmount = parseFloat(String(getVal('financial_details', 'claimed_amount') || '0').replace(/[^0-9.]/g, ''));
    const billAmount = parseFloat(String(getVal('financial_details', 'final_bill_amount') || '0').replace(/[^0-9.]/g, ''));

    if (claimedAmount > 0 && billAmount > 0) {
        const amountRatio = claimedAmount / billAmount;
        if (amountRatio > 1.5) {
            const risk = Math.min(Math.round((amountRatio - 1) * 15), 25);
            totalRiskPoints += risk;
            riskFactors.push({
                id: 'amount_inflation',
                category: 'Financial Anomaly',
                severity: amountRatio > 2 ? 'CRITICAL' : 'HIGH',
                title: 'Claimed Amount Exceeds Bill',
                description: `Claimed amount (₹${claimedAmount.toLocaleString()}) is ${Math.round(amountRatio * 100)}% of bill amount (₹${billAmount.toLocaleString()})`,
                points: risk,
                icon: 'DollarSign',
                metric: `${Math.round(amountRatio * 100)}%`
            });
        } else if (amountRatio > 1.1) {
            totalRiskPoints += 5;
            riskFactors.push({
                id: 'amount_slight_excess',
                category: 'Financial Anomaly',
                severity: 'LOW',
                title: 'Slight Amount Discrepancy',
                description: `Claimed amount exceeds bill by ${Math.round((amountRatio - 1) * 100)}%`,
                points: 5,
                icon: 'DollarSign',
                metric: `+${Math.round((amountRatio - 1) * 100)}%`
            });
        }
    } else if (claimedAmount === 0 && billAmount === 0) {
        totalRiskPoints += 10;
        riskFactors.push({
            id: 'no_amounts',
            category: 'Missing Data',
            severity: 'MEDIUM',
            title: 'No Financial Data Detected',
            description: 'Neither claimed amount nor bill amount could be extracted',
            points: 10,
            icon: 'AlertTriangle'
        });
    }

    // ── 3. Date Logic Validation ──
    maxRiskPoints += 15;
    const admissionDate = getVal('hospitalization_details', 'admission_date');
    const dischargeDate = getVal('hospitalization_details', 'discharge_date');

    if (admissionDate && dischargeDate && admissionDate !== 'NOT_DETECTED' && dischargeDate !== 'NOT_DETECTED') {
        try {
            const admission = new Date(admissionDate);
            const discharge = new Date(dischargeDate);
            const stayDays = (discharge - admission) / (1000 * 60 * 60 * 24);

            if (stayDays < 0) {
                totalRiskPoints += 15;
                riskFactors.push({
                    id: 'date_reversal',
                    category: 'Date Anomaly',
                    severity: 'CRITICAL',
                    title: 'Discharge Before Admission',
                    description: `Discharge date (${dischargeDate}) is before admission date (${admissionDate})`,
                    points: 15,
                    icon: 'Calendar'
                });
            } else if (stayDays > 60) {
                totalRiskPoints += 8;
                riskFactors.push({
                    id: 'extended_stay',
                    category: 'Date Anomaly',
                    severity: 'MEDIUM',
                    title: 'Unusually Long Hospital Stay',
                    description: `${Math.round(stayDays)} days hospitalization may warrant review`,
                    points: 8,
                    icon: 'Calendar',
                    metric: `${Math.round(stayDays)} days`
                });
            } else if (stayDays === 0) {
                totalRiskPoints += 3;
                riskFactors.push({
                    id: 'same_day',
                    category: 'Date Anomaly',
                    severity: 'LOW',
                    title: 'Same-Day Admission & Discharge',
                    description: 'Patient admitted and discharged on the same date',
                    points: 3,
                    icon: 'Calendar',
                    metric: '0 days'
                });
            }
        } catch (e) { /* date parsing failed */ }
    }

    // ── 4. Missing Critical Fields ──
    maxRiskPoints += 15;
    const criticalFields = [
        ['claim_metadata', 'policy_number', 'Policy Number'],
        ['customer_details', 'patient_name', 'Patient Name'],
        ['hospitalization_details', 'hospital_name', 'Hospital Name'],
        ['hospitalization_details', 'diagnosis', 'Diagnosis'],
        ['financial_details', 'claimed_amount', 'Claimed Amount'],
    ];

    const missingCritical = criticalFields.filter(([section, key]) => {
        const val = getVal(section, key);
        return !val || val === 'NOT_DETECTED';
    });

    if (missingCritical.length > 0) {
        const risk = Math.min(missingCritical.length * 4, 15);
        totalRiskPoints += risk;
        riskFactors.push({
            id: 'missing_critical',
            category: 'Completeness',
            severity: missingCritical.length >= 3 ? 'HIGH' : 'MEDIUM',
            title: `${missingCritical.length} Critical Field${missingCritical.length > 1 ? 's' : ''} Missing`,
            description: `Missing: ${missingCritical.map(([, , label]) => label).join(', ')}`,
            points: risk,
            icon: 'FileSearch',
            fields: missingCritical.map(([, , label]) => label)
        });
    }

    // ── 5. Low Confidence Score Analysis ──
    maxRiskPoints += 15;
    const avgConfidence = extractionSummary?.average_confidence || 0;
    if (avgConfidence > 0 && avgConfidence < 0.6) {
        const risk = Math.round((1 - avgConfidence) * 15);
        totalRiskPoints += risk;
        riskFactors.push({
            id: 'low_confidence',
            category: 'OCR Quality',
            severity: avgConfidence < 0.4 ? 'HIGH' : 'MEDIUM',
            title: 'Low Extraction Confidence',
            description: `Average OCR confidence is ${Math.round(avgConfidence * 100)}%, suggesting poor document quality`,
            points: risk,
            icon: 'Eye',
            metric: `${Math.round(avgConfidence * 100)}%`
        });
    }

    // ── 6. Red Flags from Reports ──
    const claimFormReport = structured?.analysis_reports?.claim_form_report || {};
    const hospitalDocReport = structured?.analysis_reports?.hospital_doc_report || {};
    const allRedFlags = [
        ...(claimFormReport.red_flags || []),
        ...(hospitalDocReport.red_flags || [])
    ];

    if (allRedFlags.length > 0) {
        maxRiskPoints += 20;
        const risk = Math.min(allRedFlags.length * 5, 20);
        totalRiskPoints += risk;
        riskFactors.push({
            id: 'report_red_flags',
            category: 'AI Report Flags',
            severity: allRedFlags.length >= 3 ? 'CRITICAL' : allRedFlags.length >= 2 ? 'HIGH' : 'MEDIUM',
            title: `${allRedFlags.length} Red Flag${allRedFlags.length > 1 ? 's' : ''} Detected`,
            description: allRedFlags.slice(0, 3).join(' | '),
            points: risk,
            icon: 'Flame',
            details: allRedFlags
        });
    }

    // ── 7. Duplicate Charges Detection ──
    if (hospitalDocReport.duplicate_charges_detected) {
        maxRiskPoints += 10;
        totalRiskPoints += 10;
        riskFactors.push({
            id: 'duplicate_charges',
            category: 'Billing Anomaly',
            severity: 'HIGH',
            title: 'Duplicate Charges Detected',
            description: 'Hospital bill contains potential duplicate line items',
            points: 10,
            icon: 'AlertTriangle'
        });
    }

    // Overall risk score (0-100)
    const rawScore = maxRiskPoints > 0 ? Math.round((totalRiskPoints / maxRiskPoints) * 100) : 0;
    const riskScore = Math.min(rawScore, 100);

    const riskLevel = riskScore >= 70 ? 'CRITICAL' : riskScore >= 45 ? 'HIGH' : riskScore >= 20 ? 'MEDIUM' : 'LOW';

    // Category breakdown
    const categories = {};
    riskFactors.forEach(rf => {
        if (!categories[rf.category]) categories[rf.category] = { points: 0, factors: [] };
        categories[rf.category].points += rf.points;
        categories[rf.category].factors.push(rf);
    });

    // Anomaly heatmap data
    const heatmapFields = [
        'policy_number', 'patient_name', 'hospital_name', 'diagnosis',
        'admission_date', 'discharge_date', 'claimed_amount', 'final_bill_amount',
        'patient_age', 'patient_dob', 'carrier_name', 'room_type'
    ];

    const heatmap = heatmapFields.map(key => {
        const sections = ['claim_metadata', 'customer_details', 'hospitalization_details', 'financial_details'];
        let confidence = 0;
        let hasValue = false;
        let isMismatched = false;

        for (const section of sections) {
            const val = getVal(section, key);
            const conf = getConfidence(section, key);
            if (val && val !== 'NOT_DETECTED') {
                hasValue = true;
                confidence = conf || 0.5;
                break;
            }
        }

        if (crossDocReport?.comparisons?.[key]) {
            isMismatched = crossDocReport.comparisons[key].status === 'MISMATCH';
        }

        return {
            key,
            label: key.replace(/_/g, ' '),
            hasValue,
            confidence,
            isMismatched,
            riskLevel: isMismatched ? 'critical' : !hasValue ? 'high' : confidence < 0.6 ? 'medium' : confidence < 0.85 ? 'low' : 'safe'
        };
    });

    // Recommendations
    const recommendations = [];

    if (riskScore >= 70) {
        recommendations.push({ priority: 'URGENT', text: 'Escalate to senior fraud analyst for immediate review', icon: 'Flame' });
    }
    if (missingCritical.length >= 3) {
        recommendations.push({ priority: 'HIGH', text: 'Request additional documentation from policyholder', icon: 'FileSearch' });
    }
    if (riskFactors.some(rf => rf.id === 'cross_doc_mismatch')) {
        recommendations.push({ priority: 'HIGH', text: 'Verify document authenticity — cross-reference with hospital records', icon: 'Fingerprint' });
    }
    if (riskFactors.some(rf => rf.id === 'amount_inflation')) {
        recommendations.push({ priority: 'HIGH', text: 'Request itemized bill breakdown and verify against hospital rate card', icon: 'DollarSign' });
    }
    if (riskFactors.some(rf => rf.id === 'date_reversal')) {
        recommendations.push({ priority: 'URGENT', text: 'Verify admission/discharge dates — potential document manipulation', icon: 'Calendar' });
    }
    if (avgConfidence < 0.6) {
        recommendations.push({ priority: 'MEDIUM', text: 'Re-scan documents with higher resolution for better extraction accuracy', icon: 'Eye' });
    }
    if (riskScore < 20) {
        recommendations.push({ priority: 'LOW', text: 'Claim appears legitimate — proceed with standard approval workflow', icon: 'CheckCircle2' });
    }

    return {
        riskScore,
        riskLevel,
        totalRiskPoints,
        maxRiskPoints,
        riskFactors: riskFactors.sort((a, b) => b.points - a.points),
        categories,
        heatmap,
        recommendations: recommendations.sort((a, b) => {
            const pOrder = { URGENT: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };
            return (pOrder[a.priority] || 9) - (pOrder[b.priority] || 9);
        })
    };
}

// ============================================================
// Sub-Components
// ============================================================

const RiskGauge = ({ score, level }) => {
    const [animatedScore, setAnimatedScore] = useState(0);

    useEffect(() => {
        const timer = setTimeout(() => setAnimatedScore(score), 100);
        return () => clearTimeout(timer);
    }, [score]);

    const radius = 80;
    const circumference = Math.PI * radius;
    const strokeDashoffset = circumference - (animatedScore / 100) * circumference;

    const getColor = (s) => {
        if (s >= 70) return '#dc2626';
        if (s >= 45) return '#ea580c';
        if (s >= 20) return '#d97706';
        return '#059669';
    };

    const getGlow = (s) => {
        if (s >= 70) return '0 0 30px rgba(220, 38, 38, 0.4)';
        if (s >= 45) return '0 0 30px rgba(234, 88, 12, 0.3)';
        if (s >= 20) return '0 0 30px rgba(217, 119, 6, 0.2)';
        return '0 0 30px rgba(5, 150, 105, 0.2)';
    };

    return (
        <div className="relative w-48 h-32 mx-auto">
            <svg className="w-48 h-32" viewBox="0 0 200 120">
                <defs>
                    <linearGradient id="gaugeGrad" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#059669" />
                        <stop offset="35%" stopColor="#d97706" />
                        <stop offset="65%" stopColor="#ea580c" />
                        <stop offset="100%" stopColor="#dc2626" />
                    </linearGradient>
                    <filter id="glow">
                        <feGaussianBlur stdDeviation="3" result="coloredBlur" />
                        <feMerge>
                            <feMergeNode in="coloredBlur" />
                            <feMergeNode in="SourceGraphic" />
                        </feMerge>
                    </filter>
                </defs>
                {/* Background arc */}
                <path
                    d="M 20 110 A 80 80 0 0 1 180 110"
                    fill="none"
                    stroke="#1e293b"
                    strokeWidth="10"
                    strokeLinecap="round"
                />
                {/* Active arc */}
                <path
                    d="M 20 110 A 80 80 0 0 1 180 110"
                    fill="none"
                    stroke={getColor(animatedScore)}
                    strokeWidth="10"
                    strokeLinecap="round"
                    strokeDasharray={`${circumference}`}
                    strokeDashoffset={strokeDashoffset}
                    style={{
                        transition: 'stroke-dashoffset 1.5s cubic-bezier(0.4, 0, 0.2, 1), stroke 0.5s ease',
                        filter: 'url(#glow)'
                    }}
                />
                {/* Score text */}
                <text x="100" y="95" textAnchor="middle" className="text-3xl font-black"
                    fill={getColor(animatedScore)}
                    style={{ fontSize: '32px', fontWeight: 900, transition: 'fill 0.5s ease' }}>
                    {animatedScore}
                </text>
                <text x="100" y="115" textAnchor="middle"
                    fill="#64748b" style={{ fontSize: '10px', fontWeight: 700, letterSpacing: '0.15em' }}>
                    RISK SCORE
                </text>
            </svg>
            {/* Pulsing indicator */}
            {animatedScore >= 45 && (
                <motion.div
                    animate={{ scale: [1, 1.2, 1], opacity: [0.7, 1, 0.7] }}
                    transition={{ repeat: Infinity, duration: 2 }}
                    className="absolute top-0 right-6 w-3 h-3 rounded-full"
                    style={{ backgroundColor: getColor(animatedScore) }}
                />
            )}
        </div>
    );
};

const AnomalyHeatmap = ({ heatmap }) => {
    const getCellColor = (item) => {
        switch (item.riskLevel) {
            case 'critical': return 'bg-rose-500 text-white';
            case 'high': return 'bg-rose-300 text-rose-900';
            case 'medium': return 'bg-amber-300 text-amber-900';
            case 'low': return 'bg-emerald-200 text-emerald-800';
            case 'safe': return 'bg-emerald-100 text-emerald-700';
            default: return 'bg-slate-100 text-slate-500';
        }
    };

    return (
        <div className="grid grid-cols-3 md:grid-cols-4 gap-2">
            {heatmap.map((item, i) => (
                <motion.div
                    key={item.key}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: i * 0.05, duration: 0.3 }}
                    className={`${getCellColor(item)} rounded-xl p-3 text-center cursor-default group relative`}
                >
                    <p className="text-[8px] font-bold uppercase tracking-wider mb-1 opacity-70">{item.label}</p>
                    <p className="text-[10px] font-black uppercase">
                        {item.isMismatched ? '⚠ MISMATCH' : !item.hasValue ? '✕ MISSING' : `${Math.round(item.confidence * 100)}%`}
                    </p>
                    {/* Tooltip */}
                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:block z-50">
                        <div className="bg-slate-900 text-white px-3 py-2 rounded-lg text-[10px] whitespace-nowrap shadow-xl">
                            {item.isMismatched ? 'Values differ across documents' : !item.hasValue ? 'Field not extracted from documents' : `Confidence: ${Math.round(item.confidence * 100)}%`}
                        </div>
                    </div>
                </motion.div>
            ))}
        </div>
    );
};

const RiskFactorBar = ({ factor, maxPoints, index }) => {
    const getSeverityConfig = (severity) => {
        switch (severity) {
            case 'CRITICAL': return { bg: 'bg-rose-500', text: 'text-rose-700', badge: 'bg-rose-100 text-rose-700 border-rose-200', barColor: '#dc2626' };
            case 'HIGH': return { bg: 'bg-orange-500', text: 'text-orange-700', badge: 'bg-orange-100 text-orange-700 border-orange-200', barColor: '#ea580c' };
            case 'MEDIUM': return { bg: 'bg-amber-500', text: 'text-amber-700', badge: 'bg-amber-100 text-amber-700 border-amber-200', barColor: '#d97706' };
            default: return { bg: 'bg-blue-500', text: 'text-blue-700', badge: 'bg-blue-100 text-blue-700 border-blue-200', barColor: '#2563eb' };
        }
    };

    const config = getSeverityConfig(factor.severity);

    return (
        <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.1, duration: 0.4 }}
            className="bg-white rounded-xl border border-slate-100 p-4 hover:shadow-md transition-all"
        >
            <div className="flex items-start justify-between mb-2">
                <div className="flex items-start gap-3">
                    <div className={`w-8 h-8 rounded-lg ${config.bg} flex items-center justify-center shrink-0`}>
                        <AlertTriangle className="w-4 h-4 text-white" />
                    </div>
                    <div>
                        <h4 className="text-xs font-bold text-slate-800">{factor.title}</h4>
                        <p className="text-[10px] text-slate-500 mt-0.5 leading-relaxed">{factor.description}</p>
                    </div>
                </div>
                <span className={`px-2 py-0.5 rounded-md text-[8px] font-black uppercase tracking-wider border ${config.badge}`}>
                    {factor.severity}
                </span>
            </div>
            <div className="flex items-center gap-3 mt-3">
                <div className="flex-1 bg-slate-100 rounded-full h-2 overflow-hidden">
                    <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.min((factor.points / (maxPoints || 1)) * 100, 100)}%` }}
                        transition={{ delay: 0.3 + index * 0.1, duration: 0.8, ease: 'easeOut' }}
                        className="h-full rounded-full"
                        style={{ backgroundColor: config.barColor }}
                    />
                </div>
                <span className="text-[9px] font-bold text-slate-400 w-12 text-right">+{factor.points} pts</span>
            </div>
            {factor.metric && (
                <div className="mt-2 inline-flex items-center gap-1 px-2 py-0.5 bg-slate-50 rounded-md">
                    <Activity className="w-3 h-3 text-slate-400" />
                    <span className="text-[9px] font-bold text-slate-500">{factor.metric}</span>
                </div>
            )}
        </motion.div>
    );
};

// ============================================================
// Main Component
// ============================================================

export default function FraudRiskIntelligence({ structured, crossDocReport, extractionSummary }) {
    const [expandedCategory, setExpandedCategory] = useState(null);

    const analysis = useMemo(() =>
        computeFraudRiskAnalysis(structured, crossDocReport, extractionSummary),
        [structured, crossDocReport, extractionSummary]
    );

    if (!analysis) {
        return (
            <div className="p-16 text-center bg-white rounded-2xl border border-gray-100 shadow-sm">
                <Brain className="w-12 h-12 text-slate-200 mx-auto mb-4" />
                <p className="text-sm font-bold text-slate-400">No data available for fraud risk analysis</p>
                <p className="text-xs text-slate-300 mt-1">Process a claim to see AI-powered fraud detection</p>
            </div>
        );
    }

    const getLevelConfig = (level) => {
        switch (level) {
            case 'CRITICAL': return {
                badge: 'bg-gradient-to-r from-rose-600 to-red-600 text-white',
                border: 'border-rose-200',
                glow: 'shadow-rose-200/50',
                icon: XCircle,
                message: 'Critical risk detected — immediate review required'
            };
            case 'HIGH': return {
                badge: 'bg-gradient-to-r from-orange-500 to-amber-500 text-white',
                border: 'border-orange-200',
                glow: 'shadow-orange-200/50',
                icon: AlertTriangle,
                message: 'High risk indicators — escalate for senior review'
            };
            case 'MEDIUM': return {
                badge: 'bg-gradient-to-r from-amber-400 to-yellow-400 text-amber-900',
                border: 'border-amber-200',
                glow: 'shadow-amber-200/50',
                icon: AlertCircle,
                message: 'Moderate risk — standard review with caution'
            };
            default: return {
                badge: 'bg-gradient-to-r from-emerald-500 to-green-500 text-white',
                border: 'border-emerald-200',
                glow: 'shadow-emerald-200/50',
                icon: CheckCircle2,
                message: 'Low risk — claim appears legitimate'
            };
        }
    };

    const levelConfig = getLevelConfig(analysis.riskLevel);
    const LevelIcon = levelConfig.icon;

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-6"
        >
            {/* ═══ Hero Risk Banner ═══ */}
            <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 rounded-3xl p-8 text-white relative overflow-hidden shadow-2xl ${levelConfig.glow}`}
            >
                {/* Animated background pattern */}
                <div className="absolute inset-0 opacity-5">
                    <div className="absolute inset-0" style={{
                        backgroundImage: `radial-gradient(circle at 1px 1px, white 1px, transparent 0)`,
                        backgroundSize: '24px 24px'
                    }} />
                </div>

                {/* Pulsing glow for high risk */}
                {analysis.riskScore >= 45 && (
                    <motion.div
                        animate={{ opacity: [0.05, 0.15, 0.05] }}
                        transition={{ repeat: Infinity, duration: 3 }}
                        className="absolute inset-0 bg-gradient-to-r from-rose-600/20 to-orange-600/20 rounded-3xl"
                    />
                )}

                <div className="relative flex items-center justify-between">
                    <div className="flex-1">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center backdrop-blur-sm">
                                <Fingerprint className="w-5 h-5 text-white" />
                            </div>
                            <div>
                                <h2 className="text-lg font-black tracking-tight">AI Fraud Risk Intelligence</h2>
                                <p className="text-[10px] text-white/40 uppercase tracking-widest font-bold">Powered by Multi-Signal Analysis Engine</p>
                            </div>
                        </div>

                        <div className="flex items-center gap-4 mb-4">
                            <span className={`${levelConfig.badge} px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider shadow-lg flex items-center gap-2`}>
                                <LevelIcon className="w-3.5 h-3.5" />
                                {analysis.riskLevel} RISK
                            </span>
                            <span className="text-xs text-white/50">
                                {analysis.riskFactors.length} factor{analysis.riskFactors.length !== 1 ? 's' : ''} analyzed
                            </span>
                        </div>

                        <p className="text-xs text-white/60 max-w-md leading-relaxed">
                            {levelConfig.message}
                        </p>
                    </div>

                    <RiskGauge score={analysis.riskScore} level={analysis.riskLevel} />
                </div>

                {/* Quick category pills */}
                <div className="relative flex gap-2 mt-6 pt-6 border-t border-white/10">
                    {Object.entries(analysis.categories).map(([cat, data]) => (
                        <span key={cat} className="px-3 py-1.5 rounded-lg bg-white/5 backdrop-blur-sm border border-white/10 text-[9px] font-bold text-white/70 uppercase tracking-wider">
                            {cat} <span className="text-white/40 ml-1">+{data.points}</span>
                        </span>
                    ))}
                    {Object.keys(analysis.categories).length === 0 && (
                        <span className="px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-400/20 text-[9px] font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                            <CheckCircle2 className="w-3 h-3" /> No Risk Factors Detected
                        </span>
                    )}
                </div>
            </motion.div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* ═══ Left Column: Risk Factors ═══ */}
                <div className="lg:col-span-2 space-y-4">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <Target className="w-4 h-4 text-slate-400" />
                            <h3 className="text-sm font-bold text-slate-800">Risk Factor Breakdown</h3>
                        </div>
                        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">
                            {analysis.totalRiskPoints} / {analysis.maxRiskPoints} points
                        </span>
                    </div>

                    {analysis.riskFactors.length > 0 ? (
                        <div className="space-y-3">
                            {analysis.riskFactors.map((factor, i) => (
                                <RiskFactorBar
                                    key={factor.id}
                                    factor={factor}
                                    maxPoints={Math.max(...analysis.riskFactors.map(f => f.points), 1)}
                                    index={i}
                                />
                            ))}
                        </div>
                    ) : (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className="bg-emerald-50 rounded-2xl border border-emerald-100 p-8 text-center"
                        >
                            <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto mb-3" />
                            <p className="text-sm font-bold text-emerald-700">All Clear</p>
                            <p className="text-xs text-emerald-500 mt-1">No fraud risk factors detected in this claim</p>
                        </motion.div>
                    )}

                    {/* ═══ Smart Recommendations ═══ */}
                    {analysis.recommendations.length > 0 && (
                        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 mt-6">
                            <div className="flex items-center gap-2 mb-4">
                                <Brain className="w-4 h-4 text-indigo-500" />
                                <h3 className="text-sm font-bold text-slate-800">AI Recommendations</h3>
                            </div>
                            <div className="space-y-2">
                                {analysis.recommendations.map((rec, i) => {
                                    const prioConfig = {
                                        URGENT: 'bg-rose-50 border-rose-200 text-rose-700',
                                        HIGH: 'bg-orange-50 border-orange-200 text-orange-700',
                                        MEDIUM: 'bg-amber-50 border-amber-200 text-amber-700',
                                        LOW: 'bg-emerald-50 border-emerald-200 text-emerald-700',
                                    };
                                    return (
                                        <motion.div
                                            key={i}
                                            initial={{ opacity: 0, x: -10 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            transition={{ delay: 0.5 + i * 0.1 }}
                                            className={`flex items-start gap-3 p-3 rounded-xl border ${prioConfig[rec.priority] || prioConfig.LOW}`}
                                        >
                                            <ArrowRight className="w-4 h-4 mt-0.5 shrink-0 opacity-60" />
                                            <div className="flex-1">
                                                <p className="text-xs font-medium">{rec.text}</p>
                                            </div>
                                            <span className="text-[8px] font-black uppercase tracking-wider opacity-60 shrink-0">
                                                {rec.priority}
                                            </span>
                                        </motion.div>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </div>

                {/* ═══ Right Column: Anomaly Heatmap ═══ */}
                <div className="space-y-6">
                    {/* Heatmap */}
                    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
                        <div className="flex items-center gap-2 mb-4">
                            <Radar className="w-4 h-4 text-purple-500" />
                            <h3 className="text-sm font-bold text-slate-800">Anomaly Heatmap</h3>
                        </div>
                        <AnomalyHeatmap heatmap={analysis.heatmap} />
                        {/* Legend */}
                        <div className="flex flex-wrap gap-2 mt-4 pt-3 border-t border-slate-100">
                            {[
                                { label: 'Safe', color: 'bg-emerald-100' },
                                { label: 'Low', color: 'bg-emerald-200' },
                                { label: 'Medium', color: 'bg-amber-300' },
                                { label: 'High', color: 'bg-rose-300' },
                                { label: 'Critical', color: 'bg-rose-500' },
                            ].map(l => (
                                <div key={l.label} className="flex items-center gap-1">
                                    <div className={`w-2.5 h-2.5 rounded ${l.color}`} />
                                    <span className="text-[8px] font-bold text-slate-400 uppercase">{l.label}</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Category Summary */}
                    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
                        <div className="flex items-center gap-2 mb-4">
                            <PieChart className="w-4 h-4 text-blue-500" />
                            <h3 className="text-sm font-bold text-slate-800">Risk Distribution</h3>
                        </div>
                        {Object.keys(analysis.categories).length > 0 ? (
                            <div className="space-y-3">
                                {Object.entries(analysis.categories).map(([cat, data]) => {
                                    const pct = Math.round((data.points / (analysis.totalRiskPoints || 1)) * 100);
                                    return (
                                        <div key={cat}>
                                            <div className="flex items-center justify-between mb-1">
                                                <span className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">{cat}</span>
                                                <span className="text-[10px] font-bold text-slate-400">{pct}%</span>
                                            </div>
                                            <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                                                <motion.div
                                                    initial={{ width: 0 }}
                                                    animate={{ width: `${pct}%` }}
                                                    transition={{ delay: 0.5, duration: 0.8, ease: 'easeOut' }}
                                                    className="h-full bg-gradient-to-r from-blue-500 to-indigo-500 rounded-full"
                                                />
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        ) : (
                            <div className="text-center py-6">
                                <CheckCircle2 className="w-8 h-8 text-emerald-300 mx-auto mb-2" />
                                <p className="text-[10px] font-bold text-slate-400 uppercase">Clean Profile</p>
                            </div>
                        )}
                    </div>

                    {/* Risk Stats Mini Cards */}
                    <div className="grid grid-cols-2 gap-3">
                        <div className="bg-white rounded-xl border border-slate-100 p-4 text-center shadow-sm">
                            <p className="text-[8px] font-bold text-slate-400 uppercase tracking-wider mb-1">Signals</p>
                            <p className="text-2xl font-black text-slate-800">{analysis.riskFactors.length}</p>
                        </div>
                        <div className="bg-white rounded-xl border border-slate-100 p-4 text-center shadow-sm">
                            <p className="text-[8px] font-bold text-slate-400 uppercase tracking-wider mb-1">Fields OK</p>
                            <p className="text-2xl font-black text-emerald-600">
                                {analysis.heatmap.filter(h => h.riskLevel === 'safe' || h.riskLevel === 'low').length}/{analysis.heatmap.length}
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </motion.div>
    );
}
