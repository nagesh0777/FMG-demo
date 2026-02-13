import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Clock, FileText, User, Shield, AlertTriangle, CheckCircle2, XCircle, Search, Filter } from 'lucide-react';
import { adminService } from '../services/api';

export default function AuditLogViewer() {
    const [logs, setLogs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [filterAction, setFilterAction] = useState('');

    useEffect(() => { loadLogs(); }, []);

    const loadLogs = async () => {
        setLoading(true);
        try {
            const res = await adminService.getAuditLogs();
            setLogs(res.data);
        } catch (err) { console.error(err); }
        finally { setLoading(false); }
    };

    const filteredLogs = logs.filter(l => {
        const matchesSearch = !searchQuery ||
            l.action.toLowerCase().includes(searchQuery.toLowerCase()) ||
            (l.performedBy || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
            (l.details || '').toLowerCase().includes(searchQuery.toLowerCase());
        const matchesAction = !filterAction || l.action.includes(filterAction);
        return matchesSearch && matchesAction;
    });

    const getIcon = (action) => {
        if (action.includes('LOGIN')) return <User size={14} className="text-blue-500" />;
        if (action.includes('CREATED')) return <FileText size={14} className="text-emerald-500" />;
        if (action.includes('APPROVED')) return <CheckCircle2 size={14} className="text-green-500" />;
        if (action.includes('REJECTED')) return <XCircle size={14} className="text-rose-500" />;
        if (action.includes('OVERRIDE')) return <AlertTriangle size={14} className="text-amber-500" />;
        if (action.includes('DELETED')) return <XCircle size={14} className="text-red-500" />;
        return <Shield size={14} className="text-gray-500" />;
    };

    const getRoleBadge = (role) => {
        const colors = {
            FMG_ADMIN: 'bg-purple-50 text-purple-700',
            FMG_EMPLOYEE: 'bg-blue-50 text-blue-700',
            CARRIER_USER: 'bg-indigo-50 text-indigo-700',
        };
        return (
            <span className={`${colors[role] || 'bg-gray-50 text-gray-600'} px-2 py-0.5 rounded-full text-[9px] font-bold uppercase`}>
                {role || 'SYSTEM'}
            </span>
        );
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-xl font-bold text-gray-800">Audit Logs</h2>
                    <p className="text-sm text-gray-500">{logs.length} total events</p>
                </div>
                <div className="flex items-center gap-3">
                    <div className="relative">
                        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                        <input value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                            placeholder="Search logs..." className="pl-9 pr-4 py-2 rounded-lg border border-gray-200 bg-white text-sm w-48 focus:border-red-300 outline-none" />
                    </div>
                    <select value={filterAction} onChange={e => setFilterAction(e.target.value)}
                        className="px-3 py-2 rounded-lg border border-gray-200 bg-white text-sm outline-none">
                        <option value="">All Actions</option>
                        <option value="LOGIN">Logins</option>
                        <option value="CLAIM">Claims</option>
                        <option value="CARRIER">Carrier</option>
                        <option value="OVERRIDE">Overrides</option>
                        <option value="DECISION">Decisions</option>
                    </select>
                </div>
            </div>

            <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
                <div className="divide-y divide-gray-50">
                    {filteredLogs.map((log) => (
                        <div key={log.id} className="px-5 py-3.5 hover:bg-gray-50/50 transition-colors flex items-start gap-4">
                            <div className="mt-1 w-8 h-8 rounded-lg bg-gray-50 flex items-center justify-center flex-shrink-0">
                                {getIcon(log.action)}
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                    <span className="text-sm font-semibold text-gray-800">{log.action}</span>
                                    {getRoleBadge(log.performedByRole)}
                                </div>
                                <p className="text-xs text-gray-500 mt-0.5 truncate">{log.details}</p>
                                <div className="flex items-center gap-3 mt-1 text-[10px] text-gray-400">
                                    <span className="flex items-center gap-1"><User size={10} /> {log.performedBy}</span>
                                    <span className="flex items-center gap-1"><Clock size={10} /> {new Date(log.timestamp).toLocaleString()}</span>
                                    {log.entityType && <span>{log.entityType} #{log.entityId}</span>}
                                </div>
                            </div>
                        </div>
                    ))}
                    {filteredLogs.length === 0 && (
                        <div className="py-16 text-center text-gray-400 text-sm">
                            <Shield size={36} className="mx-auto mb-3 opacity-30" />
                            No audit logs found
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
