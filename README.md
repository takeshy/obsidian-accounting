# Accounting

Keep double-entry books in your Obsidian vault as **plain-text Beancount files**. Record a transaction in a form and see how it changes your income, expenses and net worth on the same screen. It works on desktop and mobile, and manual bookkeeping and reports work offline. Connect [LLM Hub, Local LLM Hub or Gemini Helper](#ai-entry-and-receipts) to draft entries from text or receipts. With Gemini Helper, AI entry works on mobile too.

[日本語](README_ja.md) · [Install](#install) · [Quick start](#quick-start) · [Rule checks](#check-rules-with-an-okf-ontology) · [Built-in guide](#built-in-guide)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/accounting-dark.png">
  <img src="docs/accounting.png" alt="Accounting dashboard in the main tab with the current file, bookkeeping controls and recent transactions in the right sidebar">
</picture>

## Features

- **[Household ledgers and shared expenses](#household-ledgers-and-shared-expenses).** Keep business and personal records in separate files. Enter a shared payment once and save both shares.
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

On desktop and mobile, run **Accounting: Open bookkeeping panel** or select the book icon in the ribbon. In Obsidian's right sidebar, open or create a ledger, enter transactions and manage accounts and templates. Reports open in the main tab. On a phone, swipe left from the right edge and select **Bookkeeping** to return to the panel.

Selecting a ledger tab changes the file shown at the top of the sidebar. Opening a note or PDF keeps that ledger selected, so you can record a purchase while reading its receipt. Check the path before saving. Click **Journal** in the sidebar to return to the report. Editing a journal entry opens the form in the sidebar.

Start a practice ledger with ¥50,000 in cash, then spend ¥1,200 on stationery.

1. In **Settings → Accounting**, check the defaults of `JPY`, the `accounting` directory and a January start, then click **Save**. The initial selection for JPY is **Sole proprietor**.
2. Open the command palette, choose **Accounting: Create ledger**, enter `practice/2026.beancount` and click **Create**.
3. Click **New Transaction** for each row below. Enter the amount as a positive number on both sides and click **Save** after each transaction.

| Date | Payee | Narration | Debit | Credit | Amount |
| --- | --- | --- | --- | --- | ---: |
| 2026-01-01 | | Opening balances | Cash | Opening Capital | 50000 |
| 2026-06-12 | Pine Stationery | Notebook and pens | Supplies / Consumables | Cash | 1200 |

Open **Journal** to check both entries. In **Balance Sheet**, set the date to June 12, 2026. **Cash** under **Assets** should now be **¥48,800**.

If you saved an entry in the wrong ledger, use the trash icon in **Recent Transactions** or **Journal**, or choose **Delete** in the editor. Check the ledger path, date and amounts before confirming. For a linked expense, deleting the business entry also removes its household counterpart. Attached files stay in the vault.

The second entry appears in your file as follows.

```text
2026-06-12 * "Pine Stationery" "Notebook and pens"
  Expenses:Supplies  1,200 JPY
  Assets:Cash  -1,200 JPY
```

### Enter several transactions

Start with the date, payee and narration, then fill in debits and credits. Enter markers such as `#office ^order-12` in **Tags and links**. Open **Memo & options** for a memo, monthly drafts, incomplete status and the full account list.

- **Save** returns to Bookkeeping.
- **Save & next** is available for new transactions. After a successful save it keeps the date and clears the other fields, including the attachment. A failed save or a canceled duplicate confirmation leaves the transaction open for correction.

### Transactions before account opening

An opening date is the first day an account can be used in the ledger. A March 17 purchase may flag two accounts if you set up Supplies and Ordinary Deposit on April 6.

- If the receipt and payment account match, choose **Looks right**. Only the listed opening dates move back to March 17. The purchase date, amounts and other accounts stay unchanged.
- Choose **Edit** to open the original entry. Nothing changes until you save. The form confirms any opening date changes before saving, including for AI drafts.
- Where available, **Ask AI for help** sends account types, transaction and opening dates, and counts of accounts opened together. The model cannot change the ledger.

Entries outside the fiscal year or with ambiguous opening directives require manual review. Check the year and the source file.

## Household ledgers and shared expenses

Choose **Create ledger → Ledger type → Household**. You can use it on its own or alongside an existing sole proprietor ledger. The suggested paths are `accounting/household/2026.beancount` for household records and `accounting/2026.beancount` for business records. Switch tabs to change the destination. The two types use separate transaction templates. Reports and year-end close work per file.

In **New Transaction**, select **Expense**, **Income** or **Transfer** and enter the amount once. Choose **Transfer** from Bank to Credit card when paying the card bill. Use **Enter debits and credits** for opening balances or multiple categories.

### Household overview

The **[Household overview](src/guide/en/household-charts.png)** shows income, spending, balance and savings rate in the open ledger's operating currency. It starts on the most recent month with entries through today in the ledger year. Use the arrows to move between months.

- Choose Food under **Spending by category** and expand a tag to see individual payments. The overview counts each payment under its first tag. If refunds make a category negative, the amounts appear without a pie chart.
- Use the **Net worth** menu to track a category or a tag such as `#dining-out`. A single month shows cumulative spending by day. Longer periods show spending per month. Net worth includes earlier balances and subtracts debts from assets.
- **Balance** is income less spending. **Savings rate** divides that balance by income and shows “—” when income is zero or negative. Transfers and credit card repayments do not count as expenses.

**Income & spending** and **By tag** start on the same month. Find the trial balance and other accounting reports under **Other reports**. Embedding a household `dashboard` in a note shows the overview for the requested month.

### Compare months and fiscal years

In **[Household overview](src/guide/en/household-comparison.png)**, choose **Prior month** or **Same month last year**. Choose **This fiscal year** to compare with the prior fiscal year. Other multi-month ranges use the same period last year. **Match dates through today** limits both periods to the corresponding date, using month-end for shorter months.

- Cards show amounts, changes and the difference in savings rate in percentage points. A zero baseline has no percentage change. Dashed lines show prior amounts.
- Expand **Spending changes by category and tag** to see the biggest changes first. Expand Food to compare `#groceries` and `#dining-out`. Each payment counts under its first tag.
- Use **Period comparison → Previous fiscal year (full years)** to compare accounts for the fiscal year containing the selected month with the preceding fiscal year.

For annual files, keep ledgers such as `2025.beancount` and `2026.beancount` in one folder and select a range within one fiscal year. When the open ledger has no entries for the requested period, the plugin checks the corresponding year's file with the same extension. It omits changes if the comparison period has no data or the ledger type or currency differs.

### Compare groceries and dining out

1. In **New Transaction → Expense**, choose **Food**. Select `#dining-out` or `#groceries` below **Tags and links** and save. You can enter your own tags and pick suggestions from the current ledger.
2. Open **[By tag](src/guide/en/tags.png) → Expense → Food** and choose a date range. Each row shows the amount, share and number of entries. Expand it for details. Entries without tags appear under **Untagged**.
3. An entry with `#dining-out #family` appears under both tags. The total counts it once. To make the rows add up to the total, put the spending category first and select **Group by the first tag only**.

**Tags and links** apply to the whole transaction. Selecting an account counts only postings to that account and its subaccounts. This also works for income and business ledgers. A shared expense keeps tags and links on the business entry.

For a split household purchase, use **This row only** under Food to tag just the groceries. The household overview, spending changes and first-tag grouping use the row tag first, falling back to the first transaction tag. Split purchases store row tags as Beancount posting metadata such as `accounting-tag: "groceries"`. A new purchase with just one Food expense uses a regular transaction tag.

The plugin saves Japanese transaction tags as Beancount tokens with a comment for the original labels. For example, `#外食` becomes `#ac-u-5916-98df ; accounting-tags: #外食`. Keep both parts when editing the file directly. ASCII tags such as `#office` stay unchanged.

### Split a shared payment

1. In a JPY sole proprietor ledger, choose **New Transaction → Split household expense**. You can also start from a simple expense with a single payment account.
2. Choose the business expense and enter the total, business use percentage and optional basis. For example, 30% of ¥10,001 gives ¥3,000 in business expenses and ¥7,001 in household expenses. The business amount rounds down to whole yen. Use 0.01–99.99% with at least ¥1 on each side. Use a regular entry for a single-purpose payment.
3. Select which side paid and the actual bank account, cash or card. Choose a JPY household ledger for the same fiscal year, check its category and both paths, then click **Save to both**. Choose **Business ledger only** to skip the household entry.

When the business pays, the business ledger records the household share as Owner Draw. When the household pays, the business ledger credits Owner Contribution for the business share. The household ledger uses Transfers to/from business for the amount paid on behalf of the other side. Only the paying account records the full withdrawal.

Reuse the last percentage and basis for the same expense account or schedule a monthly draft. Use the business journal to edit, confirm or delete linked entries. The household file receives the date, payee, narration, status and household postings. Attachments, notes, tax category and basis remain in the business file. If you move the household file, select its new path while editing the business entry. Saving stops if the linked entry is missing or has been manually changed.

## Transaction attachments

Open **Attachment** when creating or editing a transaction. You can also drop a file or paste an image anywhere on the form. Click the image to enlarge it. PDFs show the filename. Attaching a file in manual entry keeps it out of the AI workflow.

- **Choose from vault** lets you search by file name or path. **Move to the ledger’s attachment folder on save** starts checked and remembers your last choice. Uncheck it to link the file in place.
- **Upload** selects a file on your device (JPEG, PNG, WebP or PDF up to 10 MB). Saving the transaction copies the file into a folder for that ledger and transaction month. For example, June receipts for `books/2026.beancount` go in `books/2026-receipts/06/`. A number is added if the name is taken.

Moves use the same folder as uploads. Canceling before saving leaves files untouched. Editing a transaction keeps its existing attachment in place. If other ledgers also reference the file, leave the move option off.

## Suggest accounts and tags with the Decisions API

Enable a compatible version of LLM Hub or Gemini Helper in the same vault. Open **Settings → Accounting → Decisions API**, select a configured decision model and plugin, then click **Save**. Classification is off by default. You can use this integration without installing Discussion Hub.

| Service | Model | Configure in |
| --- | --- | --- |
| [Gemini Decision 2](https://aistudio.google.com/docs/decisions-api) | `gemini-decision-2` | Gemini Helper or a Gemini account in LLM Hub |
| [Jev · OpenRouter](https://openrouter.ai/docs/guides/features/decisions) | `~typesafe/jev-latest` | OpenRouter account in LLM Hub |
| [Jev · TypeSafe](https://docs.typesafe.ai/api/system-one) | `jev-latest` | Jev API key in LLM Hub |

Accounting stores only the plugin and model IDs. The selected plugin manages credentials. If that model or account becomes unavailable, classification pauses. If you selected a secret in the earlier preview, select a model again to enable the integration.

- **[Manual entry](src/guide/en/decisions.png)** — Enter a payee or narration on a new transaction and click **Send for a suggestion**. For example, you can apply Food and `#dining-out` for a ramen lunch and edit the result.
- **Import Bank CSV** — In the preview, send up to 20 selected rows at a time. The plugin skips duplicates, manual selections and matches from rules or history. Check categories and food tags before importing.
- **Receipts** — The selected reading model extracts the details from the image or PDF. The decision service then classifies expenses and suggests household food tags. Both services may charge for requests. Uncheck the option before sending to skip classification. If a row cannot be classified, the original draft remains available.

Manual and CSV suggestions work without a chat model. Choices are limited to expense or income accounts open on the transaction date and compatible with the currency. If the service reports confidence or a winning probability below 0.6, the plugin skips that suggestion. Classification leaves amounts, dates and payment accounts unchanged.

## AI entry and receipts

1. Install and enable an AI plugin in the same vault and set up a model there. No separate API key is needed in Accounting.
   - **[Local LLM Hub](https://github.com/takeshy/obsidian-local-llm-hub)** (desktop) connects to a server such as Ollama or LM Studio. Start the server and configure the connection and chat model in Local LLM Hub. No other AI plugin or Discussion Hub installation is required.
   - **[LLM Hub](https://github.com/takeshy/obsidian-llm-hub)** (desktop) supports API and local chat models. CLI models are excluded.
   - **[Gemini Helper](https://github.com/takeshy/obsidian-gemini-helper)** (desktop and mobile) uses your Gemini API key. You can draft entries and read receipts on your phone.
2. Open **Bookkeeping → AI entry & receipts** and choose a model. Describe one transaction or attach one JPEG, PNG, WebP or PDF up to 10 MB. Use a model that supports the file type. You can add a payment method in the text field.
   You can also drop a file or paste an image into the dialog. Attaching it alone sends nothing.
3. Click **Send and draft**. Check the date, accounts, amounts and tax categories in the transaction form. The entry is written only when you click **Save**.

### Draft an entry with Local LLM Hub

If you have multiple AI plugins enabled, choose the model marked **(Local LLM Hub)**. Check the plugin name in the notice before sending.

- **Text.** Try “On June 12 I paid ¥1,200 in cash for notebooks at a stationery store.” In the practice ledger, check that the draft debits Supplies and credits Cash for ¥1,200 each.
- **Images.** Choose a vision model and click **Attach receipt**. Add the payment method if it is missing from the receipt.
- **PDFs.** Support depends on the server and model. For Ollama, Local LLM Hub extracts text from the PDF. If the scan has no selectable text, attach an image of the receipt page and use a vision model.

<img src="src/guide/en/ai.png" width="560" alt="AI entry with a Local LLM Hub model selected and a receipt image attached">

**Before saving**, compare the accounts and payment method with the receipt. A model can read the correct total but mistake a purchase for a sale or reverse the debit and credit.

### Check the draft against the receipt

On wide screens the image appears beside the form. On narrow screens it appears above the fields. Here both amounts should match the receipt total of ¥2,350 and the payment account should be Cash.

<img src="src/guide/en/review.png" width="720" alt="A receipt beside an editable entry with an AI estimate badge on the debit account">

**AI estimate** flags fields the model reports as inferred. If it supplies no such information, the app highlights both account choices. The app also marks a default date if the response omits the date. Review every field, including unmarked ones. After saving a new transaction with an attachment using **Save**, click **Read next receipt** in Bookkeeping to start the next draft.

### Separate groceries from household essentials

When you attach a receipt in a household ledger, the model can suggest a split by category and a Food tag such as `#groceries`, `#dining-out` or `#cafe`. The prompt asks the model to avoid guessing unclear subtotals. Results depend on the image and model. Review the amounts, edit the accounts and change or clear suggestions before saving.

In the example below, vegetables cost ¥900, chicken ¥600 and detergent ¥850. Choosing `#groceries` under **This row only** counts just the ¥1,500 spent on food. If the AI also reports a receipt total, the form warns when the item amounts or payment differ from that total. Check the total against the original as well.

<img src="src/guide/en/receipt-mixed.png" width="720" alt="Sample ¥2,350 receipt split into ¥1,500 of food tagged groceries and ¥850 of household essentials">

### Check for duplicate receipts

If an image or PDF matches the path or exact contents of an attachment in the same ledger, the plugin asks before sending it to AI and before saving another entry. The check runs locally and recognizes renamed copies. It also runs when saving a manual entry with an attachment. Recompressed images or new photos may differ. When the date, payee and amount match, the usual duplicate transaction check can still flag them on save.

### Where attached receipts go

Receipts selected on your device use the same folder as **Upload**. Click **Remove attachment** before saving to skip the copy. On mobile, **Take photo** requests the camera where supported.

For a vault image or PDF, choose **Create a transaction from this receipt** in its file menu to link the original. Check the model before sending. The last model that produced a draft is preselected if available. Click the attachment in Journal to open it. Deleting an entry keeps the file.

## Check rules with an OKF ontology

An ontology defines what to check and which conditions apply. Accounting builds a form from the rules and updates the result as you answer. Checks run locally and leave your notes and ledger unchanged.

### Review a journal entry with jp-tax-okf

1. Extract `jp-tax-okf-ontology.zip` from the [latest jp-tax-okf release](https://github.com/takeshy/jp-tax-okf/releases/latest) into your vault. The ZIP places the OKF reference material and four rule notes in `Knowledge/jp-tax-okf/`. Open `index.md` there for the concepts, calculations and citations. No AI plugin is required. The Japanese interface also offers [one-click installation](docs/jp-tax-install-ja.png) in Bookkeeping and Accounting settings.
2. Click **Check rules** while entering a transaction or run **Accounting: Check rules with an OKF ontology** from the command palette. If prompted, select the relevant note in `Knowledge/jp-tax-okf/ontologies/`. Accounting reads one topic at a time and keeps your answers while the window stays open.
3. Choose an asset, general expense, mixed household and business expense, or blue return deduction. The rules and questions are in Japanese. When opened from an entry, the form suggests the transaction date for acquisition or its year for filing. A single debit with an account and a positive whole-yen amount also suggests an acquisition cost. Check the date and per-unit cost before relying on them.
4. Leave unknown facts blank. For example, use an asset acquired on 2026-06-12 for ¥150,000. Answer No to lease, useful life under one year and non-core lending. Answer Yes to blue return and remaining within the annual cap. In the screenshot, the business has zero employees. Click **Sources** links to check the basis.

Update Accounting to 0.10.0 or later before installing notes with `owl:oneOf`. In the updated asset note, **確認する処理** lets you check one method against the candidates. Choose `shogaku` (expense in full), `ikkatsu` (pooled), `chusho_tokurei` (small business exception) or `normal` (ordinary depreciation). Leaving this field blank still shows all candidates. The choice leaves your entry unchanged.

In LLM Hub, Local LLM Hub or Gemini Helper, keep the knowledge folder set to `Knowledge`. Select **Knowledge → + → Ontologies** to test a topic one case at a time. To consult the reference material, enable OKF and choose **日本の所得税（個人事業）** under **Knowledge → + → OKF**.

<img src="src/guide/en/jp-tax.png" width="560" alt="jp-tax-okf results and sources for a ¥150,000 asset in the English interface">

For mixed expenses, enter the business use percentage as `50` for 50% or `12.5` for 12.5%. The range is 0–100 with up to two decimal places. **Try form** in the AI plugins uses the same unit. Invalid entries block saving, copying and adding tests, leaving your saved answers intact. The dialog retains each subject’s answers until you close it. Expand the extra questions if necessary. Checks outside the entered date or filing year appear under **Outside the selected period**.

<img src="src/guide/en/share.png" width="560" alt="A business use percentage of 50 entered in the mixed expenses form">

#### Shortcuts in the Japanese interface

- In **Bookkeeping** or **Settings → Accounting**, choose **税務ルールを取り込む** to install the rules and sources in `Knowledge/jp-tax-okf/`. **税務判定** opens the installed bundle. [The card](docs/jp-tax-update-ja.png) shows the version and last successful check. **更新を確認** downloads and applies the latest version. Updates stop if a file to be replaced has local edits.
- The payee, narration and debit account suggest a questionnaire. [Computer purchases](docs/jp-tax-suggestion-ja.png) lead to asset checks, rent and utilities to business use, and other expenses to deductibility. These shortcuts open the Japanese bundle directly. Use **ルールで判定** for custom rules.
- **青色申告特別控除** beside Year-End Close opens the blue return questions. A January-start ledger supplies its year. Check the actual filing year before answering.
- [Business settings](src/guide/ja/settings.png) under **設定 → Accounting → 事業者設定** let you save optional defaults for blue return status and employee count in the current vault. Overrides in the dialog leave both the settings and the transaction unchanged.

This sample has not received professional tax review. Check the covered years and assumptions at the top of each rule note. It does not calculate tax amounts or change the journal entry. Update the rules and source folder together when the publisher revises them.

### Try a sample policy

Under this fictional policy, a purchase qualifies for fast-track approval if it is **below ¥30,000** and **within budget**. You can try it without a ledger or any AI plugin.

1. Open the [purchase approval example](docs/examples/purchase-approval.md) on GitHub and click **Download raw file**. Save the Markdown file in your vault. Keep its filename and the `type: Ontology` property at the top.
2. Run **Accounting: Check rules with an OKF ontology** from the command palette. If prompted, choose `purchase-approval.md`.
3. Enter `29800` for **Amount (JPY)**. Leave **Within budget?** unanswered. The result is **Undecided** and the form highlights the missing field.

   <img src="docs/rule-pending-en.png" width="720" alt="The amount is 29,800 yen. The highlighted budget question is still needed to decide the result.">

4. Choose **Yes** to see **Applies**. Expand **Reasoning** to see why both conditions hold. The source link opens the sample policy.

   <img src="src/guide/en/rule-check.png" width="720" alt="A purchase of 29,800 yen within budget qualifies. The expanded explanation shows the amount and budget conditions.">

5. Choose **No** to see **Does not apply**. Then try **Yes** with an amount of `30000`. The purchase still fails the check because the amount must be strictly below the limit.

### Create your own rules with Local LLM Hub or LLM Hub

1. Open [Local LLM Hub](https://github.com/takeshy/obsidian-local-llm-hub) or [LLM Hub](https://github.com/takeshy/obsidian-llm-hub) in the same vault. Choose a model that supports tool calls. Click **+** beside **Knowledge** in chat, then **Create an ontology** → **Draft with AI**.
2. Describe the policy and the cases you want to test, then send your request to the selected model.

   > A purchase qualifies for fast-track approval if it is below ¥30,000 and within budget. Use an integer for the amount and a boolean for the budget answer. Include expected results for four tests. Try ¥29,800 within budget, over budget and with budget unknown. Also try ¥30,000 within budget.

3. Click **Review and save**. Check the conditions under **Concepts and relationships**. Expand **Test ontology** and click **Run locally** to compare actual and expected results.
4. Enter a path for the new note and choose **Save and use in chat**. You can now select it from the Accounting command.

To test the downloaded example without AI, open the note, run **Local LLM Hub: Test ontology** or **LLM Hub: Test ontology**, then click **Run locally**. All four cases should match. The `pending` case shows **Unknown** in either plugin and **Undecided** in Accounting because the budget answer is missing.

<img src="src/guide/en/ontology.png" width="520" alt="The shared Local LLM Hub and LLM Hub test panel shows both purchase approval conditions and four matching test cases.">

For rules with multiple line items, click **Add row** for each extra item. If the form asks whether the list is complete, confirm only once all items are entered. Leave unknown values blank. For Markdown notes with a `decision-table` block, check the final decision and selected rows. A matching row can be overridden by a higher-priority rule.

Click **Copy decision report as Markdown** to copy the current inputs and reasoning. The report lists out-of-period rules in a separate section. Review it for sensitive details before sharing it.

**Undo** and **Redo** include changes to line items. **Save answers locally** stores the current answers on this device for the selected note and subject. Reopen the same note and click **Restore answers** or **Delete saved answers**. A saved set is checked against the current rule definition before it can be restored.

Use **Copy test JSON** to turn the answers and current verdicts into a test. In LLM Hub, Local LLM Hub or Gemini Helper, open the same note and choose **Try form** to create a test directly. For decision tables, the test includes the final decision and the individual row matches. Review the expected results before saving.

**If the file is missing from the picker**, set the Markdown note's `type` property to `Ontology` or name it `ontology.md`. Put the definition in a `jsonld` code block. Standalone `.jsonld` files and legacy `onto-schema/1` definitions in `json` blocks also work. The final `json` block in the example contains test data and does not prefill the Accounting form.

## Daily entries and monthly review

- **Duplicate and balance** an entry from Recent Transactions or Journal. The new draft omits the attachment. Use **Fill difference** in an empty amount field to fill the remainder for that currency. Before saving, a warning identifies similar transactions with the same date, total and payee. If both payees are blank, the narration must match.
- **[Monthly drafts](src/guide/en/monthly.png)** start when you open **Memo & options**, check **Suggest monthly from next month** and save the source entry. Choose a month in Bookkeeping, open a draft, review it and save. Shorter months use the last available day. Recorded months drop out of the suggestions. Uncheck the monthly option on the original entry and save to stop. You can still correct the dates of past entries. The schedule lives in ledger metadata and does not carry over to another file at year-end.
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

The [illustrated guide](docs/guide-en.png) covers 27 topics, including [household entries](src/guide/en/household.png), the [household overview](src/guide/en/household-charts.png), [shared expenses](src/guide/en/split.png), [household receipts](src/guide/en/receipt-mixed.png), receipt review, creating an ontology and checking business use with jp-tax-okf. Click any screenshot to enlarge it. The guide works offline and follows Obsidian's language setting (English or Japanese).

## Data storage and privacy

- New ledgers default to `accounting/<year>.beancount`. You can change the path when creating a file. Settings and journal templates are stored in the vault's plugin configuration. When Obsidian restores the sidebar, it uses the ledger path saved in the workspace. Unsaved forms are not restored.
- The plugin parses the selected CSV and matches rules and history on your device.
- **Decisions API** sends candidate categories to the chosen service along with the manual payee and narration, eligible CSV descriptions and payment direction, or receipt merchant and item names or narration. It does not send files, transaction history, date or amount fields to the classifier. Text in descriptions is sent as entered. This additional service is external even when reading receipts locally. Leave it off to keep processing on your device.
- The Japanese tax rule buttons contact GitHub for release details and a ZIP only when clicked. No notes or ledger data are sent. The plugin stores the installed version and file hashes in its settings to detect local edits.
- **Send and draft** passes your text, selected receipt, account names, dates and currency to the selected plugin (Local LLM Hub, LLM Hub or Gemini Helper). The plugin's configuration determines which server receives the request. Accounting does not include your transaction history or other vault files. The provider may charge for usage.

## Beancount compatibility and limitations

- To open an existing ledger, copy it into your vault and choose **Accounting: Open ledger**. The plugin expects Beancount syntax in `.beancount`, `.bean` and `.ledger` files. You can open multiple ledgers in separate tabs.
- To create a ledger for a specific fiscal year, use the four-digit starting year as its filename. With an April start, the initial accounts in `2025.beancount` open on April 1, 2025, and the fiscal year ends on March 31, 2026.
- Reports use recognized entries in the open file. The plugin preserves `include` directives but excludes the referenced files from reports. Saving preserves unedited text. Use a text editor for entries with syntax the form cannot reproduce.
- Google Sheets export is available in the [KiokuFlow edition](https://github.com/takeshy/hub-accounting).

## License

[MIT License](LICENSE)
