
import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    ShieldCheck,
    AlertCircle,
    CheckCircle2,
    FileText,
    Search,
    Activity,
    Building,
    Scale,
    Info,
    XCircle,
    AlertTriangle,
    Eye,
    TrendingUp,
    Download,
    Terminal,
    Database,
    Table as TableIcon
} from 'lucide-react';
import { formService } from '../services/api';

const ExtractionTable = ({ title, fields, onFieldChange, activeField, setActiveField }) => {
    if (!fields || fields.length === 0) return null;

    return (
        <div className="bg-white border border-slate-100 rounded-3xl overflow-hidden shadow-sm mb-8">
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <TableIcon className="w-4 h-4 text-[#C62828]" />
                    <h3 className="text-[11px] font-black text-slate-800 uppercase tracking-[0.2em]">{title}</h3>
                </div>
                <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{fields.length} Data Points</span>
            </div>
            <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="bg-white border-b border-slate-50">
                            <th className="px-6 py-4 text-[9px] font-black text-slate-400 uppercase tracking-widest">Field Identifier</th>
                            <th className="px-6 py-4 text-[9px] font-black text-slate-400 uppercase tracking-widest">Extracted Value</th>
                            <th className="px-6 py-4 text-[9px] font-black text-slate-400 uppercase tracking-widest text-center">Confidence</th>
                            <th className="px-6 py-4 text-[9px] font-black text-slate-400 uppercase tracking-widest">Source Context</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                        {fields.map((f, i) => {
                            const isNotDetected = f.value === 'NOT_DETECTED' || !f.value;
                            const isActive = activeField === f.path;
                            return (
                                <tr
                                    key={i}
                                    onMouseDown={() => setActiveField(f.path)}
                                    className={`group transition-colors ${isActive ? 'bg-[#FDECEC]/50' : 'hover:bg-slate-50/50'}`}
                                >
                                    <td className="px-6 py-4">
                                        <p className="text-[10px] font-black text-slate-500 uppercase tracking-tight">{f.key.replace(/_/g, ' ')}</p>
                                        <p className="text-[8px] text-slate-300 font-mono mt-0.5">{f.section}</p>
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="relative">
                                            <input
                                                type="text"
                                                value={f.value || ''}
                                                onChange={(e) => onFieldChange(f.path, e.target.value)}
                                                className={`w-full bg-transparent border-b border-transparent focus:border-[#C62828] outline-none text-xs font-black transition-all py-1 ${isNotDetected ? 'text-rose-500 italic' : 'text-slate-800'}`}
                                                placeholder="NOT_DETECTED"
                                            />
                                            {isNotDetected && <AlertCircle className="absolute right-0 top-1.5 w-3 h-3 text-rose-300 pointer-events-none" />}
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 text-center">
                                        <div className={`inline-flex items-center px-2 py-0.5 rounded text-[9px] font-black ${f.confidence > 0.85 ? 'bg-emerald-50 text-emerald-600' :
                                            f.confidence > 0.65 ? 'bg-amber-50 text-amber-600' : 'bg-rose-50 text-rose-600'
                                            }`}>
                                            {Math.round(f.confidence * 100)}%
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="flex flex-col">
                                            <span className="text-[9px] font-black text-slate-400 uppercase truncate max-w-[150px]">{f.source || 'AUTO_INFERRED'}</span>
                                            {f.page > 0 && <span className="text-[8px] text-slate-300 font-bold uppercase mt-0.5">Page {f.page}</span>}
                                        </div>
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

export default function AuditReviewStep({ wizardData, setWizardData, onConfirm, onReupload }) {
    const [activeTab, setActiveTab] = useState('ALL'); // Document selector
    const [activeField, setActiveField] = useState(null);

    // wizardData shape: { status, data: { structuredJson, ... }, ... }
    const rawStructured = wizardData?.data?.structuredJson || wizardData?.structuredJson;

    const json = useMemo(() => {
        if (!rawStructured) return null;
        try {
            let data = rawStructured;
            if (typeof data === 'string') {
                try { data = JSON.parse(data); } catch (e) { }
                if (typeof data === 'string') { try { data = JSON.parse(data); } catch (e) { } }
            }
            return data;
        } catch (e) { return null; }
    }, [rawStructured]);

    const discoveredDocs = json?.document_discovery || [];

    const processedFields = useMemo(() => {
        if (!json) return [];
        const allItems = [];
        const coreSections = ['claim_metadata', 'customer_details', 'hospitalization_details', 'financial_details'];

        // Scan Core Sections
        coreSections.forEach(section => {
            const data = json[section];
            if (data && typeof data === 'object') {
                Object.keys(data).forEach(key => {
                    const field = data[key];
                    if (field && typeof field === 'object' && field.value !== undefined) {
                        allItems.push({
                            path: `${section}.${key}`,
                            section, key, value: field.value,
                            confidence: field.confidence_score || 0,
                            source: field.source_document || 'UNCLASSIFIED',
                            page: field.page_number || 0,
                            snippet: field.extracted_text_snippet || ''
                        });
                    }
                });
            }
        });

        // Scan ALL other top-level keys (Dynamic / Extended Data)
        Object.keys(json).forEach(sectionKey => {
            if (![...coreSections, 'document_discovery', 'analysis_reports', 'extraction_summary'].includes(sectionKey)) {
                const data = json[sectionKey];
                if (data && typeof data === 'object' && !Array.isArray(data)) {
                    Object.keys(data).forEach(key => {
                        const field = data[key];
                        // If it's a standard field object {value, confidence...}
                        if (field && typeof field === 'object' && field.value !== undefined) {
                            allItems.push({
                                path: `${sectionKey}.${key}`,
                                section: sectionKey, key, value: field.value,
                                confidence: field.confidence_score || 0,
                                source: field.source_document || 'UNCLASSIFIED',
                                page: field.page_number || 0,
                                snippet: field.extracted_text_snippet || ''
                            });
                        }
                        // If it's just a raw k:v pair, wrap it
                        else if (typeof field !== 'object') {
                            allItems.push({
                                path: `${sectionKey}.${key}`,
                                section: sectionKey, key, value: field,
                                confidence: 0.5, source: 'RAW_EXTRACT', page: 0, snippet: ''
                            });
                        }
                    });
                }
            }
        });

        return allItems;
    }, [json]);

    const groupedByDoc = useMemo(() => {
        const groups = {};
        processedFields.forEach(f => {
            const docName = f.source || 'UNCLASSIFIED';
            if (!groups[docName]) groups[docName] = [];
            groups[docName].push(f);
        });
        return groups;
    }, [processedFields]);

    const handleFieldChange = (path, value) => {
        try {
            const [section, key] = path.split('.');
            let newJson = JSON.parse(JSON.stringify(json));
            if (newJson[section] && newJson[section][key]) {
                if (typeof newJson[section][key] === 'object') {
                    newJson[section][key].value = value;
                } else {
                    newJson[section][key] = value;
                }
                // Update the correct path in wizardData
                const updatedJsonStr = JSON.stringify(newJson);
                if (wizardData?.data?.structuredJson !== undefined) {
                    setWizardData({
                        ...wizardData,
                        data: { ...wizardData.data, structuredJson: updatedJsonStr }
                    });
                } else {
                    setWizardData({ ...wizardData, structuredJson: updatedJsonStr });
                }
            }
        } catch (e) { console.error(e); }
    };

    const activeSnippet = processedFields.find(f => f.path === activeField)?.snippet;

    return (
        <div className="flex h-[calc(100vh-220px)] gap-6 p-6 overflow-hidden bg-white">
            {/* Left: Document Discovery & Registry */}
            <div className="w-1/4 flex flex-col gap-6 overflow-hidden">
                <div className="bg-slate-900 p-6 rounded-3xl text-white relative overflow-hidden shadow-xl shrink-0">
                    <ShieldCheck className="absolute right-[-10px] bottom-[-10px] w-24 h-24 text-white/5" />
                    <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-white/40 mb-3">AI Discovery Registry</h3>
                    <div className="space-y-4">
                        {discoveredDocs.length > 0 ? discoveredDocs.map((doc, i) => (
                            <div key={i} className="flex items-start gap-3">
                                <div className="w-5 h-5 bg-[#C62828] rounded flex items-center justify-center text-[10px] font-black shrink-0">
                                    {i + 1}
                                </div>
                                <div>
                                    <p className="text-[11px] font-black uppercase tracking-tight">{doc.identified_type?.replace(/_/g, ' ')}</p>
                                    <p className="text-[9px] text-white/50 font-medium">{doc.summary}</p>
                                </div>
                            </div>
                        )) : (
                            <div className="text-[10px] text-white/30 font-bold uppercase py-4">Scanning for forms...</div>
                        )}
                    </div>
                </div>

                <div className="flex-1 bg-slate-50 border border-slate-100 rounded-3xl p-6 overflow-y-auto custom-scrollbar">
                    <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-6">Traceability Context</h3>
                    {activeSnippet ? (
                        <div className="animate-fade-in space-y-6">
                            <div className="p-4 bg-white rounded-2xl border border-slate-100 italic text-[11px] text-slate-600 leading-relaxed border-l-4 border-l-[#C62828]">
                                "{activeSnippet}"
                            </div>
                            <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-100">
                                <p className="text-[9px] font-black text-emerald-700 uppercase mb-1">AI Proof Point</p>
                                <p className="text-[10px] text-emerald-600 font-medium">Confidence: {Math.round((processedFields.find(f => f.path === activeField)?.confidence || 0) * 100)}%</p>
                            </div>
                        </div>
                    ) : (
                        <div className="h-full flex flex-col items-center justify-center text-center opacity-30">
                            <Search className="w-8 h-8 mb-4" />
                            <p className="text-[9px] font-black uppercase tracking-widest">Select a field to view origin text</p>
                        </div>
                    )}
                </div>
            </div>

            {/* Right: Data Command Center */}
            <div className="w-3/4 flex flex-col h-full">
                <div className="flex items-center justify-between mb-6">
                    <div>
                        <h2 className="text-2xl font-black text-slate-900 uppercase tracking-tight">Granular Intelligence Audit</h2>
                        <p className="text-xs text-slate-500 font-medium">Categorized extraction results aggregated by source document.</p>
                    </div>
                    <div className="flex bg-slate-100 p-1 rounded-xl gap-1">
                        <button
                            onClick={() => setActiveTab('ALL')}
                            className={`px-4 py-2 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all ${activeTab === 'ALL' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                                }`}
                        >
                            Show All
                        </button>
                        {Object.keys(groupedByDoc).map(docName => (
                            <button
                                key={docName}
                                onClick={() => setActiveTab(docName)}
                                className={`px-4 py-2 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all ${activeTab === docName ? 'bg-white text-[#C62828] shadow-sm' : 'text-slate-500 hover:text-slate-700'
                                    }`}
                            >
                                {docName.length > 15 ? docName.substring(0, 15) + '...' : docName}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto custom-scrollbar pr-2 pb-12">
                    {Object.keys(groupedByDoc).filter(docName => activeTab === 'ALL' || activeTab === docName).map(docName => (
                        <div key={docName} className="mb-10 animate-fade-in">
                            <div className="flex items-center gap-3 mb-4 border-b border-slate-100 pb-3">
                                <div className="p-2 bg-slate-50 rounded-lg"><FileText className="w-4 h-4 text-[#C62828]" /></div>
                                <h3 className="text-xs font-black text-slate-800 uppercase tracking-[0.2em]">{docName.replace(/_/g, ' ')}</h3>
                            </div>
                            <div className="bg-white border border-slate-100 rounded-3xl overflow-hidden shadow-sm">
                                <table className="w-full text-left">
                                    <thead>
                                        <tr className="bg-slate-50/50 border-b border-slate-50">
                                            <th className="px-6 py-4 text-[9px] font-black text-slate-400 uppercase tracking-widest">Field Name</th>
                                            <th className="px-6 py-4 text-[9px] font-black text-slate-400 uppercase tracking-widest">Extracted Value</th>
                                            <th className="px-6 py-4 text-[9px] font-black text-slate-400 uppercase tracking-widest text-center">Score</th>
                                            <th className="px-6 py-4 text-[9px] font-black text-slate-400 uppercase tracking-widest">Category</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-50">
                                        {groupedByDoc[docName].map((field, idx) => (
                                            <tr
                                                key={idx}
                                                onMouseDown={() => setActiveField(field.path)}
                                                className={`group transition-all ${activeField === field.path ? 'bg-[#FDECEC]/50' : 'hover:bg-slate-50/50'}`}
                                            >
                                                <td className="px-6 py-4 text-[10px] font-black text-slate-600 uppercase tracking-tight">
                                                    {field.key.replace(/_/g, ' ')}
                                                </td>
                                                <td className="px-6 py-4">
                                                    <input
                                                        type="text"
                                                        value={field.value || ''}
                                                        onChange={(e) => handleFieldChange(field.path, e.target.value)}
                                                        className={`w-full bg-transparent border-b border-transparent focus:border-[#C62828] outline-none text-xs font-black py-1 ${field.value === 'NOT_DETECTED' || !field.value ? 'text-rose-500 italic' : 'text-slate-800'
                                                            }`}
                                                        placeholder="NOT_DETECTED"
                                                    />
                                                </td>
                                                <td className="px-6 py-4 text-center">
                                                    <div className={`inline-flex px-1.5 py-0.5 rounded text-[8px] font-black ${field.confidence > 0.85 ? 'bg-emerald-50 text-emerald-600' :
                                                        field.confidence > 0.65 ? 'bg-amber-50 text-amber-600' : 'bg-rose-50 text-rose-600'
                                                        }`}>
                                                        {Math.round(field.confidence * 100)}%
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 text-[8px] font-black text-slate-300 uppercase">
                                                    {field.section}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    ))}
                </div>

                <div className="flex items-center justify-between pt-6 border-t border-slate-100 bg-white mt-auto">
                    <button onClick={onReupload} className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 hover:text-[#C62828] transition-colors">
                        Discard & Re-upload
                    </button>
                    <button onClick={onConfirm} className="bg-slate-900 text-white px-10 py-4 rounded-2xl font-black text-[10px] uppercase tracking-[0.2em] shadow-xl hover:bg-[#C62828] transition-all flex items-center gap-3">
                        Commit Intelligence <ShieldCheck className="w-4 h-4" />
                    </button>
                </div>
            </div>
        </div>
    );
}
