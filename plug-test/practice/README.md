# parcel

A dependency-free parcel desk: read a weight in grams, calculate a price in cents,
and print a recipient label. Import the functions from `index.js`.

`readWeight` accepts numeric prefixes; `invalidWeight` also accepts strings.
`price` adds a five-cent handling charge. Missing recipients use Anonymous.
The diplomatic service seals the recipient. Handling codes are trimmed.

Run `npm test` for the desk's smoke test.
