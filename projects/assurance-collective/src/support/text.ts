/** Échappe une chaîne pour l'insérer telle quelle dans une expression régulière. */
export function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Motif d'un libellé visible (champ, bouton, lien), tolérant aux variantes typographiques qu'une capture
 * d'écran ne permet pas de trancher : apostrophe droite ou courbe, espace insécable avant « ? », « : » ou « ! »
 * (usage français), casse, astérisque de champ obligatoire. Ancré : « Mot de passe » ne désigne pas
 * « Afficher le mot de passe ».
 */
export function labelPattern(label: string): RegExp {
  const normalized = label
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/\s+([?:!])/g, '$1');
  const body = [...normalized]
    .map((char) => {
      if (char === "'" || char === '’') return "['’]";
      if (char === ' ') return '\\s+';
      if ('?:!'.includes(char)) return `\\s*${escapeRegExp(char)}`;
      return escapeRegExp(char);
    })
    .join('');
  return new RegExp(`^\\s*${body}\\s*\\*?\\s*$`, 'i');
}

/** Motif « contient ce fragment, tel quel » (adresse, texte). */
export function containing(fragment: string): RegExp {
  return new RegExp(escapeRegExp(fragment));
}
