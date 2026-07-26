import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-surface-50 dark:bg-surface-950">
      <div className="text-center px-4">
        <div className="text-8xl mb-4">🧭</div>
        <h1 className="text-6xl font-bold font-display gradient-text mb-4">404</h1>
        <h2 className="text-2xl font-bold font-heading mb-3">Page Not Found</h2>
        <p className="text-surface-500 max-w-md mx-auto mb-8">
          Looks like you&apos;ve wandered off the trail. Let&apos;s get you back to exploring amazing destinations.
        </p>
        <div className="flex flex-col sm:flex-row justify-center gap-3">
          <Link
            href="/"
            className="px-6 py-3 rounded-xl gradient-primary text-white font-bold shadow-lg shadow-primary-500/25 hover:shadow-primary-500/40 transition-all"
          >
            Go Home
          </Link>
          <Link
            href="/packages"
            className="px-6 py-3 rounded-xl border-2 border-surface-200 dark:border-surface-700 font-bold hover:border-primary-500 transition-colors"
          >
            Browse Packages
          </Link>
        </div>
      </div>
    </div>
  );
}
