import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Building2, Plus, Edit3, Users, Mail, Phone, ExternalLink,
    Shield, XCircle, CheckCircle2, Loader2, Search
} from 'lucide-react';
import { adminService } from '../services/api';

export default function CarrierManagement() {
    const [carriers, setCarriers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showCreateForm, setShowCreateForm] = useState(false);
    const [editingCarrier, setEditingCarrier] = useState(null);
    const [searchQuery, setSearchQuery] = useState('');

    // Form state
    const [form, setForm] = useState({ code: '', name: '', contactEmail: '', contactPhone: '', address: '', apiEndpoint: '' });

    useEffect(() => { loadCarriers(); }, []);

    const loadCarriers = async () => {
        setLoading(true);
        try {
            const res = await adminService.getCarriers();
            setCarriers(res.data);
        } catch (err) { console.error(err); }
        finally { setLoading(false); }
    };

    const handleCreate = async () => {
        try {
            await adminService.createCarrier(form);
            setForm({ code: '', name: '', contactEmail: '', contactPhone: '', address: '', apiEndpoint: '' });
            setShowCreateForm(false);
            loadCarriers();
        } catch (err) { alert(err?.response?.data?.error || 'Failed to create carrier'); }
    };

    const handleUpdate = async () => {
        try {
            await adminService.updateCarrier(editingCarrier.id, form);
            setEditingCarrier(null);
            setForm({ code: '', name: '', contactEmail: '', contactPhone: '', address: '', apiEndpoint: '' });
            loadCarriers();
        } catch (err) { console.error(err); }
    };

    const startEdit = (carrier) => {
        setEditingCarrier(carrier);
        setForm({
            code: carrier.code, name: carrier.name,
            contactEmail: carrier.contactEmail || '',
            contactPhone: carrier.contactPhone || '',
            address: carrier.address || '',
            apiEndpoint: carrier.apiEndpoint || ''
        });
        setShowCreateForm(false);
    };

    const filteredCarriers = carriers.filter(c =>
        c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.code.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const FormFields = ({ isEdit }) => (
        <div className="space-y-4">
            {!isEdit && (
                <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">Carrier Code</label>
                    <input value={form.code} onChange={e => setForm({ ...form, code: e.target.value })}
                        className="w-full px-3 py-2.5 rounded-lg border border-gray-200 bg-gray-50 text-sm focus:border-red-400 focus:bg-white outline-none"
                        placeholder="e.g., ICICI-LOMBARD" />
                </div>
            )}
            <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Name</label>
                <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-lg border border-gray-200 bg-gray-50 text-sm focus:border-red-400 focus:bg-white outline-none"
                    placeholder="ICICI Lombard General Insurance" />
            </div>
            <div className="grid grid-cols-2 gap-3">
                <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">Email</label>
                    <input value={form.contactEmail} onChange={e => setForm({ ...form, contactEmail: e.target.value })}
                        className="w-full px-3 py-2.5 rounded-lg border border-gray-200 bg-gray-50 text-sm focus:border-red-400 focus:bg-white outline-none"
                        placeholder="claims@carrier.com" />
                </div>
                <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">Phone</label>
                    <input value={form.contactPhone} onChange={e => setForm({ ...form, contactPhone: e.target.value })}
                        className="w-full px-3 py-2.5 rounded-lg border border-gray-200 bg-gray-50 text-sm focus:border-red-400 focus:bg-white outline-none"
                        placeholder="+91-22-XXXXXXXX" />
                </div>
            </div>
            <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">API Endpoint (Callback URL)</label>
                <input value={form.apiEndpoint} onChange={e => setForm({ ...form, apiEndpoint: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-lg border border-gray-200 bg-gray-50 text-sm focus:border-red-400 focus:bg-white outline-none"
                    placeholder="https://api.carrier.com/claims/callback" />
            </div>
        </div>
    );

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-xl font-bold text-gray-800">Carrier Management</h2>
                    <p className="text-sm text-gray-500">{carriers.length} registered carriers</p>
                </div>
                <div className="flex items-center gap-3">
                    <div className="relative">
                        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                        <input value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                            placeholder="Search carriers..." className="pl-9 pr-4 py-2 rounded-lg border border-gray-200 bg-white text-sm w-48 focus:border-red-300 outline-none" />
                    </div>
                    <button onClick={() => { setShowCreateForm(!showCreateForm); setEditingCarrier(null); }}
                        className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-semibold hover:bg-red-700 transition-colors">
                        <Plus size={16} /> Add Carrier
                    </button>
                </div>
            </div>

            <AnimatePresence>
                {(showCreateForm || editingCarrier) && (
                    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                        className="bg-white rounded-xl border border-gray-100 shadow-sm p-6 overflow-hidden">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="font-semibold text-gray-800">{editingCarrier ? 'Edit Carrier' : 'New Carrier'}</h3>
                            <button onClick={() => { setShowCreateForm(false); setEditingCarrier(null); }} className="text-gray-400 hover:text-gray-600">
                                <XCircle size={20} />
                            </button>
                        </div>
                        <FormFields isEdit={!!editingCarrier} />
                        <div className="flex gap-3 mt-5">
                            <button onClick={editingCarrier ? handleUpdate : handleCreate}
                                className="px-5 py-2.5 bg-red-600 text-white rounded-lg text-sm font-semibold hover:bg-red-700">
                                {editingCarrier ? 'Update' : 'Create'} Carrier
                            </button>
                            <button onClick={() => { setShowCreateForm(false); setEditingCarrier(null); }}
                                className="px-5 py-2.5 border border-gray-200 text-gray-600 rounded-lg text-sm font-medium hover:bg-gray-50">
                                Cancel
                            </button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Carrier Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredCarriers.map(carrier => (
                    <motion.div key={carrier.id}
                        whileHover={{ y: -2 }}
                        className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 hover:shadow-md transition-all"
                    >
                        <div className="flex items-start justify-between mb-4">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-red-500 to-red-700 flex items-center justify-center">
                                    <Building2 size={20} className="text-white" />
                                </div>
                                <div>
                                    <h4 className="font-semibold text-sm text-gray-800">{carrier.name}</h4>
                                    <p className="text-[10px] font-mono text-gray-400">{carrier.code}</p>
                                </div>
                            </div>
                            <button onClick={() => startEdit(carrier)} className="p-1.5 rounded-lg hover:bg-gray-100">
                                <Edit3 size={14} className="text-gray-400" />
                            </button>
                        </div>

                        <div className="space-y-2 mb-4 text-xs">
                            {carrier.contactEmail && (
                                <div className="flex items-center gap-2 text-gray-500">
                                    <Mail size={12} /> {carrier.contactEmail}
                                </div>
                            )}
                            {carrier.contactPhone && (
                                <div className="flex items-center gap-2 text-gray-500">
                                    <Phone size={12} /> {carrier.contactPhone}
                                </div>
                            )}
                        </div>

                        <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                            <div className="flex items-center gap-3 text-xs text-gray-500">
                                <span className="flex items-center gap-1"><Users size={12} /> {carrier.userCount} users</span>
                                <span className="flex items-center gap-1"><Shield size={12} /> {carrier.totalClaims} claims</span>
                            </div>
                            <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase ${carrier.active ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                                }`}>
                                {carrier.active ? 'Active' : 'Inactive'}
                            </span>
                        </div>
                    </motion.div>
                ))}
            </div>
        </div>
    );
}
