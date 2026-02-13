import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    LayoutDashboard, PlusCircle, FileText, Settings, LogOut, Bell, Search, Menu, X, User,
    History, BarChart3, Shield, Building2, Users, ClipboardList, TrendingUp,
    Send, CheckCircle2, XCircle, AlertTriangle, Clock, Eye, ChevronRight,
    RefreshCw, Loader2, Plus, Trash2, Paperclip
} from 'lucide-react';

// Component imports
import Dashboard from './components/Dashboard';
import ClaimProfile from './components/ClaimProfile';
import FileUpload from './components/FileUpload';
import AuditReviewStep from './components/AuditReviewStep';
import HistoryList from './components/HistoryList';
import LoginPage from './components/LoginPage';
import CarrierDashboard from './components/CarrierDashboard';
import CustomerPortal from './components/CustomerPortal';
import CarrierManagement from './components/CarrierManagement';
import AuditLogViewer from './components/AuditLogViewer';
import ClaimRequestsQueue from './components/ClaimRequestsQueue';
import CarrierSubmitModal from './components/CarrierSubmitModal';
import Statistics from './components/Statistics';
import { authService, formService, adminService } from './services/api';

// Sidebar Item Component
function SidebarItem({ icon: Icon, label, active, onClick, badge }) {
    return (
        <button
            onClick={onClick}
            className={`w-full flex items-center justify-between gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${active
                ? 'bg-red-50 text-red-700 border border-red-100'
                : 'text-gray-600 hover:bg-gray-50 hover:text-gray-800 border border-transparent'
                }`}
        >
            <div className="flex items-center gap-3">
                <Icon size={18} />
                <span>{label}</span>
            </div>
            {badge !== undefined && badge > 0 && (
                <span className="bg-red-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full min-w-[18px] text-center">
                    {badge}
                </span>
            )}
        </button>
    );
}

