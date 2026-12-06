import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Cache-Control": "no-store",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

async function collectUserFiles(
  storage: any,
  prefix: string,
  depth = 0,
  collected: string[] = [],
): Promise<string[]> {
  if (depth > 8) throw new Error("تجاوز مجلد المرفقات عمق المسح الآمن.");
  for (let offset = 0; ; offset += 100) {
    const { data, error } = await storage.from("chatmalik-attachments").list(prefix, {
      limit: 100,
      offset,
      sortBy: { column: "name", order: "asc" },
    });
    if (error) throw new Error("تعذر فحص ملفات الحساب قبل الحذف.");
    const entries = data ?? [];
    for (const entry of entries) {
      const path = prefix + "/" + entry.name;
      if (entry.id === null) {
        await collectUserFiles(storage, path, depth + 1, collected);
      } else {
        collected.push(path);
        if (collected.length > 10000) throw new Error("عدد المرفقات يتجاوز الحد الآمن للحذف الآلي. تواصل مع الدعم.");
      }
    }
    if (entries.length < 100) break;
  }
  return collected;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const authorization = req.headers.get("Authorization") || "";
    if (!authorization.startsWith("Bearer ")) {
      return json({ error: "سجّل الدخول أولاً لطلب حذف الحساب." }, 401);
    }
    const token = authorization.slice(7).trim();
    if (!token) return json({ error: "جلسة الدخول غير صالحة." }, 401);

    const body = await req.json().catch(() => ({}));
    if (body?.confirm !== true) {
      return json({ error: "يلزم تأكيد طلب حذف الحساب." }, 400);
    }

    const url = Deno.env.get("SUPABASE_URL");
    const publishableKeys = JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") || "{}");
    const secretKeys = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY") || publishableKeys.default;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || secretKeys.default;
    if (!url || !anonKey || !serviceRoleKey) {
      return json({ error: "خدمة حذف الحساب غير مكتملة الإعداد. لم يتم حذف أي بيانات." }, 503);
    }

    const userClient = createClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: userData, error: userError } = await userClient.auth.getUser(token);
    const user = userData?.user;
    if (userError || !user?.id || !user.email) {
      return json({ error: "انتهت جلسة الدخول. سجّل الدخول مجدداً." }, 401);
    }

    const lastSignIn = Date.parse(user.last_sign_in_at || "");
    const ageMs = Date.now() - lastSignIn;
    if (!Number.isFinite(lastSignIn) || ageMs < -60000 || ageMs > 10 * 60 * 1000) {
      return json({ error: "لأمان حسابك، سجّل الدخول مجدداً ثم أعد طلب الحذف." }, 401);
    }

    const admin = createClient(url, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    // Inventory and remove the user's private uploads before deleting the auth record.
    const files = await collectUserFiles(admin.storage, user.id);
    for (let offset = 0; offset < files.length; offset += 100) {
      const { error } = await admin.storage.from("chatmalik-attachments").remove(files.slice(offset, offset + 100));
      if (error) {
        return json({ error: "تعذر حذف بعض الملفات. لم يتم حذف الحساب؛ حاول مجدداً لاحقاً." }, 503);
      }
    }

    // Analytics rows are removed rather than left with a null user reference.
    const { error: analyticsError } = await admin
      .from("chatmalik_analytics_events")
      .delete()
      .eq("user_id", user.id);
    if (analyticsError) {
      return json({ error: "تعذر حذف سجل النشاط. لم يتم حذف الحساب." }, 503);
    }

    // Revoke any administrator entry associated with this email before deleting the account.
    const escapedEmail = user.email.replace(/[\\%_]/g, "\\    const { error: adminEntryError } = await admin
      .from("chatmalik_admins")
      .delete()
      .ilike("email", user.email);");
    const { data: matchingAdmins, error: adminLookupError } = await admin
      .from("chatmalik_admins")
      .select("email")
      .ilike("email", escapedEmail);
    if (adminLookupError) {
      return json({ error: "تعذر التحقق من صلاحيات الحساب الإدارية. لم يتم حذف الحساب." }, 503);
    }
    const adminEmails = (matchingAdmins ?? []).map((entry: any) => entry.email);
    const { error: adminEntryError } = adminEmails.length
      ? await admin.from("chatmalik_admins").delete().in("email", adminEmails)
      : { error: null };
    if (adminEntryError) {
      return json({ error: "تعذر إنهاء صلاحيات الحساب الإدارية. لم يتم حذف الحساب." }, 503);
    }

    // Foreign keys cascade-delete profile, conversations, messages, memories and subscriptions.
    const { error: deleteError } = await admin.auth.admin.deleteUser(user.id);
    if (deleteError) {
      return json({ error: "تعذر حذف الحساب بعد تنظيف ملفاته. سجّل الدخول مجدداً أو تواصل مع الدعم." }, 503);
    }

    return json({
      ok: true,
      deleted: true,
      deleted_attachments: files.length,
      deleted_account_data: [
        "profile",
        "conversations",
        "messages",
        "memories",
        "subscription",
        "analytics",
        "administrator_access",
      ],
    });
  } catch (error) {
    console.error("account-delete failed:", String(error));
    return json({ error: "حدث خطأ أثناء حذف الحساب. لم يكتمل الطلب." }, 500);
  }
});
