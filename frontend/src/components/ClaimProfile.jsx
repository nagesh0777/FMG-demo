
import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Clock,
    CheckCircle,
    CheckCircle2,
    XCircle,
    User,
    Building,
    FileText,
    DollarSign,
    Calendar,
    Shield,
    Download,
    Eye,
    Activity,
    AlertTriangle,
    ArrowLeft,
    Search,
    Scale,
    ShieldCheck,
    AlertCircle,
    Save,
    Trash2,
    Database,
    Table as TableIcon,
    Send,
    Building2,
    Heart,
    Stethoscope,
    FileCheck,
    BarChart3,
    GitCompare,
    BookOpen,
    TrendingUp,
    Scan,
    Layers,
    PieChart,
    Info,
    Fingerprint,
    Edit2,
    Plus,
    Check
} from 'lucide-react';
import { formService } from '../services/api';
import FraudRiskIntelligence from './FraudRiskIntelligence';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

// ============================================================
// Reusable Sub-Components
// ============================================================

const FieldValueDisplay = ({ field }) => {
    const isNotDetected = field.value === 'NOT_DETECTED' || !field.value;
    return (
        <span className={isNotDetected ? 'text-rose-400 italic text-xs' : 'text-slate-800 text-xs font-semibold'}>
            {field.value || 'NOT_DETECTED'}
        </span>
    );
};

