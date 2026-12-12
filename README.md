# Accounting

Keep a double-entry ledger in your Obsidian vault. Open a Beancount file to record a transaction, check a balance, or read your financial reports. Bookkeeping works offline on Obsidian Desktop.

[日本語](README_ja.md)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/accounting-dark.png">
  <img src="docs/accounting.png" alt="Accounting dashboard and recent transactions in Obsidian with a sample ledger">
</picture>

## Install

1. Download the **accounting** artifact from a successful [Build workflow run](https://github.com/takeshy/obsidian-accounting/actions/workflows/build.yml) and extract it. Alternatively, build the files locally with Node.js 22, `npm ci`, and `npm run build`.
2. Copy `main.js`, `manifest.json`, and `styles.css` to `<vault>/.obsidian/plugins/accounting/`.
3. Reload Obsidian Desktop (1.8.7 or later). Enable **Accounting** under **Settings → Community plugins**.

## Built-in guide

Run **Accounting: Open user guide** from the command palette, even before creating a ledger. You can also click **Guide** at the top of a ledger or in **Settings → Accounting**. The guide includes 11 topics with sample entries and screenshots. Click a screenshot to enlarge it. All content works offline and follows Obsidian's language setting (English or Japanese). [Preview the guide](docs/guide-en.png)

## Open a ledger

Choose **Accounting: Create ledger** in the command palette. The suggested path is `accounting/<year>.beancount`. You can choose a different folder or file name. Set up your currency, fiscal start month and default folder in **Settings → Accounting**. Initial accounts open on the first day of the fiscal year. To enter past transactions, name the ledger after the starting year, for example `2025.beancount` for April 2025 through March 2026 when the start month is April.

To use an existing ledger, copy it into the vault and choose **Accounting: Open ledger**. The plugin recognizes `.beancount`, `.bean` and `.ledger` files containing Beancount syntax. You can open several ledgers in separate tabs.

## Working with your books

- Record and edit transactions with multiple postings, tags and links. Separate tags and links with spaces, for example `#travel ^trip-2026`. Use journal templates for recurring entries and balance checks to reconcile accounts.
- Choose a date range on the dashboard to compare income and expenses, track net worth and see spending by account. Hover over a month or focus the chart and use the arrow keys for exact amounts.
- In narrow panes, switch between **Bookkeeping** and **Reports** at the top. Editing a journal entry opens the corresponding form.
- Switch between the journal, balance sheet, income statement, trial balance, general ledger, subsidiary ledger and Japanese consumption tax report.
- Use **Import Bank CSV** to preview statement rows and choose their counterpart accounts. The plugin reads only the CSV you select, which may be outside the vault. It processes the file locally without uploading it. Possible duplicates are unchecked by default. Review these rows before importing. **Export freee CSV** writes a CSV beside the current ledger.
- Resolve ledger errors and warnings before closing the year. **Year-End Close** creates the following year's ledger beside the current one. Assets, liabilities and equity carry forward by currency. Income and expense balances close into retained earnings.

## File compatibility

Reports use the entries understood by the plugin in the open file. An `include` directive stays in the source, but reports do not expand the included files. Unchanged source text is preserved on save. If an edited entry contains additional Beancount syntax the form cannot reproduce, edit that entry in a text editor.

This edition stores settings and templates in the vault's plugin configuration. KiokuFlow's AI input, receipt recognition and Google Sheets export are available in the [KiokuFlow edition](https://github.com/takeshy/hub-accounting).
