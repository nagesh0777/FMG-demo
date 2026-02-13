
import React, { useState } from 'react';
import { Upload, FileText, X, CheckCircle2, AlertCircle, Shield } from 'lucide-react';

export default function FileUpload({ onUploadSuccess, onFileSelect, hideHistory, customLabel }) {
    const [file, setFile] = useState(null);
    const callback = onFileSelect || onUploadSuccess;

    const handleFileChange = (e) => {
        const selectedFile = e.target.files[0];
        if (!selectedFile) return;

        setFile(selectedFile);
        if (callback) {
            callback(selectedFile);
        }
    };

    const clearFile = () => {
        setFile(null);
        if (callback) {
            callback(null);
        }
    };

    return (
        <div className={`relative group p-6 rounded-2xl border-2 border-dashed transition-all duration-300 ${file ? 'border-emerald-200 bg-emerald-50/30' : 'border-slate-200 bg-slate-50 hover:bg-white hover:border-[#C62828]'
            }`}>
            {file ? (
                <div className="flex flex-col items-center text-center animate-in zoom-in-95">
                    <div className="w-12 h-12 bg-emerald-100 rounded-xl flex items-center justify-center text-emerald-600 mb-3">
                        <CheckCircle2 className="w-6 h-6" />
                    </div>
                    <h4 className="text-xs font-black text-slate-800 uppercase tracking-tight truncate w-full px-2">{file.name}</h4>
                    <p className="text-[9px] text-emerald-600 font-bold uppercase mt-1 tracking-widest">Document Selected</p>
                    <button
                        onClick={clearFile}
                        className="mt-4 flex items-center gap-1.5 text-rose-500 text-[10px] font-black uppercase hover:text-rose-700 transition-colors"
                    >
                        <X className="w-3 h-3" /> Remove
                    </button>
                </div>
            ) : (
                <label className="flex flex-col items-center text-center cursor-pointer">
                    <div className="w-12 h-12 bg-white rounded-xl shadow-sm flex items-center justify-center text-slate-400 group-hover:text-[#C62828] group-hover:scale-110 transition-all mb-3">
                        <Upload className="w-6 h-6" />
                    </div>
                    <h4 className="text-[10px] font-black text-slate-800 uppercase tracking-tight">{customLabel || "Select Document"}</h4>
                    <p className="text-[8px] text-slate-400 font-bold uppercase mt-1 tracking-widest">JPG, PNG or PDF</p>
                    <input
                        type="file"
                        className="hidden"
                        accept="image/*,application/pdf"
                        onChange={handleFileChange}
                    />
                </label>
            )}
        </div>
    );
}
