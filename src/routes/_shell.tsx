import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/vv/app-shell";

export const Route = createFileRoute("/_shell")({ ssr: false, component: AppShell });
