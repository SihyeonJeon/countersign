export function label(recipient, service = 'standard') {
  if (service === 'diplomatic') {
    return 'sealed:' + recipient
  }
  return recipient || 'Anonymous'
}
