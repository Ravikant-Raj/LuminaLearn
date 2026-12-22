import Link from "next/link";
import { CloudOff } from "lucide-react";

export const metadata = {
  title: "Offline — LuminaLearn",
};

export default function OfflinePage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-5 bg-[#fafafa] px-6 text-center dark:bg-[#0b0c10]">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
        <CloudOff className="h-7 w-7" aria-hidden="true" />
      </div>
      <h1 className="text-2xl font-bold text-zinc-900 dark:text-white">You’re offline</h1>
      <p className="max-w-sm text-sm text-zinc-600 dark:text-zinc-400">
        LuminaLearn can’t reach the network right now. Reconnect and try again — your cached pages
        are still available from the sidebar.
      </p>
      <Link
        href="/"
        className="inline-flex h-11 items-center rounded-xl bg-indigo-600 px-5 text-sm font-medium text-white hover:bg-indigo-500"
      >
        Back to app
      </Link>
    </div>
  );
}