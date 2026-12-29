import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Calculator,
  ChevronDown,
  ChevronUp,
  Delete,
  Layers,
  Pencil,
  Plus,
  Printer,
  Search,
  Trash2,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import {
  FUND_EXPENSE_CATEGORIES,
  FUND_INCOME_CATEGORIES,
  FundPaymentMethod,
  FundTransaction,
  ORG_ESTABLISHED,
  ORG_NAME,
  PublicMember,
} from '../types/org';
import {
  createFundTransactionAdmin,
  deleteFundTransactionAdmin,
  updateFundTransactionAdmin,
} from '../services/orgService';
import { formatBanglaTaka, getInitials, toBanglaDigits, todayBanglaLabel } from '../utils/formatters';

interface FundLedgerViewProps {
  transactions: FundTransaction[];
  members: PublicMember[];
  isAdmin: boolean;
  adminUid: string;
  onRefresh: () => Promise<void>;
}

type FundTab = 'ledger' | 'members' | 'expenses' | 'calculator';
type SimRow = { id: string; label: string; type: 'income' | 'expense'; amount: string };
type CalcOp = '+' | '-' | '*' | '/' | null;

const METHOD_LABELS: Record<FundPaymentMethod, string> = {
  '': 'উল্লেখ নেই',
  bKash: 'বিকাশ',
  Nagad: 'নগদ অ্যাপ',
  Rocket: 'রকেট',
  Cash: 'নগদ (হাতে)',
  Bank: 'ব্যাংক',
};

function computeOp(a: number, b: number, op: CalcOp): number {
  if (op === '+') return a + b;
  if (op === '-') return a - b;
  if (op === '*') return a * b;
  if (op === '/') return b === 0 ? 0 : a / b;
  return b;
}

