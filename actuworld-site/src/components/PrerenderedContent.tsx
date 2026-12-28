/** Affiche le HTML pré-rendu de la page (écrit par notre build, voir lib/prerendered.ts). */
export function PrerenderedContent({ html }: { html: string }) {
  return <div dangerouslySetInnerHTML={{ __html: html }} />;
}
