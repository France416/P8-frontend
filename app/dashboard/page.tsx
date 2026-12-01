"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAuthGuard } from "@/hooks/useAuthGuard";
import { clearTokens } from "@/lib/auth";
import { CONFIG } from "@/lib/config";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import {
  Wallet,
  CreditCard,
  ArrowLeftRight,
  PiggyBank,
  LogOut,
  Repeat,
  Tags,
  Plus,
  Pencil,
  Trash2,
  X,
} from "lucide-react";

type Account = {
  account_id: number;
  account_name: string;
  account_type: string;
  current_balance: number;
  id?: number;
  currency_id?: number;
};

type Currency = {
  currency_id: number;
  currency_code: string;
  currency_name: string;
  symbol: string;
};

type Category = {
  category_id: number;
  category_name: string;
  category_type: string;
  account_id: number;
};

type Transaction = {
  transaction_id: number;
  account_id: number;
  category_id: number;
  amount: number;
  notes: string;
  created_at: string;
};

type RecurringTransaction = {
  recurring_id: number;
  account_id: number;
  category_id: number;
  amount: number;
  frequency: string;
  next_execution_date: string;
};

type SavingsGoal = {
  goal_id: number;
  user_id?: number;
  goal_name: string;
  target_amount: number;
  current_amount: number;
  target_date: string;
};

function getUserIdFromToken(): number | null {
  try {
    const token = localStorage.getItem("accessToken");
    if (!token) return null;
    const payload = JSON.parse(atob(token.split(".")[1]));
    return Number(payload.id || payload.user_id || payload.sub) || null;
  } catch {
    return null;
  }
}

