import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="mx-auto grid max-w-md gap-3 px-6 py-20 text-center">
      <p className="text-5xl font-extrabold text-ink tabular">404</p>
      <h1 className="text-xl font-bold">Cette page n&apos;existe pas</h1>
      <p className="text-muted">Le lien est peut-être ancien. La navigation à gauche (ou en bas sur téléphone) mène à toutes les sections.</p>
      <Link href="/" className="mx-auto mt-2 inline-flex h-11 items-center rounded-md bg-ink-fill px-5 font-semibold text-on-ink hover:bg-ink-hover">Revenir à l&apos;accueil</Link>
    </div>
  );
}
