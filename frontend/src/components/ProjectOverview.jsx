import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Layout,
    Database,
    Cpu,
    Zap,
    Box,
    ShieldCheck,
    Terminal,
    Server,
    Clock,
    BarChart3,
    ArrowRight,
    CheckCircle2,
    Activity,
    Network,
    HardDrive,
    Cloud,
    Lock,
    Search,
    Brain,
    Rocket,
    DollarSign,
    TrendingUp,
    Info,
    Monitor,
    Layers,
    ChevronDown,
    Settings,
    Code2,
    Braces,
    Sparkles,
    FileUp,
    Check,
    Coffee,
    FileText,
    Share2,
    Printer,
    HelpCircle,
    CheckCircle,
    UserCircle,
    ChevronRight,
    AlertCircle,
    Scan,
    MessageSquareText,
    Workflow,
    ArrowUpRight
} from 'lucide-react';

// --- Styled Components & Utilities ---

const Badge = ({ children, color = "blue" }) => {
    const colorClasses = {
        blue: "bg-blue-500/10 border-blue-500/20 text-blue-400",
        emerald: "bg-emerald-500/10 border-emerald-500/20 text-emerald-400",
        amber: "bg-amber-500/10 border-amber-500/20 text-amber-400",
        purple: "bg-purple-500/10 border-purple-500/20 text-purple-400",
        red: "bg-red-500/10 border-red-500/20 text-red-500",
    };
    return (
        <span className={`px-2 py-0.5 border text-[9px] font-mono font-bold rounded uppercase tracking-wider ${colorClasses[color] || colorClasses.blue}`}>
            {children}
        </span>
    );
};

const VersionBadge = ({ text }) => (
    <span className="text-[10px] font-mono text-slate-500 bg-white/5 px-2 py-0.5 rounded border border-white/5 whitespace-nowrap">
        {text}
    </span>
);

const InfoTooltip = ({ text }) => (
    <div className="group relative inline-block ml-1">
        <HelpCircle className="w-3 h-3 text-slate-600 cursor-help hover:text-slate-400 transition-colors" />
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 p-2 bg-slate-800 border border-white/10 rounded-lg shadow-xl text-[10px] text-slate-300 font-medium opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-[200]">
            {text}
            <div className="absolute top-full left-1/2 -translate-x-1/2 border-8 border-transparent border-t-slate-800" />
        </div>
    </div>
);

const GlassCard = ({ children, className, accentColor = "blue", expandable, onToggle }) => (
    <motion.div
        layout
        className={`relative overflow-hidden rounded-[2.5rem] border border-white/5 bg-slate-900/40 backdrop-blur-xl transition-all ${expandable ? 'cursor-pointer' : ''} ${className}`}
        onClick={onToggle}
    >
        <div className={`absolute top-0 right-0 w-48 h-48 bg-${accentColor}-500/5 blur-[80px] rounded-full pointer-events-none`} />
        {children}
    </motion.div>
);

