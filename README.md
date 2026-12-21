# Fastest Phone Normalizer





Node 22 entry for the make.fun Fastest Phone Normalizer bounty. `main.ts`
reads the only file in `/input` (`<id>.in`) and writes `/output/<id>.out`,
one E.164 number or `INVALID` per input line.

It makes one pass over the input bytes with no per-line strings: digits are
collected into a reused buffer, extensions (`x`, `ext`, `ext.`, `extension`,
`#`) are validated and dropped, the `+` / `00` / `011` / bare prefixes and
the ten-digit North American rule are applied in the specified order, and
the 46 calling codes are checked through a single lookup table holding each
code's trunk flag and allowed national-number lengths (Italy keeps its 0,
Nigeria allows 8 or 10 digits but not 9, and so on).

[![make.fun · u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984](https://make.fun/badge/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984)
[![rank](https://make.fun/badge/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984/Jhoni1098/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984/rank.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984)
[![reward](https://make.fun/badge/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984/Jhoni1098/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984/reward.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984)
