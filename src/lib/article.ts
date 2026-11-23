/** Paragraphs of a stored news body (separated by blank lines). */
export function articleParagraphs(content: string | null | undefined): string[] {
  return (content ?? "").split(/\n{2,}/).map(value => value.trim()).filter(Boolean);
}

/**
 * Original subheadings written in capitals inside the body ("RECONOCIMIENTO Y VIDA
 * UNIVERSITARIA"). They are part of the article, so they are shown as subheadings
 * instead of being removed.
 */
export function isSubheading(paragraph: string): boolean {
  if (paragraph.length > 90 || /[.;,]$/.test(paragraph)) return false;
  const letters = paragraph.match(/\p{L}/gu) ?? [];
  if (letters.length < 4) return false;
  const upper = letters.filter(letter => letter === letter.toLocaleUpperCase("es") && letter !== letter.toLocaleLowerCase("es"));
  return upper.length / letters.length >= 0.8;
}
