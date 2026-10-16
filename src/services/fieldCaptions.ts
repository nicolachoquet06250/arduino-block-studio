/** Human-readable captions for editable Arduino block inputs. */
const labels: Record<string, string> = {
  name: 'Nom',
  mode: 'Mode',
  dataType: 'Type',
  returnType: 'Type de retour',
  functionId: 'Fonction',
  parameterId: 'Paramètre',
  value: 'Valeur',
  left: 'Entrée gauche',
  right: 'Entrée droite',
  operator: 'Opérateur',
  pin: 'Broche',
  state: 'État',
  start: 'Début',
  end: 'Limite (exclue)',
  step: 'Pas',
  condition: 'Condition',
  inMin: 'Min. entrée',
  inMax: 'Max. entrée',
  outMin: 'Min. sortie',
  outMax: 'Max. sortie',
  from: 'Depuis',
  frequency: 'Fréquence',
  duration: 'Durée',
  ms: 'Durée',
  val: 'Valeur PWM',
  angle: 'Angle',
  baud: 'Débit',
  msg: 'Message',
  pattern: 'Motif',
  brightness: 'Luminosité',
}

export function fieldCaption(name: string): string {
  return labels[name] ?? name.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/_/g, ' ')
}
