# Change Log

All notable changes to this project will be documented in this file.
See [Conventional Commits](https://conventionalcommits.org) for commit guidelines.

# [0.54.0](https://github.com/canonical/pragma-web/compare/v0.53.0...v0.54.0) (2026-12-22)

### Bug Fixes

* **svelte-ds-global-form:** types the story args the built-in Svelte CSF infers ([178b0d9](https://github.com/canonical/pragma-web/commit/178b0d9c8b1d56879cf49489313369f614ad58a0))


# [0.53.0](https://github.com/canonical/pragma-web/compare/v0.53.0-experimental.0...v0.53.0) (2026-12-20)

**Note:** Version bump only for package @canonical/svelte-ds-global-form





# [0.53.0-experimental.0](https://github.com/canonical/pragma-web/compare/v0.52.0...v0.53.0-experimental.0) (2026-12-20)

**Note:** Version bump only for package @canonical/svelte-ds-global-form





# [0.52.0](https://github.com/canonical/pragma-web/compare/v0.51.0...v0.52.0) (2026-12-17)

**Note:** Version bump only for package @canonical/svelte-ds-global-form





# [0.51.0](https://github.com/canonical/pragma-web/compare/v0.50.0...v0.51.0) (2026-12-06)

**Note:** Version bump only for package @canonical/svelte-ds-global-form





# [0.50.0](https://github.com/canonical/pragma-web/compare/v0.49.0...v0.50.0) (2026-12-05)

* feat(svelte-ds-global-form)!: validates asynchronously in createFormState and moves field array errors with their items (#1843) ([698be52](https://github.com/canonical/pragma-web/commit/698be528ca79cc302a56c0a8372a3dd9179dc921)), closes [#1843](https://github.com/canonical/pragma-web/issues/1843)

### Bug Fixes

* **svelte-ds-global-form:** keeps the errors of replaced field array items within the new length, as react-hook-form ([#1844](https://github.com/canonical/pragma-web/issues/1844)) ([c53dfa5](https://github.com/canonical/pragma-web/commit/c53dfa5404e4c9d312adb71c407c2c7836facd94))

### BREAKING CHANGES

* createSchemaValidator's returned function is typed to
  return the messages or a promise of them, and FormState has isValidating and
  reindex.

  * docs(svelte-ds-global-form): documents asynchronous validation and field array errors, with an asynchronous schema story


# [0.49.0](https://github.com/canonical/pragma-web/compare/v0.48.0...v0.49.0) (2026-12-03)

### Features

* **svelte-boilerplate,svelte-ds-global-form:** validates the contact form before it posts, and documents progressive enhancement ([#1819](https://github.com/canonical/pragma-web/issues/1819)) ([14e3aa7](https://github.com/canonical/pragma-web/commit/14e3aa75ed8f8d762f2f30c48c179f135d6e3093))
* **svelte-ds-global-form:** binds nested names, field arrays and checkbox groups ([#1816](https://github.com/canonical/pragma-web/issues/1816)) ([5935855](https://github.com/canonical/pragma-web/commit/593585564e3c0ee60fd29893676ed5297a0b8228))
* **svelte-ds-global-form:** binds SvelteKit remote forms ([#1818](https://github.com/canonical/pragma-web/issues/1818)) ([b72de5b](https://github.com/canonical/pragma-web/commit/b72de5b2feb8ff2f8abe5b2cfdb1b5454c1c0ecf))
* **svelte-ds-global-form:** validates a form with a Standard Schema ([#1811](https://github.com/canonical/pragma-web/issues/1811)) ([fda466a](https://github.com/canonical/pragma-web/commit/fda466af4bc5f32a8b16274ee06b49999416ac7c))


# [0.48.0](https://github.com/canonical/pragma-web/compare/v0.47.0...v0.48.0) (2026-12-02)

* feat(svelte-ds-global-form)!: upload files live and show per-file messages in FileUploadInput (#1761) ([2c5c291](https://github.com/canonical/pragma-web/commit/2c5c29126cf93226095b7fcaab668933a22900ba)), closes [#1761](https://github.com/canonical/pragma-web/issues/1761)
* feat(react-ds-global-form)!: make FileUploadInput follow its anatomy (#1751) ([24361b8](https://github.com/canonical/pragma-web/commit/24361b87e7171c56c35bd6778eb7eb45e1259785)), closes [#1751](https://github.com/canonical/pragma-web/issues/1751)
* feat(react-ds-global-form)!: upload files live and show per-file messages in FileUploadInput (#1729) ([9d44b87](https://github.com/canonical/pragma-web/commit/9d44b87eca884e3e0f0fbd643a16ea9fbb0ef0c4)), closes [#1729](https://github.com/canonical/pragma-web/issues/1729)

### Bug Fixes

* **ds-global-form:** show the FileUploadInput field error without the drop area ([#1771](https://github.com/canonical/pragma-web/issues/1771)) ([5f781d4](https://github.com/canonical/pragma-web/commit/5f781d47e10933ed73130d9cf7a6bb79d41e6b6e))
* **svelte-ds-global-form,react-ds-global-form:** make the combobox accessible and check it with axe and the WAI-ARIA pattern ([#1774](https://github.com/canonical/pragma-web/issues/1774)) ([dcc9405](https://github.com/canonical/pragma-web/commit/dcc94050178efaadd1ca489f32d570b896a96dc2))
* **svelte-ds-global-form:** keep hydration tests within their timeout ([#1773](https://github.com/canonical/pragma-web/issues/1773)) ([aca8e61](https://github.com/canonical/pragma-web/commit/aca8e619d57207f9987d5026c6ab2f38d4cf4195))
* **svelte-ds-global-form:** keep the pointer off the combobox list in the ARIA tests ([#1776](https://github.com/canonical/pragma-web/issues/1776)) ([d6f58ed](https://github.com/canonical/pragma-web/commit/d6f58eda6859b4e766f53f224397ed2eb2e743f0))

### Features

* **svelte-ds-global-form:** add form fields with bindable values ([#1707](https://github.com/canonical/pragma-web/issues/1707)) ([8a30525](https://github.com/canonical/pragma-web/commit/8a3052595d71668093050ce68bda31ebfb20031b))
* **svelte-ds-global-form:** add single- and multiple-selection comboboxes with downshift markup ([#1726](https://github.com/canonical/pragma-web/issues/1726)) ([4e3a309](https://github.com/canonical/pragma-web/commit/4e3a3090319fa08f8fe8e49a1acbd007ca8e5740))
* **svelte-ds-global-form:** bind form fields to an owner by name ([#1724](https://github.com/canonical/pragma-web/issues/1724)) ([f1e37c5](https://github.com/canonical/pragma-web/commit/f1e37c50beab32895ec45f6263f3d049c98b55a4)), closes [#1725](https://github.com/canonical/pragma-web/issues/1725)

### BREAKING CHANGES

* the drop-zone button is replaced by a drop area with a
  Choose file button, other props go to the root element, maxSize is reported
  under each file instead of as the field error, and the field rules become
  the file input's custom validity, shown once the form is validated.
* the markup and class names change (drop-zone becomes
  drop-area with a Choose file button), extra props go to the root element
  instead of the button, accept is now enforced per file, and the maxSize
  error moves from the field to the file's tile.
* UploadState is now uploading, uploaded or failed, with
  showResult; the cancelled, finished and done states and
  messages.uploadCancelled are removed. Close during an upload removes the
  file.
