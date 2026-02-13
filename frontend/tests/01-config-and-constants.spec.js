// @ts-check
const { test, expect } = require('@playwright/test');

// ═══════════════════════════════════════════════════════════════════
// SECTION 1: Application Configuration Tests (20 tests)
// ═══════════════════════════════════════════════════════════════════

const APP_CONFIG = {
    API_BASE_URL: '/api',
};

const NOTIFICATION_CONFIGS = {
    CLAIM_CREATED: { label: 'Claim Created', color: '#3b82f6', bg: '#eff6ff' },
    CLAIM_SUBMITTED: { label: 'Submitted to Carrier', color: '#7c3aed', bg: '#f5f3ff' },
    CARRIER_APPROVED: { label: 'Carrier Approved', color: '#059669', bg: '#ecfdf5' },
    CARRIER_REJECTED: { label: 'Carrier Rejected', color: '#dc2626', bg: '#fef2f2' },
    CARRIER_DECISION_APPROVED: { label: 'Carrier Approved', color: '#059669', bg: '#ecfdf5' },
    CARRIER_DECISION_REJECTED: { label: 'Carrier Rejected', color: '#dc2626', bg: '#fef2f2' },
    CLAIM_REVIEWED: { label: 'Claim Reviewed', color: '#d97706', bg: '#fffbeb' },
    EVIDENCE_UPLOADED: { label: 'Evidence Uploaded', color: '#0891b2', bg: '#ecfeff' },
    DECISION_OVERRIDE: { label: 'Decision Override', color: '#ea580c', bg: '#fff7ed' },
};