function App() {
    // Auth state
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [currentUser, setCurrentUser] = useState(null);
    const [authLoading, setAuthLoading] = useState(true);

    // FMG App state
    const [activePage, setActivePage] = useState('dashboard');
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

    // Dashboard
    const [dashboardStats, setDashboardStats] = useState(null);

    // Wizard
    const [wizardStep, setWizardStep] = useState(0);
    const [primaryFile, setPrimaryFile] = useState(null);
    const [secondaryFile, setSecondaryFile] = useState(null);
    const [primaryFormId, setPrimaryFormId] = useState(null);
    const [ocrResult, setOcrResult] = useState(null);
    const [isProcessing, setIsProcessing] = useState(false);

    // Evidence documents (no OCR/LLM — just for records)
    const [evidenceDocs, setEvidenceDocs] = useState([]);

    // Claim profile
    const [selectedClaimId, setSelectedClaimId] = useState(null);
    const [selectedClaimData, setSelectedClaimData] = useState(null);

    // Carrier submit modal
    const [showCarrierModal, setShowCarrierModal] = useState(false);
    const [carrierModalClaimId, setCarrierModalClaimId] = useState(null);
    const [carrierModalClaimData, setCarrierModalClaimData] = useState(null);

    // Notifications
    const [showNotifications, setShowNotifications] = useState(false);
    const [notifications, setNotifications] = useState([]);
    const [readNotifIds, setReadNotifIds] = useState(() => {
        try { return JSON.parse(localStorage.getItem('read_notif_ids') || '[]'); } catch { return []; }
    });
    const [notifLoading, setNotifLoading] = useState(false);
    const notifRef = React.useRef(null);

    // History filter
    const [historyFilter, setHistoryFilter] = useState('ALL');

    // ======================= AUTH =======================
    useEffect(() => {
        checkAuth();
    }, []);

    const checkAuth = async () => {
        const token = localStorage.getItem('jwt_token');
        if (token) {
            try {
                const res = await authService.me();
                const userData = res.data;
                localStorage.setItem('user_data', JSON.stringify(userData));
                setCurrentUser(userData);
                setIsAuthenticated(true);
            } catch {
                localStorage.removeItem('jwt_token');
                localStorage.removeItem('user_data');
            }
        }
        setAuthLoading(false);
    };

    const handleLogin = async (username, password) => {
        const res = await authService.login({ username, password });
        const { token, ...userData } = res.data;
        localStorage.setItem('jwt_token', token);
        localStorage.setItem('user_data', JSON.stringify(userData));
        setCurrentUser(userData);
        setIsAuthenticated(true);
    };

    const handleLogout = () => {
        authService.logout();
        setIsAuthenticated(false);
        setCurrentUser(null);
        setActivePage('dashboard');
    };

    // ============ NOTIFICATIONS ============
    const loadNotifications = async () => {
        setNotifLoading(true);
        try {
            const res = await adminService.getAuditLogs();
            const logs = (res.data || []).slice(0, 30);
            setNotifications(logs);
        } catch (err) {
            // If not admin, try loading from claim history as notifications
            try {
                const res = await formService.getHistory();
                const claims = (res.data || []).slice(0, 20);
                const notifs = claims.map(c => ({
                    id: c.id,
                    action: c.status === 'CARRIER_APPROVED' ? 'CARRIER_APPROVED' :
                        c.status === 'CARRIER_REJECTED' ? 'CARRIER_REJECTED' :
                            c.status === 'PENDING_REVIEW' ? 'CLAIM_REVIEWED' :
                                c.status === 'SUBMITTED_TO_CARRIER' ? 'CLAIM_SUBMITTED' :
                                    'CLAIM_CREATED',
                    entityType: 'CLAIM',
                    entityId: c.id,
                    details: `Claim #${c.id} — ${c.status?.replace(/_/g, ' ') || 'Updated'}`,
                    performedBy: c.createdBy || 'System',
                    timestamp: c.uploadedAt || c.createdAt,
                }));
                setNotifications(notifs);
            } catch { /* silent */ }
        } finally {
            setNotifLoading(false);
        }
    };

    const toggleNotifications = () => {
        if (!showNotifications) {
            loadNotifications();
        }
        setShowNotifications(prev => !prev);
    };

    const markAllRead = () => {
        const ids = notifications.map(n => n.id);
        setReadNotifIds(ids);
        localStorage.setItem('read_notif_ids', JSON.stringify(ids));
    };

    const unreadCount = notifications.filter(n => !readNotifIds.includes(n.id)).length;

    // Close notification panel on outside click
    useEffect(() => {
        const handleClickOutside = (e) => {
            if (notifRef.current && !notifRef.current.contains(e.target)) {
                setShowNotifications(false);
            }
        };
        if (showNotifications) document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [showNotifications]);

    // Notification icon/color helpers
    const getNotifConfig = (action) => {
        const configs = {
            CLAIM_CREATED: { icon: PlusCircle, color: '#3b82f6', bg: '#eff6ff', label: 'Claim Created' },
            CLAIM_SUBMITTED: { icon: Send, color: '#7c3aed', bg: '#f5f3ff', label: 'Submitted to Carrier' },
            CARRIER_APPROVED: { icon: CheckCircle2, color: '#059669', bg: '#ecfdf5', label: 'Carrier Approved' },
            CARRIER_REJECTED: { icon: XCircle, color: '#dc2626', bg: '#fef2f2', label: 'Carrier Rejected' },
            CARRIER_DECISION_APPROVED: { icon: CheckCircle2, color: '#059669', bg: '#ecfdf5', label: 'Carrier Approved' },
            CARRIER_DECISION_REJECTED: { icon: XCircle, color: '#dc2626', bg: '#fef2f2', label: 'Carrier Rejected' },
            CLAIM_REVIEWED: { icon: Eye, color: '#d97706', bg: '#fffbeb', label: 'Claim Reviewed' },
            EVIDENCE_UPLOADED: { icon: FileText, color: '#0891b2', bg: '#ecfeff', label: 'Evidence Uploaded' },
            DECISION_OVERRIDE: { icon: Shield, color: '#ea580c', bg: '#fff7ed', label: 'Decision Override' },
        };
        return configs[action] || { icon: Bell, color: '#6b7280', bg: '#f9fafb', label: action?.replace(/_/g, ' ') || 'Activity' };
    };

    const getRelativeTime = (timestamp) => {
        if (!timestamp) return '';
        const now = new Date();
        const then = new Date(timestamp);
        const diff = Math.floor((now - then) / 1000);
        if (diff < 60) return 'Just now';
        if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
        if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
        if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
        return then.toLocaleDateString();
    };

    // ============ FMG EMPLOYEE / ADMIN APP =======================
    useEffect(() => {
        if (isAuthenticated && currentUser && currentUser.role !== 'CARRIER_USER') {
            loadDashboardStats();
        }
    }, [isAuthenticated, currentUser]);

    const loadDashboardStats = async () => {
        try {
            const res = await adminService.getStats();
            setDashboardStats(res.data);
        } catch (err) {
            console.error('Dashboard stats failed', err);
        }
    };

    // ======================= CLAIM OPERATIONS =======================

    const handleNavigateToHistory = (filter = 'ALL') => {
        setHistoryFilter(filter);
        setActivePage('history');
    };

    const handleViewClaim = async (id) => {
        try {
            const res = await formService.getResults(id);
            setSelectedClaimId(id);
            setSelectedClaimData(res.data);
            setActivePage('claim-profile');
        } catch (err) {
            console.error('Failed to load claim', err);
        }
    };

    // Wizard handlers
    const startWizard = () => {
        setWizardStep(1);
        setPrimaryFile(null);
        setSecondaryFile(null);
        setPrimaryFormId(null);
        setOcrResult(null);
        setEvidenceDocs([]);
        setActivePage('create-claim');
    };

    // Evidence doc helpers
    const addEvidenceSlot = () => {
        setEvidenceDocs(prev => [...prev, { id: Date.now(), name: '', file: null }]);
    };
    const removeEvidenceSlot = (id) => {
        setEvidenceDocs(prev => prev.filter(d => d.id !== id));
    };
    const updateEvidenceName = (id, name) => {
        setEvidenceDocs(prev => prev.map(d => d.id === id ? { ...d, name } : d));
    };
    const updateEvidenceFile = (id, file) => {
        setEvidenceDocs(prev => prev.map(d => d.id === id ? { ...d, file } : d));
    };

    const handleWizardSubmit = async () => {
        if (!primaryFile) return;
        setIsProcessing(true);
        try {
            const res1 = await formService.upload(primaryFile, 'PRIMARY', 'Claim Form');
            const formId = res1.data.id;
            setPrimaryFormId(formId);

            if (secondaryFile) {
                await formService.upload(secondaryFile, 'SUPPORTING', 'Combined Medical Document', formId);
            }

            // Upload evidence documents (no OCR/LLM — just for records)
            for (const evDoc of evidenceDocs) {
                if (evDoc.file) {
                    await formService.uploadEvidence(
                        evDoc.file,
                        evDoc.name || evDoc.file.name,
                        formId
                    );
                }
            }

            // Poll for results
            let attempts = 0;
            let result = null;
            while (attempts < 60) {
                await new Promise(r => setTimeout(r, 3000));
                const res = await formService.getResults(formId);
                if (res.data.status === 'PENDING_REVIEW' || res.data.status === 'COMPLETED') {
                    result = res.data;
                    break;
                }
                if (res.data.status === 'FAILED') {
                    throw new Error('Processing failed');
                }
                attempts++;
            }

            if (result) {
                setOcrResult(result);
                setWizardStep(2);
            }
        } catch (err) {
            alert('Processing failed: ' + (err.message || 'Unknown error'));
        } finally {
            setIsProcessing(false);
        }
    };

    const handleAuditConfirm = async (updatedData) => {
        try {
            // Extract the actual ExtractedData from the response wrapper
            const extractedData = updatedData?.data || updatedData;
            await formService.confirm(primaryFormId, extractedData);
            const res = await formService.getResults(primaryFormId);
            setSelectedClaimId(primaryFormId);
            setSelectedClaimData(res.data);
            setActivePage('claim-profile');
            setWizardStep(0);
            loadDashboardStats();
        } catch (err) {
            alert('Confirmation failed');
        }
    };

    const openCarrierSubmitModal = (claimId, claimData) => {
        setCarrierModalClaimId(claimId);
        setCarrierModalClaimData(claimData);
        setShowCarrierModal(true);
    };

    const handleCarrierSubmitted = () => {
        loadDashboardStats();
        if (selectedClaimId) {
            handleViewClaim(selectedClaimId);
        }
    };

    // ======================= AUTH GUARD =======================
    if (authLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50">
                <Loader2 size={32} className="animate-spin text-red-600" />
            </div>
        );
    }

    if (!isAuthenticated) {
        return <LoginPage onLogin={handleLogin} />;
    }

    // ======================= CARRIER PORTAL =======================
    if (currentUser?.role === 'CARRIER_USER') {
        return <CarrierDashboard onLogout={handleLogout} />;
    }

    // ======================= CUSTOMER PORTAL =======================
    if (currentUser?.role === 'CUSTOMER') {
        return <CustomerPortal currentUser={currentUser} onLogout={handleLogout} />;
    }

    // ======================= FMG PORTAL (ADMIN + EMPLOYEE) =======================
    const isAdmin = currentUser?.role === 'FMG_ADMIN';

    const sidebarItems = [
        { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { key: 'create-claim', label: 'Create Claim', icon: PlusCircle },
        { key: 'claim-requests', label: 'Claim Requests', icon: ClipboardList },
        { key: 'history', label: 'Claim History', icon: History },
        { key: 'carrier-submissions', label: 'Carrier Submissions', icon: Send },
        ...(isAdmin ? [
            { key: 'statistics', label: 'Statistics', icon: BarChart3 },
            { key: 'carrier-management', label: 'Carrier Management', icon: Building2 },
            { key: 'audit-logs', label: 'Audit Logs', icon: Shield },
        ] : []),
        { key: 'settings', label: 'Settings', icon: Settings },
    ];

    const StatCard = ({ label, value, icon: Icon, color, gradient, onClick }) => (
        <motion.div
            whileHover={{ y: -2, scale: 1.01 }}
            onClick={onClick}
            className={`bg-white rounded-xl border border-gray-100 p-5 shadow-sm hover:shadow-md transition-all ${onClick ? 'cursor-pointer' : ''}`}
        >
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

    return (
        <div className="flex h-screen bg-gray-50/80">
            {/* Sidebar */}
            <aside className={`${sidebarCollapsed ? 'w-16' : 'w-64'} bg-white border-r border-gray-100 flex flex-col shadow-sm transition-all duration-300`}>
                {/* Logo */}
                <div className="p-5 border-b border-gray-100">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                            style={{ background: 'linear-gradient(135deg, #C62828 0%, #E53935 100%)' }}>
                            <Shield className="w-5 h-5 text-white" />
                        </div>
                        {!sidebarCollapsed && (
                            <div>
                                <h2 className="font-bold text-sm text-gray-800">FMG Platform</h2>
                                <p className="text-[10px] text-gray-400 uppercase tracking-wider">
                                    {isAdmin ? 'Administrator' : 'Claims Analyst'}
                                </p>
                            </div>
                        )}
                    </div>
                </div>

                {/* Nav */}
                <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
                    {sidebarItems.map(item => (
                        <SidebarItem
                            key={item.key}
                            icon={item.icon}
                            label={sidebarCollapsed ? '' : item.label}
                            active={activePage === item.key}
                            onClick={() => {
                                if (item.key === 'create-claim') startWizard();
                                else setActivePage(item.key);
                            }}
                        />
                    ))}
                </nav>

                {/* User */}
                <div className="p-4 border-t border-gray-100">
                    {!sidebarCollapsed && (
                        <div className="flex items-center gap-3 px-3 py-2 mb-2">
                            <div className="w-8 h-8 rounded-full bg-red-100 flex items-center justify-center">
                                <User size={14} className="text-red-700" />
                            </div>
                            <div className="min-w-0">
                                <p className="text-xs font-semibold text-gray-700 truncate">{currentUser?.fullName}</p>
                                <p className="text-[10px] text-gray-400">{currentUser?.role}</p>
                            </div>
                        </div>
                    )}
                    <button
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2 px-4 py-2 rounded-lg text-gray-500 hover:text-red-600 hover:bg-red-50 transition-all text-sm"
                    >
                        <LogOut size={16} />
                        {!sidebarCollapsed && 'Sign Out'}
                    </button>
                </div>
            </aside>

            {/* Main */}
            <main className="flex-1 overflow-y-auto">
                {/* Top Bar */}
                <header className="sticky top-0 z-20 bg-white/80 backdrop-blur-lg border-b border-gray-100 px-8 py-3 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <button onClick={() => setSidebarCollapsed(!sidebarCollapsed)} className="p-2 rounded-lg hover:bg-gray-100 lg:hidden">
                            <Menu size={20} />
                        </button>
                        <h1 className="text-lg font-semibold text-gray-800 capitalize">
                            {activePage.replace(/-/g, ' ')}
                        </h1>
                    </div>
                    <div className="flex items-center gap-3">
                        {/* Notification Bell */}
                        <div className="relative" ref={notifRef}>
                            <button
                                onClick={toggleNotifications}
                                className="p-2 rounded-lg hover:bg-gray-100 relative transition-colors"
                                id="notification-bell"
                            >
                                <Bell size={18} className={showNotifications ? 'text-red-600' : 'text-gray-500'} />
                                {unreadCount > 0 && (
                                    <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] flex items-center justify-center bg-red-500 text-white text-[9px] font-bold rounded-full px-1 shadow-sm">
                                        {unreadCount > 99 ? '99+' : unreadCount}
                                    </span>
                                )}
                            </button>

                            {/* Notification Dropdown */}
                            <AnimatePresence>
                                {showNotifications && (
                                    <motion.div
                                        initial={{ opacity: 0, y: -8, scale: 0.96 }}
                                        animate={{ opacity: 1, y: 0, scale: 1 }}
                                        exit={{ opacity: 0, y: -8, scale: 0.96 }}
                                        transition={{ duration: 0.2 }}
                                        className="absolute right-0 top-12 w-[400px] bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden z-50"
                                        style={{ maxHeight: '520px' }}
                                    >
                                        {/* Header */}
                                        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between bg-gradient-to-r from-gray-50 to-white">
                                            <div>
                                                <h3 className="font-bold text-gray-800 text-sm">Notifications</h3>
                                                <p className="text-[10px] text-gray-400 mt-0.5">
                                                    {unreadCount > 0 ? `${unreadCount} unread` : 'All caught up!'}
                                                </p>
                                            </div>
                                            {unreadCount > 0 && (
                                                <button
                                                    onClick={markAllRead}
                                                    className="text-[11px] text-red-600 hover:text-red-700 font-semibold hover:bg-red-50 px-2.5 py-1 rounded-lg transition-colors"
                                                >
                                                    Mark all read
                                                </button>
                                            )}
                                        </div>

                                        {/* Notification List */}
                                        <div className="overflow-y-auto" style={{ maxHeight: '420px' }}>
                                            {notifLoading ? (
                                                <div className="flex items-center justify-center py-12">
                                                    <Loader2 size={24} className="animate-spin text-red-400" />
                                                </div>
                                            ) : notifications.length === 0 ? (
                                                <div className="text-center py-12 px-6">
                                                    <Bell size={36} className="mx-auto mb-3 text-gray-200" />
                                                    <p className="text-sm text-gray-400 font-medium">No notifications yet</p>
                                                    <p className="text-xs text-gray-300 mt-1">Activity will appear here</p>
                                                </div>
                                            ) : (
                                                notifications.map((notif, idx) => {
                                                    const config = getNotifConfig(notif.action);
                                                    const IconComp = config.icon;
                                                    const isUnread = !readNotifIds.includes(notif.id);

                                                    return (
                                                        <div
                                                            key={notif.id || idx}
                                                            onClick={() => {
                                                                if (notif.entityType === 'CLAIM' && notif.entityId) {
                                                                    openClaimProfile(notif.entityId);
                                                                    setShowNotifications(false);
                                                                    // Mark this one as read
                                                                    if (isUnread) {
                                                                        const updated = [...readNotifIds, notif.id];
                                                                        setReadNotifIds(updated);
                                                                        localStorage.setItem('read_notif_ids', JSON.stringify(updated));
                                                                    }
                                                                }
                                                            }}
                                                            className={`flex items-start gap-3 px-5 py-3.5 border-b border-gray-50 hover:bg-gray-50/80 transition-colors cursor-pointer ${isUnread ? 'bg-blue-50/30' : ''
                                                                }`}
                                                        >
                                                            <div
                                                                className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5"
                                                                style={{ backgroundColor: config.bg }}
                                                            >
                                                                <IconComp size={16} style={{ color: config.color }} />
                                                            </div>
                                                            <div className="flex-1 min-w-0">
                                                                <div className="flex items-center gap-2">
                                                                    <span className="text-xs font-bold" style={{ color: config.color }}>
                                                                        {config.label}
                                                                    </span>
                                                                    {isUnread && (
                                                                        <span className="w-1.5 h-1.5 rounded-full bg-blue-500 flex-shrink-0" />
                                                                    )}
                                                                </div>
                                                                <p className="text-[11px] text-gray-600 mt-0.5 truncate">
                                                                    {notif.details || `${notif.entityType} #${notif.entityId}`}
                                                                </p>
                                                                <div className="flex items-center gap-2 mt-1">
                                                                    <span className="text-[9px] text-gray-400">
                                                                        {notif.performedBy && `by ${notif.performedBy}`}
                                                                    </span>
                                                                    <span className="text-[9px] text-gray-300">
                                                                        {getRelativeTime(notif.timestamp)}
                                                                    </span>
                                                                </div>
                                                            </div>
                                                            {notif.entityType === 'CLAIM' && (
                                                                <ChevronRight size={14} className="text-gray-300 mt-2 flex-shrink-0" />
                                                            )}
                                                        </div>
                                                    );
                                                })
                                            )}
                                        </div>

                                        {/* Footer */}
                                        {notifications.length > 0 && isAdmin && (
                                            <div className="px-5 py-3 border-t border-gray-100 bg-gray-50/50">
                                                <button
                                                    onClick={() => { setActivePage('audit-logs'); setShowNotifications(false); }}
                                                    className="text-[11px] text-red-600 hover:text-red-700 font-semibold w-full text-center"
                                                >
                                                    View All Activity →
                                                </button>
                                            </div>
                                        )}
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>

                        <button onClick={loadDashboardStats} className="p-2 rounded-lg hover:bg-gray-100">
                            <RefreshCw size={18} className="text-gray-500" />
                        </button>
                    </div>
                </header>

                {/* Content */}
                <div className="p-8">
                    <AnimatePresence mode="wait">
                        {/* ============ DASHBOARD ============ */}
                        {activePage === 'dashboard' && (
                            <motion.div key="dashboard" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                                <div className="mb-8">
                                    <h2 className="text-2xl font-bold text-gray-800">Welcome back, {currentUser?.fullName}</h2>
                                    <p className="text-gray-500 text-sm mt-1">Here's an overview of your claims processing</p>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 mb-8">
                                    <StatCard label="Total Claims" value={dashboardStats?.totalClaims} icon={FileText} color="#1e40af" gradient="linear-gradient(135deg, #1e40af, #3b82f6)" onClick={() => handleNavigateToHistory('ALL')} />
                                    <StatCard label="Pending Review" value={dashboardStats?.pendingReview} icon={Clock} color="#d97706" gradient="linear-gradient(135deg, #d97706, #f59e0b)" onClick={() => handleNavigateToHistory('PENDING_REVIEW')} />
                                    <StatCard label="Submitted to Carrier" value={dashboardStats?.submitted} icon={Send} color="#7c3aed" gradient="linear-gradient(135deg, #7c3aed, #a78bfa)" />
                                    <StatCard label="Pending Carrier Decision" value={dashboardStats?.pendingCarrier} icon={AlertTriangle} color="#ea580c" gradient="linear-gradient(135deg, #ea580c, #fb923c)" />
                                    <StatCard label="Carrier Approved" value={dashboardStats?.carrierApproved} icon={CheckCircle2} color="#059669" gradient="linear-gradient(135deg, #059669, #10b981)" />
                                    <StatCard label="Carrier Rejected" value={dashboardStats?.carrierRejected} icon={XCircle} color="#dc2626" gradient="linear-gradient(135deg, #dc2626, #ef4444)" />
                                    <StatCard label="Manual Review" value={dashboardStats?.manualReview} icon={Eye} color="#0891b2" gradient="linear-gradient(135deg, #0891b2, #22d3ee)" onClick={() => handleNavigateToHistory('MANUAL_REVIEW')} />
                                    <StatCard label="TPA Approved" value={dashboardStats?.approved} icon={CheckCircle2} color="#16a34a" gradient="linear-gradient(135deg, #16a34a, #4ade80)" onClick={() => handleNavigateToHistory('APPROVED')} />
                                </div>

                                {/* Quick Actions */}
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
                                    <button onClick={startWizard}
                                        className="bg-white rounded-xl border border-gray-100 p-5 shadow-sm hover:shadow-md transition-all text-left group">
                                        <PlusCircle size={24} className="text-red-600 mb-3" />
                                        <h4 className="font-semibold text-gray-800 group-hover:text-red-700">Create New Claim</h4>
                                        <p className="text-xs text-gray-400 mt-1">Upload documents and start processing</p>
                                    </button>
                                    <button onClick={() => setActivePage('history')}
                                        className="bg-white rounded-xl border border-gray-100 p-5 shadow-sm hover:shadow-md transition-all text-left group">
                                        <History size={24} className="text-blue-600 mb-3" />
                                        <h4 className="font-semibold text-gray-800 group-hover:text-blue-700">View All Claims</h4>
                                        <p className="text-xs text-gray-400 mt-1">Browse and manage claim history</p>
                                    </button>
                                    {isAdmin && (
                                        <button onClick={() => setActivePage('carrier-management')}
                                            className="bg-white rounded-xl border border-gray-100 p-5 shadow-sm hover:shadow-md transition-all text-left group">
                                            <Building2 size={24} className="text-purple-600 mb-3" />
                                            <h4 className="font-semibold text-gray-800 group-hover:text-purple-700">Manage Carriers</h4>
                                            <p className="text-xs text-gray-400 mt-1">Add and configure carriers</p>
                                        </button>
                                    )}
                                </div>

                                {/* Recent Claims */}
                                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                                    <div className="px-6 py-4 border-b border-gray-50 flex items-center justify-between bg-gray-50/50">
                                        <h3 className="text-sm font-bold text-gray-700 uppercase tracking-wider">Recent Claims</h3>
                                        <button
                                            onClick={() => handleNavigateToHistory('ALL')}
                                            className="text-[10px] font-bold text-red-600 uppercase tracking-wider hover:underline"
                                        >
                                            View All →
                                        </button>
                                    </div>
                                    <div className="p-2">
                                        <HistoryList
                                            onViewClaim={handleViewClaim}
                                            onSubmitToCarrier={openCarrierSubmitModal}
                                            limit={8}
                                            compact={true}
                                        />
                                    </div>
                                </div>
                            </motion.div>
                        )}

                        {/* ============ CREATE CLAIM WIZARD ============ */}
                        {activePage === 'create-claim' && (
                            <motion.div key="create-claim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                                {wizardStep === 1 && (
                                    <div className="max-w-3xl mx-auto">
                                        <div className="mb-6">
                                            <h2 className="text-xl font-bold text-gray-800">Create New Claim</h2>
                                            <p className="text-sm text-gray-500">Upload required documents for AI extraction</p>
                                        </div>

                                        {/* Step indicators */}
                                        <div className="flex items-center gap-3 mb-8">
                                            {['Upload Documents', 'AI Extraction & Review', 'Submit to Carrier'].map((step, i) => (
                                                <div key={i} className={`flex items-center gap-2 ${i <= wizardStep - 1 ? 'text-red-700' : 'text-gray-400'}`}>
                                                    <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${i <= wizardStep - 1 ? 'bg-red-600 text-white' : 'bg-gray-200 text-gray-500'
                                                        }`}>{i + 1}</div>
                                                    <span className="text-xs font-medium hidden md:inline">{step}</span>
                                                    {i < 2 && <ChevronRight size={14} className="text-gray-300" />}
                                                </div>
                                            ))}
                                        </div>

                                        <div className="space-y-4">
                                            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
                                                <h3 className="font-semibold text-gray-800 mb-1">Document 1 — Claim Form <span className="text-red-500">*</span></h3>
                                                <p className="text-xs text-gray-400 mb-4">Primary insurance claim form (required)</p>
                                                <FileUpload onFileSelect={(f) => setPrimaryFile(f)} />
                                                {primaryFile && (
                                                    <p className="text-xs text-emerald-600 mt-2 flex items-center gap-1">
                                                        <CheckCircle2 size={12} /> {primaryFile.name}
                                                    </p>
                                                )}
                                            </div>

                                            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
                                                <h3 className="font-semibold text-gray-800 mb-1">Document 2 — Combined Medical Document <span className="text-red-500">*</span></h3>
                                                <p className="text-xs text-gray-400 mb-4">Hospital bills, discharge summary, etc.</p>
                                                <FileUpload onFileSelect={(f) => setSecondaryFile(f)} />
                                                {secondaryFile && (
                                                    <p className="text-xs text-emerald-600 mt-2 flex items-center gap-1">
                                                        <CheckCircle2 size={12} /> {secondaryFile.name}
                                                    </p>
                                                )}
                                            </div>

                                            {/* Dynamic Evidence Upload Forms */}
                                            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
                                                <div className="flex items-center justify-between mb-1">
                                                    <h3 className="font-semibold text-gray-800 flex items-center gap-2">
                                                        <Paperclip size={16} className="text-amber-600" />
                                                        Additional Evidence & Records
                                                    </h3>
                                                    <span className="text-[9px] text-gray-400 uppercase tracking-wider font-bold bg-gray-100 px-2 py-0.5 rounded">No AI Processing</span>
                                                </div>
                                                <p className="text-xs text-gray-400 mb-4">Upload supporting evidence documents (lab reports, prescriptions, ID proofs, etc.) — stored for records only, no OCR or AI analysis</p>

                                                {evidenceDocs.length > 0 && (
                                                    <div className="space-y-3 mb-4">
                                                        {evidenceDocs.map((evDoc, idx) => (
                                                            <div key={evDoc.id} className="flex items-start gap-3 p-3 rounded-lg border border-gray-100 bg-gray-50/50">
                                                                <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-amber-100 flex items-center justify-center text-amber-700 text-xs font-bold mt-0.5">
                                                                    {idx + 1}
                                                                </div>
                                                                <div className="flex-1 space-y-2">
                                                                    <input
                                                                        type="text"
                                                                        value={evDoc.name}
                                                                        onChange={(e) => updateEvidenceName(evDoc.id, e.target.value)}
                                                                        placeholder="Document name (e.g., Lab Report, ID Proof, Prescription)"
                                                                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:border-red-300 focus:ring-1 focus:ring-red-200 outline-none transition-all"
                                                                    />
                                                                    {!evDoc.file ? (
                                                                        <label className="flex items-center gap-2 px-3 py-2 border-2 border-dashed border-gray-200 rounded-lg cursor-pointer hover:border-red-300 hover:bg-red-50/30 transition-all">
                                                                            <Plus size={14} className="text-gray-400" />
                                                                            <span className="text-xs text-gray-400 font-medium">Select file (JPG, PNG, PDF)</span>
                                                                            <input
                                                                                type="file"
                                                                                className="hidden"
                                                                                accept="image/*,application/pdf"
                                                                                onChange={(e) => {
                                                                                    if (e.target.files[0]) updateEvidenceFile(evDoc.id, e.target.files[0]);
                                                                                }}
                                                                            />
                                                                        </label>
                                                                    ) : (
                                                                        <p className="text-xs text-emerald-600 flex items-center gap-1">
                                                                            <CheckCircle2 size={12} /> {evDoc.file.name}
                                                                        </p>
                                                                    )}
                                                                </div>
                                                                <button
                                                                    onClick={() => removeEvidenceSlot(evDoc.id)}
                                                                    className="p-1.5 rounded-lg text-gray-400 hover:text-rose-600 hover:bg-rose-50 transition-colors flex-shrink-0 mt-0.5"
                                                                >
                                                                    <Trash2 size={14} />
                                                                </button>
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}

                                                <button
                                                    onClick={addEvidenceSlot}
                                                    className="flex items-center gap-2 px-4 py-2.5 border-2 border-dashed border-gray-200 rounded-xl text-sm font-medium text-gray-500 hover:border-red-300 hover:text-red-600 hover:bg-red-50/30 transition-all w-full justify-center"
                                                >
                                                    <Plus size={16} /> Add Evidence Document
                                                </button>
                                            </div>
                                        </div>

                                        <div className="mt-6 flex gap-3">
                                            <button
                                                onClick={handleWizardSubmit}
                                                disabled={!primaryFile || isProcessing}
                                                className="flex items-center gap-2 px-6 py-3 rounded-xl text-white font-semibold text-sm disabled:opacity-50"
                                                style={{ background: 'linear-gradient(135deg, #C62828, #E53935)' }}
                                            >
                                                {isProcessing ? <Loader2 size={16} className="animate-spin" /> : <TrendingUp size={16} />}
                                                {isProcessing ? 'Running OCR + AI Extraction...' : 'Process Documents'}
                                            </button>
                                            <button onClick={() => setActivePage('dashboard')}
                                                className="px-6 py-3 border border-gray-200 text-gray-600 rounded-xl text-sm font-medium hover:bg-gray-50">
                                                Cancel
                                            </button>
                                        </div>
                                    </div>
                                )}

                                {wizardStep === 2 && ocrResult && (
                                    <AuditReviewStep
                                        wizardData={ocrResult}
                                        setWizardData={setOcrResult}
                                        onConfirm={() => handleAuditConfirm(ocrResult)}
                                        onReupload={() => setWizardStep(1)}
                                    />
                                )}
                            </motion.div>
                        )}

                        {/* ============ HISTORY ============ */}
                        {activePage === 'history' && (
                            <motion.div key="history" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                                <HistoryList
                                    onViewClaim={handleViewClaim}
                                    filter={historyFilter}
                                    onSubmitToCarrier={openCarrierSubmitModal}
                                />
                            </motion.div>
                        )}

                        {/* ============ CARRIER SUBMISSIONS ============ */}
                        {activePage === 'carrier-submissions' && (
                            <motion.div key="carrier-submissions" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                                <HistoryList
                                    onViewClaim={handleViewClaim}
                                    filter="SUBMITTED"
                                    onSubmitToCarrier={openCarrierSubmitModal}
                                    title="Carrier Submissions"
                                    subtitle="Claims submitted to insurance carriers"
                                />
                            </motion.div>
                        )}

                        {/* ============ CLAIM REQUESTS (Customer Claims Queue) ============ */}
                        {activePage === 'claim-requests' && (
                            <motion.div key="claim-requests" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                                <ClaimRequestsQueue />
                            </motion.div>
                        )}

                        {/* ============ CLAIM PROFILE ============ */}
                        {activePage === 'claim-profile' && selectedClaimData && (
                            <motion.div key="claim-profile" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                                <ClaimProfile
                                    claimId={selectedClaimId}
                                    data={selectedClaimData}
                                    onBack={() => setActivePage('history')}
                                    onSubmitToCarrier={() => openCarrierSubmitModal(
                                        selectedClaimId,
                                        selectedClaimData?.data
                                    )}
                                    isAdmin={isAdmin}
                                />
                            </motion.div>
                        )}

                        {/* ============ CARRIER MANAGEMENT (Admin) ============ */}
                        {activePage === 'carrier-management' && isAdmin && (
                            <motion.div key="carrier-mgmt" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                                <CarrierManagement />
                            </motion.div>
                        )}

                        {/* ============ AUDIT LOGS (Admin) ============ */}
                        {activePage === 'audit-logs' && isAdmin && (
                            <motion.div key="audit-logs" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                                <AuditLogViewer />
                            </motion.div>
                        )}

                        {/* ============ STATISTICS (Admin) ============ */}
                        {activePage === 'statistics' && isAdmin && (
                            <motion.div key="statistics" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                                <Statistics />
                            </motion.div>
                        )}

                        {/* ============ SETTINGS ============ */}
                        {activePage === 'settings' && (
                            <motion.div key="settings" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                                <div className="max-w-2xl">
                                    <h2 className="text-2xl font-bold text-gray-800 mb-6">Settings</h2>
                                    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6 space-y-4">
                                        <div className="flex items-center justify-between py-3 border-b border-gray-100">
                                            <div>
                                                <p className="text-sm font-semibold text-gray-800">Account</p>
                                                <p className="text-xs text-gray-400">{currentUser?.username} • {currentUser?.role}</p>
                                            </div>
                                            <div className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold">Active</div>
                                        </div>
                                        <div className="flex items-center justify-between py-3 border-b border-gray-100">
                                            <div>
                                                <p className="text-sm font-semibold text-gray-800">Full Name</p>
                                                <p className="text-xs text-gray-400">{currentUser?.fullName}</p>
                                            </div>
                                        </div>
                                        <div className="flex items-center justify-between py-3 border-b border-gray-100">
                                            <div>
                                                <p className="text-sm font-semibold text-gray-800">Email</p>
                                                <p className="text-xs text-gray-400">{currentUser?.email || '—'}</p>
                                            </div>
                                        </div>
                                        <div className="flex items-center justify-between py-3">
                                            <div>
                                                <p className="text-sm font-semibold text-gray-800">Role</p>
                                                <p className="text-xs text-gray-400">{currentUser?.role}</p>
                                            </div>
                                            <span className="px-3 py-1 rounded-full bg-red-50 text-red-700 text-xs font-semibold">
                                                {currentUser?.role === 'FMG_ADMIN' ? 'Administrator' : 'Employee'}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </main>

            {/* Carrier Submit Modal */}
            <AnimatePresence>
                {showCarrierModal && (
                    <CarrierSubmitModal
                        claimId={carrierModalClaimId}
                        claimData={carrierModalClaimData}
                        onClose={() => setShowCarrierModal(false)}
                        onSubmitted={handleCarrierSubmitted}
                    />
                )}
            </AnimatePresence>
        </div>
    );
}

export default App;
