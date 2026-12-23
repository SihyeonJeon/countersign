export { readWeight, invalidWeight } from './src/weight.js'
export { price } from './src/price.js'
export { label } from './src/label.js'
import { handlingCode } from './src/handling.js'
export const handling = value => handlingCode(String(value).trim())
