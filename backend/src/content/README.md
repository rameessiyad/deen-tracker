# Built-in Islamic content

Everything religious that ships with the app lives in this folder, apart from application logic:

- `dhikr.ts`   – built-in dhikr (Arabic, transliteration, meaning, source, suggested target)
- `adhkar.ts`  – adhkar & duas grouped by category
- `habits.ts`  – optional starter habits (not religious text)

`npm run db:seed` (and server start-up) upserts this content into the database by `slug`. It is idempotent, never touches user data, and items removed from these files are deactivated rather than deleted so users' history stays intact.

## Rules for adding content

1. Every entry needs a `source` that names a real collection/verse (e.g. `Quran 2:255`, `Sahih al-Bukhari 6306`). Do not add an entry whose reference you cannot verify against the source text.
2. Arabic text must be copied from a reliable edition (with tashkeel) – never typed from memory or generated.
3. `translation` is the *meaning* in English; do not auto-translate it to other app languages.
4. **All content must be reviewed by a qualified person before release.** See the review note at the top of each file.
