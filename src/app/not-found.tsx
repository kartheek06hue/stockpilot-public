import Link from "next/link";

export default function NotFound() {
  return <section className="panel not-found">
    <h1>Page not found</h1>
    <p className="muted">This address does not match a StockPilot page.</p>
    <Link href="/" className="button primary">Back to overview</Link>
  </section>;
}
