# Accounting

Keep double-entry books in your Obsidian vault as **plain-text Beancount files**. Record a transaction in a form and see how it changes your income, expenses and net worth on the same screen. It works on desktop and mobile, and manual bookkeeping and reports work offline. Optionally, connect [LLM Hub or Gemini Helper](#ai-entry-and-receipts) to draft entries from text or receipts. With Gemini Helper, AI entry works on mobile too.

[日本語](README_ja.md) · [Install](#install) · [Quick start](#quick-start) · [Built-in guide](#built-in-guide)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/accounting-dark.png">
  <img src="docs/accounting.png" alt="Accounting dashboard in the main tab with the current file, bookkeeping controls and recent transactions in the right sidebar">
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

Requires **Obsidian 1.8.7 or later**. The plugin is enabled for desktop and mobile. Small screens and touch input have been tested in desktop emulation. Native iOS and Android testing is still pending.

1. Download `main.js`, `manifest.json` and `styles.css` from the same version on [GitHub Releases](https://github.com/takeshy/obsidian-accounting/releases). For a development build, open the latest successful [Build run](https://github.com/takeshy/obsidian-accounting/actions/workflows/build.yml) on `main`, then download and extract the `accounting` artifact.
2. Create `.obsidian/plugins/accounting/` inside your vault and place the three files directly in it. The guide images are bundled in `main.js`.
3. Reload Obsidian and enable **Accounting** under **Settings → Community plugins**.

To build from source, use Node.js 22 and run `npm ci` followed by `npm run build` in the repository root. Continue with step 2.

## Quick start

On desktop, click the book icon in the left ribbon or run **Accounting: Open bookkeeping panel**. The right sidebar lets you open or create a ledger, enter transactions and manage accounts and templates. Reports open in the main area.

Selecting a ledger tab changes the file shown at the top of the sidebar. Opening a note or PDF keeps that ledger selected, so you can record a purchase while reading its receipt. Check the path before saving. Click **Journal** in the sidebar to return to the report. Editing a journal entry opens the form in the sidebar.

Start a practice ledger with ¥50,000 in cash, then spend ¥1,200 on stationery.

1. In **Settings → Accounting**, check the defaults of `JPY`, the `accounting` directory and a January start, then click **Save**. New JPY ledgers include accounts for Japanese sole proprietors.
2. Open the command palette, choose **Accounting: Create ledger**, enter `practice/2026.beancount` and click **Create**.
3. Click **New Transaction** for each row below. Enter the amount as a positive number on both sides and click **Save** after each transaction.

| Date | Payee | Narration | Debit | Credit | Amount |
| --- | --- | --- | --- | --- | ---: |
| 2026-01-01 | | Opening balances | Cash | Opening Capital | 50000 |
| 2026-06-12 | Pine Stationery | Notebook and pens | Supplies / Consumables | Cash | 1200 |

Open **Journal** to check both entries. In **Balance Sheet**, set the date to June 12, 2026. **Cash** under **Assets** should now be **¥48,800**. On a narrow mobile screen, switch between **Bookkeeping** and **Reports** at the top.

The second entry appears in your file as follows.

```text
2026-06-12 * "Pine Stationery" "Notebook and pens"
  Expenses:Supplies  1,200 JPY
  Assets:Cash  -1,200 JPY
```

## Transaction attachments

Use **Attachment** when creating or editing a transaction to attach one file without AI.

- **Choose from vault** lets you search by file name or path. **Move to the ledger’s attachment folder on save** starts checked and remembers your last choice. Uncheck it to link the file in place.
- **Upload** selects a file on your device (JPEG, PNG, WebP or PDF up to 10 MB). Saving the transaction copies the file into a folder for that ledger and transaction month. For example, June receipts for `books/2026.beancount` go in `books/2026-receipts/06/`. A number is added if the name is taken.

Moves use the same folder as uploads. Canceling before saving leaves files untouched. Editing a transaction keeps its existing attachment in place. If other ledgers also reference the file, leave the move option off.

## AI entry and receipts

1. Install and enable an AI plugin in the same vault and set up a model there. No separate API key is needed in Accounting.
   - [LLM Hub](https://github.com/takeshy/obsidian-llm-hub) (desktop): configure and verify an API model. You can also use a local model. CLI models are excluded.
   - [Gemini Helper](https://github.com/takeshy/obsidian-gemini-helper) (desktop and mobile): enter your Gemini API key. Use it to draft entries and read receipts on your phone.
2. Open **Bookkeeping → AI entry & receipts** and choose a model. Describe one transaction or attach one JPEG, PNG, WebP or PDF up to 10 MB. Use a model that supports the file type. You can add a payment method in the text field.
3. Click **Send and draft**. Check the date, accounts, amounts and tax categories in the transaction form. The entry is written only when you click **Save**.

[Preview AI entry](src/guide/en/ai.png)

Receipts selected on your device use the same folder as **Upload**. Click **Remove attachment** before saving to skip the copy. On mobile, **Take photo** requests the camera where supported.

For a vault image or PDF, choose **Create a transaction from this receipt** in its file menu to link the original. Check the model before sending. The last model that produced a draft is preselected if available. Click the attachment in Journal to open it. Deleting an entry keeps the file.

## Check rules with an OKF ontology

Run **Accounting: Check rules with an OKF ontology** from the command palette. Choose a file if prompted, select what to check and enter the known facts. Results update as you type. Leave unknown values blank to see which fields could settle an undecided result. Expand **Reasoning** to see how the rules apply.

Use an LLM Hub note with the property `type: Ontology`, an `ontology.md` note or a standalone `.jsonld` file. Notes can contain a `jsonld` code block or a legacy `onto-schema/1` definition in a `json` block. The check runs locally and leaves the ledger and any test data in the note unchanged.

## Daily entries and monthly review

- **Duplicate and balance** an entry from Recent Transactions or Journal. The new draft omits the attachment. Use **Fill difference** in an empty amount field to fill the remainder for that currency. Before saving, a warning identifies similar transactions with the same date, total and payee. If both payees are blank, the narration must match.
- **[Monthly drafts](src/guide/en/monthly.png)** start when you check **Suggest monthly from next month** and save the source entry. Choose a month in Bookkeeping, open a draft, review it and save. Shorter months use the last available day. Recorded months drop out of the suggestions. Uncheck the monthly option on the original entry and save to stop. You can still correct the dates of past entries. The schedule lives in ledger metadata and does not carry over to another file at year-end.
- **[Journal](src/guide/en/journal.png)** accepts searches like `#office` and `^order-12`. Click a tag or link to search for it. **Incomplete** counts matching entries and filters the list. Use **Mark complete** on an entry. Reports include incomplete transactions.
- **Import Bank CSV** suggests a counterpart when the description matches a payee or narration with one clear choice in completed entries. Blank descriptions skip suggestions and rule registration. Card refunds are matched separately from purchases. Check **Remember for this description** and import the row to prioritize that account next time. Rules match the ledger path, bank account, currency, direction and description. Save the same rule again to update it. The plugin configuration stores remembered descriptions and accounts and the last AI model.
- **Reports** have shortcuts for this month, the previous month and the current and previous fiscal years. Click account amounts in Balance Sheet, Income Statement or Trial Balance to open General Ledger. **[Monthly comparison](src/guide/en/comparison.png)** shows income, expenses and net income against the previous month or the same month last year. A zero baseline displays “—” for the percentage. For year-named ledgers missing a month's entries, it looks for that fiscal year's file in the same folder with the same extension.

## Embed a report in a note

Paste this block into a note to display the practice ledger. The report updates when the file changes.

```accounting
ledger: practice/2026.beancount
report: income-statement
month: 2026-06
```

Use a vault-relative path for `ledger`. Supported reports are `income-statement`, `balance-sheet` and `trial-balance` (both as of month-end), and `dashboard`. The default is the current month's income statement.

![June 2026 income statement embedded in a note](src/guide/en/embed.png)

## Built-in guide

Run **Accounting: Open user guide** from the command palette, even before creating a ledger. You can also click **Guide** at the top of the bookkeeping pane or in **Settings → Accounting**.

The [illustrated guide](docs/guide-en.png) covers 15 topics from setup to year-end closing. Click any screenshot to enlarge it. The guide works offline and follows Obsidian's language setting (English or Japanese).

## Data storage and privacy

- New ledgers default to `accounting/<year>.beancount`. You can change the path when creating a file. Settings and journal templates are stored in the vault's plugin configuration. When Obsidian restores the desktop sidebar, it uses the ledger path saved in the workspace. Unsaved forms are not restored.
- CSV imports are processed on your device. Only the file you select is read, even if it is outside your vault.
- **Send and draft** sends the text, selected attachment, account names, dates and currency to the model via LLM Hub or Gemini Helper. Accounting does not include your transaction history or other vault files. The provider may charge for usage.

## Beancount compatibility and limitations

- To open an existing ledger, copy it into your vault and choose **Accounting: Open ledger**. The plugin expects Beancount syntax in `.beancount`, `.bean` and `.ledger` files. You can open multiple ledgers in separate tabs.
- To create a ledger for a specific fiscal year, use the four-digit starting year as its filename. With an April start, the initial accounts in `2025.beancount` open on April 1, 2025, and the fiscal year ends on March 31, 2026.
- Reports use recognized entries in the open file. The plugin preserves `include` directives but excludes the referenced files from reports. Saving preserves unedited text. Use a text editor for entries with syntax the form cannot reproduce.
- Google Sheets export is available in the [KiokuFlow edition](https://github.com/takeshy/hub-accounting).

## License

[MIT License](LICENSE)
