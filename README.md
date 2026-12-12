# Accounting

Keep double-entry books in your Obsidian vault as **plain-text Beancount files**. Record a transaction in a form and see how it changes your income, expenses and net worth on the same screen. Everything from data entry to year-end closing works offline, with no external service or account required.

[日本語](README_ja.md) · [Install](#install) · [Quick start](#quick-start) · [Built-in guide](#built-in-guide)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/accounting-dark.png">
  <img src="docs/accounting.png" alt="Accounting in Obsidian with recent transactions and the Guide button on the left, and six months of income, expenses and net worth on the right">
</picture>

## Features

- **Record and reconcile transactions.** Split a payment across accounts, reuse templates or add tags and links such as `#office ^order-12`. Search and edit entries in the journal. Use balance checks to compare your books with cash on hand or a bank statement.
- **Explore reports.** View the balance sheet, income statement, trial balance, general ledger, subsidiary ledger and Japanese consumption tax summary. Hover over the dashboard chart or focus it and use the arrow keys to inspect monthly amounts.
- **Import bank statements.** Choose the counterpart account for each CSV row before importing. Possible duplicates start unchecked. **Export freee CSV** writes postings in the ledger's default currency for the fiscal year to a CSV beside the ledger.
- **Close the year.** Resolve ledger errors and warnings, then create next year's ledger in the same folder. Assets, liabilities and equity carry forward by currency. Net income goes to retained earnings.

<table>
  <tr>
    <th width="35%">Transaction entry</th>
    <th>Income statement and bank CSV preview</th>
  </tr>
  <tr>
    <td valign="top"><img src="src/guide/en/entry.png" alt="A stationery purchase with a debit to Supplies and a credit to Cash for 1,200 yen each"></td>
    <td valign="top">
      <img src="docs/income-en.png" alt="Income statement listing sales and expenses by account for January through June">
      <img src="src/guide/en/csv.png" alt="Bank CSV preview with two rows selected and one possible duplicate unchecked">
    </td>
  </tr>
</table>

## Install

Requires **Obsidian Desktop 1.8.7 or later**. Mobile devices are unsupported.

1. Download `main.js`, `manifest.json` and `styles.css` from the same version on [GitHub Releases](https://github.com/takeshy/obsidian-accounting/releases). **Before the first release**, open the latest successful [Build run](https://github.com/takeshy/obsidian-accounting/actions/workflows/build.yml) on `main`, then download and extract the `accounting` artifact.
2. Create `.obsidian/plugins/accounting/` inside your vault and place the three files directly in it. The guide images are bundled in `main.js`.
3. Reload Obsidian and enable **Accounting** under **Settings → Community plugins**.

To build from source, use Node.js 22 and run `npm ci` followed by `npm run build` in the repository root. Continue with step 2.

## Quick start

Start a practice ledger with ¥50,000 in cash, then spend ¥1,200 on stationery.

1. In **Settings → Accounting**, set **Default Currency** to `JPY` and **Fiscal Year Start Month** to `1`, then click **Save**. New JPY ledgers include accounts for Japanese sole proprietors.
2. Open the command palette, choose **Accounting: Create ledger**, enter `practice/2026.beancount` and click **Create**.
3. Click **New Transaction** for each row below. Enter the amount as a positive number on both sides and click **Save** after each transaction.

| Date | Payee | Narration | Debit | Credit | Amount |
| --- | --- | --- | --- | --- | ---: |
| 2026-01-01 | | Opening balances | Cash | Opening Capital | 50000 |
| 2026-06-12 | Pine Stationery | Notebook and pens | Supplies / Consumables | Cash | 1200 |

Open **Journal** to check both entries. In **Balance Sheet**, set the date to June 12, 2026. **Cash** under **Assets** should now be **¥48,800**. In a narrow pane, switch between **Bookkeeping** and **Reports** at the top.

The second entry appears in your file as follows.

```text
2026-06-12 * "Pine Stationery" "Notebook and pens"
  Expenses:Supplies  1,200 JPY
  Assets:Cash  -1,200 JPY
```

## Built-in guide

Run **Accounting: Open user guide** from the command palette, even before creating a ledger. You can also click **Guide** at the top of the bookkeeping pane or in **Settings → Accounting**.

The [illustrated guide](docs/guide-en.png) covers 11 topics from setup to year-end closing. Click any screenshot to enlarge it. The guide works offline and follows Obsidian's language setting (English or Japanese).

## Data storage and privacy

- New ledgers default to `accounting/<year>.beancount`. You can change the path when creating a file. Settings and journal templates are stored in the vault's plugin configuration.
- The plugin does not upload your ledgers or bank statements. For imports, it reads only the CSV you select and processes it on your device. The file can be outside your vault.

## Beancount compatibility and limitations

- To open an existing ledger, copy it into your vault and choose **Accounting: Open ledger**. The plugin expects Beancount syntax in `.beancount`, `.bean` and `.ledger` files. You can open multiple ledgers in separate tabs.
- To create a ledger for a specific fiscal year, use the four-digit starting year as its filename. With an April start, the initial accounts in `2025.beancount` open on April 1, 2025, and the fiscal year ends on March 31, 2026.
- Reports use recognized entries in the open file. The plugin preserves `include` directives but excludes the referenced files from reports. Saving preserves unedited text. Use a text editor for entries with syntax the form cannot reproduce.
- AI input, receipt recognition and Google Sheets export are available in the [KiokuFlow edition](https://github.com/takeshy/hub-accounting).

## License

[MIT License](LICENSE)
