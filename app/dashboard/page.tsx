"use client";

import { useEffect, useState } from "react";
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
  Coins,
} from "lucide-react";

type Account = {
  account_id: number;
  account_name: string;
  account_type: string;
  current_balance: number;
  currency_id: number;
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
  amount: number;
  frequency: string;
  next_execution_date: string;
};

type SavingsGoal = {
  goal_id: number;
  goal_name: string;
  target_amount: number;
  current_amount: number;
  target_date: string;
};

export default function DashboardPage() {
  const router = useRouter();

  const { isChecking } = useAuthGuard({
    requireAuth: true,
  });

  const [accounts, setAccounts] = useState<Account[]>([]);
  const [currencies, setCurrencies] = useState<Currency[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [recurring, setRecurring] = useState<RecurringTransaction[]>([]);
  const [savings, setSavings] = useState<SavingsGoal[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const API_URL = process.env.NEXT_PUBLIC_API_URL;

  useEffect(() => {
    if (isChecking) return;

    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        setError("");

        if (!API_URL) {
          throw new Error("Backend API URL is not configured.");
        }

        const token = localStorage.getItem("accessToken");

        const headers = {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        };

        const endpoints = [
          "accounts",
          "currencies",
          "categories",
          "transactions",
          "recurring-transactions",
          "savings-goals",
        ];

        const responses = await Promise.all(
          endpoints.map((endpoint) =>
            fetch(`${API_URL}/${endpoint}`, {
              method: "GET",
              headers,
            })
          )
        );

        if (responses.some((response) => !response.ok)) {
          throw new Error("Unable to load dashboard data.");
        }

        const data = await Promise.all(
          responses.map((response) => response.json())
        );

        const getArray = (result: any) =>
          Array.isArray(result) ? result : result.data || [];

        setAccounts(getArray(data[0]));
        setCurrencies(getArray(data[1]));
        setCategories(getArray(data[2]));
        setTransactions(getArray(data[3]));
        setRecurring(getArray(data[4]));
        setSavings(getArray(data[5]));
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [isChecking, API_URL]);

  const handleLogout = () => {
    clearTokens();
    router.push(CONFIG.ROUTES.LOGIN);
  };

  const totalBalance = accounts.reduce(
    (total, account) =>
      total + Number(account.current_balance || 0),
    0
  );

  const totalSavings = savings.reduce(
    (total, goal) =>
      total + Number(goal.current_amount || 0),
    0
  );

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat("en-PH", {
      style: "currency",
      currency: "PHP",
    }).format(amount);

  const cardStyle =
    "border-[#38242D] bg-[#151114] text-[#F5F0F2] shadow-lg shadow-black/20";

  const headingStyle =
    "text-lg font-semibold tracking-wide text-[#F5F0F2]";

  const tableHeader =
    "bg-[#21151B] text-[#C99BAA]";

  const tableRow =
    "border-b border-[#38242D] transition-colors hover:bg-[#24171D]";

  if (isChecking || loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#090909]">
        <div className="text-center">
          <div className="mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-2 border-[#722F45] border-t-transparent" />
          <p className="text-sm text-[#C99BAA]">
            Loading your dashboard...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#090909] text-[#F5F0F2]">

      {/* HEADER */}
      <header className="sticky top-0 z-50 border-b border-[#38242D] bg-[#090909]/95 backdrop-blur">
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

          <h2 className="text-3xl font-bold tracking-tight">
            Welcome Back!
          </h2>

          <p className="mt-2 text-sm text-[#A58D96]">
            Here's an overview of your financial activities.
          </p>
        </section>

        {/* ERROR */}
        {error && (
          <div className="rounded-lg border border-[#A64D69] bg-[#722F45]/20 p-4 text-sm text-[#E8B9C7]">
            {error}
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
                    <p className="text-sm text-[#A58D96]">
                      {item.title}
                    </p>

                    <h3 className="mt-2 text-xl font-bold">
                      {item.value}
                    </h3>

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

        {/* ACCOUNTS */}
        <section className="space-y-4">

          <div className="flex items-center gap-3">
            <Wallet className="h-5 w-5 text-[#A64D69]" />
            <h2 className={headingStyle}>My Accounts</h2>
          </div>

          <Card className={cardStyle}>
            <CardContent className="p-0">
              <div className="overflow-x-auto">

                <table className="w-full text-sm">
                  <thead className={tableHeader}>
                    <tr>
                      <th className="p-4 text-left">Account Name</th>
                      <th className="p-4 text-left">Account Type</th>
                      <th className="p-4 text-left">Currency ID</th>
                      <th className="p-4 text-right">Balance</th>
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
                        <td className="p-4 text-[#C4AEB6]">
                          {account.currency_id}
                        </td>
                        <td className="p-4 text-right font-semibold text-[#D99AAF]">
                          {formatCurrency(Number(account.current_balance))}
                        </td>
                      </tr>
                    ))}

                    {accounts.length === 0 && (
                      <tr>
                        <td colSpan={4} className="p-6 text-center text-[#806D75]">
                          No accounts available.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>

              </div>
            </CardContent>
          </Card>
        </section>

        {/* CURRENCIES */}
        <section className="space-y-4">

          <div className="flex items-center gap-3">
            <Coins className="h-5 w-5 text-[#A64D69]" />
            <h2 className={headingStyle}>Currencies</h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {currencies.map((currency) => (
              <Card key={currency.currency_id} className={cardStyle}>
                <CardContent className="flex items-center gap-4 p-5">

                  <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#722F45]/25 text-xl font-bold text-[#D99AAF]">
                    {currency.symbol}
                  </div>

                  <div>
                    <p className="font-semibold">
                      {currency.currency_code}
                    </p>
                    <p className="text-sm text-[#A58D96]">
                      {currency.currency_name}
                    </p>
                  </div>

                </CardContent>
              </Card>
            ))}

            {currencies.length === 0 && (
              <p className="text-sm text-[#806D75]">
                No currencies available.
              </p>
            )}
          </div>
        </section>

        {/* CATEGORIES */}
        <section className="space-y-4">

          <div className="flex items-center gap-3">
            <Tags className="h-5 w-5 text-[#A64D69]" />
            <h2 className={headingStyle}>Categories</h2>
          </div>

          <Card className={cardStyle}>
            <CardContent className="p-0">
              <div className="overflow-x-auto">

                <table className="w-full text-sm">
                  <thead className={tableHeader}>
                    <tr>
                      <th className="p-4 text-left">Category ID</th>
                      <th className="p-4 text-left">Category Name</th>
                      <th className="p-4 text-left">Category Type</th>
                    </tr>
                  </thead>

                  <tbody>
                    {categories.map((category) => (
                      <tr key={category.category_id} className={tableRow}>
                        <td className="p-4 text-[#A58D96]">
                          {category.category_id}
                        </td>
                        <td className="p-4 font-medium">
                          {category.category_name}
                        </td>
                        <td className="p-4 text-[#D99AAF]">
                          {category.category_type}
                        </td>
                      </tr>
                    ))}

                    {categories.length === 0 && (
                      <tr>
                        <td colSpan={3} className="p-6 text-center text-[#806D75]">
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

        {/* TRANSACTIONS */}
        <section className="space-y-4">

          <div className="flex items-center gap-3">
            <ArrowLeftRight className="h-5 w-5 text-[#A64D69]" />
            <h2 className={headingStyle}>Recent Transactions</h2>
          </div>

          <Card className={cardStyle}>
            <CardContent className="p-0">
              <div className="overflow-x-auto">

                <table className="w-full text-sm">
                  <thead className={tableHeader}>
                    <tr>
                      <th className="p-4 text-left">Transaction ID</th>
                      <th className="p-4 text-left">Account ID</th>
                      <th className="p-4 text-left">Category ID</th>
                      <th className="p-4 text-left">Notes</th>
                      <th className="p-4 text-right">Amount</th>
                    </tr>
                  </thead>

                  <tbody>
                    {transactions.map((transaction) => (
                      <tr
                        key={transaction.transaction_id}
                        className={tableRow}
                      >
                        <td className="p-4">
                          {transaction.transaction_id}
                        </td>
                        <td className="p-4">
                          {transaction.account_id}
                        </td>
                        <td className="p-4">
                          {transaction.category_id}
                        </td>
                        <td className="p-4 text-[#A58D96]">
                          {transaction.notes || "No notes"}
                        </td>
                        <td className="p-4 text-right font-semibold text-[#D99AAF]">
                          {formatCurrency(Number(transaction.amount))}
                        </td>
                      </tr>
                    ))}

                    {transactions.length === 0 && (
                      <tr>
                        <td colSpan={5} className="p-6 text-center text-[#806D75]">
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

        {/* RECURRING TRANSACTIONS */}
        <section className="space-y-4">

          <div className="flex items-center gap-3">
            <Repeat className="h-5 w-5 text-[#A64D69]" />
            <h2 className={headingStyle}>Recurring Transactions</h2>
          </div>

          <Card className={cardStyle}>
            <CardContent className="p-0">
              <div className="overflow-x-auto">

                <table className="w-full text-sm">
                  <thead className={tableHeader}>
                    <tr>
                      <th className="p-4 text-left">Recurring ID</th>
                      <th className="p-4 text-left">Frequency</th>
                      <th className="p-4 text-left">Next Execution</th>
                      <th className="p-4 text-right">Amount</th>
                    </tr>
                  </thead>

                  <tbody>
                    {recurring.map((item) => (
                      <tr key={item.recurring_id} className={tableRow}>
                        <td className="p-4">
                          {item.recurring_id}
                        </td>
                        <td className="p-4 text-[#C4AEB6]">
                          {item.frequency}
                        </td>
                        <td className="p-4 text-[#C4AEB6]">
                          {item.next_execution_date}
                        </td>
                        <td className="p-4 text-right font-semibold text-[#D99AAF]">
                          {formatCurrency(Number(item.amount))}
                        </td>
                      </tr>
                    ))}

                    {recurring.length === 0 && (
                      <tr>
                        <td colSpan={4} className="p-6 text-center text-[#806D75]">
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

        {/* SAVINGS GOALS */}
        <section className="space-y-4">

          <div className="flex items-center gap-3">
            <PiggyBank className="h-5 w-5 text-[#A64D69]" />
            <h2 className={headingStyle}>Savings Goals</h2>
          </div>

          <div className="grid gap-5 md:grid-cols-2">

            {savings.map((goal) => {
              const percentage =
                Number(goal.target_amount) > 0
                  ? Math.min(
                      (Number(goal.current_amount) /
                        Number(goal.target_amount)) * 100,
                      100
                    )
                  : 0;

              return (
                <Card key={goal.goal_id} className={cardStyle}>

                  <CardHeader>
                    <CardTitle className="text-base">
                      {goal.goal_name}
                    </CardTitle>
                  </CardHeader>

                  <CardContent className="space-y-4">

                    <div className="flex justify-between text-sm">
                      <span className="text-[#A58D96]">
                        Current Savings
                      </span>
                      <span className="font-semibold text-[#D99AAF]">
                        {formatCurrency(Number(goal.current_amount))}
                      </span>
                    </div>

                    <div className="flex justify-between text-sm">
                      <span className="text-[#A58D96]">
                        Target Amount
                      </span>
                      <span>
                        {formatCurrency(Number(goal.target_amount))}
                      </span>
                    </div>

                    <div className="h-2 overflow-hidden rounded-full bg-[#302128]">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#722F45] to-[#B65D7A] transition-all"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>

                    <div className="flex justify-between text-xs text-[#A58D96]">
                      <span>
                        {percentage.toFixed(1)}% completed
                      </span>
                      <span>
                        Target: {goal.target_date}
                      </span>
                    </div>

                  </CardContent>
                </Card>
              );
            })}

            {savings.length === 0 && (
              <p className="text-sm text-[#806D75]">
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
    </div>
  );
}