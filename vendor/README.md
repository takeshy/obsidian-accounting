# Ontology form

Version 0.10.1 was packed from obsidian-llm-hub-common a09a864 for onto-ts 1.2.0. Archive integrity is sha512-xuxKKBOkSIsZodHcKnJ5k79ADI6uJrRcyonLFNp7dIkpAEx5HCglMEHgxnFuaC9EnihtyyoUeD3uc3wsEwojKw==.

The `obsidian-ontology-form` package contains the same Preact form used by LLM Hub, Local LLM Hub and Gemini Helper. The source lives in `src/ontology-form/` and `ontology-form.css` in [obsidian-llm-hub-common](https://github.com/takeshy/obsidian-llm-hub-common). Accounting supplies its own Preact and onto-ts dependencies. No AI plugin is needed at runtime.

To update the form, run `npm run pack:form -- ../obsidian-accounting/vendor` in the common repository. In Accounting, run `npm install --save-exact --ignore-scripts ./vendor/obsidian-ontology-form-<version>.tgz` and `npm run build`. The build updates the generated section of `styles.css`. Commit the package, manifest, lockfile and updated styles together.
