import { AlertTriangle, CheckCircle2 } from "lucide-react";

/** Success or error message after an admin action. */
export function Notice({ result }: { result: { ok: boolean; message?: string } | null }) {
  if (!result?.message) return null;
  return (
    <p
      role={result.ok ? "status" : "alert"}
      className={`flex items-start gap-2 rounded-lg px-3 py-2 text-sm ${
        result.ok ? "bg-green-100 text-green-900" : "bg-brand-red-soft text-brand-red"
      }`}
    >
      {result.ok ? (
        <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      ) : (
        <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      )}
      {result.message}
    </p>
  );
}
