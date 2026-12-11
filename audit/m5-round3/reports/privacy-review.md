# Audit payload privacy review

The publication boundary is the explicit allowlist under `audit/m5-round3/`; only that directory is eligible for the audit commit. Existing source history is neither rewritten nor removed. Dependency/build output is ignored and excluded from the payload.

The review checks file names, sizes and text for environment/credential files, private keys, common provider credential formats, literal credential assignments, authenticated URLs, personal email contacts, local user-profile paths, session identifiers and invisible controls. It also compares runtime/test bytes to the original snapshot and checks the staged/committed paths before push. Matching content is reviewed locally and not printed as secret values.

The actual project inputs contain a local evidence-folder reference in the final report. The public copy replaces its local user-profile segment and session identifier. The corresponding combined/unstaged diff copies receive the same replacements. `redactions.json` lists those three publication files; `source-provenance.json` identifies changed publication bytes. No runtime source or test content was redacted.

The Git commit uses the authenticated public repository-owner handle with its GitHub noreply address; it does not publish the machine's configured personal author identity. GitHub visibility is already public and was not changed.

Final automated scan results and reviewed file totals are recorded after payload assembly in `payload-scan.json`. These are bounded checks of the published payload, not a claim about every existing historical commit in the repository.
