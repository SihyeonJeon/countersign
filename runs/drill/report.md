# Night shift of 23 December 2026

Run drill, 07:38 to 07:48 UTC, 10 min 8 s

## The night in a paragraph

The queue had 2 pull requests. 2 were merged. The crew was stopped twice and went on both times.

No change was found to alter a result, there was nothing the crew couldn't tell, and every change that kept its behaviour was merged.

## Merged

Before a merge the same tests gave the same results on the old and the new code, every changed line ran, the tests noticed a planted fault on each of them, and SonarQube's gate was OK for exactly the commit that was merged. This covers the tested inputs, not every input.

| Pull request | Original | Tests added | Gate | Merge commit |
| --- | --- | --- | --- | --- |
| [#3](https://github.com/SihyeonJeon/mathjs/pull/3) fix(sonar): resolve javascript:S7773 in src/constants.js | [Atharva2026/mathjs#1](https://github.com/Atharva2026/mathjs/pull/1) by [Atharva2026](https://github.com/Atharva2026) | 62 | [OK](https://sonarcloud.io/dashboard?id=SihyeonJeon_mathjs&pullRequest=3) on [43d946b](https://github.com/SihyeonJeon/mathjs/commit/43d946bbe872cd4694d483c4f3a7ce324bd98b25) | [f69c314](https://github.com/SihyeonJeon/mathjs/commit/f69c3147e1213701329da3b901d20b51560e633a) |
| [#4](https://github.com/SihyeonJeon/mathjs/pull/4) fix(sonar): resolve javascript:S7773 in src/utils/bigint.js | [Atharva2026/mathjs#29](https://github.com/Atharva2026/mathjs/pull/29) by [Atharva2026](https://github.com/Atharva2026) | 117 | [OK](https://sonarcloud.io/dashboard?id=SihyeonJeon_mathjs&pullRequest=4) on [6eb8e29](https://github.com/SihyeonJeon/mathjs/commit/6eb8e29a2e67e9ce39484d2704d9520dad3de3d7) | [aa69c6d](https://github.com/SihyeonJeon/mathjs/commit/aa69c6dc7bf25eadefb9890c1fe507812c73c1bb) |

For 2 of them the target branch had moved. There the merged result was tested too, with the tests of the pull requests merged before.

## What went wrong tonight

### [#3](https://github.com/SihyeonJeon/mathjs/pull/3): the crew was stopped without warning while writing tests

07:38:20 to 07:39:53, 1 min 33 s. This cost the most time.

The last record before it is from 07:38:20; the next crew started at 07:39:53. It went on with [#3](https://github.com/SihyeonJeon/mathjs/pull/3): writing tests, attempt 1. A Tirion call was cut off, and its tokens are not in the records.

### [#3](https://github.com/SihyeonJeon/mathjs/pull/3): the crew was stopped without warning while reading SonarQube's gate

07:41:57 to 07:42:18, 22 s

The last record before it is from 07:41:57; the next crew started at 07:42:18. It went on with [#3](https://github.com/SihyeonJeon/mathjs/pull/3): reading SonarQube's gate.

## Every pull request in the queue

| Pull request | Original | Result |
| --- | --- | --- |
| [#3](https://github.com/SihyeonJeon/mathjs/pull/3) fix(sonar): resolve javascript:S7773 in src/constants.js | [Atharva2026/mathjs#1](https://github.com/Atharva2026/mathjs/pull/1) by [Atharva2026](https://github.com/Atharva2026) | kept, merged |
| [#4](https://github.com/SihyeonJeon/mathjs/pull/4) fix(sonar): resolve javascript:S7773 in src/utils/bigint.js | [Atharva2026/mathjs#29](https://github.com/Atharva2026/mathjs/pull/29) by [Atharva2026](https://github.com/Atharva2026) | kept, merged |

## What it cost

| What | How much |
| --- | --- |
| Time | 10 min 8 s; the crew was down for 1 min 55 s of it |
| Time per finished pull request | median 4 min 6 s, longest 5 min ([#4](https://github.com/SihyeonJeon/mathjs/pull/4)). Time before a stop is not in these numbers |
| Tirion calls | 5, 1 of them cut off by a stop without a record of tokens |
| Tokens in | 362,358 |
| Tokens cached | 254,543 |
| Tokens out | 14,106 |
| Model | `claude-opus-5-6` |
| Peak memory | 836 MB, the largest command with its children |