const ConfidenceBadge = ({ score }) => {
    const pct = Math.round((score || 0) * 100);
    const cls = pct > 85 ? 'bg-emerald-50 text-emerald-600 border-emerald-200'
        : pct > 65 ? 'bg-amber-50 text-amber-600 border-amber-200'
            : 'bg-rose-50 text-rose-600 border-rose-200';
    return (
        <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[9px] font-bold border ${cls}`}>
            {pct}%
        </span>
    );
};

const CrossDocStatusBadge = ({ status }) => {
    const config = {
        MATCH: 'bg-emerald-100 text-emerald-700 border-emerald-200',
        MISMATCH: 'bg-rose-100 text-rose-700 border-rose-200',
        PARTIAL: 'bg-amber-100 text-amber-700 border-amber-200',
        NOT_AVAILABLE: 'bg-slate-100 text-slate-500 border-slate-200',
    };
    const cls = config[status] || config.NOT_AVAILABLE;
    return (
        <span className={`px-2.5 py-1 rounded-lg text-[9px] font-bold uppercase tracking-wider border ${cls}`}>
            {status || 'N/A'}
        </span>
    );
};

const SectionHeader = ({ icon: Icon, title, subtitle, badge, color = '#C62828' }) => (
    <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: `${color}15` }}>
                <Icon className="w-4 h-4" style={{ color }} />
            </div>
            <div>
                <h3 className="text-sm font-bold text-slate-800">{title}</h3>
                {subtitle && <p className="text-[10px] text-slate-400 mt-0.5">{subtitle}</p>}
            </div>
        </div>
        {badge && (
            <span className="px-3 py-1 rounded-full bg-slate-50 border border-slate-200 text-[9px] font-bold text-slate-500 uppercase tracking-wider">
                {badge}
            </span>
        )}
    </div>
);

// ============================================================
// Extraction Data Table
// ============================================================

const ReadOnlyExtractionTable = ({ title, fields, icon: Icon = TableIcon, color = '#C62828' }) => {
    if (!fields || fields.length === 0) return null;
    return (
        <div className="bg-white border border-slate-100 rounded-2xl overflow-hidden shadow-sm mb-6">
            <div className="px-6 py-3 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <Icon className="w-4 h-4" style={{ color }} />
                    <h3 className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">{title}</h3>
                </div>
                <span className="text-[9px] font-bold text-slate-400">{fields.length} fields</span>
            </div>
            <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="bg-white border-b border-slate-50">
                            <th className="px-6 py-3 text-[9px] font-bold text-slate-400 uppercase tracking-widest">Field</th>
                            <th className="px-6 py-3 text-[9px] font-bold text-slate-400 uppercase tracking-widest">Value</th>
                            <th className="px-6 py-3 text-[9px] font-bold text-slate-400 uppercase tracking-widest">Source</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                        {fields.map((f, i) => {
                            const isNotDetected = f.value === 'NOT_DETECTED' || !f.value;
                            return (
                                <tr key={i} className="hover:bg-slate-50/50 transition-colors">
                                    <td className="px-6 py-3">
                                        <p className="text-[10px] font-bold text-slate-500 uppercase tracking-tight">{f.key.replace(/_/g, ' ')}</p>
                                        <p className="text-[8px] text-slate-300 font-mono mt-0.5">{f.section}</p>
                                    </td>
                                    <td className="px-6 py-3 text-xs font-semibold text-slate-800">
                                        <span className={isNotDetected ? 'text-rose-400 italic' : 'text-slate-700'}>
                                            {f.value || 'NOT_DETECTED'}
                                        </span>
                                    </td>
                                    <td className="px-6 py-3 text-[9px] font-bold text-slate-400 uppercase truncate max-w-[150px]">
                                        {f.source || 'N/A'}
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

// ============================================================
// Main ClaimProfile Component
// ============================================================

const INSURANCE_TYPES = [
    { value: 'HEALTH', label: 'Health Insurance' },
    { value: 'AD_D', label: 'AD&D (Accidental Death & Dismemberment)' },
    { value: 'LIFE', label: 'Life Insurance' },
    { value: 'DISABILITY', label: 'Disability Insurance' },
    { value: 'CRITICAL_ILLNESS', label: 'Critical Illness' },
    { value: 'GROUP_HEALTH', label: 'Group Health' },
    { value: 'PERSONAL_ACCIDENT', label: 'Personal Accident' },
    { value: 'TRAVEL', label: 'Travel Insurance' },
    { value: 'OTHER', label: 'Other' },
];

const MANDATORY_FIELDS = ['patientName', 'policyNumber', 'hospitalName', 'admissionDate', 'diagnosis', 'claimedAmount', 'insuranceType'];

export default function ClaimProfile({ claimId, data, onBack, onSubmitToCarrier, isAdmin }) {
    const [activeTab, setActiveTab] = useState('overview');
    const [editMode, setEditMode] = useState(false);
    const [editedFields, setEditedFields] = useState({});
    const [customFields, setCustomFields] = useState([]);
    const [newFieldLabel, setNewFieldLabel] = useState('');
    const [newFieldValue, setNewFieldValue] = useState('');
    const [saveSuccess, setSaveSuccess] = useState(false);
    const [saveError, setSaveError] = useState(null);
    const [savingData, setSavingData] = useState(false);

    const claim = data?.data || data;
    const status = data?.status || claim?.status;
    const tpaRecommendation = data?.tpaRecommendation;
    const tpaRecommendationReason = data?.tpaRecommendationReason;
    const carrierFinalStatus = data?.carrierFinalStatus;
    const carrierReasonCode = data?.carrierReasonCode;
    const carrierReasonMessage = data?.carrierReasonMessage;
    const carrierDecisionDate = data?.carrierDecisionDate;
    const assignedCarrier = data?.assignedCarrier;

    // ─── Parse structured JSON ───
    const structured = useMemo(() => {
        const raw = claim?.structuredJson;
        if (!raw) return null;
        try {
            let json = raw;
            if (typeof json === 'string') {
                try { json = JSON.parse(json); } catch (e) { }
                if (typeof json === 'string') { try { json = JSON.parse(json); } catch (e) { } }
            }
            return json;
        } catch (e) {
            console.error(e);
            return null;
        }
    }, [claim?.structuredJson]);

    // ─── Extract all fields with metadata ───
    const processedData = useMemo(() => {
        if (!structured) return [];
        const allItems = [];
        const sections = ['claim_metadata', 'customer_details', 'hospitalization_details', 'financial_details'];

        sections.forEach(section => {
            const data = structured[section];
            if (data && typeof data === 'object') {
                Object.keys(data).forEach(key => {
                    const field = data[key];
                    if (field && typeof field === 'object' && field.value !== undefined) {
                        allItems.push({
                            section, key, value: field.value,
                            confidence: field.confidence_score || 0,
                            source: field.source_document || 'N/A'
                        });
                    }
                });
            }
        });
        return allItems;
    }, [structured]);

    // ─── Group by source document ───
    const tablesBySource = useMemo(() => {
        const groups = {};
        processedData.forEach(item => {
            const src = item.source || 'UNCLASSIFIED';
            if (!groups[src]) groups[src] = [];
            groups[src].push(item);
        });
        return groups;
    }, [processedData]);

    // ─── Analysis Reports ───
    const analysisReports = structured?.analysis_reports || {};
    const claimFormReport = analysisReports.claim_form_report || {};
    const hospitalDocReport = analysisReports.hospital_doc_report || {};
    const crossDocReport = analysisReports.cross_document_report || {};
    const extractionSummary = structured?.extraction_summary || {};
    const rawCarrierSummary = structured?.carrier_summary;
    const carrierSummary = typeof rawCarrierSummary === 'string' ? rawCarrierSummary
        : (rawCarrierSummary?.narrative || rawCarrierSummary?.summary || rawCarrierSummary?.text || '');
    const discoveredDocs = Array.isArray(structured?.document_discovery) ? structured.document_discovery : [];

    // ─── Quick Stats (from structured JSON) ───
    const quickStats = useMemo(() => {
        if (!structured) return {};
        const getVal = (section, key) => {
            const s = structured[section];
            if (!s || !s[key]) return null;
            return typeof s[key] === 'object' ? s[key].value : s[key];
        };
        return {
            patientName: getVal('customer_details', 'patient_name') || getVal('customer_details', 'customer_name'),
            hospitalName: getVal('hospitalization_details', 'hospital_name'),
            diagnosis: getVal('hospitalization_details', 'diagnosis'),
            admissionDate: getVal('hospitalization_details', 'admission_date'),
            dischargeDate: getVal('hospitalization_details', 'discharge_date'),
            policyNumber: getVal('claim_metadata', 'policy_number'),
            carrierName: getVal('claim_metadata', 'carrier_name'),
            claimedAmount: getVal('financial_details', 'claimed_amount'),
            billAmount: getVal('financial_details', 'final_bill_amount'),
        };
    }, [structured]);

    // ─── Flat DB fields from the API response ───
    const dbFields = useMemo(() => {
        if (!claim) return {};
        return {
            patientName: claim.patientName,
            customerName: claim.customerName,
            gender: claim.gender,
            age: claim.age,
            mobileNumber: claim.mobileNumber,
            emailId: claim.emailId,
            memberId: claim.memberId,
            patientAddress: claim.patientAddress,
            relationshipToPolicyholder: claim.relationshipToPolicyholder,
            policyNumber: claim.policyNumber,
            policyId: claim.policyId,
            policyName: claim.policyName,
            policyType: claim.policyType,
            carrierName: claim.carrierName,
            claimType: claim.claimType,
            coverageStartDate: claim.coverageStartDate,
            coverageEndDate: claim.coverageEndDate,
            sumInsured: claim.sumInsured,
            hospitalName: claim.hospitalName,
            admissionDate: claim.admissionDate,
            dischargeDate: claim.dischargeDate,
            diagnosis: claim.diagnosis,
            treatmentType: claim.treatmentType,
            treatingDoctor: claim.treatingDoctor,
            roomType: claim.roomType,
            billNumber: claim.billNumber,
            billDate: claim.billDate,
            claimedAmount: claim.claimedAmount,
            finalBillAmount: claim.finalBillAmount,
            taxDeductions: claim.taxDeductions,
            netPayable: claim.netPayable,
            recommendedPayableAmount: claim.recommendedPayableAmount,
        };
    }, [claim]);

    // ─── PDF Export — Full Customer Records ───
    const exportFullPDF = () => {
        try {
            const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

            // Helper to get field value (edited > structured > db)
            const getField = (key) => {
                const camelKey = key.replace(/(_\w)/g, m => m[1].toUpperCase());
                if (editedFields[camelKey]) return editedFields[camelKey];
                const fromStruct = processedData.find(f => f.key === key);
                return fromStruct?.value || dbFields[camelKey] || null;
            };

            // ═══ COVER ═══
            doc.setFillColor(17, 24, 39);
            doc.rect(0, 0, 210, 50, 'F');
            doc.setTextColor(255, 255, 255);
            doc.setFontSize(18);
            doc.setFont('helvetica', 'bold');
            doc.text('FMG INSURANCE — CLAIM RECORD', 15, 16);
            doc.setFontSize(10);
            doc.text(`Claim ID: CLM-${String(claimId).padStart(5, '0')}`, 15, 25);
            doc.text(`Status: ${status || 'N/A'}`, 120, 25);
            doc.text(`Patient: ${getField('patient_name') || getField('customer_name') || 'N/A'}`, 15, 33);
            doc.text(`Hospital: ${getField('hospital_name') || 'N/A'}`, 15, 40);
            doc.text(`Generated: ${new Date().toLocaleString()}`, 120, 33);
            const insType = editedFields.insuranceType || '';
            if (insType) doc.text(`Insurance: ${INSURANCE_TYPES.find(t => t.value === insType)?.label || insType}`, 120, 40);
            doc.setTextColor(0, 0, 0);

            let y = 58;

            const addSection = (title, data) => {
                const rows = data.filter(([, v]) => v && v !== 'NOT_DETECTED' && v !== 'null' && v !== 'undefined');
                if (rows.length === 0) return;
                if (y > 250) { doc.addPage(); y = 20; }
                doc.setFontSize(11);
                doc.setFont('helvetica', 'bold');
                doc.setTextColor(198, 40, 40);
                doc.text(title, 15, y);
                doc.setTextColor(0, 0, 0);
                y += 2;
                const result = autoTable(doc, {
                    startY: y,
                    head: [['Field', 'Value']],
                    body: rows,
                    theme: 'striped',
                    headStyles: { fillColor: [17, 24, 39], fontSize: 8 },
                    styles: { fontSize: 8, cellPadding: 2 },
                    columnStyles: { 0: { fontStyle: 'bold', cellWidth: 55 } },
                    margin: { left: 15, right: 15 },
                });
                y = (result?.finalY || doc.lastAutoTable?.finalY || y + 20) + 8;
            };

            addSection('CUSTOMER / PATIENT DETAILS', [
                ['Patient Name', getField('patient_name') || getField('customer_name')],
                ['Gender', getField('gender')],
                ['Age', getField('age')],
                ['Mobile Number', getField('mobile_number')],
                ['Email ID', getField('email_id')],
                ['Member ID', getField('member_id')],
                ['Address', getField('patient_address')],
                ['Relationship', getField('relationship_to_policyholder')],
            ]);

            const insLabel = insType ? (INSURANCE_TYPES.find(t => t.value === insType)?.label || insType) : null;
            addSection('POLICY & COVERAGE', [
                ['Insurance Type', insLabel],
                ['Policy Number', getField('policy_number')],
                ['Policy ID', getField('policy_id')],
                ['Policy Name', getField('policy_name')],
                ['Policy Type', getField('policy_type')],
                ['Carrier Name', getField('carrier_name')],
                ['Claim Type', getField('claim_type')],
                ['Coverage Start', getField('coverage_start_date')],
                ['Coverage End', getField('coverage_end_date')],
                ['Sum Insured', getField('sum_insured')],
            ]);

            addSection('HOSPITALIZATION DETAILS', [
                ['Hospital Name', getField('hospital_name')],
                ['Admission Date', getField('admission_date')],
                ['Discharge Date', getField('discharge_date')],
                ['Diagnosis', getField('diagnosis')],
                ['Treatment Type', getField('treatment_type')],
                ['Treating Doctor', getField('treating_doctor')],
                ['Room Type', getField('room_type')],
                ['Bill Number', getField('bill_number')],
                ['Bill Date', getField('bill_date')],
            ]);

            addSection('FINANCIAL DETAILS', [
                ['Claimed Amount', getField('claimed_amount')],
                ['Final Bill Amount', getField('final_bill_amount')],
                ['Tax / Deductions', getField('tax_deductions')],
                ['Net Payable', getField('net_payable')],
                ['Recommended Payable', dbFields.recommendedPayableAmount],
            ]);

            // Custom Fields
            if (customFields.length > 0) {
                addSection('ADDITIONAL FIELDS', customFields.map(cf => [cf.label, cf.value]));
            }

            // TPA Recommendation
            if (tpaRecommendation) {
                addSection('TPA RECOMMENDATION', [
                    ['Recommendation', tpaRecommendation],
                    ['Reason', tpaRecommendationReason],
                ]);
            }

            // Carrier Decision
            if (carrierFinalStatus) {
                addSection('CARRIER DECISION', [
                    ['Decision', carrierFinalStatus],
                    ['Reason Code', carrierReasonCode],
                    ['Message', carrierReasonMessage],
                    ['Decision Date', carrierDecisionDate],
                ]);
            }

            // Validation Rules
            let rules = null;
            try { rules = JSON.parse(claim?.validationResults || '[]'); } catch { }
            if (rules && rules.length > 0) {
                if (y > 240) { doc.addPage(); y = 20; }
                doc.setFontSize(11);
                doc.setFont('helvetica', 'bold');
                doc.setTextColor(198, 40, 40);
                doc.text('VALIDATION RULES', 15, y);
                doc.setTextColor(0, 0, 0);
                y += 2;
                const ruleResult = autoTable(doc, {
                    startY: y,
                    head: [['Rule', 'Description', 'Result']],
                    body: rules.map(r => [r.label || r.id, r.desc, r.check]),
                    theme: 'striped',
                    headStyles: { fillColor: [17, 24, 39], fontSize: 7 },
                    styles: { fontSize: 7 },
                    margin: { left: 15, right: 15 },
                });
                y = (ruleResult?.finalY || doc.lastAutoTable?.finalY || y + 20) + 8;
            }

            // Carrier Summary
            if (carrierSummary) {
                if (y > 240) { doc.addPage(); y = 20; }
                doc.setFontSize(11);
                doc.setFont('helvetica', 'bold');
                doc.setTextColor(198, 40, 40);
                doc.text('CARRIER SUMMARY', 15, y);
                y += 6;
                doc.setFontSize(8);
                doc.setFont('helvetica', 'normal');
                doc.setTextColor(0, 0, 0);
                const lines = doc.splitTextToSize(carrierSummary, 180);
                doc.text(lines, 15, y);
            }

            doc.save(`ClaimReport_CLM-${String(claimId).padStart(5, '0')}.pdf`);
        } catch (err) {
            console.error('PDF generation failed:', err);
            alert('PDF generation failed. Please try again.');
        }
    };


    if (!data) return null;

    const StatusBadge = ({ status }) => {
        const config = {
            APPROVED: { cls: 'bg-emerald-100 text-emerald-700' },
            REJECTED: { cls: 'bg-rose-100 text-rose-700' },
            MANUAL_REVIEW: { cls: 'bg-amber-100 text-amber-700' },
            PENDING_REVIEW: { cls: 'bg-blue-100 text-blue-700' },
            SUBMITTED_TO_CARRIER: { cls: 'bg-purple-100 text-purple-700' },
            PENDING_CARRIER_DECISION: { cls: 'bg-orange-100 text-orange-700' },
            CARRIER_APPROVED: { cls: 'bg-emerald-100 text-emerald-700' },
            CARRIER_REJECTED: { cls: 'bg-rose-100 text-rose-700' },
            OVERRIDDEN: { cls: 'bg-yellow-100 text-yellow-700' },
        };
        const c = config[status] || { cls: 'bg-gray-100 text-gray-600' };
        return <span className={`${c.cls} px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest`}>{status}</span>;
    };

    // ─── Tabs ───
    const tabs = [
        { key: 'overview', label: 'Overview', icon: Layers },
        { key: 'customer-records', label: 'Customer Records', icon: User },
        { key: 'data', label: 'Extracted Data', icon: TableIcon },
        { key: 'cross-doc', label: 'Cross-Doc Analysis', icon: GitCompare },
        { key: 'reports', label: 'Analysis Reports', icon: BarChart3 },
        { key: 'carrier-summary', label: 'Carrier Summary', icon: BookOpen },
        { key: 'fraud-risk', label: 'Fraud Intelligence', icon: Fingerprint },
        { key: 'json', label: 'Raw JSON', icon: Database },
        { key: 'validation', label: 'Validation', icon: ShieldCheck },
    ];

    return (
        <div className="h-full flex flex-col">
            {/* ═══════════ HEADER ═══════════ */}
            <div className="bg-white border-b border-gray-200 px-8 py-5 flex items-center justify-between sticky top-0 z-20 shadow-sm">
                <div className="flex items-center gap-6">
                    <button onClick={onBack} className="p-2 hover:bg-gray-50 rounded-lg transition-colors text-gray-400 hover:text-gray-600">
                        <ArrowLeft className="w-5 h-5" />
                    </button>
                    <div>
                        <div className="flex items-center gap-3 mb-1">
                            <h1 className="text-xl font-bold text-gray-800">CLM-{String(claimId).padStart(5, '0')}</h1>
                            <StatusBadge status={status} />
                        </div>
                        <p className="text-xs text-gray-500 flex items-center gap-2">
                            <Activity className="w-3 h-3 text-red-600" />
                            {processedData.length} Extracted Fields
                            {assignedCarrier && (
                                <span className="flex items-center gap-1 ml-2 text-purple-600">
                                    <Building2 size={12} /> {assignedCarrier}
                                </span>
                            )}
                        </p>
                    </div>
                </div>
                <div className="flex gap-3">
                    {onSubmitToCarrier && ['PENDING_REVIEW', 'APPROVED', 'MANUAL_REVIEW', 'COMPLETED'].includes(status) && !assignedCarrier && (
                        <button onClick={onSubmitToCarrier}
                            className="flex items-center gap-2 px-4 py-2 rounded-lg text-white text-xs font-semibold"
                            style={{ background: 'linear-gradient(135deg, #7c3aed, #a78bfa)' }}>
                            <Send size={14} /> Submit to Carrier
                        </button>
                    )}
                    <button onClick={exportFullPDF} className="flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-200 text-gray-600 text-xs font-medium hover:bg-gray-50">
                        <Download className="w-4 h-4" /> Download Report
                    </button>
                </div>
            </div>

            {/* Carrier & TPA Status Bar */}
            {(tpaRecommendation || carrierFinalStatus) && (
                <div className="bg-white border-b border-gray-200 px-8 py-3">
                    <div className="flex items-center gap-6 text-xs">
                        {tpaRecommendation && (
                            <div className="flex items-center gap-2">
                                <Shield size={14} className="text-gray-400" />
                                <span className="text-gray-500">TPA Rec:</span>
                                <span className={`font-bold ${tpaRecommendation === 'APPROVE' ? 'text-emerald-700' : tpaRecommendation === 'REJECT' ? 'text-rose-700' : 'text-amber-700'}`}>
                                    {tpaRecommendation}
                                </span>
                                {tpaRecommendationReason && (
                                    <span className="text-gray-400 ml-2 truncate max-w-[300px]">— {tpaRecommendationReason}</span>
                                )}
                            </div>
                        )}
                        {carrierFinalStatus && (
                            <div className="flex items-center gap-2 ml-auto">
                                <Building2 size={14} className="text-gray-400" />
                                <span className="text-gray-500">Carrier:</span>
                                <span className={`font-bold ${carrierFinalStatus === 'APPROVED' ? 'text-emerald-700' : 'text-rose-700'}`}>
                                    {carrierFinalStatus}
                                </span>
                                {carrierReasonCode && <span className="text-gray-400">({carrierReasonCode})</span>}
                                {carrierReasonMessage && <span className="text-gray-400 truncate max-w-[200px]">— {carrierReasonMessage}</span>}
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* ═══════════ TABS ═══════════ */}
            <div className="bg-white border-b border-gray-200 px-8 flex items-center gap-1 overflow-x-auto">
                {tabs.map(tab => (
                    <button
                        key={tab.key}
                        onClick={() => setActiveTab(tab.key)}
                        className={`py-3 px-4 text-[10px] font-bold uppercase tracking-wider border-b-2 transition-all flex items-center gap-2 whitespace-nowrap ${activeTab === tab.key ? 'border-red-600 text-red-600' : 'border-transparent text-gray-400 hover:text-gray-600'
                            }`}
                    >
                        <tab.icon className="w-3.5 h-3.5" /> {tab.label}
                    </button>
                ))}
            </div>

            {/* ═══════════ CONTENT ═══════════ */}
            <div className="flex-1 overflow-y-auto p-8">
                <div className="max-w-7xl mx-auto pb-20">
                    <AnimatePresence mode="wait">

                        {/* ═══ TAB: OVERVIEW ═══ */}
                        {activeTab === 'overview' && (
                            <motion.div key="overview" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-6">

                                {/* Quick Stats Grid */}
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                    {[
                                        { label: 'Patient', value: quickStats.patientName, icon: User, color: '#2563eb' },
                                        { label: 'Hospital', value: quickStats.hospitalName, icon: Building, color: '#7c3aed' },
                                        { label: 'Diagnosis', value: quickStats.diagnosis, icon: Stethoscope, color: '#dc2626' },
                                        { label: 'Policy No.', value: quickStats.policyNumber, icon: Shield, color: '#059669' },
                                        { label: 'Admission', value: quickStats.admissionDate, icon: Calendar, color: '#d97706' },
                                        { label: 'Discharge', value: quickStats.dischargeDate, icon: Calendar, color: '#0891b2' },
                                        { label: 'Claimed Amount', value: quickStats.claimedAmount, icon: DollarSign, color: '#ea580c' },
                                        { label: 'Bill Amount', value: quickStats.billAmount, icon: DollarSign, color: '#16a34a' },
                                    ].map((stat, i) => (
                                        <div key={i} className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm hover:shadow-md transition-all">
                                            <div className="flex items-center gap-2 mb-2">
                                                <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: `${stat.color}12` }}>
                                                    <stat.icon className="w-3.5 h-3.5" style={{ color: stat.color }} />
                                                </div>
                                                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">{stat.label}</span>
                                            </div>
                                            <p className={`text-sm font-bold truncate ${stat.value && stat.value !== 'NOT_DETECTED' ? 'text-slate-800' : 'text-rose-400 italic'}`}>
                                                {stat.value || 'NOT_DETECTED'}
                                            </p>
                                        </div>
                                    ))}
                                </div>

                                {/* Extraction Summary Bar */}
                                {extractionSummary.total_fields > 0 && (
                                    <div className="bg-slate-900 rounded-2xl p-6 text-white">
                                        <div className="flex items-center justify-between mb-4">
                                            <div className="flex items-center gap-3">
                                                <Scan className="w-5 h-5 text-blue-400" />
                                                <h3 className="text-sm font-bold">Extraction Summary</h3>
                                            </div>
                                            <span className={`px-3 py-1 rounded-full text-[9px] font-bold uppercase ${extractionSummary.confidence_level === 'HIGH' ? 'bg-emerald-500/20 text-emerald-400' :
                                                extractionSummary.confidence_level === 'MEDIUM' ? 'bg-amber-500/20 text-amber-400' : 'bg-rose-500/20 text-rose-400'
                                                }`}>
                                                {extractionSummary.confidence_level}
                                            </span>
                                        </div>
                                        <div className="grid grid-cols-3 gap-6">
                                            <div>
                                                <p className="text-[10px] text-white/40 uppercase tracking-wider">Total Fields</p>
                                                <p className="text-2xl font-bold text-white">{extractionSummary.total_fields}</p>
                                            </div>
                                            <div>
                                                <p className="text-[10px] text-white/40 uppercase tracking-wider">Detected</p>
                                                <p className="text-2xl font-bold text-emerald-400">{extractionSummary.detected_fields}</p>
                                            </div>
                                            <div>
                                                <p className="text-[10px] text-white/40 uppercase tracking-wider">Missing</p>
                                                <p className="text-2xl font-bold text-rose-400">{(extractionSummary.undetected_fields || []).length}</p>
                                            </div>
                                        </div>
                                        {extractionSummary.undetected_fields && extractionSummary.undetected_fields.length > 0 && (
                                            <div className="mt-4 pt-4 border-t border-white/10">
                                                <p className="text-[9px] text-white/40 uppercase tracking-wider mb-2">Missing Fields</p>
                                                <div className="flex flex-wrap gap-1.5">
                                                    {extractionSummary.undetected_fields.map((f, i) => (
                                                        <span key={i} className="px-2 py-0.5 rounded bg-rose-500/15 text-rose-300 text-[9px] font-medium">
                                                            {f.replace(/_/g, ' ')}
                                                        </span>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}

                                {/* Cross-Document Consistency Score */}
                                {crossDocReport.overall_consistency_score !== undefined && (
                                    <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
                                        <SectionHeader icon={GitCompare} title="Cross-Document Consistency" subtitle="Automated verification across uploaded documents" color="#7c3aed" />
                                        <div className="flex items-center gap-8">
                                            <div className="relative w-24 h-24">
                                                <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                                                    <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                                                        fill="none" stroke="#e2e8f0" strokeWidth="3" />
                                                    <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                                                        fill="none"
                                                        stroke={crossDocReport.overall_consistency_score > 80 ? '#059669' : crossDocReport.overall_consistency_score > 50 ? '#d97706' : '#dc2626'}
                                                        strokeWidth="3"
                                                        strokeDasharray={`${crossDocReport.overall_consistency_score}, 100`} />
                                                </svg>
                                                <div className="absolute inset-0 flex items-center justify-center">
                                                    <span className="text-lg font-bold text-slate-800">{Math.round(crossDocReport.overall_consistency_score)}%</span>
                                                </div>
                                            </div>
                                            <div className="flex-1">
                                                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                                                    {crossDocReport.comparisons && Object.entries(crossDocReport.comparisons).map(([key, val]) => (
                                                        <div key={key} className="flex items-center justify-between bg-slate-50 rounded-lg px-3 py-2">
                                                            <span className="text-[10px] font-semibold text-slate-600 uppercase">{key.replace(/_/g, ' ')}</span>
                                                            <CrossDocStatusBadge status={val?.status} />
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* Carrier Summary Preview */}
                                {carrierSummary && carrierSummary !== 'Carrier summary could not be generated — awaiting complete document data.' && (
                                    <div className="bg-gradient-to-br from-slate-50 to-blue-50/30 rounded-2xl border border-blue-100/50 p-6">
                                        <SectionHeader icon={BookOpen} title="Carrier Summary" subtitle="AI-generated professional claim narrative" color="#2563eb" />
                                        <p className="text-sm text-slate-600 leading-relaxed">{carrierSummary}</p>
                                    </div>
                                )}
                            </motion.div>
                        )}


                        {/* ═══ TAB: CUSTOMER RECORDS ═══ */}
                        {activeTab === 'customer-records' && (
                            <motion.div key="customer-records" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-6">
                                <div className="flex items-center justify-between">
                                    <SectionHeader icon={User} title="Complete Customer Records" subtitle="Enterprise-grade claim data — editable fields" color="#1e40af" badge="FULL RECORD" />
                                    <div className="flex gap-2">
                                        {editMode ? (
                                            <>
                                                <button onClick={() => { setEditMode(false); setEditedFields({}); setSaveSuccess(false); }}
                                                    className="px-4 py-2 rounded-lg border border-gray-200 text-gray-500 text-xs font-semibold hover:bg-gray-50">Cancel</button>
                                                <button onClick={async () => {
                                                    if (Object.keys(editedFields).length === 0) {
                                                        setSaveSuccess(true); setTimeout(() => setSaveSuccess(false), 3000);
                                                        setEditMode(false);
                                                        return;
                                                    }
                                                    setSavingData(true); setSaveError(null);
                                                    try {
                                                        await formService.updateData(claimId, editedFields);
                                                        setSaveSuccess(true);
                                                        setEditMode(false);
                                                        setTimeout(() => setSaveSuccess(false), 3000);
                                                    } catch (err) {
                                                        setSaveError(err?.response?.data?.error || 'Failed to save changes');
                                                        setTimeout(() => setSaveError(null), 5000);
                                                    } finally {
                                                        setSavingData(false);
                                                    }
                                                }}
                                                    disabled={savingData}
                                                    className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 flex items-center gap-1.5 disabled:opacity-50">
                                                    {savingData ? (
                                                        <><span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Saving...</>
                                                    ) : (
                                                        <><Save size={14} /> Save Changes</>
                                                    )}
                                                </button>
                                            </>
                                        ) : (
                                            <button onClick={() => setEditMode(true)}
                                                className="px-4 py-2 rounded-lg border border-blue-200 text-blue-600 text-xs font-semibold hover:bg-blue-50 flex items-center gap-1.5">
                                                <Edit2 size={14} /> Edit Fields
                                            </button>
                                        )}
                                    </div>
                                </div>

                                {saveSuccess && (
                                    <div className="flex items-center gap-2 px-4 py-3 bg-emerald-50 border border-emerald-200 rounded-xl">
                                        <Check size={16} className="text-emerald-600" />
                                        <span className="text-sm font-medium text-emerald-700">Changes saved successfully to database</span>
                                    </div>
                                )}

                                {saveError && (
                                    <div className="flex items-center gap-2 px-4 py-3 bg-red-50 border border-red-200 rounded-xl">
                                        <AlertTriangle size={16} className="text-red-600" />
                                        <span className="text-sm font-medium text-red-700">{saveError}</span>
                                    </div>
                                )}

                                {(() => {
                                    const getF = (key) => {
                                        const fromStruct = processedData.find(f => f.key === key);
                                        const camelKey = key.replace(/(_\w)/g, m => m[1].toUpperCase());
                                        return editedFields[camelKey] !== undefined ? editedFields[camelKey] : (fromStruct?.value || dbFields[camelKey] || null);
                                    };
                                    const getEditable = (camelKey) => editedFields[camelKey] !== undefined ? editedFields[camelKey] : (dbFields[camelKey] || '');
                                    const setField = (camelKey, val) => setEditedFields(prev => ({ ...prev, [camelKey]: val }));
                                    const isMandatory = (camelKey) => MANDATORY_FIELDS.includes(camelKey);

                                    const renderField = (label, camelKey, snakeKey, type = 'text') => {
                                        const value = snakeKey ? getF(snakeKey) : getEditable(camelKey);
                                        const isEmpty = !value || value === 'NOT_DETECTED';
                                        const required = isMandatory(camelKey);
                                        const missing = required && isEmpty;

                                        if (editMode) {
                                            if (type === 'select-insurance') {
                                                return (
                                                    <div className={`flex items-center px-6 py-3 ${missing ? 'bg-rose-50/30' : 'hover:bg-slate-50/50'} transition-colors`}>
                                                        <div className="w-1/3">
                                                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                                                                {label} {required && <span className="text-rose-500">*</span>}
                                                            </span>
                                                        </div>
                                                        <div className="w-2/3">
                                                            <select value={getEditable(camelKey) || ''} onChange={(e) => setField(camelKey, e.target.value)}
                                                                className={`w-full px-3 py-1.5 rounded-lg border text-sm font-medium focus:ring-2 focus:ring-blue-100 outline-none ${missing ? 'border-rose-300 bg-rose-50' : 'border-gray-200 bg-white'}`}>
                                                                <option value="">Select Insurance Type...</option>
                                                                {INSURANCE_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                                                            </select>
                                                        </div>
                                                    </div>
                                                );
                                            }
                                            return (
                                                <div className={`flex items-center px-6 py-3 ${missing ? 'bg-rose-50/30' : 'hover:bg-slate-50/50'} transition-colors`}>
                                                    <div className="w-1/3">
                                                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                                                            {label} {required && <span className="text-rose-500">*</span>}
                                                        </span>
                                                    </div>
                                                    <div className="w-2/3">
                                                        <input type="text" value={snakeKey ? (getF(snakeKey) || '') : getEditable(camelKey)}
                                                            onChange={(e) => setField(camelKey, e.target.value)}
                                                            placeholder={missing ? 'Required — please fill in' : ''}
                                                            className={`w-full px-3 py-1.5 rounded-lg border text-sm font-medium focus:ring-2 focus:ring-blue-100 outline-none ${missing ? 'border-rose-300 bg-rose-50 placeholder:text-rose-300' : 'border-gray-200 bg-white'}`} />
                                                    </div>
                                                </div>
                                            );
                                        }
                                        return (
                                            <div className={`flex items-center px-6 py-3 ${missing ? 'bg-rose-50/30' : 'hover:bg-slate-50/50'} transition-colors`}>
                                                <div className="w-1/3">
                                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                                                        {label} {required && <span className="text-rose-500">*</span>}
                                                    </span>
                                                </div>
                                                <div className="w-2/3">
                                                    {missing ? (
                                                        <span className="text-sm text-rose-400 italic flex items-center gap-1.5">
                                                            <AlertCircle size={12} /> {required ? 'REQUIRED — Click Edit to fill' : 'NOT DETECTED'}
                                                        </span>
                                                    ) : (
                                                        <span className="text-sm font-semibold text-slate-800">{value}</span>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    };

                                    const sections = [
                                        {
                                            title: 'Customer / Patient Details', color: '#2563eb', icon: User,
                                            fields: [
                                                { label: 'Patient Name', camelKey: 'patientName', snakeKey: 'patient_name' },
                                                { label: 'Customer Name', camelKey: 'customerName', snakeKey: 'customer_name' },
                                                { label: 'Gender', camelKey: 'gender', snakeKey: 'gender' },
                                                { label: 'Age', camelKey: 'age', snakeKey: 'age' },
                                                { label: 'Mobile Number', camelKey: 'mobileNumber', snakeKey: 'mobile_number' },
                                                { label: 'Email ID', camelKey: 'emailId', snakeKey: 'email_id' },
                                                { label: 'Member ID', camelKey: 'memberId', snakeKey: 'member_id' },
                                                { label: 'Address', camelKey: 'patientAddress', snakeKey: 'patient_address' },
                                                { label: 'Relationship', camelKey: 'relationshipToPolicyholder', snakeKey: 'relationship_to_policyholder' },
                                            ]
                                        },
                                        {
                                            title: 'Policy & Coverage', color: '#059669', icon: Shield,
                                            fields: [
                                                { label: 'Insurance Type', camelKey: 'insuranceType', snakeKey: null, type: 'select-insurance' },
                                                { label: 'Policy Number', camelKey: 'policyNumber', snakeKey: 'policy_number' },
                                                { label: 'Policy ID', camelKey: 'policyId', snakeKey: 'policy_id' },
                                                { label: 'Policy Name', camelKey: 'policyName', snakeKey: 'policy_name' },
                                                { label: 'Policy Type', camelKey: 'policyType', snakeKey: 'policy_type' },
                                                { label: 'Carrier Name', camelKey: 'carrierName', snakeKey: 'carrier_name' },
                                                { label: 'Claim Type', camelKey: 'claimType', snakeKey: 'claim_type' },
                                                { label: 'Coverage Start', camelKey: 'coverageStartDate', snakeKey: 'coverage_start_date' },
                                                { label: 'Coverage End', camelKey: 'coverageEndDate', snakeKey: 'coverage_end_date' },
                                                { label: 'Sum Insured', camelKey: 'sumInsured', snakeKey: 'sum_insured' },
                                            ]
                                        },
                                        {
                                            title: 'Hospitalization Details', color: '#dc2626', icon: Building,
                                            fields: [
                                                { label: 'Hospital Name', camelKey: 'hospitalName', snakeKey: 'hospital_name' },
                                                { label: 'Admission Date', camelKey: 'admissionDate', snakeKey: 'admission_date' },
                                                { label: 'Discharge Date', camelKey: 'dischargeDate', snakeKey: 'discharge_date' },
                                                { label: 'Diagnosis', camelKey: 'diagnosis', snakeKey: 'diagnosis' },
                                                { label: 'Treatment Type', camelKey: 'treatmentType', snakeKey: 'treatment_type' },
                                                { label: 'Treating Doctor', camelKey: 'treatingDoctor', snakeKey: 'treating_doctor' },
                                                { label: 'Room Type', camelKey: 'roomType', snakeKey: 'room_type' },
                                                { label: 'Bill Number', camelKey: 'billNumber', snakeKey: 'bill_number' },
                                                { label: 'Bill Date', camelKey: 'billDate', snakeKey: 'bill_date' },
                                            ]
                                        },
                                        {
                                            title: 'Financial Details', color: '#d97706', icon: DollarSign,
                                            fields: [
                                                { label: 'Claimed Amount', camelKey: 'claimedAmount', snakeKey: 'claimed_amount' },
                                                { label: 'Final Bill Amount', camelKey: 'finalBillAmount', snakeKey: 'final_bill_amount' },
                                                { label: 'Tax / Deductions', camelKey: 'taxDeductions', snakeKey: 'tax_deductions' },
                                                { label: 'Net Payable', camelKey: 'netPayable', snakeKey: 'net_payable' },
                                                { label: 'Recommended Payable', camelKey: 'recommendedPayableAmount', snakeKey: null },
                                            ]
                                        },
                                    ];

                                    const missingMandatory = MANDATORY_FIELDS.filter(key => {
                                        const snakeKey = key.replace(/([A-Z])/g, '_$1').toLowerCase();
                                        const val = editedFields[key] || dbFields[key] || processedData.find(f => f.key === snakeKey)?.value;
                                        return !val || val === 'NOT_DETECTED';
                                    });

                                    return (
                                        <>
                                            {missingMandatory.length > 0 && !editMode && (
                                                <div className="flex items-start gap-3 px-5 py-4 bg-amber-50 border border-amber-200 rounded-xl">
                                                    <AlertTriangle size={18} className="text-amber-600 mt-0.5 shrink-0" />
                                                    <div>
                                                        <p className="text-sm font-semibold text-amber-800">{missingMandatory.length} mandatory field(s) missing</p>
                                                        <p className="text-xs text-amber-600 mt-0.5">Click "Edit Fields" to fill in: {missingMandatory.map(k => k.replace(/([A-Z])/g, ' $1').trim()).join(', ')}</p>
                                                    </div>
                                                </div>
                                            )}

                                            {sections.map((section, si) => (
                                                <div key={si} className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
                                                    <div className="px-6 py-3 bg-slate-50 border-b border-slate-100 flex items-center gap-3">
                                                        <section.icon className="w-4 h-4" style={{ color: section.color }} />
                                                        <h3 className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">{section.title}</h3>
                                                    </div>
                                                    <div className="divide-y divide-slate-50">
                                                        {section.fields.map((field, fi) => (
                                                            <React.Fragment key={fi}>
                                                                {renderField(field.label, field.camelKey, field.snakeKey, field.type)}
                                                            </React.Fragment>
                                                        ))}
                                                    </div>
                                                </div>
                                            ))}

                                            {/* Custom Fields */}
                                            {customFields.length > 0 && (
                                                <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
                                                    <div className="px-6 py-3 bg-slate-50 border-b border-slate-100 flex items-center gap-3">
                                                        <Plus className="w-4 h-4 text-violet-600" />
                                                        <h3 className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">Custom Fields</h3>
                                                    </div>
                                                    <div className="divide-y divide-slate-50">
                                                        {customFields.map((cf, i) => (
                                                            <div key={i} className="flex items-center px-6 py-3 hover:bg-slate-50/50 transition-colors">
                                                                <div className="w-1/3">
                                                                    <span className="text-[10px] font-bold text-violet-400 uppercase tracking-wider">{cf.label}</span>
                                                                </div>
                                                                <div className="w-2/3 flex items-center gap-2">
                                                                    {editMode ? (
                                                                        <input type="text" value={cf.value} onChange={(e) => {
                                                                            const updated = [...customFields]; updated[i].value = e.target.value; setCustomFields(updated);
                                                                        }} className="w-full px-3 py-1.5 rounded-lg border border-gray-200 text-sm font-medium focus:ring-2 focus:ring-blue-100 outline-none" />
                                                                    ) : (
                                                                        <span className="text-sm font-semibold text-slate-800">{cf.value || '—'}</span>
                                                                    )}
                                                                    {editMode && (
                                                                        <button onClick={() => setCustomFields(prev => prev.filter((_, idx) => idx !== i))}
                                                                            className="p-1 rounded hover:bg-rose-50 text-rose-400 hover:text-rose-600"><Trash2 size={14} /></button>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}

                                            {/* Add Custom Field */}
                                            <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-5">
                                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-3">Add Custom Field</p>
                                                <div className="flex gap-3">
                                                    <input type="text" value={newFieldLabel} onChange={(e) => setNewFieldLabel(e.target.value)}
                                                        placeholder="Field name" className="flex-1 px-3 py-2 rounded-lg border border-gray-200 text-sm outline-none focus:border-blue-300" />
                                                    <input type="text" value={newFieldValue} onChange={(e) => setNewFieldValue(e.target.value)}
                                                        placeholder="Value" className="flex-1 px-3 py-2 rounded-lg border border-gray-200 text-sm outline-none focus:border-blue-300" />
                                                    <button onClick={() => {
                                                        if (!newFieldLabel.trim()) return;
                                                        setCustomFields(prev => [...prev, { label: newFieldLabel.trim(), value: newFieldValue.trim() }]);
                                                        setNewFieldLabel(''); setNewFieldValue('');
                                                    }} className="px-4 py-2 rounded-lg bg-violet-600 text-white text-xs font-semibold hover:bg-violet-700 flex items-center gap-1.5">
                                                        <Plus size={14} /> Add
                                                    </button>
                                                </div>
                                            </div>
                                        </>
                                    );
                                })()}
                            </motion.div>
                        )}

                        {/* ═══ TAB: EXTRACTED DATA ═══ */}
                        {activeTab === 'data' && (
                            <motion.div key="data" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                                {Object.keys(tablesBySource).length > 0 ? (
                                    Object.keys(tablesBySource).map(sourceName => (
                                        <ReadOnlyExtractionTable
                                            key={sourceName}
                                            title={sourceName.replace(/_/g, ' ')}
                                            fields={tablesBySource[sourceName]}
                                        />
                                    ))
                                ) : (
                                    <div className="p-16 text-center bg-white rounded-2xl border border-gray-100 shadow-sm">
                                        <Search className="w-10 h-10 text-gray-200 mx-auto mb-3" />
                                        <p className="text-sm font-semibold text-gray-400">No Structured Data Found</p>
                                    </div>
                                )}
                            </motion.div>
                        )}

                        {/* ═══ TAB: CROSS-DOC ANALYSIS ═══ */}
                        {activeTab === 'cross-doc' && (
                            <motion.div key="cross-doc" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-6">

                                {/* Comparisons Table */}
                                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                                    <div className="px-6 py-4 bg-slate-50 border-b border-slate-100">
                                        <SectionHeader icon={GitCompare} title="Field-by-Field Cross-Document Comparison" subtitle="Values extracted from claim form vs hospital document" color="#7c3aed" />
                                    </div>
                                    <div className="p-6">
                                        {crossDocReport.comparisons ? (
                                            <table className="w-full">
                                                <thead>
                                                    <tr className="border-b border-slate-100">
                                                        <th className="text-left px-4 py-3 text-[9px] font-bold text-slate-400 uppercase tracking-widest">Field</th>
                                                        <th className="text-left px-4 py-3 text-[9px] font-bold text-slate-400 uppercase tracking-widest">Claim Form Value</th>
                                                        <th className="text-left px-4 py-3 text-[9px] font-bold text-slate-400 uppercase tracking-widest">Hospital Doc Value</th>
                                                        <th className="text-center px-4 py-3 text-[9px] font-bold text-slate-400 uppercase tracking-widest">Status</th>
                                                        <th className="text-center px-4 py-3 text-[9px] font-bold text-slate-400 uppercase tracking-widest">Score</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-slate-50">
                                                    {Object.entries(crossDocReport.comparisons).map(([key, val]) => (
                                                        <tr key={key} className="hover:bg-slate-50/50 transition-colors">
                                                            <td className="px-4 py-3 text-xs font-bold text-slate-600 uppercase">{key.replace(/_/g, ' ')}</td>
                                                            <td className="px-4 py-3 text-xs text-slate-700">
                                                                {val?.claim_form_value || val?.claimed_amount || '—'}
                                                            </td>
                                                            <td className="px-4 py-3 text-xs text-slate-700">
                                                                {val?.hospital_doc_value || val?.bill_amount || '—'}
                                                            </td>
                                                            <td className="px-4 py-3 text-center">
                                                                <CrossDocStatusBadge status={val?.status} />
                                                            </td>
                                                            <td className="px-4 py-3 text-center">
                                                                <ConfidenceBadge score={(val?.score || 0) / 100} />
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        ) : (
                                            <div className="text-center py-12 text-slate-400">
                                                <GitCompare className="w-10 h-10 mx-auto mb-3 opacity-30" />
                                                <p className="text-sm font-semibold">No cross-document comparison data available</p>
                                                <p className="text-xs mt-1">Upload both claim form and hospital document for comparison</p>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Overall Consistency Score */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                                        <SectionHeader icon={TrendingUp} title="Consistency Score" color="#059669" />
                                        <div className="flex items-center gap-6">
                                            <div className="text-4xl font-bold" style={{
                                                color: crossDocReport.overall_consistency_score > 80 ? '#059669' :
                                                    crossDocReport.overall_consistency_score > 50 ? '#d97706' : '#dc2626'
                                            }}>
                                                {Math.round(crossDocReport.overall_consistency_score || 0)}%
                                            </div>
                                            <div className="flex-1">
                                                <div className="w-full bg-gray-100 rounded-full h-3">
                                                    <div className="h-3 rounded-full transition-all" style={{
                                                        width: `${crossDocReport.overall_consistency_score || 0}%`,
                                                        background: crossDocReport.overall_consistency_score > 80 ? '#059669' :
                                                            crossDocReport.overall_consistency_score > 50 ? '#d97706' : '#dc2626'
                                                    }} />
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Risk Indicators */}
                                    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                                        <SectionHeader icon={AlertTriangle} title="Risk Indicators" color="#dc2626" />
                                        {crossDocReport.risk_indicators && crossDocReport.risk_indicators.length > 0 ? (
                                            <div className="space-y-2">
                                                {crossDocReport.risk_indicators.map((risk, i) => (
                                                    <div key={i} className="flex items-start gap-2 p-3 bg-rose-50 rounded-lg border border-rose-100">
                                                        <AlertCircle className="w-4 h-4 text-rose-500 mt-0.5 shrink-0" />
                                                        <p className="text-xs text-rose-700">{risk}</p>
                                                    </div>
                                                ))}
                                            </div>
                                        ) : (
                                            <div className="flex items-center gap-2 p-3 bg-emerald-50 rounded-lg border border-emerald-100">
                                                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                                                <p className="text-xs text-emerald-700 font-medium">No risk indicators detected</p>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Cross Audit Summary */}
                                {crossDocReport.final_cross_audit_summary && (
                                    <div className="bg-gradient-to-br from-purple-50/50 to-slate-50 rounded-2xl border border-purple-100/50 p-6">
                                        <SectionHeader icon={FileCheck} title="Cross-Audit Summary" color="#7c3aed" />
                                        <p className="text-sm text-slate-600 leading-relaxed">{crossDocReport.final_cross_audit_summary}</p>
                                    </div>
                                )}
                            </motion.div>
                        )}

                        {/* ═══ TAB: ANALYSIS REPORTS ═══ */}
                        {activeTab === 'reports' && (
                            <motion.div key="reports" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-6">

                                {/* Claim Form Report */}
                                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                                    <SectionHeader icon={FileText} title="Claim Form Audit Report" subtitle="Analysis of the primary claim form document" color="#2563eb" />
                                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                                        <div className="bg-blue-50 rounded-xl p-4">
                                            <p className="text-[9px] text-blue-400 uppercase tracking-wider font-bold">Fields Found</p>
                                            <p className="text-xl font-bold text-blue-700">{claimFormReport.extracted_fields_count || 0}</p>
                                        </div>
                                        <div className="bg-blue-50 rounded-xl p-4">
                                            <p className="text-[9px] text-blue-400 uppercase tracking-wider font-bold">Avg Confidence</p>
                                            <p className="text-xl font-bold text-blue-700">{Math.round((claimFormReport.avg_confidence || 0) * 100)}%</p>
                                        </div>
                                        <div className="bg-blue-50 rounded-xl p-4">
                                            <p className="text-[9px] text-blue-400 uppercase tracking-wider font-bold">Doc Quality</p>
                                            <p className="text-xl font-bold text-blue-700">{Math.round((claimFormReport.doc_quality_score || 0) * 100)}%</p>
                                        </div>
                                        <div className="bg-blue-50 rounded-xl p-4">
                                            <p className="text-[9px] text-blue-400 uppercase tracking-wider font-bold">Integrity</p>
                                            <p className={`text-xl font-bold ${claimFormReport.logical_integrity === 'PASS' ? 'text-emerald-600' : claimFormReport.logical_integrity === 'FAIL' ? 'text-rose-600' : 'text-amber-600'}`}>
                                                {claimFormReport.logical_integrity || 'N/A'}
                                            </p>
                                        </div>
                                    </div>

                                    {claimFormReport.summary && (
                                        <div className="bg-slate-50 rounded-xl p-4 mb-4">
                                            <p className="text-xs text-slate-600 leading-relaxed">{claimFormReport.summary}</p>
                                        </div>
                                    )}

                                    {claimFormReport.missing_fields && claimFormReport.missing_fields.length > 0 && (
                                        <div className="mb-4">
                                            <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-2">Missing Fields</p>
                                            <div className="flex flex-wrap gap-1.5">
                                                {claimFormReport.missing_fields.map((f, i) => (
                                                    <span key={i} className="px-2 py-1 rounded-md bg-rose-50 text-rose-600 text-[10px] font-medium border border-rose-100">
                                                        {f.replace(/_/g, ' ')}
                                                    </span>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {claimFormReport.red_flags && claimFormReport.red_flags.length > 0 && (
                                        <div>
                                            <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-2">Red Flags</p>
                                            <div className="space-y-2">
                                                {claimFormReport.red_flags.map((flag, i) => (
                                                    <div key={i} className="flex items-start gap-2 p-3 bg-rose-50 rounded-lg border border-rose-100">
                                                        <AlertTriangle className="w-4 h-4 text-rose-500 mt-0.5 shrink-0" />
                                                        <p className="text-xs text-rose-700">{flag}</p>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {/* Hospital Document Report */}
                                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                                    <SectionHeader icon={Stethoscope} title="Hospital Document Report" subtitle="Analysis of hospital bills & discharge summary" color="#059669" />

                                    {hospitalDocReport.hospitalization_summary && (
                                        <div className="bg-emerald-50 rounded-xl p-4 mb-4">
                                            <p className="text-xs text-emerald-700 leading-relaxed">{hospitalDocReport.hospitalization_summary}</p>
                                        </div>
                                    )}

                                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-6">
                                        <div className="bg-slate-50 rounded-xl p-4">
                                            <p className="text-[9px] text-slate-400 uppercase tracking-wider font-bold">Bill Consistency</p>
                                            <p className="text-xl font-bold text-slate-700">{Math.round((hospitalDocReport.bill_consistency_score || 0) * 100)}%</p>
                                        </div>
                                        <div className="bg-slate-50 rounded-xl p-4">
                                            <p className="text-[9px] text-slate-400 uppercase tracking-wider font-bold">Avg Confidence</p>
                                            <p className="text-xl font-bold text-slate-700">{Math.round((hospitalDocReport.avg_confidence || 0) * 100)}%</p>
                                        </div>
                                        <div className="bg-slate-50 rounded-xl p-4">
                                            <p className="text-[9px] text-slate-400 uppercase tracking-wider font-bold">Duplicates</p>
                                            <p className={`text-xl font-bold ${hospitalDocReport.duplicate_charges_detected ? 'text-rose-600' : 'text-emerald-600'}`}>
                                                {hospitalDocReport.duplicate_charges_detected ? 'YES' : 'NONE'}
                                            </p>
                                        </div>
                                    </div>

                                    {/* Bill Breakdown */}
                                    {hospitalDocReport.bill_breakdown && hospitalDocReport.bill_breakdown.length > 0 && (
                                        <div className="mb-4">
                                            <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-3">Bill Breakdown</p>
                                            <div className="border border-slate-100 rounded-xl overflow-hidden">
                                                <table className="w-full">
                                                    <thead>
                                                        <tr className="bg-slate-50 border-b border-slate-100">
                                                            <th className="text-left px-4 py-2 text-[9px] font-bold text-slate-400 uppercase">Item</th>
                                                            <th className="text-right px-4 py-2 text-[9px] font-bold text-slate-400 uppercase">Amount</th>
                                                            <th className="text-center px-4 py-2 text-[9px] font-bold text-slate-400 uppercase">Status</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody className="divide-y divide-slate-50">
                                                        {hospitalDocReport.bill_breakdown.map((item, i) => (
                                                            <tr key={i} className="hover:bg-slate-50/50">
                                                                <td className="px-4 py-2 text-xs text-slate-700">{item.item}</td>
                                                                <td className="px-4 py-2 text-xs text-slate-800 font-semibold text-right">₹{item.amount?.toLocaleString()}</td>
                                                                <td className="px-4 py-2 text-center">
                                                                    <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${item.status === 'STANDARD' ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
                                                                        {item.status}
                                                                    </span>
                                                                </td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </div>
                                    )}

                                    {hospitalDocReport.red_flags && hospitalDocReport.red_flags.length > 0 && (
                                        <div>
                                            <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-2">Red Flags</p>
                                            <div className="space-y-2">
                                                {hospitalDocReport.red_flags.map((flag, i) => (
                                                    <div key={i} className="flex items-start gap-2 p-3 bg-rose-50 rounded-lg border border-rose-100">
                                                        <AlertTriangle className="w-4 h-4 text-rose-500 mt-0.5 shrink-0" />
                                                        <p className="text-xs text-rose-700">{flag}</p>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {/* Document Discovery */}
                                {discoveredDocs.length > 0 && (
                                    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                                        <SectionHeader icon={Scan} title="Document Discovery" subtitle="AI-identified document types" color="#d97706" />
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                            {discoveredDocs.map((doc, i) => (
                                                <div key={i} className="flex items-start gap-3 p-4 bg-slate-50 rounded-xl border border-slate-100">
                                                    <div className="w-8 h-8 rounded-lg bg-amber-100 flex items-center justify-center text-amber-700 font-bold text-xs shrink-0">
                                                        {i + 1}
                                                    </div>
                                                    <div>
                                                        <p className="text-xs font-bold text-slate-800 uppercase">{doc.identified_type?.replace(/_/g, ' ')}</p>
                                                        <p className="text-[10px] text-slate-500 mt-0.5">{doc.summary}</p>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </motion.div>
                        )}

                        {/* ═══ TAB: CARRIER SUMMARY ═══ */}
                        {activeTab === 'carrier-summary' && (
                            <motion.div key="carrier-summary" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                                <div className="bg-white rounded-2xl border border-gray-100 shadow-xl p-8 max-w-4xl mx-auto">
                                    <div className="text-center mb-8">
                                        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center mx-auto mb-4 shadow-lg shadow-blue-200">
                                            <BookOpen className="w-8 h-8 text-white" />
                                        </div>
                                        <h2 className="text-xl font-bold text-slate-800">Carrier Review Summary</h2>
                                        <p className="text-xs text-slate-400 mt-1">AI-generated professional claim narrative for carrier review</p>
                                    </div>

                                    <div className="bg-gradient-to-br from-slate-50 to-blue-50/20 rounded-2xl p-8 border border-blue-100/30">
                                        <p className="text-sm text-slate-700 leading-7 whitespace-pre-line">
                                            {carrierSummary || 'No carrier summary available. Upload both claim form and hospital document for a complete analysis.'}
                                        </p>
                                    </div>

                                    {/* Key Data Points pulled from summary */}
                                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-6">
                                        {quickStats.policyNumber && quickStats.policyNumber !== 'NOT_DETECTED' && (
                                            <div className="bg-slate-50 rounded-xl p-3 text-center">
                                                <p className="text-[8px] text-slate-400 uppercase tracking-wider">Policy</p>
                                                <p className="text-xs font-bold text-slate-700 mt-1">{quickStats.policyNumber}</p>
                                            </div>
                                        )}
                                        {quickStats.patientName && quickStats.patientName !== 'NOT_DETECTED' && (
                                            <div className="bg-slate-50 rounded-xl p-3 text-center">
                                                <p className="text-[8px] text-slate-400 uppercase tracking-wider">Patient</p>
                                                <p className="text-xs font-bold text-slate-700 mt-1">{quickStats.patientName}</p>
                                            </div>
                                        )}
                                        {quickStats.claimedAmount && quickStats.claimedAmount !== 'NOT_DETECTED' && (
                                            <div className="bg-slate-50 rounded-xl p-3 text-center">
                                                <p className="text-[8px] text-slate-400 uppercase tracking-wider">Claimed</p>
                                                <p className="text-xs font-bold text-slate-700 mt-1">₹{quickStats.claimedAmount}</p>
                                            </div>
                                        )}
                                        {quickStats.billAmount && quickStats.billAmount !== 'NOT_DETECTED' && (
                                            <div className="bg-slate-50 rounded-xl p-3 text-center">
                                                <p className="text-[8px] text-slate-400 uppercase tracking-wider">Bill Amount</p>
                                                <p className="text-xs font-bold text-slate-700 mt-1">₹{quickStats.billAmount}</p>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </motion.div>
                        )}

                        {/* ═══ TAB: FRAUD RISK INTELLIGENCE ═══ */}
                        {activeTab === 'fraud-risk' && (
                            <motion.div key="fraud-risk" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                                <FraudRiskIntelligence
                                    structured={structured}
                                    crossDocReport={crossDocReport}
                                    extractionSummary={extractionSummary}
                                />
                            </motion.div>
                        )}

                        {/* ═══ TAB: RAW JSON ═══ */}
                        {activeTab === 'json' && (
                            <motion.div key="json" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                                <div className="bg-gray-900 rounded-2xl shadow-lg p-6 overflow-hidden">
                                    <div className="flex items-center justify-between mb-4">
                                        <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Full LLM Extraction Output</span>
                                        <div className="flex gap-1.5">
                                            <div className="w-2 h-2 rounded-full bg-rose-500"></div>
                                            <div className="w-2 h-2 rounded-full bg-amber-500"></div>
                                            <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
                                        </div>
                                    </div>
                                    <pre className="text-xs font-mono text-emerald-400/80 leading-relaxed overflow-x-auto p-4 bg-black/30 rounded-xl max-h-[600px] overflow-y-auto">
                                        {JSON.stringify(structured, null, 2)}
                                    </pre>
                                </div>
                            </motion.div>
                        )}

                        {/* ═══ TAB: VALIDATION ═══ */}
                        {activeTab === 'validation' && (
                            <motion.div key="validation" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                                    <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
                                        <ShieldCheck size={18} className="text-purple-600" /> Validation Rules
                                    </h3>
                                    {(() => {
                                        let rules = null;
                                        try { rules = JSON.parse(claim?.validationResults || data?.data?.validationResults || '[]'); } catch { }
                                        if (!rules || rules.length === 0) return <p className="text-gray-400 text-sm">No validation results available</p>;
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

                                    {/* Decision Reason */}
                                    {(claim?.decisionReason || data?.data?.decisionReason) && (
                                        <div className="mt-6 p-4 bg-gray-50 rounded-lg">
                                            <p className="text-xs text-gray-400 uppercase tracking-wider mb-1">Decision Reason</p>
                                            <p className="text-sm text-gray-700">{claim?.decisionReason || data?.data?.decisionReason}</p>
                                        </div>
                                    )}
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </div>
        </div>
    );
}
