"use client";

interface GlobalErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalError({ error, reset }: GlobalErrorProps) {
  return (
    <html lang="en">
      <body className="flex min-h-screen items-center justify-center bg-white p-6 font-sans text-zinc-900 dark:bg-black dark:text-zinc-100">
        <main className="w-full max-w-md rounded-2xl border border-zinc-200 p-8 text-center dark:border-zinc-800">
          <h1 className="text-xl font-semibold">Application error</h1>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            {error.digest
              ? `Reference: ${error.digest}`
              : "An unexpected error occurred."}
          </p>
          <button
            type="button"
            onClick={reset}
            className="mt-6 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white dark:bg-zinc-100 dark:text-zinc-900"
          >
            Reload
          </button>
        </main>
      </body>
    </html>
  );
}
