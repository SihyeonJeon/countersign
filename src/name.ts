import { readFileSync } from 'node:fs'
export const name: string = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).name
