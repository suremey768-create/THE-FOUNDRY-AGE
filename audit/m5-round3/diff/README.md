# Diff provenance

`current-vs-head.patch` contains every tracked M5 change relative to the recorded HEAD (including staged and unstaged changes), followed by addition patches for all five related untracked files. The other two patches preserve the staged/unstaged boundary for review; do not apply all three patches together.

Only local profile paths and local session IDs in documentation/evidence were redacted. No runtime source or test bytes were redacted. Review `reports/redactions.json` and `reports/source-provenance.json`. The main checkout and its index were never staged, committed or edited to export these patches.
