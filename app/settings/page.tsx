"use client";

import { useCallback, useState } from "react";
import {
  Activity,
  CheckCircle2,
  Database,
  Server,
  Smartphone,
  Terminal,
  Webhook,
  XCircle,
} from "lucide-react";
import { getRecords, WEBHOOK_URL } from "@/lib/api";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { useToast } from "@/components/ui/Toast";

type TestState =
  | { status: "idle" }
  | { status: "testing" }
  | { status: "ok"; latency: number; count: number }
  | { status: "fail"; message: string };

const TABLES: Array<{ name: string; columns: string[] }> = [
  {
    name: "projects",
    columns: ["id", "project_name", "building_name", "location", "description", "status", "created_at"],
  },
  {
    name: "floors",
    columns: ["id", "project_id → projects", "floor_name", "floor_number", "floor_description", "total_area", "created_at"],
  },
  {
    name: "rooms",
    columns: ["id", "floor_id → floors", "room_name", "room_type", "room_area", "length", "width", "description", "layout_x/y/width/height", "created_at"],
  },
  {
    name: "furniture",
    columns: ["id", "room_id → rooms", "furniture_name", "furniture_type", "quantity", "description", "created_at"],
  },
  {
    name: "equipment",
    columns: ["id", "room_id → rooms", "equipment_name", "equipment_type", "quantity", "condition", "created_at"],
  },
];

export default function SettingsPage() {
  const toast = useToast();
  const [test, setTest] = useState<TestState>({ status: "idle" });

  const runTest = useCallback(async () => {
    setTest({ status: "testing" });
    const started = performance.now();
    try {
      const rows = await getRecords("projects");
      const latency = Math.round(performance.now() - started);
      setTest({ status: "ok", latency, count: rows.length });
      toast.success(`Webhook reachable — ${latency} ms`);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown error";
      setTest({ status: "fail", message });
      toast.error(message);
    }
  }, [toast]);

  return (
    <div className="space-y-6">
      {/* Connection */}
      <section className="rounded-xl bg-white p-5 ring-1 ring-gray-200">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-gray-900">
              n8n webhook connection
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              All CRUD operations flow through this single endpoint.
            </p>
          </div>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => void runTest()}
            loading={test.status === "testing"}
          >
            <Activity className="h-4 w-4" /> Test connection
          </Button>
        </div>

        <div className="mt-4 flex items-center gap-3 rounded-lg bg-gray-50 px-4 py-3">
          <Webhook className="h-4 w-4 shrink-0 text-blue-600" />
          <code className="min-w-0 flex-1 truncate text-sm text-gray-700">
            {WEBHOOK_URL}
          </code>
          <Badge className="bg-blue-100 text-blue-700 ring-blue-200">
            POST
          </Badge>
        </div>

        <div className="mt-3">
          {test.status === "idle" ? (
            <p className="text-xs text-gray-400">
              Not tested yet — run a check to verify n8n is running and the
              workflow is active.
            </p>
          ) : test.status === "testing" ? (
            <p className="text-xs text-gray-500">Sending test request…</p>
          ) : test.status === "ok" ? (
            <p className="flex items-center gap-1.5 text-sm text-emerald-600">
              <CheckCircle2 className="h-4 w-4" /> Connected —{" "}
              {test.count} project record(s) returned in {test.latency} ms
            </p>
          ) : (
            <p className="flex items-start gap-1.5 text-sm text-rose-600">
              <XCircle className="mt-0.5 h-4 w-4 shrink-0" /> {test.message}
            </p>
          )}
        </div>
      </section>

      {/* Architecture */}
      <section className="rounded-xl bg-white p-5 ring-1 ring-gray-200">
        <h2 className="text-sm font-semibold text-gray-900">
          System architecture
        </h2>
        <div className="mt-4 grid gap-3 md:grid-cols-4">
          <FlowStep
            icon={Smartphone}
            title="Next.js"
            description="React dashboard sends fetch() requests"
          />
          <FlowStep
            icon={Webhook}
            title="n8n Webhook"
            description="Single endpoint validates & routes by table/action"
          />
          <FlowStep
            icon={Server}
            title="n8n Supabase"
            description="Supabase nodes execute create/read/update/delete"
          />
          <FlowStep
            icon={Database}
            title="Supabase Cloud"
            description="PostgreSQL stores every record"
          />
        </div>
        <p className="mt-4 rounded-lg bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800 ring-1 ring-inset ring-amber-200">
          The Next.js app never connects to Supabase directly and contains no
          database credentials — only the public webhook URL lives in
          <code className="mx-1 rounded bg-amber-100 px-1">
            .env.local
          </code>
          .
        </p>
      </section>

      {/* Database reference */}
      <section className="rounded-xl bg-white p-5 ring-1 ring-gray-200">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-gray-900">
            Database tables
          </h2>
          <span className="text-xs text-gray-400">public schema</span>
        </div>
        <div className="mt-4 space-y-3">
          {TABLES.map((table) => (
            <details
              key={table.name}
              className="group rounded-lg border border-gray-100 bg-gray-50/60 px-4 py-3"
            >
              <summary className="cursor-pointer list-none text-sm font-medium text-gray-800">
                <span className="mr-2 inline-block text-blue-600 transition group-open:rotate-90">
                  ▸
                </span>
                {table.name}
              </summary>
              <ul className="mt-2 flex flex-wrap gap-1.5 pl-5">
                {table.columns.map((column) => (
                  <li key={column}>
                    <code className="rounded bg-white px-1.5 py-0.5 text-xs text-gray-600 ring-1 ring-gray-200">
                      {column}
                    </code>
                  </li>
                ))}
              </ul>
            </details>
          ))}
        </div>
      </section>

      {/* Environment */}
      <section className="rounded-xl bg-white p-5 ring-1 ring-gray-200">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-gray-900">
          <Terminal className="h-4 w-4 text-gray-400" /> Environment
        </h2>
        <div className="mt-3 overflow-x-auto rounded-lg bg-gray-900 p-4 text-xs leading-6 text-gray-100">
          <p>
            <span className="text-gray-500"># .env.local</span>
          </p>
          <p>
            <span className="text-emerald-400">NEXT_PUBLIC_N8N_WEBHOOK_URL</span>
            <span className="text-gray-500">=</span>
            <span className="text-amber-300">{WEBHOOK_URL}</span>
          </p>
        </div>
        <p className="mt-3 text-xs text-gray-500">
          Restart the dev server after changing environment variables. Never add
          Supabase keys here — they belong to the n8n credential store only.
        </p>
      </section>
    </div>
  );
}

function FlowStep({
  icon: Icon,
  title,
  description,
}: {
  icon: typeof Webhook;
  title: string;
  description: string;
}) {
  return (
    <div className="relative rounded-lg border border-gray-100 bg-gray-50/60 p-4">
      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-blue-600 ring-1 ring-gray-200">
        <Icon className="h-[18px] w-[18px]" />
      </span>
      <p className="mt-2.5 text-sm font-medium text-gray-900">{title}</p>
      <p className="mt-0.5 text-xs leading-5 text-gray-500">{description}</p>
    </div>
  );
}
