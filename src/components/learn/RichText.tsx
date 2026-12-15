// Paragraphe avec **gras** (seule mise en forme autorisée dans le contenu).
export function RichText({ text, className = '' }: { text: string; className?: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <p className={className}>
      {parts.map((p, i) => (p.startsWith('**') && p.endsWith('**') ? <strong key={i} className="font-semibold text-text">{p.slice(2, -2)}</strong> : p))}
    </p>
  );
}
