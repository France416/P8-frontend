"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuthGuard } from "@/hooks/useAuthGuard";
import { apiClient } from "@/lib/api";
import { setTokens } from "@/lib/auth";
import { CONFIG } from "@/lib/config";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { Wallet, LockKeyhole, ArrowRight } from "lucide-react";

interface LoginResponse {
  accessToken: string;
  refreshToken?: string;
}

export default function LoginPage() {
  const router = useRouter();
  const { isChecking } = useAuthGuard({ requireAuth: false });

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (isChecking) return null;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const data = await apiClient<LoginResponse>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ username, password }),
      });

      setTokens(data.accessToken, data.refreshToken);
      router.push(CONFIG.ROUTES.DASHBOARD);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#090909] px-4 py-10 text-[#F5F0F2]">

      <div className="w-full max-w-md">

        {/* BRAND */}
        <div className="mb-8 text-center">

          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-[#713047] bg-[#722F45]/20">
            <Wallet className="h-8 w-8 text-[#C17A93]" />
          </div>

          <h1 className="text-3xl font-bold tracking-tight">
            Finance<span className="text-[#A64D69]">Flow</span>
          </h1>

          <p className="mt-2 text-sm text-[#A58D96]">
            Personal Finance Management
          </p>

        </div>

        {/* LOGIN CARD */}
        <Card className="overflow-hidden rounded-2xl border-[#38242D] bg-[#151114] shadow-2xl shadow-black/40">

          <div className="h-1 w-full bg-linear-to-r from-[#722F45] via-[#A64D69] to-[#722F45]" />

          <CardHeader className="space-y-2 px-7 pt-8">

            <CardTitle className="text-2xl font-bold text-[#F5F0F2]">
              Welcome Back
            </CardTitle>

            <CardDescription className="text-[#A58D96]">
              Sign in to access your personal finance dashboard.
            </CardDescription>

          </CardHeader>

          <form onSubmit={handleLogin}>

            <CardContent className="space-y-5 px-7 pt-5">

              {/* ERROR */}
              {error && (
                <div className="rounded-lg border border-[#8A3B55] bg-[#722F45]/20 p-3 text-sm text-[#E8B9C7]">
                  {error}
                </div>
              )}

              {/* USERNAME */}
              <div className="space-y-2">

                <Label htmlFor="username" className="text-[#E8DCE1]">
                  Username
                </Label>

                <Input
                  id="username"
                  type="text"
                  placeholder="Enter your username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  className="h-12 border-[#49303A] bg-[#0D0A0C] text-[#F5F0F2] placeholder:text-[#806D75] focus-visible:border-[#A64D69] focus-visible:ring-[#722F45]"
                />

              </div>

              {/* PASSWORD */}
              <div className="space-y-2">

                <Label htmlFor="password" className="text-[#E8DCE1]">
                  Password
                </Label>

                <div className="relative">

                  <LockKeyhole className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A64D69]" />

                  <Input
                    id="password"
                    type="password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="h-12 border-[#49303A] bg-[#0D0A0C] pl-10 text-[#F5F0F2] placeholder:text-[#806D75] focus-visible:border-[#A64D69] focus-visible:ring-[#722F45]"
                  />

                </div>

              </div>

            </CardContent>

            {/* LOGIN BUTTON */}
            <CardFooter className="flex flex-col gap-5 px-7 pb-8 pt-3">

              <Button
                type="submit"
                disabled={loading}
                className="h-12 w-full bg-[#722F45] font-semibold text-white transition-all duration-300 hover:bg-[#8A3B55] disabled:opacity-50"
              >
                {loading ? (
                  "Signing in..."
                ) : (
                  <>
                    Login
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </>
                )}
              </Button>

              <p className="text-center text-sm text-[#A58D96]">
                Don't have an account?{" "}
                <Link
                  href={CONFIG.ROUTES.REGISTER}
                  className="font-semibold text-[#C17A93] transition hover:text-[#E0A4B8]"
                >
                  Create an account
                </Link>
              </p>

            </CardFooter>

          </form>

        </Card>

        {/* FOOTER */}
        <p className="mt-8 text-center text-xs tracking-wide text-[#806D75]">
          FINANCEFLOW · PERSONAL FINANCE MANAGEMENT SYSTEM
        </p>

      </div>

    </main>
  );
}