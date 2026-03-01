// Re-export toast utilities from the canonical Toast component
// This file exists so imports from '@/lib/toast-store' work for consumers
// that prefer the lib/ path convention.
export { useToast, useToastStore, ToastContainer } from '@/components/Toast';
export type { Toast, ToastVariant } from '@/components/Toast';
