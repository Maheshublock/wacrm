"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Copy, Loader2, ShieldCheck, Zap } from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

// Inlined at build time by Next (NEXT_PUBLIC_*). Both must be set for the
// button to show; see src/lib/whatsapp/embedded-signup.ts.
const APP_ID = (process.env.NEXT_PUBLIC_META_APP_ID ?? "").trim();
const CONFIG_ID = (process.env.NEXT_PUBLIC_META_ES_CONFIG_ID ?? "").trim();
const SDK_VERSION = (process.env.NEXT_PUBLIC_META_SDK_VERSION ?? "").trim() || "v25.0";

export const embeddedSignupEnabled = /^\d+$/.test(APP_ID) && /^\d+$/.test(CONFIG_ID);

interface FbLoginResponse {
  authResponse?: { code?: string } | null;
  status?: string;
}

interface FbSdk {
  init(opts: Record<string, unknown>): void;
  login(cb: (res: FbLoginResponse) => void, opts: Record<string, unknown>): void;
}

declare global {
  interface Window {
    FB?: FbSdk;
    fbAsyncInit?: () => void;
  }
}

let sdkPromise: Promise<FbSdk> | null = null;

/** Load and initialise the Facebook JS SDK once. */
function loadFacebookSdk(): Promise<FbSdk> {
  if (sdkPromise) return sdkPromise;
  sdkPromise = new Promise<FbSdk>((resolve, reject) => {
    const init = () => {
      if (!window.FB) return reject(new Error("Facebook SDK missing"));
      window.FB.init({ appId: APP_ID, autoLogAppEvents: true, xfbml: false, version: SDK_VERSION });
      resolve(window.FB);
    };
    if (window.FB) return init();
    window.fbAsyncInit = init;
    const script = document.createElement("script");
    script.src = "https://connect.facebook.net/en_US/sdk.js";
    script.async = true;
    script.defer = true;
    script.crossOrigin = "anonymous";
    script.onerror = () => {
      sdkPromise = null;
      reject(new Error("Could not load Facebook"));
    };
    document.body.appendChild(script);
  });
  return sdkPromise;
}

interface SignupIds {
  phone_number_id: string;
  waba_id: string;
}

/**
 * "Connect WhatsApp" — Meta Embedded Signup. The customer logs in to
 * Facebook in a popup, picks or registers a number, and we receive the
 * IDs (window message) plus a one-time code (FB.login callback). Both
 * go to /api/whatsapp/embedded-signup, which finishes the connection.
 */
export function ConnectWhatsAppButton({
  disabled,
  onConnected,
}: {
  disabled?: boolean;
  onConnected: () => void | Promise<void>;
}) {
  const t = useTranslations("Settings.whatsapp.embeddedSignup");
  const [busy, setBusy] = useState(false);
  const [pin, setPin] = useState<string | null>(null);
  const idsRef = useRef<SignupIds | null>(null);
  const codeRef = useRef<string | null>(null);
  const sentRef = useRef(false);

  const finish = useCallback(async () => {
    const ids = idsRef.current;
    const code = codeRef.current;
    if (!ids || !code || sentRef.current) return;
    sentRef.current = true;
    try {
      const res = await fetch("/api/whatsapp/embedded-signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, ...ids }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json.saved !== true) {
        throw new Error(json.error || t("failed"));
      }
      if (json.error) toast.warning(json.error);
      else toast.success(t("connected"));
      if (typeof json.two_step_pin === "string") setPin(json.two_step_pin);
      await onConnected();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("failed"));
    } finally {
      setBusy(false);
    }
  }, [onConnected, t]);

  // Embedded Signup posts the new WABA and phone number IDs to this window.
  useEffect(() => {
    function onMessage(event: MessageEvent) {
      let host = "";
      try {
        host = new URL(event.origin).hostname;
      } catch {
        return;
      }
      if (host !== "facebook.com" && !host.endsWith(".facebook.com")) return;
      let data: { type?: string; event?: string; data?: Record<string, unknown> };
      try {
        data = typeof event.data === "string" ? JSON.parse(event.data) : event.data;
      } catch {
        return;
      }
      if (data?.type !== "WA_EMBEDDED_SIGNUP") return;
      if (typeof data.event === "string" && data.event.startsWith("FINISH")) {
        const phone = data.data?.phone_number_id;
        const waba = data.data?.waba_id;
        if (typeof phone === "string" && typeof waba === "string") {
          idsRef.current = { phone_number_id: phone, waba_id: waba };
          void finish();
        }
      } else if (data.event === "CANCEL" || data.event === "ERROR") {
        const message = data.data?.error_message;
        if (typeof message === "string" && message) toast.error(message);
        setBusy(false);
      }
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [finish]);

  async function start() {
    setBusy(true);
    setPin(null);
    idsRef.current = null;
    codeRef.current = null;
    sentRef.current = false;
    try {
      const FB = await loadFacebookSdk();
      FB.login(
        (response) => {
          const code = response.authResponse?.code;
          if (!code) {
            setBusy(false);
            return;
          }
          codeRef.current = code;
          void finish();
        },
        {
          config_id: CONFIG_ID,
          response_type: "code",
          override_default_response_type: true,
          extras: { setup: {} },
        },
      );
    } catch (err) {
      setBusy(false);
      toast.error(err instanceof Error ? err.message : t("failed"));
    }
  }

  return (
    <Card className="border-primary-soft-2">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-foreground">
          <Zap className="size-4 text-primary" />
          {t("title")}
        </CardTitle>
        <CardDescription className="text-muted-foreground">{t("description")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <Button onClick={start} disabled={disabled || busy}>
          {busy ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              {t("connecting")}
            </>
          ) : (
            t("button")
          )}
        </Button>
        <p className="text-xs text-muted-foreground">{t("billingNote")}</p>
        {pin && (
          <div className="flex flex-wrap items-center gap-3 rounded-lg border border-primary-soft-2 bg-primary-soft p-3 text-sm">
            <ShieldCheck className="size-4 shrink-0 text-primary" />
            <span className="text-foreground">
              {t("pinIntro")} <strong className="font-mono text-base tracking-widest">{pin}</strong>
            </span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => navigator.clipboard?.writeText(pin).then(() => toast.success(t("pinCopied")))}
            >
              <Copy className="size-3.5" />
              {t("copy")}
            </Button>
            <span className="w-full text-xs text-muted-foreground">{t("pinNote")}</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