export const FundLedgerView: React.FC<FundLedgerViewProps> = ({
  transactions,
  members,
  isAdmin,
  adminUid,
  onRefresh,
}) => {
  const [tab, setTab] = useState<FundTab>('ledger');
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'income' | 'expense'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [expandedMember, setExpandedMember] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Admin add/edit form state
  const [showForm, setShowForm] = useState(false);
  const [editingTx, setEditingTx] = useState<FundTransaction | null>(null);
  const [txType, setTxType] = useState<'income' | 'expense'>('income');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(FUND_INCOME_CATEGORIES[0]);
  const [amount, setAmount] = useState('');
  const [selectedMemberId, setSelectedMemberId] = useState('');
  const [memberName, setMemberName] = useState('');
  const [memberId, setMemberId] = useState('');
  const [method, setMethod] = useState<FundPaymentMethod>('Cash');
  const [dateLabel, setDateLabel] = useState(() => todayBanglaLabel());
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');

  // Budget simulator state
  const [simRows, setSimRows] = useState<SimRow[]>([
    { id: 'sim_1', label: 'সম্ভাব্য অনুদান / হাদিয়া', type: 'income', amount: '2000' },
    { id: 'sim_2', label: 'পরিকল্পিত কার্যক্রম খরচ', type: 'expense', amount: '1500' },
  ]);

  // Per-member split calculator state
  const [splitBudget, setSplitBudget] = useState('5000');
  const [splitMembers, setSplitMembers] = useState(() => String(Math.max(10, members.length || 10)));

  // Safe deterministic arithmetic keypad calculator state
  const [calcDisplay, setCalcDisplay] = useState('0');
  const [calcPrev, setCalcPrev] = useState<number | null>(null);
  const [calcOp, setCalcOp] = useState<CalcOp>(null);
  const [calcWaiting, setCalcWaiting] = useState(false);
  const [calcExpression, setCalcExpression] = useState('');

  // Core aggregate figures
  const summary = useMemo(() => {
    let totalIncome = 0;
    let totalExpense = 0;
    let incomeCount = 0;
    let expenseCount = 0;
    const contributorKeys = new Set<string>();

    for (const tx of transactions) {
      if (tx.type === 'income') {
        totalIncome += Number(tx.amount || 0);
        incomeCount += 1;
        const nameKey = (tx.memberName || '').trim().toLowerCase();
        if (nameKey) contributorKeys.add(tx.memberId ? `${tx.memberId}:${nameKey}` : nameKey);
      } else {
        totalExpense += Number(tx.amount || 0);
        expenseCount += 1;
      }
    }

    const balance = totalIncome - totalExpense;
    const spentPercent = totalIncome > 0 ? Math.min(100, Math.round((totalExpense / totalIncome) * 100)) : 0;

    return {
      totalIncome,
      totalExpense,
      balance,
      incomeCount,
      expenseCount,
      contributorCount: contributorKeys.size,
      spentPercent,
    };
  }, [transactions]);

  // Member-wise deposit aggregation
  const memberContributions = useMemo(() => {
    const map = new Map<
      string,
      { key: string; name: string; memberId: string; total: number; count: number; items: FundTransaction[] }
    >();

    for (const tx of transactions) {
      if (tx.type !== 'income') continue;
      const cleanName = tx.memberName.trim() || 'সাধারণ / নামহীন জমা';
      const cleanId = tx.memberId.trim();
      const key = cleanId ? `${cleanId.toLowerCase()}::${cleanName.toLowerCase()}` : cleanName.toLowerCase();
      const existing = map.get(key);
      if (existing) {
        existing.total += Number(tx.amount || 0);
        existing.count += 1;
        existing.items.push(tx);
      } else {
        map.set(key, {
          key,
          name: cleanName,
          memberId: cleanId,
          total: Number(tx.amount || 0),
          count: 1,
          items: [tx],
        });
      }
    }

    const arr = Array.from(map.values()).sort((a, b) => b.total - a.total);
    const q = search.trim().toLowerCase();
    if (!q) return arr;
    return arr.filter(
      (m) => m.name.toLowerCase().includes(q) || m.memberId.toLowerCase().includes(q)
    );
  }, [transactions, search]);

  // Expense category aggregation
  const expenseByCategory = useMemo(() => {
    const map = new Map<string, { category: string; total: number; count: number; items: FundTransaction[] }>();
    for (const tx of transactions) {
      if (tx.type !== 'expense') continue;
      const cat = tx.category.trim() || 'অন্যান্য খরচ';
      const existing = map.get(cat);
      if (existing) {
        existing.total += Number(tx.amount || 0);
        existing.count += 1;
        existing.items.push(tx);
      } else {
        map.set(cat, { category: cat, total: Number(tx.amount || 0), count: 1, items: [tx] });
      }
    }
    return Array.from(map.values()).sort((a, b) => b.total - a.total);
  }, [transactions]);

  const allCategories = useMemo(() => {
    const set = new Set<string>();
    for (const tx of transactions) {
      if (tx.category) set.add(tx.category);
    }
    return Array.from(set);
  }, [transactions]);

  const filteredLedger = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
      if (categoryFilter !== 'ALL' && tx.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        tx.title.toLowerCase().includes(q) ||
        tx.category.toLowerCase().includes(q) ||
        tx.memberName.toLowerCase().includes(q) ||
        tx.memberId.toLowerCase().includes(q) ||
        tx.note.toLowerCase().includes(q) ||
        tx.dateLabel.toLowerCase().includes(q)
      );
    });
  }, [transactions, search, typeFilter, categoryFilter]);

  // Simulator math
  const simResult = useMemo(() => {
    let simIncome = 0;
    let simExpense = 0;
    for (const row of simRows) {
      const val = Math.max(0, Number(row.amount) || 0);
      if (row.type === 'income') simIncome += val;
      else simExpense += val;
    }
    const projectedBalance = summary.balance + simIncome - simExpense;
    return { simIncome, simExpense, projectedBalance };
  }, [simRows, summary.balance]);

  const perMemberAmount = useMemo(() => {
    const b = Math.max(0, Number(splitBudget) || 0);
    const n = Math.max(1, Math.floor(Number(splitMembers) || 1));
    return b / n;
  }, [splitBudget, splitMembers]);

  // Form helpers
  const openCreateForm = (kind: 'income' | 'expense') => {
    setEditingTx(null);
    setTxType(kind);
    setTitle('');
    setCategory(kind === 'income' ? FUND_INCOME_CATEGORIES[0] : FUND_EXPENSE_CATEGORIES[0]);
    setAmount('');
    setSelectedMemberId('');
    setMemberName('');
    setMemberId('');
    setMethod(kind === 'income' ? 'bKash' : 'Cash');
    setDateLabel(todayBanglaLabel());
    setNote('');
    setFormError('');
    setFormSuccess('');
    setShowForm(true);
  };

  const openEditForm = (tx: FundTransaction) => {
    setEditingTx(tx);
    setTxType(tx.type);
    setTitle(tx.title);
    setCategory(tx.category);
    setAmount(String(tx.amount));
    setSelectedMemberId(tx.memberId || '');
    setMemberName(tx.memberName);
    setMemberId(tx.memberId);
    setMethod(tx.method || 'Cash');
    setDateLabel(tx.dateLabel || todayBanglaLabel());
    setNote(tx.note);
    setFormError('');
    setFormSuccess('');
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectMember = (idVal: string) => {
    setSelectedMemberId(idVal);
    const found = members.find((m) => m.memberId === idVal);
    if (found) {
      setMemberName(found.displayName);
      setMemberId(found.memberId);
    }
  };

  const handleSaveTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');
    const numAmount = Number(amount);
    if (!Number.isFinite(numAmount) || numAmount <= 0) {
      setFormError('অনুগ্রহ করে সঠিক টাকার পরিমাণ লিখুন।');
      return;
    }
    const finalTitle =
      title.trim() ||
      (txType === 'income'
        ? `${category.trim() || 'ফান্ড জমা'}${memberName.trim() ? ` — ${memberName.trim()}` : ''}`
        : category.trim() || 'সংগঠনের খরচ');

    if (finalTitle.length < 2) {
      setFormError('শিরোনাম কমপক্ষে ২ অক্ষরের হতে হবে।');
      return;
    }

    setSaving(true);
    try {
      if (editingTx) {
        await updateFundTransactionAdmin(editingTx.id, {
          type: txType,
          title: finalTitle,
          category: category.trim() || (txType === 'income' ? 'অন্যান্য জমা' : 'অন্যান্য খরচ'),
          amount: numAmount,
          memberName,
          memberId,
          method,
          dateLabel: dateLabel.trim() || todayBanglaLabel(),
          note,
          sourceRef: editingTx.sourceRef,
        });
        setFormSuccess('হিসাব সফলভাবে আপডেট করা হয়েছে।');
      } else {
        await createFundTransactionAdmin({
          type: txType,
          title: finalTitle,
          category: category.trim() || (txType === 'income' ? 'অন্যান্য জমা' : 'অন্যান্য খরচ'),
          amount: numAmount,
          memberName,
          memberId,
          method,
          dateLabel: dateLabel.trim() || todayBanglaLabel(),
          note,
          authorId: adminUid,
        });
        setFormSuccess(
          txType === 'income'
            ? 'জমা হিসাব সফলভাবে ফান্ডে যুক্ত হয়েছে (এখন সবাই দেখতে পারবে)।'
            : 'খরচের নোট সফলভাবে ফান্ডে যুক্ত হয়েছে (এখন সবাই দেখতে পারবে)।'
        );
      }
      setShowForm(false);
      setEditingTx(null);
      await onRefresh();
    } catch (err) {
      console.error('Fund save error:', err);
      setFormError('সংরক্ষণ করতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await deleteFundTransactionAdmin(id);
      setConfirmDeleteId(null);
      await onRefresh();
    } finally {
      setDeletingId(null);
    }
  };

  // Keypad calculator handlers
  const handleCalcDigit = (d: string) => {
    if (calcWaiting) {
      setCalcDisplay(d === '.' ? '0.' : d);
      setCalcWaiting(false);
      return;
    }
    if (d === '.' && calcDisplay.includes('.')) return;
    setCalcDisplay(calcDisplay === '0' && d !== '.' ? d : calcDisplay + d);
  };

  const handleCalcOp = (nextOp: CalcOp) => {
    const inputVal = parseFloat(calcDisplay) || 0;
    const opSymbol = nextOp === '*' ? '×' : nextOp === '/' ? '÷' : nextOp === '-' ? '−' : '+';
    if (calcPrev === null) {
      setCalcPrev(inputVal);
      setCalcExpression(`${toBanglaDigits(inputVal)} ${opSymbol}`);
    } else if (calcOp && !calcWaiting) {
      const result = computeOp(calcPrev, inputVal, calcOp);
      const rounded = Number(result.toFixed(4));
      setCalcPrev(rounded);
      setCalcDisplay(String(rounded));
      setCalcExpression(`${toBanglaDigits(rounded)} ${opSymbol}`);
    } else {
      setCalcExpression(`${toBanglaDigits(calcPrev)} ${opSymbol}`);
    }
    setCalcWaiting(true);
    setCalcOp(nextOp);
  };

  const handleCalcEquals = () => {
    if (calcOp === null || calcPrev === null) return;
    const inputVal = parseFloat(calcDisplay) || 0;
    const result = computeOp(calcPrev, inputVal, calcOp);
    const rounded = Number(result.toFixed(4));
    const opSymbol = calcOp === '*' ? '×' : calcOp === '/' ? '÷' : calcOp === '-' ? '−' : '+';
    setCalcExpression(`${toBanglaDigits(calcPrev)} ${opSymbol} ${toBanglaDigits(inputVal)} =`);
    setCalcDisplay(String(rounded));
    setCalcPrev(null);
    setCalcOp(null);
    setCalcWaiting(true);
  };

  const handleCalcPercent = () => {
    const val = parseFloat(calcDisplay) || 0;
    const res = calcPrev !== null ? (calcPrev * val) / 100 : val / 100;
    setCalcDisplay(String(Number(res.toFixed(4))));
  };

  const handleCalcClear = () => {
    setCalcDisplay('0');
    setCalcPrev(null);
    setCalcOp(null);
    setCalcWaiting(false);
    setCalcExpression('');
  };

  const handleCalcBackspace = () => {
    if (calcWaiting) return;
    setCalcDisplay(calcDisplay.length > 1 ? calcDisplay.slice(0, -1) : '0');
  };

  const loadFundToCalc = (val: number) => {
    setCalcDisplay(String(Math.round(val)));
    setCalcWaiting(false);
    setCalcPrev(null);
    setCalcOp(null);
    setCalcExpression('ফান্ড থেকে লোড করা হয়েছে');
  };

  const presetCategories = txType === 'income' ? FUND_INCOME_CATEGORIES : FUND_EXPENSE_CATEGORIES;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 pb-24 md:pb-12 space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
        <div>
          <h1 className="text-2xl font-bold text-forest flex items-center gap-2">
            <Wallet className="w-6 h-6 text-gold" />
            <span>ফান্ড হিসাব ও ক্যালকুলেটর</span>
          </h1>
          <p className="text-sm text-ink-muted">
            মোট জমা, সদস্যভিত্তিক অনুদান ও খরচের স্বচ্ছ খতিয়ান — সবার জন্য উন্মুক্ত
          </p>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="min-h-[42px] px-4 rounded-xl bg-white border border-border-hair hover:bg-forest-tint text-forest text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer shrink-0"
        >
          <Printer className="w-4 h-4" />
          <span>হিসাব প্রিন্ট</span>
        </button>
      </div>

      {/* Print Header */}
      <div className="hidden print:block text-center pb-3 border-b border-forest">
        <p className="text-xl font-bold text-forest">{ORG_NAME}</p>
        <p className="text-xs text-ink-muted">
          {ORG_ESTABLISHED} · স্বচ্ছ তহবিল ও আয়-ব্যয় বিবরণী ({todayBanglaLabel()})
        </p>
      </div>

      {/* Hero Summary Card */}
      <section className="bg-forest text-white rounded-3xl p-5 sm:p-6 soft-card space-y-5 print-card">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-sm text-white/80 font-medium">বর্তমান তহবিল (অবশিষ্ট ব্যালেন্স)</p>
            <p
              className={`text-3xl sm:text-4xl font-bold mt-1 tabular-nums ${
                summary.balance < 0 ? 'text-red-300' : 'text-gold-bright'
              }`}
            >
              {summary.balance < 0
                ? `− ${formatBanglaTaka(Math.abs(summary.balance))}`
                : formatBanglaTaka(summary.balance)}
            </p>
            <p className="text-xs text-white/75 mt-1">
              মোট জমা ({formatBanglaTaka(summary.totalIncome)}) − মোট খরচ ({formatBanglaTaka(summary.totalExpense)})
            </p>
          </div>

          {isAdmin && (
            <div className="flex gap-2.5 shrink-0 no-print">
              <button
                type="button"
                onClick={() => openCreateForm('income')}
                className="min-h-[44px] px-4 rounded-xl bg-gold hover:bg-gold-bright text-forest-deep font-bold text-sm inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>জমা নোট করুন</span>
              </button>
              <button
                type="button"
                onClick={() => openCreateForm('expense')}
                className="min-h-[44px] px-4 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white font-bold text-sm inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>খরচ নোট করুন</span>
              </button>
            </div>
          )}
        </div>

        {/* 3 KPI Tiles */}
        <div className="grid grid-cols-3 gap-2.5 sm:gap-3.5">
          <div className="bg-white/10 rounded-2xl p-3 sm:p-4">
            <div className="flex items-center gap-1.5 text-emerald-200 text-xs font-semibold">
              <ArrowDownLeft className="w-4 h-4 shrink-0" />
              <span>মোট জমা</span>
            </div>
            <p className="text-lg sm:text-xl font-bold mt-1 tabular-nums">
              {formatBanglaTaka(summary.totalIncome)}
            </p>
            <p className="text-[11px] text-white/70 tabular-nums mt-0.5">
              {toBanglaDigits(summary.incomeCount)}টি এন্ট্রি
            </p>
          </div>

          <div className="bg-white/10 rounded-2xl p-3 sm:p-4">
            <div className="flex items-center gap-1.5 text-red-200 text-xs font-semibold">
              <ArrowUpRight className="w-4 h-4 shrink-0" />
              <span>মোট খরচ</span>
            </div>
            <p className="text-lg sm:text-xl font-bold mt-1 tabular-nums">
              {formatBanglaTaka(summary.totalExpense)}
            </p>
            <p className="text-[11px] text-white/70 tabular-nums mt-0.5">
              {toBanglaDigits(summary.expenseCount)}টি খাত/নোট
            </p>
          </div>

          <div className="bg-white/10 rounded-2xl p-3 sm:p-4">
            <div className="flex items-center gap-1.5 text-gold-bright text-xs font-semibold">
              <Users className="w-4 h-4 shrink-0" />
              <span>দাতা সদস্য</span>
            </div>
            <p className="text-lg sm:text-xl font-bold mt-1 tabular-nums">
              {toBanglaDigits(summary.contributorCount)} জন
            </p>
            <p className="text-[11px] text-white/70 tabular-nums mt-0.5">
              {toBanglaDigits(expenseByCategory.length)}টি ব্যয় খাত
            </p>
          </div>
        </div>

        {/* Income vs Expense Ratio Bar */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs text-white/85 tabular-nums">
            <span>খরচের হার: {toBanglaDigits(summary.spentPercent)}%</span>
            <span>তহবিলে অবশিষ্ট: {toBanglaDigits(Math.max(0, 100 - summary.spentPercent))}%</span>
          </div>
          <div className="h-2.5 rounded-full bg-white/15 overflow-hidden">
            <div
              className="h-full bg-gold-bright transition-all duration-300"
              style={{ width: `${Math.max(0, 100 - summary.spentPercent)}%` }}
            />
          </div>
        </div>
      </section>

      {formSuccess && (
        <div className="bg-forest-soft border border-forest/20 text-forest rounded-2xl px-4 py-3 text-sm font-semibold flex items-center justify-between gap-2 no-print">
          <span>{formSuccess}</span>
          <button
            type="button"
            onClick={() => setFormSuccess('')}
            className="p-1 rounded-lg hover:bg-forest/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Admin Add / Edit Transaction Form */}
      {isAdmin && showForm && (
        <form
          onSubmit={handleSaveTransaction}
          className="bg-white rounded-2xl border-2 border-forest/25 p-5 space-y-4 soft-card no-print"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-bold text-lg text-forest">
              {editingTx
                ? 'হিসাব সম্পাদনা করুন'
                : txType === 'income'
                ? 'নতুন জমা (আয়) নোট করুন'
                : 'নতুন খরচ (ব্যয়) নোট করুন'}
            </h2>
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setEditingTx(null);
              }}
              className="p-2 rounded-xl bg-canvas hover:bg-forest-tint text-ink-muted cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Toggle Income / Expense */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => {
                setTxType('income');
                if (!editingTx) setCategory(FUND_INCOME_CATEGORIES[0]);
              }}
              className={`min-h-[44px] rounded-xl font-bold text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer border ${
                txType === 'income'
                  ? 'bg-forest text-white border-forest'
                  : 'bg-canvas text-ink-muted border-border-hair'
              }`}
            >
              <ArrowDownLeft className="w-4 h-4" />
              <span>জমা / আয়</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setTxType('expense');
                if (!editingTx) setCategory(FUND_EXPENSE_CATEGORIES[0]);
              }}
              className={`min-h-[44px] rounded-xl font-bold text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer border ${
                txType === 'expense'
                  ? 'bg-due text-white border-due'
                  : 'bg-canvas text-ink-muted border-border-hair'
              }`}
            >
              <ArrowUpRight className="w-4 h-4" />
              <span>খরচ / ব্যয়</span>
            </button>
          </div>

          {formError && (
            <p className="text-sm font-semibold text-due bg-due-soft px-3.5 py-2.5 rounded-xl">
              {formError}
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-ink-muted mb-1">
                {txType === 'income' ? 'জমার বিবরণ / শিরোনাম *' : 'কোথায় খরচ হয়েছে / শিরোনাম *'}
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  txType === 'income'
                    ? 'যেমন: মাসিক হাদিয়া (জানুয়ারি ২০২৬)'
                    : 'যেমন: শীতবস্ত্র কম্বল ক্রয় (১০টি)'
                }
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-border-strong text-sm focus:border-forest focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink-muted mb-1">
                টাকার পরিমাণ (৳) *
              </label>
              <input
                type="number"
                required
                min={1}
                step="any"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="যেমন: 500"
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-border-strong text-sm tabular-nums focus:border-forest focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-ink-muted mb-1">
                {txType === 'income' ? 'জমার খাত / ধরন *' : 'খরচের খাত *'}
              </label>
              <input
                type="text"
                required
                list="fund-category-presets"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="খাত লিখুন বা নিচের তালিকা থেকে বেছে নিন"
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-border-strong text-sm focus:border-forest focus:outline-none"
              />
              <datalist id="fund-category-presets">
                {presetCategories.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
              <div className="flex flex-wrap gap-1.5 mt-2">
                {presetCategories.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCategory(c)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                      category === c
                        ? txType === 'income'
                          ? 'bg-forest text-white'
                          : 'bg-due text-white'
                        : 'bg-forest-tint text-forest hover:bg-forest-soft'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            {members.length > 0 && (
              <div>
                <label className="block text-xs font-semibold text-ink-muted mb-1">
                  {txType === 'income'
                    ? 'তালিকা থেকে সদস্য বাছাই (ঐচ্ছিক)'
                    : 'দায়িত্বপ্রাপ্ত সদস্য (ঐচ্ছিক)'}
                </label>
                <select
                  value={selectedMemberId}
                  onChange={(e) => handleSelectMember(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-border-strong bg-white text-sm"
                >
                  <option value="">সদস্য নির্বাচন করুন</option>
                  {members.map((m) => (
                    <option key={m.id} value={m.memberId}>
                      {m.displayName} ({m.memberId})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-ink-muted mb-1">
                {txType === 'income' ? 'কোন সদস্য/দাতা দিয়েছেন' : 'যাকে দেওয়া / স্থান'}
              </label>
              <input
                type="text"
                value={memberName}
                onChange={(e) => setMemberName(e.target.value)}
                placeholder={txType === 'income' ? 'সদস্য বা দাতার নাম লিখুন' : 'দোকান / প্রাপক / স্থান'}
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-border-strong text-sm focus:border-forest focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink-muted mb-1">মাধ্যম</label>
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value as FundPaymentMethod)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-border-strong bg-white text-sm"
              >
                <option value="bKash">বিকাশ</option>
                <option value="Nagad">নগদ অ্যাপ</option>
                <option value="Rocket">রকেট</option>
                <option value="Cash">নগদ (হাতে)</option>
                <option value="Bank">ব্যাংক</option>
                <option value="">উল্লেখ নেই</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink-muted mb-1">তারিখ</label>
              <input
                type="text"
                value={dateLabel}
                onChange={(e) => setDateLabel(e.target.value)}
                placeholder="যেমন: ২৮ ডিসেম্বর ২০২৬"
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-border-strong text-sm focus:border-forest focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-ink-muted mb-1">
                {txType === 'income'
                  ? 'বিস্তারিত নোট (ঐচ্ছিক)'
                  : 'বিস্তারিত খরচের নোট (কোথায়, কীভাবে ও কী উদ্দেশ্যে খরচ হলো)'}
              </label>
              <textarea
                rows={3}
                maxLength={600}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={
                  txType === 'income'
                    ? 'মন্তব্য লিখতে পারেন (কোনো ব্যক্তিগত মোবাইল নম্বর বা গোপন কোড লিখবেন না)'
                    : 'যেমন: পুরাইকাটি বাজার থেকে ১০টি কম্বল × ৩৫০ টাকা = ৩,৫০০ টাকা ক্রয় করে অসহায় পরিবারকে বিতরণ করা হয়েছে।'
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-border-strong text-sm focus:border-forest focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setEditingTx(null);
              }}
              className="min-h-[44px] px-4 rounded-xl bg-canvas text-ink-muted font-semibold text-sm cursor-pointer"
            >
              বাতিল
            </button>
            <button
              type="submit"
              disabled={saving}
              className={`min-h-[44px] px-6 rounded-xl text-white font-bold text-sm cursor-pointer disabled:opacity-60 ${
                txType === 'income' ? 'bg-forest hover:bg-forest-mid' : 'bg-due hover:opacity-90'
              }`}
            >
              {saving ? 'সংরক্ষণ হচ্ছে...' : editingTx ? 'আপডেট করুন' : 'হিসাব সংরক্ষণ করুন'}
            </button>
          </div>
        </form>
      )}

      {/* Navigation Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1 no-print">
        {(
          [
            { id: 'ledger', label: 'সকল হিসাব', icon: Wallet },
            { id: 'members', label: 'সদস্যভিত্তিক জমা', icon: Users },
            { id: 'expenses', label: 'খরচের খাত', icon: Layers },
            { id: 'calculator', label: 'ক্যালকুলেটর', icon: Calculator },
          ] as { id: FundTab; label: string; icon: React.ComponentType<{ className?: string }> }[]
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`min-h-[44px] px-4 rounded-xl text-sm font-bold inline-flex items-center gap-2 whitespace-nowrap cursor-pointer transition-colors ${
                active
                  ? 'bg-forest text-white shadow-sm'
                  : 'bg-white border border-border-hair text-ink-muted hover:bg-forest-tint hover:text-forest'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Full Public Ledger */}
      {tab === 'ledger' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-border-hair p-4 space-y-3 no-print">
            <div className="relative">
              <Search className="w-5 h-5 text-ink-soft absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="সদস্যের নাম, খাত, নোট বা তারিখ দিয়ে খুঁজুন..."
                className="w-full min-h-[44px] pl-11 pr-4 rounded-xl bg-canvas border border-border-hair text-sm focus:border-forest focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: 'all', label: `সব (${toBanglaDigits(transactions.length)})` },
                  { id: 'income', label: `জমা (${toBanglaDigits(summary.incomeCount)})` },
                  { id: 'expense', label: `খরচ (${toBanglaDigits(summary.expenseCount)})` },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setTypeFilter(f.id)}
                  className={`min-h-[36px] px-3.5 rounded-xl text-xs font-bold cursor-pointer ${
                    typeFilter === f.id
                      ? f.id === 'expense'
                        ? 'bg-due text-white'
                        : 'bg-forest text-white'
                      : 'bg-forest-tint text-forest'
                  }`}
                >
                  {f.label}
                </button>
              ))}

              {allCategories.length > 0 && (
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="min-h-[36px] px-3 rounded-xl border border-border-hair bg-white text-xs font-semibold text-ink-muted ml-auto"
                >
                  <option value="ALL">সব খাত</option>
                  {allCategories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {filteredLedger.length === 0 ? (
            <div className="bg-white rounded-2xl border border-border-hair p-10 text-center space-y-2">
              <Wallet className="w-10 h-10 text-ink-soft mx-auto" />
              <p className="font-semibold text-ink">এখনো কোনো ফান্ড হিসাব যুক্ত করা হয়নি</p>
              <p className="text-sm text-ink-muted">
                {isAdmin
                  ? 'উপরের “জমা নোট করুন” বা “খরচ নোট করুন” বাটন থেকে হিসাব যোগ করুন।'
                  : 'অ্যাডমিন জমা ও খরচের নোট যুক্ত করলে এখানে সবাই তা দেখতে পারবেন।'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredLedger.map((tx) => {
                const isIncome = tx.type === 'income';
                return (
                  <div
                    key={tx.id}
                    className="bg-white rounded-2xl border border-border-hair p-4 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                            isIncome ? 'bg-forest-soft text-forest' : 'bg-due-soft text-due'
                          }`}
                        >
                          {isIncome ? (
                            <ArrowDownLeft className="w-5 h-5" />
                          ) : (
                            <ArrowUpRight className="w-5 h-5" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-bold text-[15.5px] text-ink leading-snug">
                            {tx.title}
                          </h3>
                          <div className="flex flex-wrap items-center gap-1.5 mt-1">
                            <span
                              className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${
                                isIncome
                                  ? 'bg-forest-tint text-forest'
                                  : 'bg-due-soft text-due'
                              }`}
                            >
                              {tx.category}
                            </span>
                            {tx.dateLabel && (
                              <span className="text-xs text-ink-soft">{tx.dateLabel}</span>
                            )}
                            {tx.method && (
                              <span className="text-xs text-ink-muted">
                                · {METHOD_LABELS[tx.method]}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <p
                          className={`font-bold text-[17px] tabular-nums ${
                            isIncome ? 'text-forest' : 'text-due'
                          }`}
                        >
                          {isIncome ? '+' : '−'} {formatBanglaTaka(tx.amount)}
                        </p>
                        <p className="text-[11px] font-semibold text-ink-soft">
                          {isIncome ? 'জমা' : 'খরচ'}
                        </p>
                      </div>
                    </div>

                    {(tx.memberName || tx.note) && (
                      <div className="bg-canvas rounded-xl px-3.5 py-2.5 space-y-1 text-sm">
                        {tx.memberName && (
                          <p className="font-semibold text-ink text-xs">
                            {isIncome ? 'দাতা / সদস্য:' : 'প্রাপক / স্থান:'}{' '}
                            <span className="text-forest">{tx.memberName}</span>
                            {tx.memberId && (
                              <span className="text-ink-soft tabular-nums"> ({tx.memberId})</span>
                            )}
                          </p>
                        )}
                        {tx.note && <p className="text-ink-muted text-[13.5px] leading-relaxed">{tx.note}</p>}
                      </div>
                    )}

                    {isAdmin && (
                      <div className="flex justify-end items-center gap-2 pt-1 no-print">
                        <button
                          type="button"
                          onClick={() => openEditForm(tx)}
                          className="min-h-[34px] px-3 rounded-lg bg-forest-tint text-forest text-xs font-bold inline-flex items-center gap-1 cursor-pointer hover:bg-forest-soft"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>সম্পাদনা</span>
                        </button>
                        {confirmDeleteId === tx.id ? (
                          <>
                            <button
                              type="button"
                              disabled={deletingId === tx.id}
                              onClick={() => void handleDelete(tx.id)}
                              className="min-h-[34px] px-3 rounded-lg bg-due text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                            >
                              {deletingId === tx.id ? 'মুছছে...' : 'নিশ্চিত মুছুন'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="min-h-[34px] px-2.5 rounded-lg bg-canvas text-ink-muted text-xs font-semibold cursor-pointer"
                            >
                              না
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(tx.id)}
                            className="min-h-[34px] px-3 rounded-lg bg-due-soft text-due text-xs font-bold inline-flex items-center gap-1 cursor-pointer hover:bg-red-100"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>মুছুন</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Member-wise Contribution Breakdown */}
      {tab === 'members' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-border-hair p-4 no-print">
            <div className="relative">
              <Search className="w-5 h-5 text-ink-soft absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="সদস্যের নাম বা আইডি লিখে খুঁজুন..."
                className="w-full min-h-[44px] pl-11 pr-4 rounded-xl bg-canvas border border-border-hair text-sm focus:border-forest focus:outline-none"
              />
            </div>
          </div>

          {memberContributions.length === 0 ? (
            <div className="bg-white rounded-2xl border border-border-hair p-10 text-center space-y-2">
              <Users className="w-10 h-10 text-ink-soft mx-auto" />
              <p className="font-semibold text-ink">কোনো সদস্যভিত্তিক জমার তথ্য নেই</p>
            </div>
          ) : (
            <div className="space-y-3">
              {memberContributions.map((entry, idx) => {
                const share =
                  summary.totalIncome > 0
                    ? Math.round((entry.total / summary.totalIncome) * 100)
                    : 0;
                const isOpen = expandedMember === entry.key;
                return (
                  <div
                    key={entry.key}
                    className="bg-white rounded-2xl border border-border-hair overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => setExpandedMember(isOpen ? null : entry.key)}
                      className="w-full text-left p-4 flex items-center gap-3.5 hover:bg-forest-tint/40 transition-colors cursor-pointer"
                    >
                      <div className="w-11 h-11 rounded-2xl bg-forest-soft text-forest font-bold flex items-center justify-center shrink-0">
                        {getInitials(entry.name)}
                      </div>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-bold text-ink truncate">
                            {toBanglaDigits(idx + 1)}. {entry.name}
                          </p>
                          <p className="font-bold text-forest tabular-nums shrink-0">
                            {formatBanglaTaka(entry.total)}
                          </p>
                        </div>
                        <div className="flex items-center justify-between text-xs text-ink-soft tabular-nums">
                          <span>
                            {entry.memberId ? `${entry.memberId} · ` : ''}
                            {toBanglaDigits(entry.count)} বার জমা
                          </span>
                          <span>মোটের {toBanglaDigits(share)}%</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-canvas overflow-hidden">
                          <div
                            className="h-full bg-forest rounded-full"
                            style={{ width: `${Math.max(4, share)}%` }}
                          />
                        </div>
                      </div>
                      {isOpen ? (
                        <ChevronUp className="w-5 h-5 text-forest shrink-0" />
                      ) : (
                        <ChevronDown className="w-5 h-5 text-ink-soft shrink-0" />
                      )}
                    </button>

                    {isOpen && (
                      <div className="px-4 pb-4 pt-1 border-t border-border-hair bg-canvas/60 space-y-2">
                        {entry.items.map((item) => (
                          <div
                            key={item.id}
                            className="flex items-start justify-between gap-3 py-2 border-b last:border-b-0 border-border-hair text-sm"
                          >
                            <div className="min-w-0">
                              <p className="font-semibold text-ink">{item.title}</p>
                              <p className="text-xs text-ink-soft">
                                {item.category} · {item.dateLabel}
                                {item.method ? ` · ${METHOD_LABELS[item.method]}` : ''}
                              </p>
                              {item.note && (
                                <p className="text-xs text-ink-muted mt-0.5">{item.note}</p>
                              )}
                            </div>
                            <p className="font-bold text-forest tabular-nums shrink-0">
                              {formatBanglaTaka(item.amount)}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Expense Breakdown by Sector/Category */}
      {tab === 'expenses' && (
        <div className="space-y-4">
          {expenseByCategory.length === 0 ? (
            <div className="bg-white rounded-2xl border border-border-hair p-10 text-center space-y-2">
              <Layers className="w-10 h-10 text-ink-soft mx-auto" />
              <p className="font-semibold text-ink">এখনো কোনো খরচের নোট যুক্ত হয়নি</p>
              <p className="text-sm text-ink-muted">
                অ্যাডমিন কোন খাতে কত খরচ হলো তা নোট করলে এখানে বিস্তারিত দেখাবে।
              </p>
            </div>
          ) : (
            expenseByCategory.map((group) => {
              const pct =
                summary.totalExpense > 0
                  ? Math.round((group.total / summary.totalExpense) * 100)
                  : 0;
              return (
                <div
                  key={group.category}
                  className="bg-white rounded-2xl border border-border-hair p-5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-bold text-[16.5px] text-ink">{group.category}</h3>
                      <p className="text-xs text-ink-soft tabular-nums">
                        {toBanglaDigits(group.count)}টি খরচ নোট · মোট খরচের {toBanglaDigits(pct)}%
                      </p>
                    </div>
                    <p className="font-bold text-lg text-due tabular-nums shrink-0">
                      {formatBanglaTaka(group.total)}
                    </p>
                  </div>

                  <div className="h-2 rounded-full bg-due-soft overflow-hidden">
                    <div
                      className="h-full bg-due rounded-full"
                      style={{ width: `${Math.max(4, pct)}%` }}
                    />
                  </div>

                  <div className="divide-y divide-border-hair pt-1">
                    {group.items.map((item) => (
                      <div key={item.id} className="py-2.5 flex items-start justify-between gap-3">
                        <div className="min-w-0 space-y-0.5">
                          <p className="font-semibold text-sm text-ink">{item.title}</p>
                          <p className="text-xs text-ink-soft">
                            {item.dateLabel}
                            {item.memberName ? ` · স্থান/প্রাপক: ${item.memberName}` : ''}
                            {item.method ? ` · ${METHOD_LABELS[item.method]}` : ''}
                          </p>
                          {item.note && (
                            <p className="text-xs text-ink-muted leading-relaxed">{item.note}</p>
                          )}
                        </div>
                        <p className="font-bold text-sm text-due tabular-nums shrink-0">
                          {formatBanglaTaka(item.amount)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Tab 4: Detailed Interactive Calculator */}
      {tab === 'calculator' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Left: Budget What-If Simulator + Per-Member Split */}
          <div className="space-y-5">
            <section className="bg-white rounded-2xl border border-border-hair p-5 space-y-4">
              <div>
                <h2 className="font-bold text-[17px] text-forest">
                  ফান্ড পরিকল্পনা ক্যালকুলেটর (সিমুলেটর)
                </h2>
                <p className="text-xs text-ink-muted">
                  বর্তমান ব্যালেন্সের সাথে সম্ভাব্য আয় বা খরচ যোগ-বিয়োগ করে ফলাফল দেখুন
                </p>
              </div>

              <div className="bg-lavender border border-lavender-border rounded-xl px-4 py-3 flex items-center justify-between">
                <span className="text-sm font-semibold text-ink-muted">বর্তমান তহবিল ব্যালেন্স</span>
                <span className="font-bold text-forest tabular-nums">
                  {formatBanglaTaka(summary.balance)}
                </span>
              </div>

              <div className="space-y-2.5">
                {simRows.map((row) => (
                  <div key={row.id} className="grid grid-cols-12 gap-2 items-center">
                    <button
                      type="button"
                      onClick={() =>
                        setSimRows((prev) =>
                          prev.map((r) =>
                            r.id === row.id
                              ? { ...r, type: r.type === 'income' ? 'expense' : 'income' }
                              : r
                          )
                        )
                      }
                      className={`col-span-2 min-h-[42px] rounded-xl text-xs font-bold cursor-pointer ${
                        row.type === 'income'
                          ? 'bg-forest-soft text-forest'
                          : 'bg-due-soft text-due'
                      }`}
                      title="জমা/খরচ পরিবর্তন করুন"
                    >
                      {row.type === 'income' ? '+ জমা' : '− খরচ'}
                    </button>
                    <input
                      type="text"
                      value={row.label}
                      onChange={(e) =>
                        setSimRows((prev) =>
                          prev.map((r) => (r.id === row.id ? { ...r, label: e.target.value } : r))
                        )
                      }
                      placeholder="খাতের নাম"
                      className="col-span-5 min-h-[42px] px-3 rounded-xl border border-border-hair text-xs"
                    />
                    <input
                      type="number"
                      min={0}
                      value={row.amount}
                      onChange={(e) =>
                        setSimRows((prev) =>
                          prev.map((r) => (r.id === row.id ? { ...r, amount: e.target.value } : r))
                        )
                      }
                      placeholder="টাকা"
                      className="col-span-4 min-h-[42px] px-2.5 rounded-xl border border-border-hair text-xs tabular-nums"
                    />
                    <button
                      type="button"
                      aria-label="লাইন মুছুন"
                      onClick={() => setSimRows((prev) => prev.filter((r) => r.id !== row.id))}
                      className="col-span-1 min-h-[42px] rounded-xl text-ink-soft hover:text-due flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() =>
                  setSimRows((prev) => [
                    ...prev,
                    { id: `sim_${Date.now()}`, label: 'নতুন খাত', type: 'expense', amount: '' },
                  ])
                }
                className="w-full min-h-[40px] rounded-xl border border-dashed border-forest text-forest text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-forest-tint cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>আরও আয় / খরচের লাইন যোগ করুন</span>
              </button>

              <div className="bg-forest-tint rounded-2xl p-4 space-y-2 text-sm">
                <div className="flex justify-between tabular-nums">
                  <span className="text-ink-muted">সম্ভাব্য নতুন জমা</span>
                  <span className="font-bold text-forest">
                    + {formatBanglaTaka(simResult.simIncome)}
                  </span>
                </div>
                <div className="flex justify-between tabular-nums">
                  <span className="text-ink-muted">সম্ভাব্য নতুন খরচ</span>
                  <span className="font-bold text-due">
                    − {formatBanglaTaka(simResult.simExpense)}
                  </span>
                </div>
                <div className="pt-2 border-t border-border-hair flex justify-between items-center tabular-nums">
                  <span className="font-bold text-ink">সম্ভাব্য অবশিষ্ট তহবিল</span>
                  <span
                    className={`text-xl font-bold ${
                      simResult.projectedBalance < 0 ? 'text-due' : 'text-forest'
                    }`}
                  >
                    {simResult.projectedBalance < 0
                      ? `− ${formatBanglaTaka(Math.abs(simResult.projectedBalance))}`
                      : formatBanglaTaka(simResult.projectedBalance)}
                  </span>
                </div>
              </div>
            </section>

            {/* Per-member split calculator */}
            <section className="bg-white rounded-2xl border border-border-hair p-5 space-y-3.5">
              <div>
                <h2 className="font-bold text-[17px] text-forest">
                  মাথাপিছু চাঁদা / ভাগ ক্যালকুলেটর
                </h2>
                <p className="text-xs text-ink-muted">
                  কোনো অনুষ্ঠানের বাজেট সদস্যদের মধ্যে সমানভাবে ভাগ করুন
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-ink-muted mb-1">
                    মোট বাজেট (৳)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={splitBudget}
                    onChange={(e) => setSplitBudget(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-border-strong text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink-muted mb-1">
                    সদস্য সংখ্যা (জন)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={splitMembers}
                    onChange={(e) => setSplitMembers(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-border-strong text-sm tabular-nums"
                  />
                </div>
              </div>
              <div className="bg-gold-soft border border-amber-200 rounded-xl px-4 py-3 flex items-center justify-between">
                <span className="text-sm font-semibold text-amber-950">প্রত্যেক সদস্যের অংশ</span>
                <span className="text-xl font-bold text-amber-900 tabular-nums">
                  {formatBanglaTaka(Math.ceil(perMemberAmount))}
                </span>
              </div>
            </section>
          </div>

          {/* Right: Clean Arithmetic Keypad Calculator */}
          <section className="bg-white rounded-2xl border border-border-hair p-5 space-y-4 self-start">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-bold text-[17px] text-forest">হিসাবযন্ত্র (ক্যালকুলেটর)</h2>
                <p className="text-xs text-ink-muted">দ্রুত যোগ, বিয়োগ, গুণ, ভাগ ও শতকরা হিসাব</p>
              </div>
              <Calculator className="w-5 h-5 text-gold" />
            </div>

            {/* Quick load from live fund */}
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => loadFundToCalc(summary.totalIncome)}
                className="min-h-[34px] px-2 rounded-lg bg-forest-tint text-forest text-[11px] font-bold cursor-pointer"
              >
                মোট জমা লোড
              </button>
              <button
                type="button"
                onClick={() => loadFundToCalc(summary.totalExpense)}
                className="min-h-[34px] px-2 rounded-lg bg-due-soft text-due text-[11px] font-bold cursor-pointer"
              >
                মোট খরচ লোড
              </button>
              <button
                type="button"
                onClick={() => loadFundToCalc(summary.balance)}
                className="min-h-[34px] px-2 rounded-lg bg-gold-soft text-amber-900 text-[11px] font-bold cursor-pointer"
              >
                ব্যালেন্স লোড
              </button>
            </div>

            {/* Display */}
            <div className="bg-forest-deep text-white rounded-2xl p-4 text-right space-y-1 min-h-[96px] flex flex-col justify-end">
              <p className="text-xs text-gold-bright/90 min-h-[18px] tabular-nums truncate">
                {calcExpression}
              </p>
              <p className="text-3xl font-bold tabular-nums break-all">
                {toBanglaDigits(calcDisplay)}
              </p>
            </div>

            {/* Keypad */}
            <div className="grid grid-cols-4 gap-2.5">
              <button
                type="button"
                onClick={handleCalcClear}
                className="min-h-[52px] rounded-xl bg-due-soft text-due font-bold text-base cursor-pointer hover:bg-red-100"
              >
                C
              </button>
              <button
                type="button"
                onClick={handleCalcBackspace}
                aria-label="মুছুন"
                className="min-h-[52px] rounded-xl bg-canvas text-ink font-bold flex items-center justify-center cursor-pointer hover:bg-forest-tint"
              >
                <Delete className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={handleCalcPercent}
                className="min-h-[52px] rounded-xl bg-canvas text-forest font-bold text-base cursor-pointer hover:bg-forest-tint"
              >
                %
              </button>
              <button
                type="button"
                onClick={() => handleCalcOp('/')}
                className="min-h-[52px] rounded-xl bg-gold-soft text-amber-900 font-bold text-xl cursor-pointer hover:bg-amber-200/70"
              >
                ÷
              </button>

              {['7', '8', '9'].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => handleCalcDigit(n)}
                  className="min-h-[52px] rounded-xl bg-canvas text-ink font-bold text-xl cursor-pointer hover:bg-forest-tint"
                >
                  {toBanglaDigits(n)}
                </button>
              ))}
              <button
                type="button"
                onClick={() => handleCalcOp('*')}
                className="min-h-[52px] rounded-xl bg-gold-soft text-amber-900 font-bold text-xl cursor-pointer hover:bg-amber-200/70"
              >
                ×
              </button>

              {['4', '5', '6'].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => handleCalcDigit(n)}
                  className="min-h-[52px] rounded-xl bg-canvas text-ink font-bold text-xl cursor-pointer hover:bg-forest-tint"
                >
                  {toBanglaDigits(n)}
                </button>
              ))}
              <button
                type="button"
                onClick={() => handleCalcOp('-')}
                className="min-h-[52px] rounded-xl bg-gold-soft text-amber-900 font-bold text-xl cursor-pointer hover:bg-amber-200/70"
              >
                −
              </button>

              {['1', '2', '3'].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => handleCalcDigit(n)}
                  className="min-h-[52px] rounded-xl bg-canvas text-ink font-bold text-xl cursor-pointer hover:bg-forest-tint"
                >
                  {toBanglaDigits(n)}
                </button>
              ))}
              <button
                type="button"
                onClick={() => handleCalcOp('+')}
                className="min-h-[52px] rounded-xl bg-gold-soft text-amber-900 font-bold text-xl cursor-pointer hover:bg-amber-200/70"
              >
                +
              </button>

              <button
                type="button"
                onClick={() => handleCalcDigit('0')}
                className="col-span-2 min-h-[52px] rounded-xl bg-canvas text-ink font-bold text-xl cursor-pointer hover:bg-forest-tint"
              >
                ০
              </button>
              <button
                type="button"
                onClick={() => handleCalcDigit('.')}
                className="min-h-[52px] rounded-xl bg-canvas text-ink font-bold text-xl cursor-pointer hover:bg-forest-tint"
              >
                .
              </button>
              <button
                type="button"
                onClick={handleCalcEquals}
                className="min-h-[52px] rounded-xl bg-forest text-white font-bold text-2xl cursor-pointer hover:bg-forest-mid"
              >
                =
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