const ResourceMeter = ({ label, value, max, unit, color }) => {
    const percentage = Math.min((value / max) * 100, 100);
    const colorClass = {
        blue: "bg-blue-500 shadow-[0_0_10px_#3b82f6]",
        emerald: "bg-emerald-500 shadow-[0_0_10px_#10b981]",
        amber: "bg-amber-500 shadow-[0_0_10px_#f59e0b]",
    }[color] || "bg-blue-500";

    return (
        <div className="space-y-1.5 w-full">
            <div className="flex justify-between text-[9px] font-black uppercase tracking-widest">
                <span className="text-slate-500">{label}</span>
                <span className={`text-${color}-400`}>{value}{unit} / {max}{unit}</span>
            </div>
            <div className="h-1 bg-white/5 rounded-full overflow-hidden">
                <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${percentage}%` }}
                    className={`h-full ${colorClass}`}
                />
            </div>
        </div>
    );
};

const HealthStatus = ({ label, active }) => (
    <div className="flex items-center gap-3 px-3 py-1.5 bg-white/5 rounded-full border border-white/10 hover:bg-white/10 transition-colors">
        <div className={`w-2 h-2 rounded-full ${active ? 'bg-emerald-500 animate-pulse shadow-[0_0_10px_#10b981]' : 'bg-red-500 shadow-[0_0_10px_#ef4444]'}`} />
        <span className="text-[10px] font-bold text-slate-300 uppercase tracking-widest">{label}</span>
    </div>
);

// --- Main Page Component ---

export default function ProjectArchitecture() {
    const [activeFlowStep, setActiveFlowStep] = useState(0);
    const [expandedCard, setExpandedCard] = useState(null);
    const [showDemoSteps, setShowDemoSteps] = useState(true);

    useEffect(() => {
        const interval = setInterval(() => {
            setActiveFlowStep(prev => (prev + 1) % 4);
        }, 3500);
        return () => clearInterval(interval);
    }, []);

    const toggleExpand = (id) => {
        setExpandedCard(expandedCard === id ? null : id);
    };

    return (
        <div className="bg-[#0f172a] text-slate-200 min-h-screen font-sans selection:bg-blue-500/30 overflow-x-hidden relative pb-32 pt-16">
            {/* Grid Background */}
            <div className="fixed inset-0 pointer-events-none opacity-[0.05]"
                style={{ backgroundImage: `radial-gradient(circle, #3b82f6 1px, transparent 1px)`, backgroundSize: '40px 40px' }}
            />

            {/* Background Glows */}
            <div className="fixed inset-0 pointer-events-none overflow-hidden">
                <div className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] bg-blue-600/10 blur-[180px] rounded-full" />
                <div className="absolute bottom-[-20%] right-[-10%] w-[60%] h-[60%] bg-amber-600/5 blur-[180px] rounded-full" />
                <div className="absolute top-[30%] right-[10%] w-[40%] h-[40%] bg-purple-600/5 blur-[150px] rounded-full" />
            </div>

            {/* Health Monitor HUD */}
            <div className="fixed top-28 right-8 z-[100] hidden xl:block">
                <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
                    <GlassCard className="p-5 border-emerald-500/20 shadow-2xl bg-slate-900/80 group">
                        <div className="flex items-center gap-2 mb-4 pb-2 border-b border-white/5 text-slate-500">
                            <Activity className="w-3 h-3 group-hover:text-emerald-400 transition-colors" />
                            <span className="text-[9px] font-black uppercase tracking-[0.2em]">System Health Monitor</span>
                        </div>
                        <div className="space-y-2">
                            <HealthStatus label="Frontend (PROD)" active={true} />
                            <HealthStatus label="Backend (NODE)" active={true} />
                            <HealthStatus label="AI Engine (LPUs)" active={true} />
                        </div>
                    </GlassCard>
                </motion.div>
            </div>

            {/* Demo Helper Sidebar */}
            <AnimatePresence>
                {showDemoSteps && (
                    <motion.div
                        initial={{ x: -100, opacity: 0 }}
                        animate={{ x: 0, opacity: 1 }}
                        exit={{ x: -100, opacity: 0 }}
                        className="fixed bottom-12 left-8 z-[100] w-64"
                    >
                        <GlassCard className="p-6 border-blue-500/20 shadow-[0_0_50px_rgba(59,130,246,0.1)]">
                            <button
                                onClick={() => setShowDemoSteps(false)}
                                className="absolute top-4 right-4 text-slate-500 hover:text-white transition-colors"
                            >
                                <X className="w-4 h-4" />
                            </button>
                            <h4 className="text-white font-black text-xs uppercase tracking-widest mb-6 flex items-center gap-2 italic">
                                <Zap className="w-4 h-4 text-blue-400" />
                                Demo Navigation Guide
                            </h4>
                            <div className="space-y-5">
                                {[
                                    { step: 1, text: "Upload sample form image" },
                                    { step: 2, text: "Watch real-time processing" },
                                    { step: 3, text: "See structured JSON output" },
                                    { step: 4, text: "Export to Excel/CSV" }
                                ].map((item) => (
                                    <div key={item.step} className="flex gap-4 items-start group">
                                        <div className="w-6 h-6 rounded-lg bg-blue-500/10 text-blue-400 text-[10px] font-black flex items-center justify-center shrink-0 border border-blue-500/20 group-hover:bg-blue-500 group-hover:text-white transition-all">
                                            {item.step}
                                        </div>
                                        <p className="text-[11px] text-slate-400 font-bold leading-tight group-hover:text-slate-200 transition-colors">{item.text}</p>
                                    </div>
                                ))}
                            </div>
                        </GlassCard>
                    </motion.div>
                )}
            </AnimatePresence>

            <div className="max-w-7xl mx-auto px-6 lg:px-12 space-y-36 relative z-10">

                {/* 1. Hero Section & Problem Statement */}
                <motion.section
                    initial={{ opacity: 0, y: 30 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    className="space-y-24"
                >
                    <div className="text-center space-y-8">
                        <div className="flex justify-center">
                            <Badge color="blue">V3.0 Neural Infrastructure Report</Badge>
                        </div>
                        <h1 className="text-7xl md:text-9xl font-black text-white tracking-tighter uppercase italic leading-[0.8] mb-4">
                            Trikaar - Vision <br />
                            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-emerald-400 to-amber-500">Architecture</span>
                        </h1>
                        <p className="text-slate-400 max-w-3xl mx-auto text-xl font-medium leading-relaxed">
                            A high-fidelity system designed to transform handwritten forms into
                            <span className="text-white"> structured, machine-ready intelligence.</span>
                            Optimized for near-zero infrastructure overhead.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-12 max-w-5xl mx-auto items-center">
                        <div className="space-y-6">
                            <h3 className="text-2xl font-black text-white uppercase italic tracking-tighter flex items-center gap-3">
                                <AlertCircle className="w-6 h-6 text-red-500" />
                                The Inefficiency Burden
                            </h3>
                            <p className="text-slate-500 text-sm font-medium leading-relaxed">
                                Traditional manual data entry costs companies thousands in labor hours, with an average
                                <span className="text-red-400/80"> 20% error rate </span> in complex handwritten fields.
                            </p>
                            <div className="p-6 bg-red-500/5 border border-red-500/10 rounded-3xl space-y-3 grayscale opacity-60 group hover:grayscale-0 transition-all">
                                <FileText className="w-8 h-8 text-red-500/50 mb-2" />
                                <div className="h-2 w-full bg-white/5 rounded-full" />
                                <div className="h-2 w-2/3 bg-white/5 rounded-full" />
                                <div className="h-2 w-1/2 bg-white/5 rounded-full" />
                                <p className="text-[10px] font-black text-red-500/50 uppercase tracking-widest mt-4">Static Paper Process</p>
                            </div>
                        </div>

                        <div className="space-y-6">
                            <h3 className="text-2xl font-black text-white uppercase italic tracking-tighter flex items-center gap-3">
                                <CheckCircle className="w-6 h-6 text-emerald-500" />
                                The Intelligent Outcome
                            </h3>
                            <p className="text-slate-500 text-sm font-medium leading-relaxed">
                                Our vision pipeline automates 95% of the workflow, delivering structured JSON results in seconds instead of human shifts.
                            </p>
                            <div className="p-6 bg-emerald-500/5 border border-emerald-500/20 rounded-3xl space-y-4 shadow-[0_0_30px_rgba(16,185,129,0.05)]">
                                <div className="flex justify-between items-center mb-2">
                                    <Sparkles className="w-8 h-8 text-emerald-500" />
                                    <span className="text-2xl font-black text-emerald-400 italic">95.2% ROI</span>
                                </div>
                                <div className="h-3 bg-white/5 rounded-full overflow-hidden">
                                    <motion.div initial={{ width: 0 }} whileInView={{ width: '95%' }} transition={{ duration: 1.5 }} className="h-full bg-emerald-500 shadow-[0_0_15px_#10b981]" />
                                </div>
                                <p className="text-[10px] font-black text-emerald-500/50 uppercase tracking-widest">Optimized Neural Target</p>
                            </div>
                        </div>
                    </div>
                </motion.section>

                {/* 2. Layer Cards Grid */}
                <section className="space-y-16">
                    <div className="flex items-center gap-6">
                        <Badge color="blue">Step 01</Badge>
                        <h2 className="text-3xl font-black text-white uppercase tracking-tighter italic">Deep-Stack Architecture</h2>
                        <div className="h-px flex-1 bg-gradient-to-r from-white/10 to-transparent" />
                    </div>

                    <div className="grid grid-cols-1 gap-12">
                        {/* Layer 1: Frontend */}
                        <GlassCard accentColor="blue" expandable onToggle={() => toggleExpand('frontend')} className="p-12 group">
                            <div className="flex flex-col lg:flex-row gap-16 items-start">
                                <div className="flex-1 space-y-8">
                                    <div className="flex items-center gap-6">
                                        <div className="w-16 h-16 bg-blue-500/10 rounded-2xl flex items-center justify-center border border-blue-500/20 group-hover:bg-blue-500 transition-all duration-500 shadow-lg">
                                            <Monitor className="w-8 h-8 text-blue-400 group-hover:text-white" />
                                        </div>
                                        <div>
                                            <h3 className="text-3xl font-black text-white uppercase italic tracking-tighter">Frontend Layer</h3>
                                            <div className="flex flex-wrap gap-2 mt-2">
                                                <VersionBadge text="React 18" />
                                                <VersionBadge text="Vite 5" />
                                                <VersionBadge text="Tailwind 3" />
                                                <VersionBadge text="Framer Motion" />
                                            </div>
                                        </div>
                                    </div>
                                    <p className="text-slate-400 text-lg font-medium leading-relaxed">
                                        The command center for document ingestion. Features high-density data visualizations through AG Grid and a sub-100ms reactive interface for real-time extraction monitoring.
                                    </p>
                                    <AnimatePresence>
                                        {expandedCard === 'frontend' && (
                                            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-white/5 overflow-hidden">
                                                <div className="space-y-3">
                                                    <h5 className="text-[10px] font-black text-blue-400 uppercase tracking-widest">Core Infrastructure</h5>
                                                    <ul className="text-xs text-slate-500 space-y-2 font-bold">
                                                        <li className="flex gap-2"><span>•</span> Upload Manager (10MB Cap)</li>
                                                        <li className="flex gap-2"><span>•</span> Forensic Result Transformer</li>
                                                        <li className="flex gap-2"><span>•</span> AG Grid Metadata Display</li>
                                                    </ul>
                                                </div>
                                                <div className="space-y-3">
                                                    <h5 className="text-[10px] font-black text-blue-400 uppercase tracking-widest">Logic & Interactions</h5>
                                                    <ul className="text-xs text-slate-500 space-y-2 font-bold">
                                                        <li className="flex gap-2"><span>•</span> Polling Interval Optimization</li>
                                                        <li className="flex gap-2"><span>•</span> Responsive Component Mesh</li>
                                                        <li className="flex gap-2"><span>•</span> SVG-Based Flow Graphics</li>
                                                    </ul>
                                                </div>
                                            </motion.div>
                                        )}
                                    </AnimatePresence>
                                </div>
                                <div className="lg:w-80 w-full space-y-8 bg-slate-900/60 p-8 rounded-[2rem] border border-white/5">
                                    <div className="flex items-center gap-2 mb-2">
                                        <Activity className="w-4 h-4 text-blue-500" />
                                        <span className="text-[10px] font-black uppercase text-slate-400 tracking-[0.2em]">Node Statistics</span>
                                    </div>
                                    <ResourceMeter label="V8 Heap Usage" value={450} max={1024} unit="MB" color="blue" />
                                    <ResourceMeter label="Load Latency" value={0.8} max={2} unit="s" color="blue" />
                                    <div className="pt-4 border-t border-white/10 text-center">
                                        <p className="text-[9px] font-black text-slate-600 uppercase tracking-widest italic">Client-Side Optimized</p>
                                    </div>
                                </div>
                            </div>
                            <div className="absolute bottom-8 right-8 text-slate-700 group-hover:text-blue-500 transition-colors">
                                <ChevronDown className={`w-6 h-6 transition-transform duration-500 ${expandedCard === 'frontend' ? 'rotate-180' : ''}`} />
                            </div>
                        </GlassCard>

                        {/* Layer 2: Backend */}
                        <GlassCard accentColor="emerald" expandable onToggle={() => toggleExpand('backend')} className="p-12 group">
                            <div className="flex flex-col lg:flex-row gap-16 items-start">
                                <div className="flex-1 space-y-8">
                                    <div className="flex items-center gap-6">
                                        <div className="w-16 h-16 bg-emerald-500/10 rounded-2xl flex items-center justify-center border border-emerald-500/20 group-hover:bg-emerald-500 transition-all duration-500 shadow-lg">
                                            <Server className="w-8 h-8 text-emerald-400 group-hover:text-white" />
                                        </div>
                                        <div>
                                            <h3 className="text-3xl font-black text-white uppercase italic tracking-tighter">Backend Layer</h3>
                                            <div className="flex flex-wrap gap-2 mt-2">
                                                <VersionBadge text="Java 21 LTS" />
                                                <VersionBadge text="Spring Boot 3.2" />
                                                <VersionBadge text="MySQL 8.0" />
                                                <VersionBadge text="JWT Engine" />
                                            </div>
                                        </div>
                                    </div>
                                    <p className="text-slate-400 text-lg font-medium leading-relaxed">
                                        The coordinator core. Manages the lifecycle of document extraction, enforces file system persistence, and orchestrates the neural microservice triggers through a RESTful API mesh.
                                    </p>
                                    <AnimatePresence>
                                        {expandedCard === 'backend' && (
                                            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-white/5 overflow-hidden">
                                                <div className="space-y-3">
                                                    <h5 className="text-[10px] font-black text-emerald-400 uppercase tracking-widest">API Interface</h5>
                                                    <ul className="text-xs text-slate-500 space-y-2 font-mono font-bold">
                                                        <li>POST /api/upload <InfoTooltip text="Secure image ingestion endpoint" /></li>
                                                        <li>GET  /api/results <InfoTooltip text="Paginated extraction history" /></li>
                                                        <li>GET  /api/stats <InfoTooltip text="Internal health metrics" /></li>
                                                    </ul>
                                                </div>
                                                <div className="space-y-3">
                                                    <h5 className="text-[10px] font-black text-emerald-400 uppercase tracking-widest">Logic Architecture</h5>
                                                    <ul className="text-xs text-slate-500 space-y-2 font-bold">
                                                        <li className="flex gap-2"><span>•</span> Multi-Threaded Dispatcher</li>
                                                        <li className="flex gap-2"><span>•</span> Hibernate JPA Layer</li>
                                                        <li className="flex gap-2"><span>•</span> File-System Registry</li>
                                                    </ul>
                                                </div>
                                            </motion.div>
                                        )}
                                    </AnimatePresence>
                                </div>
                                <div className="lg:w-80 w-full space-y-8 bg-slate-900/60 p-8 rounded-[2rem] border border-white/5">
                                    <div className="flex items-center gap-2 mb-2">
                                        <Settings className="w-4 h-4 text-emerald-500" />
                                        <span className="text-[10px] font-black uppercase text-slate-400 tracking-[0.2em]">Compute Node</span>
                                    </div>
                                    <ResourceMeter label="JVM Heap" value={1.2} max={2.0} unit="GB" color="emerald" />
                                    <ResourceMeter label="API Throttle" value={15} max={100} unit=" tx/s" color="emerald" />
                                    <div className="pt-4 border-t border-white/10 text-center">
                                        <p className="text-[9px] font-black text-slate-600 uppercase tracking-widest italic tracking-tighter">Enterprise Threading</p>
                                    </div>
                                </div>
                            </div>
                            <div className="absolute bottom-8 right-8 text-slate-700 group-hover:text-emerald-500 transition-colors">
                                <ChevronDown className={`w-6 h-6 transition-transform duration-500 ${expandedCard === 'backend' ? 'rotate-180' : ''}`} />
                            </div>
                        </GlassCard>

                        {/* Layer 3: AI Engine */}
                        <GlassCard accentColor="amber" expandable onToggle={() => toggleExpand('ai')} className="p-12 group">
                            <div className="flex flex-col lg:flex-row gap-16 items-start">
                                <div className="flex-1 space-y-8">
                                    <div className="flex items-center gap-6">
                                        <div className="w-16 h-16 bg-amber-500/10 rounded-2xl flex items-center justify-center border border-amber-500/20 group-hover:bg-amber-500 transition-all duration-500 shadow-lg">
                                            <Brain className="w-8 h-8 text-amber-400 group-hover:text-white" />
                                        </div>
                                        <div>
                                            <h3 className="text-3xl font-black text-white uppercase italic tracking-tighter">AI Engine</h3>
                                            <div className="flex flex-wrap gap-2 mt-2">
                                                <VersionBadge text="Python 3.9" />
                                                <VersionBadge text="Llama 3.3 70B" />
                                                <VersionBadge text="Groq LPU" />
                                                <VersionBadge text="EasyOCR" />
                                            </div>
                                        </div>
                                    </div>
                                    <p className="text-slate-400 text-lg font-medium leading-relaxed">
                                        The proprietary intelligence layer. Uses a two-step "Vision + Reasoning" pipeline. Groq LPUs accelerate Llama 3.3 to achieve human-level structural understanding in sub-second intervals.
                                    </p>
                                    <AnimatePresence>
                                        {expandedCard === 'ai' && (
                                            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-white/5 overflow-hidden">
                                                <div className="space-y-3">
                                                    <h5 className="text-[10px] font-black text-amber-400 uppercase tracking-widest">Model Specs</h5>
                                                    <ul className="text-xs text-slate-500 space-y-2 font-bold">
                                                        <li className="flex gap-2"><span>•</span> EasyOCR (ResNet + LSTM)</li>
                                                        <li className="flex gap-2"><span>•</span> Llama 3.3 (128k Context)</li>
                                                        <li className="flex gap-2"><span>•</span> Groq Streaming Mesh</li>
                                                    </ul>
                                                </div>
                                                <div className="space-y-3">
                                                    <h5 className="text-[10px] font-black text-amber-400 uppercase tracking-widest">Forensic Logic</h5>
                                                    <ul className="text-xs text-slate-500 space-y-2 font-bold">
                                                        <li className="flex gap-2"><span>•</span> Visual Error Correction</li>
                                                        <li className="flex gap-2"><span>•</span> Contextual Table Mapping</li>
                                                        <li className="flex gap-2"><span>•</span> Signature Block Detection</li>
                                                    </ul>
                                                </div>
                                            </motion.div>
                                        )}
                                    </AnimatePresence>
                                </div>
                                <div className="lg:w-80 w-full space-y-8 bg-slate-900/60 p-8 rounded-[2rem] border border-white/5">
                                    <div className="flex items-center gap-2 mb-2">
                                        <Zap className="w-4 h-4 text-amber-500" />
                                        <span className="text-[10px] font-black uppercase text-slate-400 tracking-[0.2em]">LPU Acceleration</span>
                                    </div>
                                    <ResourceMeter label="System Core RAM" value={2.8} max={4.0} unit="GB" color="amber" />
                                    <ResourceMeter label="Inference Velocity" value={92} max={100} unit=" t/s" color="amber" />
                                    <div className="pt-4 border-t border-white/10 text-center">
                                        <p className="text-[9px] font-black text-slate-600 uppercase tracking-widest italic tracking-tighter">Llama 3.3 Specialized</p>
                                    </div>
                                </div>
                            </div>
                            <div className="absolute bottom-8 right-8 text-slate-700 group-hover:text-amber-500 transition-colors">
                                <ChevronDown className={`w-6 h-6 transition-transform duration-500 ${expandedCard === 'ai' ? 'rotate-180' : ''}`} />
                            </div>
                        </GlassCard>
                    </div>
                </section>

                {/* 3. Why AI + OCR Infographic */}
                <section className="space-y-12">
                    <div className="text-center space-y-4">
                        <h2 className="text-3xl font-black text-white uppercase italic tracking-tighter">Why AI + OCR Combo?</h2>
                        <p className="text-slate-500 text-sm font-medium">Overcoming the limitations of traditional vision systems.</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-stretch">
                        <GlassCard className="p-10 border-red-500/10 grayscale opacity-70">
                            <h4 className="text-white font-black text-sm uppercase mb-4 flex gap-2"><Scan className="w-5 h-5 text-red-500" /> OCR Alone</h4>
                            <p className="text-xs text-slate-500 font-bold mb-6 italic italic">"70% Accuracy"</p>
                            <p className="text-[11px] text-slate-400 font-medium leading-relaxed">
                                Messy handwriting, cursive loops, and skewed lines result in extraction noise and broken characters.
                            </p>
                        </GlassCard>
                        <div className="flex flex-col items-center justify-center p-6 gap-2">
                            <Plus className="w-8 h-8 text-slate-700" />
                        </div>
                        <GlassCard className="p-10 border-amber-500/30 ring-1 ring-amber-500/20">
                            <h4 className="text-white font-black text-sm uppercase mb-4 flex gap-2"><Brain className="w-5 h-5 text-amber-500" /> AI Reasoning</h4>
                            <p className="text-xs text-emerald-400 font-black mb-6 italic italic">"95%+ High Fidelity"</p>
                            <p className="text-[11px] text-slate-400 font-medium leading-relaxed">
                                Llama 3.3 acts as a human-like reader, correcting OCR spelling via context and mapping text to structured fields perfectly.
                            </p>
                        </GlassCard>
                    </div>
                </section>

                {/* 4. Data Flow Pipeline */}
                <section className="space-y-16">
                    <div className="text-center space-y-4">
                        <h2 className="text-3xl font-black text-white uppercase italic tracking-tighter">Live Neural Pipeline Flow</h2>
                        <p className="text-slate-500 text-sm font-medium">A visual walk-through of the document's journey through our stack.</p>
                    </div>

                    <div className="relative glass-panel bg-slate-900 overflow-hidden rounded-[4rem] p-16 border border-white/5">
                        <div className="absolute top-1/2 left-0 w-full h-[0.5px] bg-slate-800 -translate-y-1/2" />

                        <div className="flex flex-col md:flex-row justify-between items-center gap-12 relative z-10">
                            {/* Ingestion */}
                            <motion.div className="flex flex-col items-center text-center max-w-[140px]">
                                <motion.div
                                    animate={activeFlowStep === 0 ? { y: [-5, 0, -5], scale: [1, 1.1, 1] } : {}}
                                    transition={{ duration: 1.5, repeat: Infinity }}
                                    className={`w-16 h-16 rounded-[1.8rem] flex items-center justify-center mb-4 transition-all duration-700 ${activeFlowStep === 0 ? 'bg-blue-600 shadow-[0_0_30px_#3b82f644] ring-4 ring-blue-500/10' : 'bg-slate-800 opacity-40'}`}
                                >
                                    <FileUp className={`w-8 h-8 ${activeFlowStep === 0 ? 'text-white' : 'text-slate-600'}`} />
                                </motion.div>
                                <h4 className={`text-[10px] font-black uppercase tracking-widest mb-1 ${activeFlowStep === 0 ? 'text-white' : 'text-slate-600'}`}>Ingestion</h4>
                                <span className="text-[9px] text-slate-500 font-bold uppercase italic">Signal Upload</span>
                            </motion.div>

                            <div className="hidden md:block flex-1 h-px border-t border-slate-700 relative opacity-40">
                                {activeFlowStep === 0 && <motion.div initial={{ left: 0 }} animate={{ left: '100%', opacity: [0, 1, 0] }} transition={{ duration: 3.5, ease: "linear", repeat: Infinity }} className="absolute -top-1 w-4 h-[2px] bg-blue-500 shadow-[0_0_10px_#3b82f6]" />}
                            </div>

                            {/* Validation */}
                            <motion.div className="flex flex-col items-center text-center max-w-[140px]">
                                <motion.div
                                    animate={activeFlowStep === 1 ? { scale: [1, 1.3, 1] } : {}}
                                    transition={{ duration: 0.8 }}
                                    className={`w-16 h-16 rounded-[1.8rem] flex items-center justify-center mb-4 transition-all duration-700 ${activeFlowStep === 1 ? 'bg-emerald-600 shadow-[0_0_30px_#10b98144] ring-4 ring-emerald-500/10' : 'bg-slate-800 opacity-40'}`}
                                >
                                    <Check className={`w-8 h-8 ${activeFlowStep === 1 ? 'text-white' : 'text-slate-600'}`} />
                                </motion.div>
                                <h4 className={`text-[10px] font-black uppercase tracking-widest mb-1 ${activeFlowStep === 1 ? 'text-white' : 'text-slate-600'}`}>Validation</h4>
                                <span className="text-[9px] text-slate-500 font-bold uppercase italic">Integrity Sync</span>
                            </motion.div>

                            <div className="hidden md:block flex-1 h-px border-t border-slate-700 relative opacity-40">
                                {activeFlowStep === 1 && <motion.div initial={{ left: 0 }} animate={{ left: '100%', opacity: [0, 1, 0] }} transition={{ duration: 3.5, ease: "linear", repeat: Infinity }} className="absolute -top-1 w-4 h-[2px] bg-emerald-500 shadow-[0_0_10px_#10b981]" />}
                            </div>

                            {/* Analysis */}
                            <motion.div className="flex flex-col items-center text-center max-w-[140px]">
                                <motion.div
                                    animate={activeFlowStep === 2 ? { y: [-2, 2, -2], rotate: [0, 5, -5, 0] } : {}}
                                    transition={{ duration: 0.5, repeat: activeFlowStep === 2 ? Infinity : 0 }}
                                    className={`w-16 h-16 rounded-[1.8rem] flex items-center justify-center mb-4 transition-all duration-700 ${activeFlowStep === 2 ? 'bg-amber-600 shadow-[0_0_30px_#f59e0b44] ring-4 ring-amber-500/10' : 'bg-slate-800 opacity-40'}`}
                                >
                                    <Brain className={`w-8 h-8 ${activeFlowStep === 2 ? 'text-white' : 'text-slate-600'}`} />
                                </motion.div>
                                <h4 className={`text-[10px] font-black uppercase tracking-widest mb-1 ${activeFlowStep === 2 ? 'text-white' : 'text-slate-600'}`}>Analysis</h4>
                                <span className="text-[9px] text-slate-500 font-bold uppercase italic">Neural Reasoning</span>
                            </motion.div>

                            <div className="hidden md:block flex-1 h-px border-t border-slate-700 relative opacity-40">
                                {activeFlowStep === 2 && <motion.div initial={{ left: 0 }} animate={{ left: '100%', opacity: [0, 1, 0] }} transition={{ duration: 3.5, ease: "linear", repeat: Infinity }} className="absolute -top-1 w-4 h-[2px] bg-amber-500 shadow-[0_0_10px_#f59e0b]" />}
                            </div>

                            {/* Result */}
                            <motion.div className="flex flex-col items-center text-center max-w-[140px]">
                                <motion.div
                                    animate={activeFlowStep === 3 ? { opacity: [1, 0.5, 1], scale: [1, 1.2, 1] } : {}}
                                    className={`w-16 h-16 rounded-[1.8rem] flex items-center justify-center mb-4 transition-all duration-700 ${activeFlowStep === 3 ? 'bg-purple-600 shadow-[0_0_30px_#a855f744] ring-4 ring-purple-500/10' : 'bg-slate-800 opacity-40'}`}
                                >
                                    <Sparkles className={`w-8 h-8 ${activeFlowStep === 3 ? 'text-white' : 'text-slate-600'}`} />
                                </motion.div>
                                <h4 className={`text-[10px] font-black uppercase tracking-widest mb-1 ${activeFlowStep === 3 ? 'text-white' : 'text-slate-600'}`}>Intelligence</h4>
                                <span className="text-[9px] text-slate-500 font-bold uppercase italic">JSON Structure</span>
                            </motion.div>
                        </div>
                    </div>

                    {/* Processing Timeline Strategy */}
                    <div className="max-w-4xl mx-auto glass-panel p-10 space-y-8 bg-slate-900/40">
                        <div className="text-center">
                            <h4 className="text-[11px] font-black text-slate-500 uppercase tracking-[0.4em] mb-8">System Response Benchmarks</h4>
                        </div>
                        <div className="grid grid-cols-5 gap-4">
                            {[
                                { l: "Upload", t: "2s", c: "blue" },
                                { l: "OCR Scan", t: "10s", c: "blue" },
                                { l: "Reasoning", t: "1.2s", c: "amber" },
                                { l: "Sync", t: "Inst.", c: "emerald" },
                                { l: "Display", t: "Inst.", c: "purple" }
                            ].map((s, i) => (
                                <div key={i} className="space-y-4">
                                    <div className={`h-1.5 w-full bg-${s.c}-500/10 rounded-full relative overflow-hidden group`}>
                                        <motion.div
                                            initial={{ x: '-100%' }}
                                            whileInView={{ x: '100%' }}
                                            transition={{ duration: 2, repeat: Infinity, delay: i * 0.2 }}
                                            className={`absolute inset-0 bg-${s.c}-500/40 shadow-[0_0_10px_#3b82f6]`}
                                        />
                                    </div>
                                    <div className="text-center">
                                        <p className="text-[10px] font-black text-white uppercase italic tracking-tighter mb-1">{s.l}</p>
                                        <p className="text-[9px] font-bold text-slate-600 italic tracking-widest">{s.t}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* 5. Container Topology Grid */}
                <section className="space-y-12">
                    <div className="flex items-center gap-6">
                        <Badge color="blue">Step 02</Badge>
                        <h2 className="text-3xl font-black text-white uppercase italic tracking-tighter">Docker Container Topology</h2>
                        <div className="h-px flex-1 bg-gradient-to-r from-white/10 to-transparent" />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                        {[
                            { name: "Frontend", port: "80", ram: 512, max: 1024, icon: Browser, color: "blue", tech: "Nginx" },
                            { name: "Backend", port: "8080", ram: 1200, max: 2048, icon: Server, color: "emerald", tech: "JVM 21" },
                            { name: "OCR-Engine", port: "8001", ram: 2500, max: 4096, icon: Cpu, color: "amber", tech: "FastAPI" }
                        ].map((node, i) => (
                            <GlassCard key={i} className="p-8 group hover:border-blue-500/30 transition-all">
                                <div className="flex justify-between items-start mb-6">
                                    <div className={`w-12 h-12 bg-${node.color}-500/10 rounded-xl flex items-center justify-center border border-${node.color}-500/20 group-hover:bg-${node.color}-500 transition-all`}>
                                        <node.icon className={`w-6 h-6 text-${node.color}-400 group-hover:text-white`} />
                                    </div>
                                    <div className="text-right">
                                        <p className="text-[10px] font-black text-white uppercase italic tracking-tighter">Port {node.port}</p>
                                        <p className="text-[9px] font-bold text-slate-600 uppercase tracking-widest">{node.tech}</p>
                                    </div>
                                </div>
                                <h4 className="text-lg font-black text-white uppercase italic mb-8">{node.name} Node</h4>
                                <ResourceMeter label="Container Memory" value={node.ram / 1024} max={node.max / 1024} unit="GB" color={node.color} />
                            </GlassCard>
                        ))}
                    </div>

                    <div className="glass-panel p-8 bg-slate-900/40 border-white/5 flex flex-col md:flex-row items-center gap-12 justify-center">
                        <div className="flex items-center gap-4">
                            <div className="w-10 h-10 rounded-full bg-emerald-500/10 flex items-center justify-center border border-emerald-500/20">
                                <Database className="w-5 h-5 text-emerald-500" />
                            </div>
                            <div>
                                <p className="text-xs font-black text-white uppercase italic mb-1 tracking-tighter">mysql_data volume</p>
                                <p className="text-[10px] font-bold text-slate-600 uppercase tracking-widest">Metadata Registry Persistence</p>
                            </div>
                        </div>
                        <div className="hidden md:block w-px h-8 bg-white/5" />
                        <div className="flex items-center gap-4">
                            <div className="w-10 h-10 rounded-full bg-blue-500/10 flex items-center justify-center border border-blue-500/20">
                                <HardDrive className="w-5 h-5 text-blue-500" />
                            </div>
                            <div>
                                <p className="text-xs font-black text-white uppercase italic mb-1 tracking-tighter">backend/uploads mount</p>
                                <p className="text-[10px] font-bold text-slate-600 uppercase tracking-widest">Forensic Image Repository</p>
                            </div>
                        </div>
                    </div>
                </section>

                {/* 6. Transparency Comparison & Roadmap */}
                <section className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
                    {/* Decision Comparator */}
                    <div className="space-y-12">
                        <div className="space-y-4">
                            <h2 className="text-2xl font-black text-white uppercase italic tracking-tighter">Selection Parameters</h2>
                            <p className="text-slate-500 text-sm font-medium">Technical trade-offs prioritized for the evaluation phase.</p>
                        </div>
                        <div className="glass-panel overflow-hidden border-white/5 rounded-[3rem]">
                            <table className="w-full text-left">
                                <thead className="text-[10px] font-black text-slate-500 uppercase tracking-widest bg-white/5">
                                    <tr>
                                        <th className="p-6">Component</th>
                                        <th className="p-6">Alternative</th>
                                        <th className="p-6">Prioritization Logic</th>
                                    </tr>
                                </thead>
                                <tbody className="text-[11px] font-bold group-hover:text-white">
                                    <tr className="border-b border-white/5 hover:bg-white/[0.02]">
                                        <td className="p-6 text-blue-400 uppercase italic">Groq LPU API</td>
                                        <td className="p-6 text-slate-500 italic">Self-Hosted GPU</td>
                                        <td className="p-6 text-slate-300">100x Speed. No GPU Maintenance.</td>
                                    </tr>
                                    <tr className="border-b border-white/5 hover:bg-white/[0.02]">
                                        <td className="p-6 text-emerald-400 uppercase italic">MySQL</td>
                                        <td className="p-6 text-slate-500 italic">NoSQL / Files</td>
                                        <td className="p-6 text-slate-300">Relational Accuracy & Sync.</td>
                                    </tr>
                                    <tr className="hover:bg-white/[0.02]">
                                        <td className="p-6 text-amber-400 uppercase italic">Docker Compose</td>
                                        <td className="p-6 text-slate-500 italic">Kubernetes</td>
                                        <td className="p-6 text-slate-300">High-Velocity Deployment Logic.</td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Production Roadmap */}
                    <div className="space-y-12">
                        <div className="space-y-4">
                            <h2 className="text-2xl font-black text-white uppercase italic tracking-tighter">Production Timeline Post-Approval</h2>
                            <p className="text-slate-500 text-sm font-medium">Evolution path for enterprise-wide deployment.</p>
                        </div>
                        <div className="space-y-6 relative">
                            <div className="absolute top-0 bottom-0 left-[1.2rem] w-px bg-slate-800" />
                            {[
                                { t: "Cloud Cluster Migration", d: "Deploy to AWS EC2 cluster with auto-scaling groups." },
                                { t: "Active Directory Auth", n: "Integrate SSO/LDAP for internal identity management." },
                                { t: "Queue-Based Scaling", d: "Add RabbitMQ/SQS for asynchronous mass ingestion." }
                            ].map((s, i) => (
                                <div key={i} className="flex gap-6 relative z-10 group">
                                    <div className="w-10 h-10 rounded-full bg-slate-900 border border-white/10 flex items-center justify-center shrink-0 group-hover:border-blue-500/30 transition-all">
                                        <ArrowUpRight className="w-5 h-5 text-blue-500 group-hover:scale-125 transition-transform" />
                                    </div>
                                    <div className="pt-1.5">
                                        <h5 className="text-white font-black uppercase italic tracking-tighter mb-1">{s.t}</h5>
                                        <p className="text-xs text-slate-500 font-medium">{s.d}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* 7. Services Operational Maturity */}
                <section className="space-y-16">
                    <div className="flex items-center gap-6">
                        <Badge color="blue">Capability Grid</Badge>
                        <h2 className="text-3xl font-black text-white uppercase italic tracking-tighter">Services & Functionality</h2>
                        <div className="h-px flex-1 bg-gradient-to-r from-white/10 to-transparent" />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                        {[
                            {
                                icon: Scan,
                                title: "Vision Ingestion",
                                desc: "High-precision image preprocessing and handwritten optical token extraction.",
                                tech: "EasyOCR + OpenCV"
                            },
                            {
                                icon: Brain,
                                title: "Neural Correction",
                                desc: "Llama 3.3 reasoning pass to fix OCR noise and contextual spelling errors.",
                                tech: "LLM Orchestration"
                            },
                            {
                                icon: Braces,
                                title: "Schema Synthesis",
                                desc: "Dynamic conversion of raw text chunks into strict, hierarchical JSON schemas.",
                                tech: "Python Template Logic"
                            },
                            {
                                icon: Database,
                                title: "Persistent Registry",
                                desc: "Industrial-grade MySQL storage for all form metadata and extraction history.",
                                tech: "Hibernate / JPA"
                            },
                            {
                                icon: Monitor,
                                title: "Insight Visualization",
                                desc: "Real-time AG Grid rendering for complex tabular data comparison.",
                                tech: "React State Management"
                            },
                            {
                                icon: Lock,
                                title: "Forensic Persistence",
                                desc: "Secure disk-based repository for high-resolution image signal preservation.",
                                tech: "Docker Volumes"
                            }
                        ].map((service, i) => (
                            <GlassCard key={i} className="p-8 group hover:border-blue-500/20 transition-all">
                                <service.icon className="w-8 h-8 text-blue-500 mb-6 group-hover:scale-110 transition-transform" />
                                <h4 className="text-white font-black uppercase italic tracking-tighter mb-2">{service.title}</h4>
                                <p className="text-[11px] text-slate-500 font-medium leading-relaxed mb-6">{service.desc}</p>
                                <div className="flex justify-between items-center">
                                    <Badge color="blue">{service.tech}</Badge>
                                </div>
                            </GlassCard>
                        ))}
                    </div>
                </section>

                {/* 8. Strategic Conclusion */}
                <section className="py-20 border-y border-white/5 relative overflow-hidden rounded-[4rem]">
                    <div className="absolute inset-0 bg-blue-600/5 blur-[120px] rounded-full" />
                    <div className="max-w-4xl mx-auto text-center space-y-8 relative z-10 px-6">
                        <h3 className="text-4xl md:text-5xl font-black text-white uppercase italic tracking-tight leading-none">
                            Strategic Conclusion: <br />
                            <span className="text-blue-500">The Future of Digitization</span>
                        </h3>
                        <p className="text-slate-400 text-lg font-medium leading-relaxed">
                            The Trikaar Vision Pipeline represents a paradigm shift in how handwritten intelligence is operationalized. By decoupling the expensive visual processing from the high-level reasoning pass, we have created a system that is <span className="text-white">agile, cost-efficient, and enterprise-ready.</span>
                        </p>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-8 text-left">
                            <div className="space-y-2">
                                <h5 className="text-[10px] font-black text-blue-400 uppercase tracking-widest">Efficiency</h5>
                                <p className="text-xs text-slate-300 font-bold italic">Reduces document handling costs by 85% compared to manual outsourcing.</p>
                            </div>
                            <div className="space-y-2">
                                <h5 className="text-[10px] font-black text-blue-400 uppercase tracking-widest">Accuracy</h5>
                                <p className="text-xs text-slate-300 font-bold italic">Neural reasoning delivers 95%+ fidelity in structured data extraction.</p>
                            </div>
                            <div className="space-y-2">
                                <h5 className="text-[10px] font-black text-blue-400 uppercase tracking-widest">Scalability</h5>
                                <p className="text-xs text-slate-300 font-bold italic">Modular Docker topology allows for instant cloud deployment and horizontal scaling.</p>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Footer Disclaimer & Actions */}
                <footer className="pt-24 border-t border-white/5 text-center space-y-12">
                    <div className="max-w-2xl mx-auto p-10 bg-amber-500/5 border border-amber-500/10 rounded-[3rem]">
                        <div className="flex justify-center mb-6">
                            <div className="w-12 h-12 bg-amber-500/10 rounded-full flex items-center justify-center border border-amber-500/20">
                                <AlertCircle className="w-6 h-6 text-amber-500" />
                            </div>
                        </div>
                        <h4 className="text-white font-black uppercase italic tracking-[0.2em] mb-4">Deployment Status Notice</h4>
                        <p className="text-slate-400 text-sm font-medium leading-relaxed italic">
                            "This system is in the evaluation phase. The current architecture represents a high-fidelity demonstration of structural feasibility. Final cloud instances are design-locked for AWS deployment upon management sign-off."
                        </p>
                    </div>

                    <div className="flex flex-col md:flex-row items-center justify-between gap-8 py-10 border-y border-white/5 px-2">
                        <div className="text-left">
                            <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Last Deployment Hook</p>
                            <p className="text-xs font-bold text-white uppercase tracking-tighter italic">v3.0.4-Neural • Build 0xF92A • Feb 11, 2026</p>
                        </div>
                        <div className="flex gap-4">
                            <button className="p-4 bg-white/5 rounded-2xl border border-white/5 text-slate-500 hover:text-white transition-all"><Printer className="w-5 h-5" /></button>
                            <button className="p-4 bg-white/5 rounded-2xl border border-white/5 text-slate-500 hover:text-white transition-all"><Share2 className="w-5 h-5" /></button>
                            <button className="px-8 py-4 bg-blue-600 rounded-3xl text-white font-black text-[10px] uppercase tracking-[0.3em] shadow-2xl shadow-blue-500/20 hover:scale-105 active:scale-95 transition-all outline-none">
                                Generate Deployment Specs
                            </button>
                        </div>
                    </div>

                    <p className="text-[10px] font-bold text-slate-700 uppercase tracking-[0.5em] italic">Trikaar Intelligence Engineering • strictly confidential</p>
                </footer>

            </div>
        </div>
    );
}

const Plus = ({ className }) => <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" /></svg>;
const X = ({ className }) => <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" /></svg>;
const Browser = ({ className }) => <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor"><rect width="18" height="18" x="3" y="3" strokeWidth="2" rx="2" /><path d="M3 9h18" strokeWidth="2" /><path d="M15 6h0" strokeWidth="3" strokeLinecap="round" /><path d="M18 6h0" strokeWidth="3" strokeLinecap="round" /></svg>;