export default function DashboardPage() {
  const router = useRouter();
  const { isChecking } = useAuthGuard({ requireAuth: true });

  // Data States
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [currencies, setCurrencies] = useState<Currency[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [recurring, setRecurring] = useState<RecurringTransaction[]>([]);
  const [savings, setSavings] = useState<SavingsGoal[]>([]);

  // UI States
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // Account Modal State (POST & PUT)
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [accountForm, setAccountForm] = useState({
    account_name: "",
    account_type: "Cash",
    current_balance: "",
  });

  // Category Modal State (POST & PUT)
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [categoryForm, setCategoryForm] = useState({
    category_name: "",
    category_type: "Expense",
    account_id: "",
  });

  // Transaction Modal State (POST & PUT)
  const [isTxModalOpen, setIsTxModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [txForm, setTxForm] = useState({
    account_id: "",
    category_id: "",
    amount: "",
    notes: "",
  });

  // Recurring Transaction Modal State (POST & PUT)
  const [isRecurringModalOpen, setIsRecurringModalOpen] = useState(false);
  const [editingRecurring, setEditingRecurring] =
    useState<RecurringTransaction | null>(null);
  const [recurringForm, setRecurringForm] = useState({
    account_id: "",
    category_id: "",
    amount: "",
    frequency: "Monthly",
    next_execution_date: "",
  });

  // Savings Goal Modal State (POST & PUT)
  const [isGoalModalOpen, setIsGoalModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null);
  const [goalForm, setGoalForm] = useState({
    goal_name: "",
    target_amount: "",
    current_amount: "",
    target_date: "",
  });

  const API_URL =
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    (CONFIG as { API_URL?: string }).API_URL ||
    "https://p8-backend-dqc1.onrender.com";

  const getAuthHeaders = () => {
    const token = localStorage.getItem("accessToken");
    return {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  };

  const parseError = async (response: Response, fallback: string) => {
    const text = await response.text();
    try {
      const json = JSON.parse(text);
      return `[${response.status}] ${
        json.message || json.error || json.sqlMessage || fallback
      }`;
    } catch {
      return `[${response.status}] ${text || fallback}`;
    }
  };

  // ==========================================
  // 1. GET OPERATION (Matched to NestJS Controllers)
  // ==========================================
  const fetchDashboardData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const headers = getAuthHeaders();
      const endpoints = [
        "accounts",
        "currencies",
        "categories",
        "transactions",
        "recurring_transactions",
        "savings_goals",
      ];

      const results = await Promise.allSettled(
        endpoints.map(async (endpoint) => {
          const response = await fetch(`${API_URL}/${endpoint}`, {
            method: "GET",
            headers,
          });
          if (!response.ok) {
            const msg = await parseError(response, response.statusText);
            throw new Error(`/${endpoint} → ${msg}`);
          }
          return response.json();
        })
      );

      const getArray = (res: PromiseSettledResult<any>) => {
        if (res.status !== "fulfilled") return [];
        const result = res.value;
        return Array.isArray(result) ? result : result.data || [];
      };

      setAccounts(getArray(results[0]));
      setCurrencies(getArray(results[1]));
      setCategories(getArray(results[2]));
      setTransactions(getArray(results[3]));
      setRecurring(getArray(results[4]));
      setSavings(getArray(results[5]));

      const failedEndpoints = results
        .filter((r): r is PromiseRejectedResult => r.status === "rejected")
        .map((r) => r.reason?.message || "Request failed");

      if (failedEndpoints.length > 0) {
        setError(`Failed endpoints: ${failedEndpoints.join(" | ")}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, [API_URL]);

  useEffect(() => {
    if (!isChecking) {
      fetchDashboardData();
    }
  }, [isChecking, fetchDashboardData]);

  // ==========================================
  // ACCOUNTS CRUD (POST, PUT, DELETE) — PRIORITY
  // ==========================================
  const openCreateAccountModal = () => {
    setEditingAccount(null);
    setAccountForm({
      account_name: "",
      account_type: "Cash",
      current_balance: "0",
    });
    setIsAccountModalOpen(true);
  };

  const openEditAccountModal = (account: Account) => {
    setEditingAccount(account);
    setAccountForm({
      account_name: account.account_name,
      account_type: account.account_type,
      current_balance: String(account.current_balance),
    });
    setIsAccountModalOpen(true);
  };

  const handleSaveAccount = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      setSubmitting(true);
      setError("");

      const resolvedId =
        getUserIdFromToken() || currencies[0]?.currency_id || 1;

      const payload = {
        account_name: accountForm.account_name.trim(),
        account_type: accountForm.account_type,
        current_balance: String(accountForm.current_balance || "0"),
        id: resolvedId,
      };

      const url = editingAccount
        ? `${API_URL}/accounts/${editingAccount.account_id}`
        : `${API_URL}/accounts`;
      const method = editingAccount ? "PUT" : "POST";

      const response = await fetch(url, {
        method,
        headers: getAuthHeaders(),
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error(
          await parseError(
            response,
            `Failed to ${editingAccount ? "update" : "create"} account.`
          )
        );
      }

      setIsAccountModalOpen(false);
      await fetchDashboardData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save account.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteAccount = async (accountId: number) => {
    if (!window.confirm("Delete this account?")) return;
    try {
      setError("");
      const response = await fetch(`${API_URL}/accounts/${accountId}`, {
        method: "DELETE",
        headers: getAuthHeaders(),
      });
      if (!response.ok) {
        throw new Error(
          await parseError(
            response,
            "Cannot delete account: remove its linked categories or transactions first."
          )
        );
      }
      setAccounts((prev) => prev.filter((a) => a.account_id !== accountId));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error deleting account.");
    }
  };

  // ==========================================
  // CATEGORIES CRUD (POST, PUT, DELETE)
  // ==========================================
  const openCreateCategoryModal = () => {
    setEditingCategory(null);
    setCategoryForm({
      category_name: "",
      category_type: "Expense",
      account_id: accounts[0]?.account_id?.toString() || "",
    });
    setIsCategoryModalOpen(true);
  };

  const openEditCategoryModal = (category: Category) => {
    setEditingCategory(category);
    setCategoryForm({
      category_name: category.category_name,
      category_type: category.category_type,
      account_id: String(category.account_id),
    });
    setIsCategoryModalOpen(true);
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      setSubmitting(true);
      setError("");

      // CategoriesController expects account_id as string
      const payload = {
        category_name: categoryForm.category_name.trim(),
        category_type: categoryForm.category_type,
        account_id: String(categoryForm.account_id),
      };

      const url = editingCategory
        ? `${API_URL}/categories/${editingCategory.category_id}`
        : `${API_URL}/categories`;
      const method = editingCategory ? "PUT" : "POST";

      const response = await fetch(url, {
        method,
        headers: getAuthHeaders(),
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error(
          await parseError(
            response,
            `Failed to ${editingCategory ? "update" : "create"} category.`
          )
        );
      }

      setIsCategoryModalOpen(false);
      await fetchDashboardData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save category.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteCategory = async (categoryId: number) => {
    if (!window.confirm("Delete this category?")) return;
    try {
      setError("");
      const response = await fetch(`${API_URL}/categories/${categoryId}`, {
        method: "DELETE",
        headers: getAuthHeaders(),
      });
      if (!response.ok) {
        throw new Error(
          await parseError(
            response,
            "Cannot delete category: it is referenced by existing transactions."
          )
        );
      }
      setCategories((prev) =>
        prev.filter((c) => c.category_id !== categoryId)
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error deleting category.");
    }
  };

  // ==========================================
  // TRANSACTIONS CRUD (POST, PUT, DELETE)
  // ==========================================
  const openCreateTxModal = () => {
    const defaultAccountId = accounts[0]?.account_id;
    const matchingCategories = categories.filter(
      (c) => Number(c.account_id) === Number(defaultAccountId)
    );
    const defaultCategoryId =
      matchingCategories[0]?.category_id || categories[0]?.category_id || "";

    setEditingTx(null);
    setTxForm({
      account_id: defaultAccountId ? String(defaultAccountId) : "",
      category_id: defaultCategoryId ? String(defaultCategoryId) : "",
      amount: "",
      notes: "",
    });
    setIsTxModalOpen(true);
  };

  const openEditTxModal = (tx: Transaction) => {
    setEditingTx(tx);
    setTxForm({
      account_id: String(tx.account_id),
      category_id: String(tx.category_id),
      amount: String(tx.amount),
      notes: tx.notes || "",
    });
    setIsTxModalOpen(true);
  };

  const handleSaveTransaction = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      setSubmitting(true);
      setError("");

      const payload = {
        account_id: Number(txForm.account_id),
        category_id: Number(txForm.category_id),
        amount: Number(txForm.amount),
        notes: txForm.notes.trim(),
      };

      const url = editingTx
        ? `${API_URL}/transactions/${editingTx.transaction_id}`
        : `${API_URL}/transactions`;
      const method = editingTx ? "PUT" : "POST";

      const response = await fetch(url, {
        method,
        headers: getAuthHeaders(),
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error(
          await parseError(
            response,
            `Failed to ${editingTx ? "update" : "create"} transaction.`
          )
        );
      }

      setIsTxModalOpen(false);
      await fetchDashboardData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save transaction."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteTransaction = async (txId: number) => {
    if (!window.confirm("Delete this transaction?")) return;
    try {
      setError("");
      const response = await fetch(`${API_URL}/transactions/${txId}`, {
        method: "DELETE",
        headers: getAuthHeaders(),
      });
      if (!response.ok) {
        throw new Error(
          await parseError(response, "Failed to delete transaction.")
        );
      }
      setTransactions((prev) => prev.filter((tx) => tx.transaction_id !== txId));
      await fetchDashboardData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Error deleting transaction."
      );
    }
  };

  // ==========================================
  // RECURRING TRANSACTIONS CRUD (/recurring_transactions)
  // ==========================================
  const openCreateRecurringModal = () => {
    setEditingRecurring(null);
    setRecurringForm({
      account_id: accounts[0]?.account_id?.toString() || "",
      category_id: categories[0]?.category_id?.toString() || "",
      amount: "",
      frequency: "Monthly",
      next_execution_date: new Date().toISOString().split("T")[0],
    });
    setIsRecurringModalOpen(true);
  };

  const openEditRecurringModal = (item: RecurringTransaction) => {
    setEditingRecurring(item);
    setRecurringForm({
      account_id: String(item.account_id),
      category_id: String(item.category_id),
      amount: String(item.amount),
      frequency: item.frequency,
      next_execution_date: item.next_execution_date?.split("T")[0] || "",
    });
    setIsRecurringModalOpen(true);
  };

  const handleSaveRecurring = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      setSubmitting(true);
      setError("");

      const payload = {
        account_id: Number(recurringForm.account_id),
        category_id: Number(recurringForm.category_id),
        amount: Number(recurringForm.amount),
        frequency: recurringForm.frequency,
        next_execution_date: recurringForm.next_execution_date,
      };

      const url = editingRecurring
        ? `${API_URL}/recurring_transactions/${editingRecurring.recurring_id}`
        : `${API_URL}/recurring_transactions`;
      const method = editingRecurring ? "PUT" : "POST";

      const response = await fetch(url, {
        method,
        headers: getAuthHeaders(),
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error(
          await parseError(
            response,
            `Failed to ${editingRecurring ? "update" : "create"} recurring transaction.`
          )
        );
      }

      setIsRecurringModalOpen(false);
      await fetchDashboardData();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to save recurring transaction."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteRecurring = async (recurringId: number) => {
    if (!window.confirm("Delete this recurring transaction?")) return;
    try {
      setError("");
      const response = await fetch(
        `${API_URL}/recurring_transactions/${recurringId}`,
        {
          method: "DELETE",
          headers: getAuthHeaders(),
        }
      );
      if (!response.ok) {
        throw new Error(
          await parseError(response, "Failed to delete recurring transaction.")
        );
      }
      setRecurring((prev) =>
        prev.filter((r) => r.recurring_id !== recurringId)
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Error deleting recurring transaction."
      );
    }
  };

  // ==========================================
  // SAVINGS GOALS CRUD (/savings_goals)
  // ==========================================
  const openCreateGoalModal = () => {
    setEditingGoal(null);
    setGoalForm({
      goal_name: "",
      target_amount: "",
      current_amount: "0",
      target_date: new Date().toISOString().split("T")[0],
    });
    setIsGoalModalOpen(true);
  };

  const openEditGoalModal = (goal: SavingsGoal) => {
    setEditingGoal(goal);
    setGoalForm({
      goal_name: goal.goal_name,
      target_amount: String(goal.target_amount),
      current_amount: String(goal.current_amount),
      target_date: goal.target_date?.split("T")[0] || "",
    });
    setIsGoalModalOpen(true);
  };

  const handleSaveGoal = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      setSubmitting(true);
      setError("");
      const userId = getUserIdFromToken() || 1;

      const payload = {
        user_id: userId,
        goal_name: goalForm.goal_name.trim(),
        target_amount: Number(goalForm.target_amount),
        current_amount: Number(goalForm.current_amount),
        target_date: goalForm.target_date,
      };

      const url = editingGoal
        ? `${API_URL}/savings_goals/${editingGoal.goal_id}`
        : `${API_URL}/savings_goals`;
      const method = editingGoal ? "PUT" : "POST";

      const response = await fetch(url, {
        method,
        headers: getAuthHeaders(),
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error(
          await parseError(
            response,
            `Failed to ${editingGoal ? "update" : "create"} savings goal.`
          )
        );
      }

      setIsGoalModalOpen(false);
      await fetchDashboardData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save savings goal."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteGoal = async (goalId: number) => {
    if (!window.confirm("Delete this savings goal?")) return;
    try {
      setError("");
      const response = await fetch(`${API_URL}/savings_goals/${goalId}`, {
        method: "DELETE",
        headers: getAuthHeaders(),
      });
      if (!response.ok) {
        throw new Error(
          await parseError(response, "Failed to delete savings goal.")
        );
      }
      setSavings((prev) => prev.filter((g) => g.goal_id !== goalId));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Error deleting savings goal."
      );
    }
  };

  const handleLogout = () => {
    clearTokens();
    router.push(CONFIG.ROUTES.LOGIN);
  };

  // Helper Lookups
  const getAccountName = (id: number) =>
    accounts.find((a) => Number(a.account_id) === Number(id))?.account_name ||
    `Account #${id}`;

  const getCategoryName = (id: number) =>
    categories.find((c) => Number(c.category_id) === Number(id))
      ?.category_name || `Category #${id}`;

  const totalBalance = accounts.reduce(
    (total, account) => total + Number(account.current_balance || 0),
    0
  );

  const totalSavings = savings.reduce(
    (total, goal) => total + Number(goal.current_amount || 0),
    0
  );

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat("en-PH", {
      style: "currency",
      currency: "PHP",
    }).format(amount);

  const cardStyle =
    "border-[#38242D] bg-[#151114] text-[#F5F0F2] shadow-lg shadow-black/20";
  const headingStyle = "text-lg font-semibold tracking-wide text-[#F5F0F2]";
  const tableHeader = "bg-[#21151B] text-[#C99BAA]";
  const tableRow =
    "border-b border-[#38242D] transition-colors hover:bg-[#24171D]";
  const inputStyle =
    "w-full rounded-lg border border-[#38242D] bg-[#090909] px-3 py-2 text-sm text-[#F5F0F2] focus:border-[#A64D69] focus:outline-none";

  const filteredTxCategories = categories.filter(
    (c) =>
      !txForm.account_id || Number(c.account_id) === Number(txForm.account_id)
  );
  const availableTxCategories =
    filteredTxCategories.length > 0 ? filteredTxCategories : categories;

  if (isChecking || loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#090909]">
        <div className="text-center">
          <div className="mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-2 border-[#722F45] border-t-transparent" />
          <p className="text-sm text-[#C99BAA]">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#090909] text-[#F5F0F2]">
      {/* HEADER */}
      <header className="sticky top-0 z-40 border-b border-[#38242D] bg-[#090909]/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#722F45]">
              <Wallet className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-wide">
                Finance<span className="text-[#A64D69]">Flow</span>
              </h1>
              <p className="text-xs text-[#A58D96]">
                Personal Finance Management
              </p>
            </div>
          </div>

          <Button
            onClick={handleLogout}
            className="border border-[#713047] bg-[#722F45] text-white transition hover:bg-[#8A3B55]"
          >
            <LogOut className="mr-2 h-4 w-4" />
            Logout
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-9 px-6 py-9">
        {/* WELCOME */}
        <section>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.25em] text-[#A64D69]">
            Overview
          </p>
          <h2 className="text-3xl font-bold tracking-tight">Welcome Back!</h2>
          <p className="mt-2 text-sm text-[#A58D96]">
            Here's an overview of your financial activities.
          </p>
        </section>

        {/* ERROR ALERT */}
        {error && (
          <div className="flex items-center justify-between rounded-lg border border-[#A64D69] bg-[#722F45]/20 p-4 text-sm text-[#E8B9C7]">
            <span>{error}</span>
            <button
              onClick={() => setError("")}
              className="text-[#E8B9C7] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* SUMMARY CARDS */}
        <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              title: "Total Balance",
              value: formatCurrency(totalBalance),
              description: "Across all accounts",
              icon: Wallet,
            },
            {
              title: "Accounts",
              value: accounts.length,
              description: "Registered accounts",
              icon: CreditCard,
            },
            {
              title: "Transactions",
              value: transactions.length,
              description: "Recorded transactions",
              icon: ArrowLeftRight,
            },
            {
              title: "Total Savings",
              value: formatCurrency(totalSavings),
              description: "Current savings",
              icon: PiggyBank,
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Card
                key={item.title}
                className={`${cardStyle} transition duration-300 hover:-translate-y-1 hover:border-[#8A3B55]`}
              >
                <CardContent className="flex items-center justify-between p-5">
                  <div className="min-w-0">
                    <p className="text-sm text-[#A58D96]">{item.title}</p>
                    <h3 className="mt-2 text-xl font-bold">{item.value}</h3>
                    <p className="mt-1 text-xs text-[#806D75]">
                      {item.description}
                    </p>
                  </div>
                  <div className="ml-3 flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#713047] bg-[#722F45]/20">
                    <Icon className="h-6 w-6 text-[#C17A93]" />
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </section>

        {/* 1. ACCOUNTS SECTION (PRIORITIZED FIRST) */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Wallet className="h-5 w-5 text-[#A64D69]" />
              <h2 className={headingStyle}>My Accounts</h2>
            </div>

            <Button
              onClick={openCreateAccountModal}
              size="sm"
              className="bg-[#722F45] text-white hover:bg-[#8A3B55]"
            >
              <Plus className="mr-1.5 h-4 w-4" />
              Add Account
            </Button>
          </div>

          <Card className={cardStyle}>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className={tableHeader}>
                    <tr>
                      <th className="p-4 text-left">Account Name</th>
                      <th className="p-4 text-left">Account Type</th>
                      <th className="p-4 text-right">Balance</th>
                      <th className="p-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {accounts.map((account) => (
                      <tr key={account.account_id} className={tableRow}>
                        <td className="p-4 font-medium">
                          {account.account_name}
                        </td>
                        <td className="p-4 text-[#C4AEB6]">
                          {account.account_type}
                        </td>
                        <td className="p-4 text-right font-semibold text-[#D99AAF]">
                          {formatCurrency(Number(account.current_balance))}
                        </td>
                        <td className="p-4 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              onClick={() => openEditAccountModal(account)}
                              title="Edit Account"
                              className="rounded p-1.5 text-[#C4AEB6] transition hover:bg-[#38242D] hover:text-white"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() =>
                                handleDeleteAccount(account.account_id)
                              }
                              title="Delete Account"
                              className="rounded p-1.5 text-[#C4AEB6] transition hover:bg-red-950/60 hover:text-red-400"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}

                    {accounts.length === 0 && (
                      <tr>
                        <td
                          colSpan={4}
                          className="p-6 text-center text-[#806D75]"
                        >
                          No accounts available. Click "Add Account" to get
                          started.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* 2. CATEGORIES SECTION */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Tags className="h-5 w-5 text-[#A64D69]" />
              <h2 className={headingStyle}>Categories</h2>
            </div>

            <Button
              onClick={openCreateCategoryModal}
              size="sm"
              disabled={accounts.length === 0}
              className="bg-[#722F45] text-white hover:bg-[#8A3B55] disabled:opacity-50"
            >
              <Plus className="mr-1.5 h-4 w-4" />
              Add Category
            </Button>
          </div>

          <Card className={cardStyle}>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className={tableHeader}>
                    <tr>
                      <th className="p-4 text-left">Category Name</th>
                      <th className="p-4 text-left">Category Type</th>
                      <th className="p-4 text-left">Linked Account</th>
                      <th className="p-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {categories.map((category) => (
                      <tr key={category.category_id} className={tableRow}>
                        <td className="p-4 font-medium">
                          {category.category_name}
                        </td>
                        <td className="p-4 text-[#D99AAF]">
                          {category.category_type}
                        </td>
                        <td className="p-4 text-[#C4AEB6]">
                          {getAccountName(category.account_id)}
                        </td>
                        <td className="p-4 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              onClick={() => openEditCategoryModal(category)}
                              title="Edit Category"
                              className="rounded p-1.5 text-[#C4AEB6] transition hover:bg-[#38242D] hover:text-white"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() =>
                                handleDeleteCategory(category.category_id)
                              }
                              title="Delete Category"
                              className="rounded p-1.5 text-[#C4AEB6] transition hover:bg-red-950/60 hover:text-red-400"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}

                    {categories.length === 0 && (
                      <tr>
                        <td
                          colSpan={4}
                          className="p-6 text-center text-[#806D75]"
                        >
                          No categories available.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* 3. TRANSACTIONS SECTION */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <ArrowLeftRight className="h-5 w-5 text-[#A64D69]" />
              <h2 className={headingStyle}>Recent Transactions</h2>
            </div>

            <Button
              onClick={openCreateTxModal}
              size="sm"
              disabled={accounts.length === 0 || categories.length === 0}
              className="bg-[#722F45] text-white hover:bg-[#8A3B55] disabled:opacity-50"
            >
              <Plus className="mr-1.5 h-4 w-4" />
              Add Transaction
            </Button>
          </div>

          <Card className={cardStyle}>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className={tableHeader}>
                    <tr>
                      <th className="p-4 text-left">Account</th>
                      <th className="p-4 text-left">Category</th>
                      <th className="p-4 text-left">Notes</th>
                      <th className="p-4 text-right">Amount</th>
                      <th className="p-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {transactions.map((transaction) => (
                      <tr
                        key={transaction.transaction_id}
                        className={tableRow}
                      >
                        <td className="p-4 font-medium">
                          {getAccountName(transaction.account_id)}
                        </td>
                        <td className="p-4 text-[#C4AEB6]">
                          {getCategoryName(transaction.category_id)}
                        </td>
                        <td className="p-4 text-[#A58D96]">
                          {transaction.notes || "No notes"}
                        </td>
                        <td className="p-4 text-right font-semibold text-[#D99AAF]">
                          {formatCurrency(Number(transaction.amount))}
                        </td>
                        <td className="p-4 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              onClick={() => openEditTxModal(transaction)}
                              title="Edit Transaction"
                              className="rounded p-1.5 text-[#C4AEB6] transition hover:bg-[#38242D] hover:text-white"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() =>
                                handleDeleteTransaction(
                                  transaction.transaction_id
                                )
                              }
                              title="Delete Transaction"
                              className="rounded p-1.5 text-[#C4AEB6] transition hover:bg-red-950/60 hover:text-red-400"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}

                    {transactions.length === 0 && (
                      <tr>
                        <td
                          colSpan={5}
                          className="p-6 text-center text-[#806D75]"
                        >
                          No transactions available.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* 4. RECURRING TRANSACTIONS SECTION */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Repeat className="h-5 w-5 text-[#A64D69]" />
              <h2 className={headingStyle}>Recurring Transactions</h2>
            </div>

            <Button
              onClick={openCreateRecurringModal}
              size="sm"
              disabled={accounts.length === 0 || categories.length === 0}
              className="bg-[#722F45] text-white hover:bg-[#8A3B55] disabled:opacity-50"
            >
              <Plus className="mr-1.5 h-4 w-4" />
              Add Recurring
            </Button>
          </div>

          <Card className={cardStyle}>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className={tableHeader}>
                    <tr>
                      <th className="p-4 text-left">Account</th>
                      <th className="p-4 text-left">Category</th>
                      <th className="p-4 text-left">Frequency</th>
                      <th className="p-4 text-left">Next Execution</th>
                      <th className="p-4 text-right">Amount</th>
                      <th className="p-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recurring.map((item) => (
                      <tr key={item.recurring_id} className={tableRow}>
                        <td className="p-4 font-medium">
                          {getAccountName(item.account_id)}
                        </td>
                        <td className="p-4 text-[#C4AEB6]">
                          {getCategoryName(item.category_id)}
                        </td>
                        <td className="p-4 text-[#C4AEB6]">{item.frequency}</td>
                        <td className="p-4 text-[#C4AEB6]">
                          {item.next_execution_date?.split("T")[0]}
                        </td>
                        <td className="p-4 text-right font-semibold text-[#D99AAF]">
                          {formatCurrency(Number(item.amount))}
                        </td>
                        <td className="p-4 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              onClick={() => openEditRecurringModal(item)}
                              title="Edit Recurring"
                              className="rounded p-1.5 text-[#C4AEB6] transition hover:bg-[#38242D] hover:text-white"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() =>
                                handleDeleteRecurring(item.recurring_id)
                              }
                              title="Delete Recurring"
                              className="rounded p-1.5 text-[#C4AEB6] transition hover:bg-red-950/60 hover:text-red-400"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}

                    {recurring.length === 0 && (
                      <tr>
                        <td
                          colSpan={6}
                          className="p-6 text-center text-[#806D75]"
                        >
                          No recurring transactions available.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* 5. SAVINGS GOALS SECTION */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <PiggyBank className="h-5 w-5 text-[#A64D69]" />
              <h2 className={headingStyle}>Savings Goals</h2>
            </div>

            <Button
              onClick={openCreateGoalModal}
              size="sm"
              className="bg-[#722F45] text-white hover:bg-[#8A3B55]"
            >
              <Plus className="mr-1.5 h-4 w-4" />
              Add Goal
            </Button>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            {savings.map((goal) => {
              const percentage =
                Number(goal.target_amount) > 0
                  ? Math.min(
                      (Number(goal.current_amount) /
                        Number(goal.target_amount)) *
                        100,
                      100
                    )
                  : 0;

              return (
                <Card key={goal.goal_id} className={cardStyle}>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                    <CardTitle className="text-base">
                      {goal.goal_name}
                    </CardTitle>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => openEditGoalModal(goal)}
                        title="Edit Goal"
                        className="rounded p-1.5 text-[#C4AEB6] transition hover:bg-[#38242D] hover:text-white"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteGoal(goal.goal_id)}
                        title="Delete Goal"
                        className="rounded p-1.5 text-[#C4AEB6] transition hover:bg-red-950/60 hover:text-red-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex justify-between text-sm">
                      <span className="text-[#A58D96]">Current Savings</span>
                      <span className="font-semibold text-[#D99AAF]">
                        {formatCurrency(Number(goal.current_amount))}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-[#A58D96]">Target Amount</span>
                      <span>{formatCurrency(Number(goal.target_amount))}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-[#302128]">
                      <div
                        className="h-full rounded-full bg-linear-to-r from-[#722F45] to-[#B65D7A] transition-all"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-xs text-[#A58D96]">
                      <span>{percentage.toFixed(1)}% completed</span>
                      <span>Target: {goal.target_date?.split("T")[0]}</span>
                    </div>
                  </CardContent>
                </Card>
              );
            })}

            {savings.length === 0 && (
              <p className="col-span-full text-sm text-[#806D75]">
                No savings goals available.
              </p>
            )}
          </div>
        </section>

        {/* FOOTER */}
        <footer className="border-t border-[#38242D] py-6 text-center">
          <p className="text-xs tracking-wide text-[#806D75]">
            FINANCEFLOW · PERSONAL FINANCE MANAGEMENT SYSTEM
          </p>
        </footer>
      </main>

      {/* =========================================== */}
      {/* MODAL: ACCOUNT (POST & PUT)                 */}
      {/* =========================================== */}
      {isAccountModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-xl border border-[#38242D] bg-[#151114] p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#F5F0F2]">
                {editingAccount ? "Edit Account" : "New Account"}
              </h3>
              <button
                onClick={() => setIsAccountModalOpen(false)}
                className="text-[#A58D96] hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveAccount} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs text-[#C99BAA]">
                  Account Name
                </label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  placeholder="e.g., BPI Savings, GCash, Cash Wallet"
                  value={accountForm.account_name}
                  onChange={(e) =>
                    setAccountForm({
                      ...accountForm,
                      account_name: e.target.value,
                    })
                  }
                  className={inputStyle}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs text-[#C99BAA]">
                    Account Type
                  </label>
                  <select
                    value={accountForm.account_type}
                    onChange={(e) =>
                      setAccountForm({
                        ...accountForm,
                        account_type: e.target.value,
                      })
                    }
                    className={inputStyle}
                  >
                    <option value="Cash">Cash</option>
                    <option value="Checking">Checking</option>
                    <option value="Savings">Savings</option>
                    <option value="Credit Card">Credit Card</option>
                    <option value="E-Wallet">E-Wallet</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs text-[#C99BAA]">
                    Initial Balance (₱)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    placeholder="0.00"
                    value={accountForm.current_balance}
                    onChange={(e) =>
                      setAccountForm({
                        ...accountForm,
                        current_balance: e.target.value,
                      })
                    }
                    className={inputStyle}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setIsAccountModalOpen(false)}
                  className="text-[#A58D96] hover:bg-[#24171D] hover:text-white"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={submitting}
                  className="bg-[#722F45] text-white hover:bg-[#8A3B55]"
                >
                  {submitting
                    ? "Saving..."
                    : editingAccount
                    ? "Update Account"
                    : "Create Account"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================== */}
      {/* MODAL: CATEGORY (POST & PUT)                */}
      {/* =========================================== */}
      {isCategoryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-xl border border-[#38242D] bg-[#151114] p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#F5F0F2]">
                {editingCategory ? "Edit Category" : "New Category"}
              </h3>
              <button
                onClick={() => setIsCategoryModalOpen(false)}
                className="text-[#A58D96] hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCategory} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs text-[#C99BAA]">
                  Category Name
                </label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  placeholder="e.g., Groceries, Salary"
                  value={categoryForm.category_name}
                  onChange={(e) =>
                    setCategoryForm({
                      ...categoryForm,
                      category_name: e.target.value,
                    })
                  }
                  className={inputStyle}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs text-[#C99BAA]">
                    Category Type
                  </label>
                  <select
                    value={categoryForm.category_type}
                    onChange={(e) =>
                      setCategoryForm({
                        ...categoryForm,
                        category_type: e.target.value,
                      })
                    }
                    className={inputStyle}
                  >
                    <option value="Expense">Expense</option>
                    <option value="Income">Income</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs text-[#C99BAA]">
                    Account
                  </label>
                  <select
                    required
                    value={categoryForm.account_id}
                    onChange={(e) =>
                      setCategoryForm({
                        ...categoryForm,
                        account_id: e.target.value,
                      })
                    }
                    className={inputStyle}
                  >
                    {accounts.map((acc) => (
                      <option key={acc.account_id} value={acc.account_id}>
                        {acc.account_name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setIsCategoryModalOpen(false)}
                  className="text-[#A58D96] hover:bg-[#24171D] hover:text-white"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={submitting}
                  className="bg-[#722F45] text-white hover:bg-[#8A3B55]"
                >
                  {submitting
                    ? "Saving..."
                    : editingCategory
                    ? "Update Category"
                    : "Create Category"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================== */}
      {/* MODAL: TRANSACTION (POST & PUT)             */}
      {/* =========================================== */}
      {isTxModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-xl border border-[#38242D] bg-[#151114] p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#F5F0F2]">
                {editingTx ? "Edit Transaction" : "New Transaction"}
              </h3>
              <button
                onClick={() => setIsTxModalOpen(false)}
                className="text-[#A58D96] hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveTransaction} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs text-[#C99BAA]">
                  Account
                </label>
                <select
                  required
                  value={txForm.account_id}
                  onChange={(e) => {
                    const nextAccountId = e.target.value;
                    const scopedCats = categories.filter(
                      (c) => Number(c.account_id) === Number(nextAccountId)
                    );
                    setTxForm({
                      ...txForm,
                      account_id: nextAccountId,
                      category_id:
                        scopedCats[0]?.category_id?.toString() ||
                        txForm.category_id,
                    });
                  }}
                  className={inputStyle}
                >
                  {accounts.map((acc) => (
                    <option key={acc.account_id} value={acc.account_id}>
                      {acc.account_name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs text-[#C99BAA]">
                  Category
                </label>
                <select
                  required
                  value={txForm.category_id}
                  onChange={(e) =>
                    setTxForm({ ...txForm, category_id: e.target.value })
                  }
                  className={inputStyle}
                >
                  {availableTxCategories.map((cat) => (
                    <option key={cat.category_id} value={cat.category_id}>
                      {cat.category_name} ({cat.category_type})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs text-[#C99BAA]">
                  Amount
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  placeholder="0.00"
                  value={txForm.amount}
                  onChange={(e) =>
                    setTxForm({ ...txForm, amount: e.target.value })
                  }
                  className={inputStyle}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs text-[#C99BAA]">
                  Notes
                </label>
                <input
                  type="text"
                  maxLength={255}
                  placeholder="Optional description..."
                  value={txForm.notes}
                  onChange={(e) =>
                    setTxForm({ ...txForm, notes: e.target.value })
                  }
                  className={inputStyle}
                />
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setIsTxModalOpen(false)}
                  className="text-[#A58D96] hover:bg-[#24171D] hover:text-white"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={submitting}
                  className="bg-[#722F45] text-white hover:bg-[#8A3B55]"
                >
                  {submitting
                    ? "Saving..."
                    : editingTx
                    ? "Update Transaction"
                    : "Record Transaction"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================== */}
      {/* MODAL: RECURRING TRANSACTION (POST & PUT)   */}
      {/* =========================================== */}
      {isRecurringModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-xl border border-[#38242D] bg-[#151114] p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#F5F0F2]">
                {editingRecurring
                  ? "Edit Recurring Transaction"
                  : "New Recurring Transaction"}
              </h3>
              <button
                onClick={() => setIsRecurringModalOpen(false)}
                className="text-[#A58D96] hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveRecurring} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs text-[#C99BAA]">
                    Account
                  </label>
                  <select
                    required
                    value={recurringForm.account_id}
                    onChange={(e) =>
                      setRecurringForm({
                        ...recurringForm,
                        account_id: e.target.value,
                      })
                    }
                    className={inputStyle}
                  >
                    {accounts.map((acc) => (
                      <option key={acc.account_id} value={acc.account_id}>
                        {acc.account_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs text-[#C99BAA]">
                    Category
                  </label>
                  <select
                    required
                    value={recurringForm.category_id}
                    onChange={(e) =>
                      setRecurringForm({
                        ...recurringForm,
                        category_id: e.target.value,
                      })
                    }
                    className={inputStyle}
                  >
                    {categories.map((cat) => (
                      <option key={cat.category_id} value={cat.category_id}>
                        {cat.category_name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs text-[#C99BAA]">
                    Amount
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    placeholder="0.00"
                    value={recurringForm.amount}
                    onChange={(e) =>
                      setRecurringForm({
                        ...recurringForm,
                        amount: e.target.value,
                      })
                    }
                    className={inputStyle}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs text-[#C99BAA]">
                    Frequency
                  </label>
                  <select
                    value={recurringForm.frequency}
                    onChange={(e) =>
                      setRecurringForm({
                        ...recurringForm,
                        frequency: e.target.value,
                      })
                    }
                    className={inputStyle}
                  >
                    <option value="Daily">Daily</option>
                    <option value="Weekly">Weekly</option>
                    <option value="Monthly">Monthly</option>
                    <option value="Yearly">Yearly</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs text-[#C99BAA]">
                  Next Execution Date
                </label>
                <input
                  type="date"
                  required
                  value={recurringForm.next_execution_date}
                  onChange={(e) =>
                    setRecurringForm({
                      ...recurringForm,
                      next_execution_date: e.target.value,
                    })
                  }
                  className={inputStyle}
                />
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setIsRecurringModalOpen(false)}
                  className="text-[#A58D96] hover:bg-[#24171D] hover:text-white"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={submitting}
                  className="bg-[#722F45] text-white hover:bg-[#8A3B55]"
                >
                  {submitting
                    ? "Saving..."
                    : editingRecurring
                    ? "Update Recurring"
                    : "Create Recurring"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================== */}
      {/* MODAL: SAVINGS GOAL (POST & PUT)            */}
      {/* =========================================== */}
      {isGoalModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-xl border border-[#38242D] bg-[#151114] p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#F5F0F2]">
                {editingGoal ? "Edit Savings Goal" : "New Savings Goal"}
              </h3>
              <button
                onClick={() => setIsGoalModalOpen(false)}
                className="text-[#A58D96] hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveGoal} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs text-[#C99BAA]">
                  Goal Name
                </label>
                <input
                  type="text"
                  required
                  maxLength={255}
                  placeholder="e.g., Emergency Fund"
                  value={goalForm.goal_name}
                  onChange={(e) =>
                    setGoalForm({ ...goalForm, goal_name: e.target.value })
                  }
                  className={inputStyle}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs text-[#C99BAA]">
                    Current Amount
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={goalForm.current_amount}
                    onChange={(e) =>
                      setGoalForm({
                        ...goalForm,
                        current_amount: e.target.value,
                      })
                    }
                    className={inputStyle}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs text-[#C99BAA]">
                    Target Amount
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={goalForm.target_amount}
                    onChange={(e) =>
                      setGoalForm({
                        ...goalForm,
                        target_amount: e.target.value,
                      })
                    }
                    className={inputStyle}
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs text-[#C99BAA]">
                  Target Date
                </label>
                <input
                  type="date"
                  required
                  value={goalForm.target_date}
                  onChange={(e) =>
                    setGoalForm({ ...goalForm, target_date: e.target.value })
                  }
                  className={inputStyle}
                />
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setIsGoalModalOpen(false)}
                  className="text-[#A58D96] hover:bg-[#24171D] hover:text-white"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={submitting}
                  className="bg-[#722F45] text-white hover:bg-[#8A3B55]"
                >
                  {submitting
                    ? "Saving..."
                    : editingGoal
                    ? "Update Goal"
                    : "Create Goal"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}