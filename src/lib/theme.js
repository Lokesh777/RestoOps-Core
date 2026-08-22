/**
 * Shared theme for styled-components ThemeProvider.
 * Enterprise dashboard palette — muted blues, neutral grays, minimal border-radius.
 */
const theme = {
  colors: {
    primary: '#3b82f6',
    primaryDark: '#2563eb',
    primaryLight: '#60a5fa',

    success: '#22c55e',
    successDark: '#16a34a',
    successLight: '#4ade80',

    warning: '#f59e0b',
    warningDark: '#d97706',
    warningLight: '#fbbf24',

    error: '#ef4444',
    errorDark: '#dc2626',
    errorLight: '#f87171',

    info: '#6366f1',
    infoDark: '#4f46e5',
    infoLight: '#818cf8',

    neutral: {
      50: '#f8fafc',
      100: '#f1f5f9',
      200: '#e2e8f0',
      300: '#cbd5e1',
      400: '#94a3b8',
      500: '#64748b',
      600: '#475569',
      700: '#334155',
      800: '#1e293b',
      900: '#0f172a',
    },

    background: '#f8fafc',
    surface: '#ffffff',
    border: '#e2e8f0',
    textPrimary: '#1e293b',
    textSecondary: '#64748b',
    textMuted: '#94a3b8',
  },

  spacing: {
    xs: '4px',
    sm: '8px',
    md: '16px',
    lg: '24px',
    xl: '32px',
  },

  fontSizes: {
    xs: '11px',
    sm: '12px',
    md: '13px',
    base: '14px',
    lg: '16px',
    xl: '20px',
  },

  borderRadius: {
    sm: '2px',
    md: '4px',
    lg: '6px',
  },

  shadows: {
    sm: '0 1px 2px rgba(0, 0, 0, 0.06)',
    md: '0 2px 4px rgba(0, 0, 0, 0.08), 0 1px 2px rgba(0, 0, 0, 0.04)',
  },

  /** Responsive breakpoints for use in media queries */
  breakpoints: {
    mobile: '640px',
    tablet: '1024px',
  },
};

export default theme;