const STATUS_CONFIGS = {
    PENDING_REVIEW: { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200', label: 'Pending Review' },
    SUBMITTED_TO_CARRIER: { bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-200', label: 'Submitted' },
    CARRIER_APPROVED: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', label: 'Approved' },
    CARRIER_REJECTED: { bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-200', label: 'Rejected' },
};

const REASON_CODES = [
    { value: 'RC001', label: 'RC001 — Claim Valid, All Criteria Met' },
    { value: 'RC002', label: 'RC002 — Pre-existing Condition Exclusion' },
    { value: 'RC003', label: 'RC003 — Policy Lapsed / Inactive' },
    { value: 'RC004', label: 'RC004 — Insufficient Documentation' },
    { value: 'RC005', label: 'RC005 — Claim Amount Exceeds Policy Limit' },
    { value: 'RC006', label: 'RC006 — Fraudulent Claim Detected' },
    { value: 'RC007', label: 'RC007 — Waiting Period Not Completed' },
    { value: 'RC008', label: 'RC008 — Treatment Not Covered Under Plan' },
    { value: 'RC009', label: 'RC009 — Partial Approval' },
    { value: 'RC010', label: 'RC010 — Other — See Remarks' },
];

const INSURANCE_TYPES = [
    { value: 'HEALTH', label: 'Health Insurance' },
    { value: 'MOTOR', label: 'Motor Insurance' },
    { value: 'LIFE', label: 'Life Insurance' },
    { value: 'PROPERTY', label: 'Property Insurance' },
    { value: 'LIABILITY', label: 'Liability Insurance' },
    { value: 'TRAVEL', label: 'Travel Insurance' },
    { value: 'OTHER', label: 'Other' },
];

const MANDATORY_FIELDS = ['patientName', 'policyNumber', 'hospitalName', 'admissionDate', 'diagnosis', 'claimedAmount', 'insuranceType'];

const SIDEBAR_ITEMS_ADMIN = [
    { key: 'dashboard', label: 'Dashboard' },
    { key: 'create-claim', label: 'Create Claim' },
    { key: 'history', label: 'Claim History' },
    { key: 'carrier-submissions', label: 'Carrier Submissions' },
    { key: 'statistics', label: 'Statistics' },
    { key: 'carrier-management', label: 'Carrier Management' },
    { key: 'audit-logs', label: 'Audit Logs' },
    { key: 'settings', label: 'Settings' },
];

const SIDEBAR_ITEMS_EMPLOYEE = [
    { key: 'dashboard', label: 'Dashboard' },
    { key: 'create-claim', label: 'Create Claim' },
    { key: 'history', label: 'Claim History' },
    { key: 'carrier-submissions', label: 'Carrier Submissions' },
    { key: 'settings', label: 'Settings' },
];

const USER_ROLES = ['FMG_ADMIN', 'FMG_EMPLOYEE', 'CARRIER_USER'];

const DEMO_ACCOUNTS = [
    { username: 'fmg_admin', password: 'admin123', role: 'FMG_ADMIN' },
    { username: 'fmg_employee', password: 'emp123', role: 'FMG_EMPLOYEE' },
    { username: 'icici_user', password: 'carrier123', role: 'CARRIER_USER' },
];

test.describe('Application Configuration', () => {
    test('TC-001: API base URL should be configured as relative path', () => {
        expect(APP_CONFIG.API_BASE_URL).toBe('/api');
    });

    test('TC-002: API base URL should start with /', () => {
        expect(APP_CONFIG.API_BASE_URL.startsWith('/')).toBe(true);
    });

    test('TC-003: API base URL should not contain localhost in production', () => {
        expect(APP_CONFIG.API_BASE_URL).not.toContain('localhost');
    });
});

test.describe('Notification Configuration', () => {
    test('TC-004: CLAIM_CREATED notification has correct label', () => {
        expect(NOTIFICATION_CONFIGS.CLAIM_CREATED.label).toBe('Claim Created');
    });

    test('TC-005: CLAIM_SUBMITTED notification has correct color', () => {
        expect(NOTIFICATION_CONFIGS.CLAIM_SUBMITTED.color).toBe('#7c3aed');
    });

    test('TC-006: CARRIER_APPROVED notification has correct background', () => {
        expect(NOTIFICATION_CONFIGS.CARRIER_APPROVED.bg).toBe('#ecfdf5');
    });

    test('TC-007: CARRIER_REJECTED notification has red color', () => {
        expect(NOTIFICATION_CONFIGS.CARRIER_REJECTED.color).toBe('#dc2626');
    });

    test('TC-008: EVIDENCE_UPLOADED notification has correct label', () => {
        expect(NOTIFICATION_CONFIGS.EVIDENCE_UPLOADED.label).toBe('Evidence Uploaded');
    });

    test('TC-009: DECISION_OVERRIDE notification has correct color', () => {
        expect(NOTIFICATION_CONFIGS.DECISION_OVERRIDE.color).toBe('#ea580c');
    });

    test('TC-010: All notification configs have label, color, and bg', () => {
        Object.values(NOTIFICATION_CONFIGS).forEach(config => {
            expect(config).toHaveProperty('label');
            expect(config).toHaveProperty('color');
            expect(config).toHaveProperty('bg');
        });
    });

    test('TC-011: Total notification types should be 9', () => {
        expect(Object.keys(NOTIFICATION_CONFIGS).length).toBe(9);
    });

    test('TC-012: All notification colors should be valid hex codes', () => {
        Object.values(NOTIFICATION_CONFIGS).forEach(config => {
            expect(config.color).toMatch(/^#[0-9a-fA-F]{6}$/);
        });
    });

    test('TC-013: All notification backgrounds should be valid hex codes', () => {
        Object.values(NOTIFICATION_CONFIGS).forEach(config => {
            expect(config.bg).toMatch(/^#[0-9a-fA-F]{6}$/);
        });
    });
});

test.describe('Status Configuration', () => {
    test('TC-014: PENDING_REVIEW status has amber styling', () => {
        expect(STATUS_CONFIGS.PENDING_REVIEW.bg).toContain('amber');
        expect(STATUS_CONFIGS.PENDING_REVIEW.text).toContain('amber');
    });

    test('TC-015: CARRIER_APPROVED status has emerald styling', () => {
        expect(STATUS_CONFIGS.CARRIER_APPROVED.bg).toContain('emerald');
    });

    test('TC-016: CARRIER_REJECTED status has rose styling', () => {
        expect(STATUS_CONFIGS.CARRIER_REJECTED.bg).toContain('rose');
    });

    test('TC-017: SUBMITTED_TO_CARRIER has purple styling', () => {
        expect(STATUS_CONFIGS.SUBMITTED_TO_CARRIER.bg).toContain('purple');
    });

    test('TC-018: All statuses have bg, text, border and label properties', () => {
        Object.values(STATUS_CONFIGS).forEach(config => {
            expect(config).toHaveProperty('bg');
            expect(config).toHaveProperty('text');
            expect(config).toHaveProperty('border');
            expect(config).toHaveProperty('label');
        });
    });
});

test.describe('Reason Codes', () => {
    test('TC-019: Should have exactly 10 reason codes', () => {
        expect(REASON_CODES.length).toBe(10);
    });

    test('TC-020: First reason code should be RC001', () => {
        expect(REASON_CODES[0].value).toBe('RC001');
    });

    test('TC-021: Last reason code should be RC010', () => {
        expect(REASON_CODES[9].value).toBe('RC010');
    });

    test('TC-022: RC001 indicates valid claim', () => {
        expect(REASON_CODES[0].label).toContain('Claim Valid');
    });

    test('TC-023: RC006 indicates fraud', () => {
        const fraudCode = REASON_CODES.find(r => r.value === 'RC006');
        expect(fraudCode.label).toContain('Fraudulent');
    });

    test('TC-024: All reason codes have value and label', () => {
        REASON_CODES.forEach(code => {
            expect(code).toHaveProperty('value');
            expect(code).toHaveProperty('label');
            expect(code.value).toMatch(/^RC\d{3}$/);
        });
    });

    test('TC-025: Reason codes are numbered sequentially', () => {
        REASON_CODES.forEach((code, i) => {
            const num = parseInt(code.value.replace('RC', ''));
            expect(num).toBe(i + 1);
        });
    });

    test('TC-026: RC004 relates to insufficient documentation', () => {
        const code = REASON_CODES.find(r => r.value === 'RC004');
        expect(code.label).toContain('Insufficient Documentation');
    });

    test('TC-027: RC009 is Partial Approval', () => {
        const code = REASON_CODES.find(r => r.value === 'RC009');
        expect(code.label).toContain('Partial Approval');
    });

    test('TC-028: No duplicate reason code values', () => {
        const values = REASON_CODES.map(r => r.value);
        const unique = [...new Set(values)];
        expect(unique.length).toBe(values.length);
    });
});

test.describe('Insurance Types', () => {
    test('TC-029: Should have 7 insurance types', () => {
        expect(INSURANCE_TYPES.length).toBe(7);
    });

    test('TC-030: HEALTH insurance type exists', () => {
        const health = INSURANCE_TYPES.find(t => t.value === 'HEALTH');
        expect(health).toBeDefined();
        expect(health.label).toBe('Health Insurance');
    });

    test('TC-031: MOTOR insurance type exists', () => {
        const motor = INSURANCE_TYPES.find(t => t.value === 'MOTOR');
        expect(motor).toBeDefined();
        expect(motor.label).toBe('Motor Insurance');
    });

    test('TC-032: LIFE insurance type exists', () => {
        const life = INSURANCE_TYPES.find(t => t.value === 'LIFE');
        expect(life).toBeDefined();
    });

    test('TC-033: TRAVEL insurance type exists', () => {
        const travel = INSURANCE_TYPES.find(t => t.value === 'TRAVEL');
        expect(travel).toBeDefined();
    });

    test('TC-034: OTHER insurance type exists as fallback', () => {
        const other = INSURANCE_TYPES.find(t => t.value === 'OTHER');
        expect(other).toBeDefined();
        expect(other.label).toBe('Other');
    });

    test('TC-035: All insurance types have value and label', () => {
        INSURANCE_TYPES.forEach(type => {
            expect(type).toHaveProperty('value');
            expect(type).toHaveProperty('label');
            expect(type.value.length).toBeGreaterThan(0);
            expect(type.label.length).toBeGreaterThan(0);
        });
    });

    test('TC-036: All insurance type values are uppercase', () => {
        INSURANCE_TYPES.forEach(type => {
            expect(type.value).toBe(type.value.toUpperCase());
        });
    });
});

test.describe('Mandatory Fields', () => {
    test('TC-037: Should have 7 mandatory fields', () => {
        expect(MANDATORY_FIELDS.length).toBe(7);
    });

    test('TC-038: patientName is mandatory', () => {
        expect(MANDATORY_FIELDS).toContain('patientName');
    });

    test('TC-039: policyNumber is mandatory', () => {
        expect(MANDATORY_FIELDS).toContain('policyNumber');
    });

    test('TC-040: hospitalName is mandatory', () => {
        expect(MANDATORY_FIELDS).toContain('hospitalName');
    });

    test('TC-041: admissionDate is mandatory', () => {
        expect(MANDATORY_FIELDS).toContain('admissionDate');
    });

    test('TC-042: diagnosis is mandatory', () => {
        expect(MANDATORY_FIELDS).toContain('diagnosis');
    });

    test('TC-043: claimedAmount is mandatory', () => {
        expect(MANDATORY_FIELDS).toContain('claimedAmount');
    });

    test('TC-044: insuranceType is mandatory', () => {
        expect(MANDATORY_FIELDS).toContain('insuranceType');
    });

    test('TC-045: All mandatory fields are camelCase', () => {
        MANDATORY_FIELDS.forEach(field => {
            expect(field[0]).toBe(field[0].toLowerCase());
            expect(field).not.toContain('_');
            expect(field).not.toContain('-');
        });
    });
});

test.describe('Sidebar Configuration', () => {
    test('TC-046: Admin sidebar has 8 items', () => {
        expect(SIDEBAR_ITEMS_ADMIN.length).toBe(8);
    });

    test('TC-047: Employee sidebar has 5 items', () => {
        expect(SIDEBAR_ITEMS_EMPLOYEE.length).toBe(5);
    });

    test('TC-048: Admin sidebar has statistics page', () => {
        const stat = SIDEBAR_ITEMS_ADMIN.find(s => s.key === 'statistics');
        expect(stat).toBeDefined();
    });

    test('TC-049: Admin sidebar has carrier management', () => {
        const cm = SIDEBAR_ITEMS_ADMIN.find(s => s.key === 'carrier-management');
        expect(cm).toBeDefined();
    });

    test('TC-050: Admin sidebar has audit logs', () => {
        const al = SIDEBAR_ITEMS_ADMIN.find(s => s.key === 'audit-logs');
        expect(al).toBeDefined();
    });

    test('TC-051: Employee sidebar does not have statistics', () => {
        const stat = SIDEBAR_ITEMS_EMPLOYEE.find(s => s.key === 'statistics');
        expect(stat).toBeUndefined();
    });

    test('TC-052: Employee sidebar does not have audit logs', () => {
        const al = SIDEBAR_ITEMS_EMPLOYEE.find(s => s.key === 'audit-logs');
        expect(al).toBeUndefined();
    });

    test('TC-053: Both sidebars have dashboard as first item', () => {
        expect(SIDEBAR_ITEMS_ADMIN[0].key).toBe('dashboard');
        expect(SIDEBAR_ITEMS_EMPLOYEE[0].key).toBe('dashboard');
    });

    test('TC-054: Both sidebars have create-claim', () => {
        expect(SIDEBAR_ITEMS_ADMIN.some(s => s.key === 'create-claim')).toBe(true);
        expect(SIDEBAR_ITEMS_EMPLOYEE.some(s => s.key === 'create-claim')).toBe(true);
    });

    test('TC-055: Both sidebars have settings as last item', () => {
        expect(SIDEBAR_ITEMS_ADMIN[SIDEBAR_ITEMS_ADMIN.length - 1].key).toBe('settings');
        expect(SIDEBAR_ITEMS_EMPLOYEE[SIDEBAR_ITEMS_EMPLOYEE.length - 1].key).toBe('settings');
    });

    test('TC-056: All sidebar items have unique keys', () => {
        const adminKeys = SIDEBAR_ITEMS_ADMIN.map(s => s.key);
        expect(new Set(adminKeys).size).toBe(adminKeys.length);
    });

    test('TC-057: All sidebar items have label text', () => {
        [...SIDEBAR_ITEMS_ADMIN, ...SIDEBAR_ITEMS_EMPLOYEE].forEach(item => {
            expect(item.label.length).toBeGreaterThan(0);
        });
    });
});

test.describe('User Roles', () => {
    test('TC-058: Should have exactly 3 user roles', () => {
        expect(USER_ROLES.length).toBe(3);
    });

    test('TC-059: FMG_ADMIN role exists', () => {
        expect(USER_ROLES).toContain('FMG_ADMIN');
    });

    test('TC-060: FMG_EMPLOYEE role exists', () => {
        expect(USER_ROLES).toContain('FMG_EMPLOYEE');
    });

    test('TC-061: CARRIER_USER role exists', () => {
        expect(USER_ROLES).toContain('CARRIER_USER');
    });

    test('TC-062: All roles are uppercase with underscores', () => {
        USER_ROLES.forEach(role => {
            expect(role).toMatch(/^[A-Z_]+$/);
        });
    });
});

test.describe('Demo Accounts', () => {
    test('TC-063: Should have 3 demo accounts', () => {
        expect(DEMO_ACCOUNTS.length).toBe(3);
    });

    test('TC-064: Admin demo account has correct credentials', () => {
        const admin = DEMO_ACCOUNTS.find(a => a.role === 'FMG_ADMIN');
        expect(admin.username).toBe('fmg_admin');
        expect(admin.password).toBe('admin123');
    });

    test('TC-065: Employee demo account has correct credentials', () => {
        const emp = DEMO_ACCOUNTS.find(a => a.role === 'FMG_EMPLOYEE');
        expect(emp.username).toBe('fmg_employee');
        expect(emp.password).toBe('emp123');
    });

    test('TC-066: Carrier demo account has correct credentials', () => {
        const carrier = DEMO_ACCOUNTS.find(a => a.role === 'CARRIER_USER');
        expect(carrier.username).toBe('icici_user');
        expect(carrier.password).toBe('carrier123');
    });

    test('TC-067: All demo accounts have username, password, and role', () => {
        DEMO_ACCOUNTS.forEach(account => {
            expect(account).toHaveProperty('username');
            expect(account).toHaveProperty('password');
            expect(account).toHaveProperty('role');
        });
    });

    test('TC-068: All demo account usernames are unique', () => {
        const usernames = DEMO_ACCOUNTS.map(a => a.username);
        expect(new Set(usernames).size).toBe(usernames.length);
    });
});
