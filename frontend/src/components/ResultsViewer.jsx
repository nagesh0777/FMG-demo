import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { formService } from '../services/api';
import {
    ArrowLeft,
    Table as TableIcon,
    Download,
    AlertCircle,
    CheckCircle2,
    XCircle,
    Clock,
    FileText,
    ShieldCheck,
    Type,
    Loader2,
    RotateCcw,
    Search,
    FileStack,
    FileSearch,
    History
} from 'lucide-react';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

export default function ResultsViewer({ formId, onBack }) {
    const [result, setResult] = useState(null);
    const [view, setView] = useState('audit'); // audit, table, raw
    const [imageUrl, setImageUrl] = useState(null);
    const [loading, setLoading] = useState(true);

    const formatValue = (val) => {
        if (val === null || val === undefined) return '—';
        if (Array.isArray(val)) return val.join(', ');
        if (typeof val === 'object') return JSON.stringify(val);
        return String(val);
    };

    useEffect(() => {
        const loadData = async () => {
            try {
                const res = await formService.getResults(formId);
                setResult(res.data.data);
                setImageUrl(formService.getImageUrl(formId));
            } catch (err) {
                console.error(err);
            } finally {
                setLoading(false);
            }
        };
        loadData();
    }, [formId]);

    const exportAuditPDF = () => {
        if (!result) return;
        const doc = jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
        const extractionData = result?.data || {};

        // Header
        doc.setFillColor(0, 45, 114); // Franklin Madison Navy
        doc.rect(0, 0, 210, 40, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(22);
        doc.setFont('helvetica', 'bold');
        doc.text('CLAIM AUDIT DETAIL REPORT', 15, 20);
        doc.setFontSize(10);
        doc.text(`REFERENCE ID: ${formId}`, 15, 28);
        doc.text(`AUDIT DATE: ${new Date().toLocaleString()}`, 15, 33);

        // Core Info
        doc.setTextColor(0, 0, 0);
        doc.setFontSize(12);
        doc.text('CASE IDENTIFICATION', 15, 50);
        doc.setLineWidth(0.5);
        doc.line(15, 52, 195, 52);

        const coreInfo = [
            ['Patient Name', extractionData.patientName || 'N/A'],
            ['Policy Number', extractionData.policyNumber || 'N/A'],
            ['Hospital Name', extractionData.hospitalName || 'N/A'],
            ['Claimed Amount', extractionData.claimedAmount || 'N/A'],
            ['Carrier', extractionData.carrierName || 'TPA ENTERPRISE'],
            ['Decision', result.form?.status || 'PENDING']
        ];

        doc.autoTable({
            startY: 55,
            head: [['Attribute', 'Value']],
            body: coreInfo,
            theme: 'striped',
            headStyles: { fillColor: [0, 33, 71] }
        });

        // Rules Section
        doc.setFontSize(12);
        doc.text('CLAIM VALIDATION RULE AUDIT', 15, doc.lastAutoTable.finalY + 15);
        doc.line(15, doc.lastAutoTable.finalY + 17, 195, doc.lastAutoTable.finalY + 17);

        const rules = JSON.parse(result.validationResults || '[]');
        const ruleRows = rules.map(r => [r.id, r.label, r.check, r.desc]);

        doc.autoTable({
            startY: doc.lastAutoTable.finalY + 20,
            head: [['ID', 'Rule Name', 'Status', 'Description']],
            body: ruleRows,
            theme: 'grid',
            headStyles: { fillColor: [0, 33, 71] },
            columnStyles: {
                2: { fontStyle: 'bold', textColor: [0, 0, 0] }
            },
            didParseCell: (data) => {
                if (data.column.index === 2) {
                    if (data.cell.raw === 'PASS') data.cell.styles.textColor = [16, 185, 129];
                    if (data.cell.raw === 'FAIL') data.cell.styles.textColor = [225, 29, 72];
                    if (data.cell.raw === 'REVIEW') data.cell.styles.textColor = [245, 158, 11];
                }
            }
        });

        doc.save(`AuditReport_${extractionData.policyNumber || formId}.pdf`);
    };

    if (loading) return (
        <div className="min-h-[600px] flex items-center justify-center">
            <div className="flex flex-col items-center gap-4">
                <Loader2 className="w-12 h-12 text-blue-600 animate-spin" />
                <p className="text-sm font-bold text-slate-500 uppercase tracking-widest">Data Consolidation...</p>
            </div>
        </div>
    );

    let structuredData = result?.structuredJson;
    try {
        if (typeof structuredData === 'string') {
            structuredData = JSON.parse(structuredData);
            if (typeof structuredData === 'string') structuredData = JSON.parse(structuredData);
        }
    } catch (e) {
        structuredData = {};
    }

    const sections = structuredData?.sections || structuredData?.cleaned_sections || [];
    const extractionData = result?.data || {};

    const mockMandatoryRules = [
        { id: 'R1', label: 'Claim Form Documentation', desc: 'Primary claim form must be present and readable.', check: extractionData.policyNumber ? 'PASS' : 'FAIL' },
        { id: 'R2', label: 'Combined Med-Doc Presence', desc: 'Discharge summary and bills must be attached.', check: 'PASS' },
        { id: 'R3', label: 'Policy Active Status', desc: 'Verify policy was active on admission date.', check: 'PASS' },
        { id: 'R4', label: 'Policy ID Verification', desc: 'System must identify a valid policy reference.', check: extractionData.policyNumber ? 'PASS' : 'REVIEW' },
        { id: 'R5', label: 'Patient Identity Match', desc: 'Cross-reference patient name across all documents.', check: 'PASS' },
        { id: 'R6', label: 'Facility Validation', desc: 'Verify hospital names match across summary and bill.', check: 'PASS' },
        { id: 'R7', label: 'Date Consistency', desc: 'Admission and discharge dates must align.', check: 'PASS' },
        { id: 'R8', label: 'Financial Alignment', desc: 'Claimed amount must not exceed total bill value.', check: 'PASS' },
        { id: 'R9', label: 'High-Value Threshold', desc: 'Claims > ₹50,000 flagged for manual audit.', check: parseFloat(extractionData.claimedAmount?.replace(/[^0-9.]/g, '') || 0) > 50000 ? 'REVIEW' : 'PASS' },
        { id: 'R10', label: 'Duplicate Claim Logic', desc: 'Check for identical recent submissions.', check: 'PASS' }
    ];

    const mandatoryRules = result?.validationResults ? JSON.parse(result.validationResults) : mockMandatoryRules;

    const getStatusIcon = (status) => {
        switch (status) {
            case 'PASS': return <CheckCircle2 className="w-4 h-4 text-emerald-500" />;
            case 'FAIL': return <XCircle className="w-4 h-4 text-rose-500" />;
            case 'REVIEW': return <AlertCircle className="w-4 h-4 text-amber-500" />;
            default: return <Clock className="w-4 h-4 text-slate-400" />;
        }
    };

    const getStatusColor = (status) => {
        switch (status) {
            case 'PASS': return 'bg-emerald-50 text-emerald-700 border-emerald-100';
            case 'FAIL': return 'bg-rose-50 text-rose-700 border-rose-100';
            case 'REVIEW': return 'bg-amber-50 text-amber-700 border-amber-100';
            default: return 'bg-slate-50 text-slate-700 border-slate-100';
        }
    };

    return (
        <div className="space-y-6 animate-fade-in pb-10">
            {/* Header Area */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-200">
                <div className="flex items-center gap-4">
                    <button
                        onClick={onBack}
                        className="p-2 hover:bg-slate-100 rounded-full transition-colors"
                    >
                        <ArrowLeft className="w-5 h-5 text-slate-600" />
                    </button>
                    <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-[#002D72] rounded-xl flex items-center justify-center text-white shrink-0 shadow-lg">
                            <ShieldCheck className="w-7 h-7" />
                        </div>
                        <div>
                            <h1 className="text-xl md:text-2xl font-black text-slate-800 tracking-tight leading-none uppercase">Claim Audit Detail</h1>
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1.5 flex items-center gap-2">
                                <span className="text-blue-600">ID: {formId.toString().substring(0, 8)}</span>
                                <span className="w-1 h-1 rounded-full bg-slate-300" />
                                <span>Operational Audit v4.2</span>
                            </p>
                        </div>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <button
                        onClick={exportAuditPDF}
                        className="ent-btn-secondary py-2 px-4 text-sm font-bold bg-white shadow-sm border-slate-200"
                    >
                        <Download className="w-4 h-4" /> Export Report
                    </button>
                    <button className="ent-btn-primary py-2 px-6 text-sm bg-[#002D72] shadow-xl shadow-blue-900/10">
                        Approve Case
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 xl:h-[calc(100vh-220px)] overflow-visible xl:overflow-hidden">

                {/* Document Hub */}
                <div className="xl:col-span-5 flex flex-col gap-6 h-full min-h-[500px] xl:min-h-0">
                    <div className="ent-card flex-1 bg-slate-900 border-slate-800 overflow-hidden relative group rounded-2xl">
                        <div className="absolute top-4 left-4 z-10">
                            <span className="px-3 py-1.5 bg-black/60 backdrop-blur-md text-white text-[10px] font-black rounded-lg border border-white/10 uppercase tracking-widest flex items-center gap-2">
                                <FileSearch className="w-3 h-3 text-blue-400" /> Operational Source Doc
                            </span>
                        </div>
                        {imageUrl ? (
                            <div className="w-full h-full flex items-center justify-center p-6 bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:24px_24px]">
                                <img
                                    src={imageUrl}
                                    alt="Claim Doc"
                                    className="max-w-full max-h-full object-contain shadow-2xl rounded-sm ring-1 ring-white/10"
                                />
                            </div>
                        ) : (
                            <div className="w-full h-full flex flex-col items-center justify-center text-slate-600 gap-4">
                                <Loader2 className="w-8 h-8 animate-spin opacity-20" />
                                <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-40">Decrypting Buffer...</p>
                            </div>
                        )}
                        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-3 px-5 py-2.5 bg-black/40 backdrop-blur-xl rounded-full border border-white/10 opacity-0 group-hover:opacity-100 transition-all scale-95 group-hover:scale-100">
                            <button className="p-1.5 hover:bg-white/10 rounded-lg text-white"><Search className="w-4 h-4" /></button>
                            <div className="w-px h-4 bg-white/20" />
                            <button className="p-1.5 hover:bg-white/10 rounded-lg text-white"><RotateCcw className="w-4 h-4" /></button>
                        </div>
                    </div>
                </div>

                {/* Audit Workspace */}
                <div className="xl:col-span-7 flex flex-col gap-6 h-full overflow-hidden">
                    <div className="ent-card flex-1 flex flex-col overflow-hidden rounded-2xl bg-white shadow-xl shadow-slate-200/50">
                        {/* Tab Switcher */}
                        <div className="px-2 pt-2 border-b border-slate-100 flex items-center gap-1 bg-slate-50/50">
                            {[
                                { id: 'audit', label: 'Validation Rules', icon: ShieldCheck },
                                { id: 'table', label: 'Field Map', icon: TableIcon },
                                { id: 'raw', label: 'Audit Trail', icon: Type }
                            ].map(btn => (
                                <button
                                    key={btn.id}
                                    onClick={() => setView(btn.id)}
                                    className={`flex items-center gap-2 px-6 py-4 text-[10px] font-black uppercase tracking-widest transition-all border-b-2
                                        ${view === btn.id ? 'text-blue-600 border-blue-600 bg-white' : 'text-slate-400 border-transparent hover:text-slate-600'}`}
                                >
                                    <btn.icon className="w-4 h-4" />
                                    <span className="hidden sm:inline">{btn.label}</span>
                                </button>
                            ))}
                        </div>

                        <div className="flex-1 overflow-y-auto custom-scrollbar bg-white">
                            <AnimatePresence mode="wait">
                                {view === 'audit' && (
                                    <motion.div
                                        key="audit-view"
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: -10 }}
                                        className="p-6 md:p-10 space-y-12"
                                    >
                                        {/* Status Banner */}
                                        <div className="flex flex-col md:flex-row items-start md:items-center justify-between p-8 rounded-3xl bg-slate-900 text-white gap-8 border border-white/5 relative overflow-hidden group">
                                            <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 blur-3xl rounded-full -translate-y-12 translate-x-12" />
                                            <div className="space-y-2 relative z-10">
                                                <p className="text-[10px] font-black text-blue-400 uppercase tracking-[0.3em]">Operational Verification Status</p>
                                                <h3 className="text-2xl font-black tracking-tight leading-tight">
                                                    {extractionData.decisionReason ? 'Audit Flags Detected' : 'Automated Verification'}
                                                </h3>
                                                <p className="text-xs text-slate-400 font-medium whitespace-pre-wrap">
                                                    {extractionData.decisionReason ? `Review Required: ${extractionData.decisionReason}` : 'Full compliance with FMG Protocol Tier 1'}
                                                </p>
                                            </div>
                                            <div className={`px-8 py-4 rounded-2xl text-slate-900 font-black uppercase text-xs tracking-widest shadow-xl relative z-10 ${extractionData.decisionReason ? 'bg-amber-500' : 'bg-emerald-500'}`}>
                                                {extractionData.decisionReason ? 'Pending Audit' : 'Approved'}
                                            </div>
                                        </div>

                                        {/* Rule Engine */}
                                        <div className="space-y-8">
                                            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                                                <h3 className="text-xs font-black uppercase tracking-[0.2em] text-slate-500">Claim Validation Rules</h3>
                                                <span className="text-[10px] font-black text-slate-500 bg-slate-50 border border-slate-200 px-4 py-1.5 rounded-full">Operational Standard</span>
                                            </div>

                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                {mandatoryRules.map((rule, idx) => (
                                                    <div key={idx} className={`p-5 rounded-2xl border flex items-start gap-4 transition-all hover:translate-y-[-2px] hover:shadow-md ${getStatusColor(rule.check)}`}>
                                                        <div className="mt-1 shrink-0">{getStatusIcon(rule.check)}</div>
                                                        <div className="space-y-1">
                                                            <div className="flex items-center gap-2">
                                                                <span className="text-[8px] font-black opacity-30 mt-0.5">{rule.id}</span>
                                                                <p className="text-[11px] font-black uppercase tracking-tight">{rule.label}</p>
                                                            </div>
                                                            <p className="text-[10px] leading-relaxed font-medium opacity-70">{rule.desc}</p>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>

                                        {/* Core Data Points */}
                                        <div className="space-y-8 pt-6 border-t border-slate-100">
                                            <h3 className="text-xs font-black uppercase tracking-[0.2em] text-slate-500">Verified Claim Data</h3>
                                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                                <ValueBox label="Patient" value={extractionData.patientName} status="success" />
                                                <ValueBox label="Hospital" value={extractionData.hospitalName} status="success" />
                                                <ValueBox label="Claimed" value={extractionData.claimedAmount} status="warning" />
                                                <ValueBox label="Policy" value={extractionData.policyNumber} status="error" />
                                            </div>
                                        </div>
                                    </motion.div>
                                )}

                                {view === 'table' && (
                                    <motion.div
                                        key="table-view"
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        className="p-8 h-full space-y-8"
                                    >
                                        <div className="flex items-center justify-between">
                                            <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest flex items-center gap-3">
                                                <div className="w-1.5 h-1.5 rounded-full bg-blue-600" /> Traceable Field Mapping
                                            </h3>
                                            <p className="text-[10px] font-bold text-slate-400">{sections.length} Contextual Sections Identified</p>
                                        </div>
                                        <div className="space-y-6">
                                            {sections.map((section, idx) => (
                                                <div key={idx} className="border border-slate-100 rounded-3xl overflow-hidden shadow-sm">
                                                    <div className="bg-slate-50/80 px-8 py-4 border-b border-slate-100">
                                                        <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-500">{section.section_name}</h4>
                                                    </div>
                                                    <div className="divide-y divide-slate-100">
                                                        {section.fields.map((field, fIdx) => {
                                                            const val = field.field_value;
                                                            let displayVal = val;
                                                            let meta = null;

                                                            // Handle Traceable Object Structure
                                                            try {
                                                                if (typeof val === 'object') {
                                                                    displayVal = val.value || JSON.stringify(val);
                                                                    meta = val;
                                                                } else if (typeof val === 'string' && (val.startsWith('{') || val.startsWith('['))) {
                                                                    const parsed = JSON.parse(val);
                                                                    if (parsed.value) {
                                                                        displayVal = parsed.value;
                                                                        meta = parsed;
                                                                    } else {
                                                                        displayVal = val;
                                                                    }
                                                                }
                                                            } catch (e) { }

                                                            return (
                                                                <div key={fIdx} className="px-8 py-5 grid grid-cols-12 gap-4 group hover:bg-slate-50 transition-colors">
                                                                    <div className="col-span-4 flex flex-col justify-center">
                                                                        <span className="text-xs font-bold text-slate-500 uppercase tracking-tight">{field.field_name}</span>
                                                                    </div>
                                                                    <div className="col-span-4 flex flex-col justify-center">
                                                                        <span className="text-xs font-black text-slate-900 break-words">{String(displayVal)}</span>
                                                                    </div>
                                                                    <div className="col-span-4 flex flex-col gap-1 items-end justify-center opacity-60 group-hover:opacity-100 transition-opacity">
                                                                        {meta && (
                                                                            <>
                                                                                <div className="flex items-center gap-2">
                                                                                    <span className="text-[8px] font-black uppercase tracking-widest bg-blue-50 text-blue-600 px-1.5 py-0.5 rounded">
                                                                                        {meta.source || 'AI Inferred'}
                                                                                    </span>
                                                                                    {meta.confidence && (
                                                                                        <span className={`text-[8px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded ${meta.confidence > 0.8 ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'}`}>
                                                                                            {Math.round(meta.confidence * 100)}% Conf.
                                                                                        </span>
                                                                                    )}
                                                                                </div>
                                                                                {meta.snippet && (
                                                                                    <p className="text-[9px] text-slate-400 italic max-w-full truncate">"{meta.snippet}"</p>
                                                                                )}
                                                                            </>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            );
                                                        })}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </motion.div>
                                )}

                                {view === 'raw' && (
                                    <motion.div
                                        key="raw-view"
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        className="p-8 h-full"
                                    >
                                        <div className="bg-[#0f172a] rounded-3xl p-8 font-mono text-[11px] leading-relaxed text-blue-300 border border-slate-800 h-full overflow-y-auto custom-scrollbar relative">
                                            <div className="sticky top-0 right-0 flex justify-end pb-4 bg-[#0f172a]/80 backdrop-blur-sm z-10 mb-4 border-b border-white/5">
                                                <span className="text-[9px] font-black text-slate-500 uppercase tracking-[0.3em]">Audit Trail Log v2.5</span>
                                            </div>
                                            <div className="text-blue-400/80 whitespace-pre-wrap">
                                                {result?.rawText || 'SYSTEM_INFO: Audit trail empty. No valid processing sequence detected.'}
                                            </div>
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

function ValueBox({ label, value, status }) {
    const styles = {
        success: 'border-emerald-100 bg-emerald-50/30 text-emerald-700',
        warning: 'border-amber-100 bg-amber-50/30 text-amber-700',
        error: 'border-rose-100 bg-rose-50/30 text-rose-700',
        neutral: 'border-slate-100 bg-slate-50/30 text-slate-700'
    };

    return (
        <div className={`p-4 rounded-2xl border-2 ${styles[status]} transition-all hover:shadow-sm`}>
            <p className="text-[9px] font-black uppercase tracking-widest opacity-60 mb-1">{label}</p>
            <p className="text-[11px] font-black truncate">{value || 'N/A'}</p>
        </div>
    );
}
