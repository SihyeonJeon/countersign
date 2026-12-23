export function readWeight(text) {
  return Number.parseInt(`${text}`, 10)
}
export function invalidWeight(value) {
  return Number.isNaN(Number(value))
}
