// Romanian puts "de" between a number and its noun when the number ends in 00 or
// in 20-99: "8 pași", "13 secțiuni", "20 de secțiuni", "101 secțiuni", "120 de secțiuni".
export function countWithNoun(count: number, pluralNoun: string): string {
  const lastTwo = Math.abs(count) % 100;
  const needsDe = count !== 0 && (lastTwo === 0 || lastTwo >= 20);
  return needsDe ? `${count} de ${pluralNoun}` : `${count} ${pluralNoun}`;
}
