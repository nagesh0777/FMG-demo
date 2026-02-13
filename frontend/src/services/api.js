import axios from 'axios';
import config from '../config';

const api = axios.create({
    baseURL: config.API_BASE_URL
});

// JWT interceptor — attach token to every request
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('jwt_token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response && error.response.status === 401) {
            localStorage.removeItem('jwt_token');
            localStorage.removeItem('user_data');
            window.location.href = '/';
        }
        return Promise.reject(error);
    }
);

// ======= AUTH SERVICE =======
export const authService = {
    login: (data) => api.post('/auth/login', data),
    me: () => api.get('/auth/me'),
    logout: () => {
        localStorage.removeItem('jwt_token');
        localStorage.removeItem('user_data');
    },
    getUser: () => {
        const data = localStorage.getItem('user_data');
        return data ? JSON.parse(data) : null;
    },
    isAuthenticated: () => !!localStorage.getItem('jwt_token'),
    getRole: () => {
        const user = JSON.parse(localStorage.getItem('user_data') || '{}');
        return user.role || null;
    }
};

// ======= FORM / CLAIM SERVICE =======
export const formService = {
    upload: (file, type = 'PRIMARY', name = null, parentId = null) => {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('document_type', type);
        if (name) formData.append('document_name', name);
        if (parentId) formData.append('parent_id', parentId);
        return api.post('/forms/upload', formData, {
            headers: { 'Content-Type': 'multipart/form-data' }
        });
    },
    uploadEvidence: (file, name, parentId) => {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('document_type', 'EVIDENCE');
        if (name) formData.append('document_name', name);
        if (parentId) formData.append('parent_id', parentId);
        return api.post('/forms/upload', formData, {
            headers: { 'Content-Type': 'multipart/form-data' }
        });
    },
    getHistory: () => api.get('/forms/history'),
    getResults: (id) => api.get(`/forms/${id}/results`),
    confirm: (id, data) => api.post(`/forms/${id}/confirm`, data),
    updateData: (id, fields) => api.put(`/forms/${id}/update-data`, fields),
    delete: (id) => api.delete(`/forms/${id}`),
    getImageUrl: (id) => `${config.API_BASE_URL}/forms/${id}/image`,
    getImageUrlWithToken: (id) => {
        const token = localStorage.getItem('jwt_token');
        return `${config.API_BASE_URL}/forms/${id}/image${token ? '?token=' + token : ''}`;
    },
    submitToCarrier: (id, carrierId) => api.post(`/forms/${id}/submit-to-carrier`, { carrierId }),
};

// ======= ADMIN SERVICE =======
export const adminService = {
    getStats: () => api.get('/admin/dashboard/stats'),
    getCarriers: () => api.get('/admin/carriers'),
    createCarrier: (data) => api.post('/admin/carriers', data),
    updateCarrier: (id, data) => api.put(`/admin/carriers/${id}`, data),
    getUsers: () => api.get('/admin/users'),
    createUser: (data) => api.post('/admin/users', data),
    overrideDecision: (id, data) => api.post(`/admin/claims/${id}/override`, data),
    getAuditLogs: () => api.get('/admin/audit-logs'),
    getClaimAuditLogs: (id) => api.get(`/admin/audit-logs/claim/${id}`),
};

// ======= CARRIER SERVICE =======
export const carrierService = {
    getStats: () => api.get('/carrier/dashboard/stats'),
    getClaims: (status) => api.get('/carrier/claims', { params: status ? { status } : {} }),
    getClaimDetail: (id) => api.get(`/carrier/claims/${id}`),
    submitDecision: (id, data) => api.post(`/carrier/claims/${id}/decision`, data),
    // Claim Request based (assigned by FMG)
    getAssignedClaims: () => api.get('/claim-requests/carrier/assigned'),
    getAssignedStats: () => api.get('/claim-requests/carrier/assigned/stats'),
    submitClaimDecision: (id, data) => api.post(`/claim-requests/carrier/${id}/decision`, data),
};

// ======= CUSTOMER SERVICE =======
export const customerService = {
    register: (data) => api.post('/customer/register', data),
    getProducts: () => api.get('/customer/products'),
    purchasePolicy: (data) => api.post('/customer/policies/purchase', data),
    getMyPolicies: () => api.get('/customer/policies'),
    getPolicyDetail: (id) => api.get(`/customer/policies/${id}`),
    submitClaim: (formData) => api.post('/customer/claims/submit', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
    }),
    getMyClaims: () => api.get('/customer/claims'),
    getClaimDetail: (id) => api.get(`/customer/claims/${id}`),
    getDashboardStats: () => api.get('/customer/dashboard/stats'),
};

// ======= CLAIM REQUESTS SERVICE (FMG) =======
export const claimRequestService = {
    getAll: (status) => api.get('/claim-requests', { params: status ? { status } : {} }),
    getById: (id) => api.get(`/claim-requests/${id}`),
    validate: (id) => api.post(`/claim-requests/${id}/validate`),
    linkToForm: (id, formId) => api.post(`/claim-requests/${id}/link-form/${formId}`),
    updateStatus: (id, data) => api.post(`/claim-requests/${id}/update-status`, data),
    getStats: () => api.get('/claim-requests/stats'),
};
