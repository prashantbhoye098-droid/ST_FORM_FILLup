export type WorkStatus = 'new' | 'running' | 'ready' | 'delivered';

export interface CustomerWork {
  id: string;
  date: string;
  customerName: string;
  mobile: string;
  service: string;
  totalAmount: number;
  advance: number;
  status: WorkStatus;
  note?: string;
}

export interface DeadlineReminder {
  id: string;
  title: string;
  date: string;
  customerName?: string;
  note?: string;
  done: boolean;
}

export const WORK_TRACKER_KEY = 'mauli_customer_work_tracker_v1';
export const LEGACY_LEDGER_KEY = 'mauli_work_ledger_v1';
export const REMINDERS_KEY = 'mauli_deadline_reminders_v1';

export function todayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function readArray(key: string): unknown[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/** Tracker data lives only in this device's localStorage. On first use the
 *  older Seva Desk work register (mauli_work_ledger_v1) is carried over so
 *  existing entries are enhanced, not duplicated/lost. */
export function loadCustomerWorks(): CustomerWork[] {
  const saved = readArray(WORK_TRACKER_KEY) as CustomerWork[];
  if (saved.length > 0) return saved;
  const legacy = readArray(LEGACY_LEDGER_KEY) as Array<Record<string, unknown>>;
  return legacy.map((e) => {
    const amount = Math.max(0, Number(e.amount) || 0);
    const isPending = e.mode === 'बाकी';
    return {
      id: String(e.id || `w_${Math.random().toString(36).slice(2, 9)}`),
      date: String(e.date || todayIso()),
      customerName: String(e.customerName || ''),
      mobile: String(e.mobile || ''),
      service: String(e.service || ''),
      totalAmount: amount,
      advance: isPending ? 0 : amount,
      status: e.status === 'पूर्ण' ? 'delivered' : 'running',
      note: typeof e.note === 'string' ? e.note : undefined
    } as CustomerWork;
  });
}

export function loadReminders(): DeadlineReminder[] {
  return readArray(REMINDERS_KEY) as DeadlineReminder[];
}

export function pendingOf(work: CustomerWork): number {
  return Math.max(0, (Number(work.totalAmount) || 0) - (Number(work.advance) || 0));
}

export function loadWorkSummary(): { pendingWorks: number; pendingAmount: number; readyWorks: number; todayWorks: number } {
  const works = loadCustomerWorks();
  const today = todayIso();
  return {
    pendingWorks: works.filter((w) => w.status !== 'delivered').length,
    pendingAmount: works.filter((w) => w.status !== 'delivered').reduce((sum, w) => sum + pendingOf(w), 0),
    readyWorks: works.filter((w) => w.status === 'ready').length,
    todayWorks: works.filter((w) => w.date === today).length
  };
}

export function loadReminderSummary(): { dueSoon: number; overdue: number; totalOpen: number } {
  const reminders = loadReminders().filter((r) => !r.done);
  const today = todayIso();
  const in3 = new Date();
  in3.setDate(in3.getDate() + 3);
  const in3Iso = `${in3.getFullYear()}-${String(in3.getMonth() + 1).padStart(2, '0')}-${String(in3.getDate()).padStart(2, '0')}`;
  return {
    dueSoon: reminders.filter((r) => r.date >= today && r.date <= in3Iso).length,
    overdue: reminders.filter((r) => r.date < today).length,
    totalOpen: reminders.length
  };
}
