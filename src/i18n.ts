const translations: Record<string, Record<string, string>> = {
  en: {
    "ai.title": "AI entry & receipts",
    "ai.model": "Model",
    "ai.select": "Choose a model",
    "ai.loading": "Loading models…",
    "ai.noModels": "Set up a model in LLM Hub or Gemini Helper. On mobile, use Gemini Helper. LLM Hub local models are available on desktop.",
    "ai.description": "Describe one transaction or attach a receipt",
    "ai.example": "Paid 1,200 yen in cash for notebooks and pens on June 12",
    "ai.attach": "Attach receipt",
    "ai.remove": "Remove",
    "ai.formats": "One JPEG, PNG, WebP or PDF up to 10 MB. Choose a model that supports the file type.",
    "ai.privacy": "LLM Hub or Gemini Helper sends your text, selected file, account names, dates and currency to the selected model. Review the draft before saving.",
    "ai.generate": "Send and draft",
    "ai.generating": "Drafting…",
    "ai.readReceipt": "Read this receipt and draft one transaction.",
    "ai.fileError": "Choose a nonempty JPEG, PNG, WebP or PDF up to 10 MB.",
    "ai.invalid": "Could not read a complete entry. Add the amount and payment method, or try another model.",
    "ai.date": "Check the transaction date. It must fall within this fiscal year.",
    "ai.account": "The draft uses an unknown or inactive account. Specify an open account and try again.",
    "ai.currency": "Use the currency of this ledger and accounts that accept it.",
    "ai.failed": "The model request failed. Check the settings in LLM Hub or Gemini Helper and the file support, then try again.",
    "guide.button": "Guide",
    "guide.open": "Open user guide",
    "guide.title": "User guide",
    "guide.contents": "Topics",
    "guide.back": "Previous",
    "guide.next": "Next",
    "guide.zoom": "Enlarge screenshot",
    "settings.saved": "Settings saved.",
    "template.use": "Use template",
    "template.inputHint": "Enter /template amount and an optional narration.",
    // General
    "plugin.name": "Accounting",
    "currency": "Currency",
    "date": "Date",
    "amount": "Amount",
    "account": "Account",
    "save": "Save",
    "cancel": "Cancel",
    "delete": "Delete",
    "edit": "Edit",
    "add": "Add",
    "close": "Close",
    "search": "Search",
    "filter": "Filter",
    "export": "Export",
    "import": "Import",

    // Account types
    "account.assets": "Assets",
    "account.liabilities": "Liabilities",
    "account.income": "Income",
    "account.expenses": "Expenses",
    "account.equity": "Equity",
    "account.assets.short": "ASS",
    "account.liabilities.short": "LIA",
    "account.income.short": "INC",
    "account.expenses.short": "EXP",
    "account.equity.short": "EQU",

    // Transaction
    "fiscal.cannotClose": "Resolve ledger issues before closing the year. {0}",
    "error.invalidAmount": "Enter a valid decimal amount.",
    "txn.markers": "Tags and links",
    "txn.invalidMarkers": "Separate #tags and ^links with spaces. Use letters A–Z, digits, dots, hyphens or underscores.",
    "import.duplicate": "Possible duplicate",
    "txn.invalid": "Choose an open account for each posting and enter the transaction date.",
    "file.changed": "The ledger changed or is being saved. Reopen it and retry.",
    "settings.invalidCurrency": "Enter a currency code such as JPY or USD.",
    "txn.new": "New Transaction",
    "txn.edit": "Edit Transaction",
    "txn.payee": "Payee",
    "txn.narration": "Narration",
    "txn.flag.complete": "Complete",
    "txn.flag.incomplete": "Incomplete",
    "txn.postings": "Postings",
    "txn.addPosting": "Add Posting",
    "txn.balanced": "Balanced",
    "txn.unbalanced": "Unbalanced",
    "txn.recent": "Recent Transactions",
    "txn.note": "Memo",
    "txn.document": "Attachment",
    "txn.documentPlaceholder": "receipt.pdf or file path",

    // Reports
    "pane.entry": "Bookkeeping",
    "pane.reports": "Reports",
    "report.select": "Select report",
    "dashboard.month": "{0}",
    "dashboard.empty": "No transactions in this period.",
    "tools.accounts": "Add account",
    "tools.balance": "Add check",
    "tools.templates": "Templates",
    "tools.data": "Import & export",
    "report.dashboard": "Dashboard",
    "report.journal": "Journal",
    "report.balanceSheet": "Balance Sheet",
    "report.incomeStatement": "Income Statement",
    "report.trialBalance": "Trial Balance",
    "report.period": "Period",
    "report.total": "Total",
    "report.netIncome": "Net Income",

    // Dashboard
    "dashboard.netWorth": "Net Worth",
    "dashboard.incomeExpenses": "Income vs Expenses",
    "dashboard.netWorthTrend": "Net Worth Trend",
    "dashboard.expenseBreakdown": "Expense Breakdown",

    // Accounts
    "accounts.open": "Open Account",
    "accounts.close": "Close Account",
    "accounts.name": "Account Name",
    "accounts.type": "Account Type",
    "accounts.list": "Accounts",

    // Balance assertions
    "balance.new": "Add Balance Check",
    "balance.edit": "Edit Balance Check",
    "balance.list": "Balance Checks",
    "balance.empty": "No balance checks",

    // File
    "file.new": "New Ledger",
    "file.open": "Open",
    "file.save": "Save",
    "file.export": "Export as Beancount",

    // Settings
    "settings.defaultCurrency": "Default Currency",
    "settings.dateFormat": "Date Format",
    "settings.decimalPlaces": "Decimal Places",

    // Table
    "table.debit": "Debit",
    "table.credit": "Credit",

    // Misc
    "filter.from": "From",
    "filter.to": "To",
    "txn.empty": "No transactions",
    "txn.showAllAccounts": "Show all accounts",
    "settings.title": "Settings",
    "settings.directory": "Directory",
    "settings.fiscalYearStart": "Fiscal Year Start Month",
    "reset": "Reset",
    "fiscal.year": "FY{0}",
    "fiscal.carryForward": "Year-End Close",
    "fiscal.carryForwardConfirm": "Close current year and create FY{0}?",
    "fiscal.switchYear": "Switch Year",

    // Tax categories
    "tax.category": "Tax Category",
    "tax.taxable_10": "Taxable (10%)",
    "tax.taxable_8": "Taxable (8%)",
    "tax.exempt": "Exempt",
    "tax.non_taxable": "Non-taxable",
    "tax.tax_free": "Tax-free",
    "tax.none": "None",

    // General & subsidiary ledger
    "report.generalLedger": "General Ledger",
    "report.subsidiaryLedger": "Subsidiary Ledger",
    "ledger.selectAccount": "Select account",
    "ledger.selectPayee": "Select payee",
    "ledger.counterpart": "Counterpart",
    "ledger.openingBalance": "Opening Balance",
    "ledger.closingBalance": "Closing Balance",
    "ledger.noPayees": "No payees found",
    "ledger.noEntries": "No entries",
    "ledger.balance": "Balance",

    // Consumption tax report
    "report.consumptionTax": "Consumption Tax",
    "tax.sales": "Sales",
    "tax.purchases": "Purchases",
    "tax.taxAmount": "Tax Amount",
    "tax.netAmount": "Net Amount",
    "tax.totalTax": "Total Tax",
    "tax.netPayable": "Net Tax Payable",
    "tax.rate10": "Standard Rate (10%)",
    "tax.rate8": "Reduced Rate (8%)",

    // Ledger template
    "template.default": "Default",
    "template.japan_sole_proprietor": "Japan - Sole Proprietor",
    "template.select": "Account Template",

    // freee
    "export.freeeCSV": "Export freee CSV",
    "export.exporting": "Exporting...",
    "export.freeeSuccess": "Created {0}",
    "export.noTransactions": "No transactions to export for this fiscal year",

    // CSV Import
    "import.csv": "Import Bank CSV",
    "import.selectFile": "Select CSV File",
    "import.bankAccount": "Bank Account",
    "import.format": "Format",
    "import.preview": "Preview",
    "import.confirm": "Import",
    "import.rowCount": "{0} of {1} rows selected",
    "import.noData": "No data found in file",
    "import.importSuccess": "Imported {0} transactions",
    "import.counterpart": "Counterpart",
    "import.chooseCounterpart": "Choose account…",
    "import.withdrawal": "Withdrawal",
    "import.deposit": "Deposit",
    "import.selectAll": "Select All",
    "import.deselectAll": "Deselect All",
    "import.next": "Next",
    "import.back": "Back",
    "import.preset.generic": "Generic Bank",
    "import.preset.yucho": "Japan Post Bank",
    "import.preset.mufg": "MUFG Bank",
    "import.preset.smbc": "SMBC",
    "import.preset.mizuho": "Mizuho Bank",
    "import.preset.rakuten": "Rakuten Bank",
    "import.preset.creditcard": "Credit Card",

    // Japanese account display names
    "account.Assets:Cash": "Cash",
    "account.Assets:OrdinaryDeposit": "Ordinary Deposit",
    "account.Assets:AccountsReceivable": "Accounts Receivable",
    "account.Liabilities:AccountsPayable": "Accounts Payable",
    "account.Liabilities:AccruedLiabilities": "Accrued Liabilities",
    "account.Liabilities:WithholdingTax": "Withholding Tax",
    "account.Liabilities:Borrowings": "Borrowings",
    "account.Income:Sales": "Sales",
    "account.Income:OtherIncome": "Other Income",
    "account.Expenses:Purchases": "Purchases / COGS",
    "account.Expenses:Salary": "Salary / Wages",
    "account.Expenses:Outsourcing": "Outsourcing",
    "account.Expenses:Rent": "Rent",
    "account.Expenses:Utilities": "Utilities",
    "account.Expenses:Travel": "Travel / Transportation",
    "account.Expenses:Communication": "Communication",
    "account.Expenses:Advertising": "Advertising",
    "account.Expenses:Entertainment": "Entertainment",
    "account.Expenses:Insurance": "Insurance",
    "account.Expenses:Repairs": "Repairs",
    "account.Expenses:Supplies": "Supplies / Consumables",
    "account.Expenses:Depreciation": "Depreciation",
    "account.Expenses:Welfare": "Welfare / Benefits",
    "account.Expenses:PackagingShipping": "Packaging & Shipping",
    "account.Expenses:TaxesDues": "Taxes & Dues",
    "account.Expenses:Fees": "Professional Fees",
    "account.Expenses:Interest": "Interest",
    "account.Expenses:Miscellaneous": "Miscellaneous",
    "account.Equity:OpeningCapital": "Opening Capital",
    "account.Equity:OwnerDraw": "Owner Draw",
    "account.Equity:OwnerContribution": "Owner Contribution",
    "account.Equity:RetainedEarnings": "Retained Earnings",

    // Templates
    "template.title": "Templates",
    "template.new": "New Template",
    "template.edit": "Edit Template",
    "template.name": "Command Name",
    "template.description": "Description",
    "template.narration": "Default Narration",
    "template.payee": "Default Payee",
    "template.multiplier": "Multiplier",
    "template.auto": "Auto",
    "template.postings": "Postings",
    "template.addPosting": "Add Posting",
    "template.success": "Transaction registered from template.",
    "template.error.noLedger": "Error: No ledger loaded. Please open or create a ledger first.",
    "template.error.usage": "Usage:",
    "template.error.unbalanced": "Error: Template produced an unbalanced transaction.",
    "template.error.deleted": "Error: This template has been deleted or renamed.",
    "template.error.duplicateName": "A template with this command name already exists.",
    "template.error.minPostings": "At least 2 postings with accounts are required.",
    "template.error.multiAuto": "Only one auto-balance posting (empty multiplier) is allowed.",
    "template.resetDefaults": "Reset to Defaults",
    "template.resetConfirm": "Reset all templates to defaults? Custom templates will be lost.",

    // AI input

    // Placeholder
    "accounts.nameExample": "Bank:Checking",

    // Errors
    "error.unbalanced": "Transaction is not balanced",
    "error.noAccount": "Account does not exist",
    "error.accountClosed": "Account is closed",
    "error.duplicateAccount": "Account already exists",
    "error.parseError": "Parse error",
    "error.balanceAssertion": "Balance check failed for {0} on {1}: expected {2} {3}, actual {4} {3}",

    // Rename
    "rename": "Rename",
    "rename.account": "Rename Account",
    "rename.tag": "Rename Tag",
    "rename.link": "Rename Link",
    "rename.currency": "Rename Currency",
    "rename.newName": "New Name",
    "rename.confirm": "Rename \"{0}\" to \"{1}\"? ({2} occurrences)",
    "rename.success": "Renamed {0} occurrences",
    "rename.error.invalid": "Invalid name format",

    // Completion
    "completion.suggestions": "Suggestions",

    // Hover
    "hover.opened": "Opened",
    "hover.closed": "Closed",
    "hover.currencies": "Currencies",
    "hover.latestPrice": "Latest Price",
    "hover.noPrice": "No price recorded",

    // Diagnostics
    "diagnostics.title": "Diagnostics",
    "diagnostics.errors": "{0} error(s)",
    "diagnostics.warnings": "{0} warning(s)",
    "diagnostics.noIssues": "No issues",
    "diagnostics.more": "...and {0} more",
    "diagnostics.line": "Line {0}:",
    "diagnostics.severity.error": "ERROR",
    "diagnostics.severity.warning": "WARNING",
    "diagnostics.severity.info": "INFO",
  },
  ja: {
    "ai.title": "AIで入力・領収書の読み取り",
    "ai.model": "モデル",
    "ai.select": "モデルを選択",
    "ai.loading": "モデルを取得中…",
    "ai.noModels": "LLM Hub か Gemini Helper でモデルを設定してください。モバイルでは Gemini Helper を使います。LLM Hub のローカルモデルはデスクトップで選べます。",
    "ai.description": "取引を1件入力するか、領収書を添付してください",
    "ai.example": "6月12日に文具店でノートとペンを現金で1,200円購入",
    "ai.attach": "領収書を添付",
    "ai.remove": "取り外す",
    "ai.formats": "JPEG・PNG・WebP・PDF のいずれか1点、10 MB まで。添付形式に対応したモデルを選んでください。",
    "ai.privacy": "LLM Hub または Gemini Helper を通じて、入力文・選択したファイル・勘定科目名・日付・通貨を選択したモデルに送信します。仕訳案は内容を確認してから保存してください。",
    "ai.generate": "送信して仕訳案を作成",
    "ai.generating": "作成中…",
    "ai.readReceipt": "この領収書から仕訳案を1件作成してください。",
    "ai.fileError": "空でない10 MB 以下の JPEG・PNG・WebP・PDF を選んでください。",
    "ai.invalid": "仕訳を読み取れませんでした。金額や支払方法を補うか、モデルを変更してください。",
    "ai.date": "日付を確認し、この帳簿の年度内の取引を指定してください。",
    "ai.account": "存在しない科目か取引日に使えない科目が含まれます。使える科目を指定して再試行してください。",
    "ai.currency": "帳簿の通貨と、その通貨で使える勘定科目を指定してください。",
    "ai.failed": "送信に失敗しました。LLM Hub または Gemini Helper の設定と、モデルの対応形式を確認してください。",
    "guide.button": "使い方",
    "guide.open": "使い方ガイドを開く",
    "guide.title": "使い方ガイド",
    "guide.contents": "目次",
    "guide.back": "前へ",
    "guide.next": "次へ",
    "guide.zoom": "画面を拡大",
    "settings.saved": "設定を保存しました。",
    "template.use": "テンプレートで入力",
    "template.inputHint": "「/テンプレート名 金額 摘要」の形式で入力してください。",
    // General
    "plugin.name": "会計",
    "currency": "通貨",
    "date": "日付",
    "amount": "金額",
    "account": "勘定科目",
    "save": "保存",
    "cancel": "キャンセル",
    "delete": "削除",
    "edit": "編集",
    "add": "追加",
    "close": "閉じる",
    "search": "検索",
    "filter": "フィルター",
    "export": "エクスポート",
    "import": "インポート",

    // Account types
    "account.assets": "資産",
    "account.liabilities": "負債",
    "account.income": "収益",
    "account.expenses": "費用",
    "account.equity": "純資産",
    "account.assets.short": "資産",
    "account.liabilities.short": "負債",
    "account.income.short": "収益",
    "account.expenses.short": "費用",
    "account.equity.short": "純資",

    // Transaction
    "fiscal.cannotClose": "帳簿の問題を解消してから年度繰越してください。{0}",
    "error.invalidAmount": "金額を整数または小数で入力してください。",
    "txn.markers": "タグとリンク",
    "txn.invalidMarkers": "#タグ と ^リンク は半角英数字、ピリオド、ハイフン、アンダースコアで入力し、スペースで区切ってください。",
    "import.duplicate": "重複の可能性",
    "txn.invalid": "日付と、その日に使用できる勘定科目を指定してください。",
    "file.changed": "帳簿が変更されたか、保存中です。開き直して再試行してください。",
    "settings.invalidCurrency": "JPY や USD などの通貨コードを入力してください。",
    "txn.new": "新規取引",
    "txn.edit": "取引を編集",
    "txn.payee": "取引先",
    "txn.narration": "摘要",
    "txn.flag.complete": "確定",
    "txn.flag.incomplete": "未確定",
    "txn.postings": "仕訳",
    "txn.addPosting": "仕訳追加",
    "txn.balanced": "貸借一致",
    "txn.unbalanced": "貸借不一致",
    "txn.recent": "直近の仕訳",
    "txn.note": "メモ",
    "txn.document": "添付ファイル",
    "txn.documentPlaceholder": "receipt.pdf またはファイルパス",

    // Reports
    "pane.entry": "帳簿管理",
    "pane.reports": "レポート",
    "report.select": "レポートを選択",
    "dashboard.month": "{0}月",
    "dashboard.empty": "この期間に取引はありません。",
    "tools.accounts": "科目を開設",
    "tools.balance": "残高検証を追加",
    "tools.templates": "テンプレート",
    "tools.data": "データ入出力",
    "report.dashboard": "ダッシュボード",
    "report.journal": "仕訳帳",
    "report.balanceSheet": "貸借対照表",
    "report.incomeStatement": "損益計算書",
    "report.trialBalance": "試算表",
    "report.period": "期間",
    "report.total": "合計",
    "report.netIncome": "当期純利益",

    // Dashboard
    "dashboard.netWorth": "純資産",
    "dashboard.incomeExpenses": "月別の収益と費用",
    "dashboard.netWorthTrend": "純資産推移",
    "dashboard.expenseBreakdown": "費用内訳",

    // Accounts
    "accounts.open": "勘定科目を開設",
    "accounts.close": "勘定科目を閉鎖",
    "accounts.name": "勘定科目名",
    "accounts.type": "勘定科目種別",
    "accounts.list": "勘定科目一覧",

    // Balance assertions
    "balance.new": "残高検証を追加",
    "balance.edit": "残高検証を編集",
    "balance.list": "残高検証",
    "balance.empty": "残高検証はありません",

    // File
    "file.new": "新規帳簿",
    "file.open": "開く",
    "file.save": "保存",
    "file.export": "Beancount形式でエクスポート",

    // Settings
    "settings.defaultCurrency": "デフォルト通貨",
    "settings.dateFormat": "日付形式",
    "settings.decimalPlaces": "小数点桁数",

    // Table
    "table.debit": "借方",
    "table.credit": "貸方",

    // Misc
    "filter.from": "開始",
    "filter.to": "終了",
    "txn.empty": "取引がありません",
    "txn.showAllAccounts": "全勘定科目を表示",
    "settings.title": "設定",
    "settings.directory": "保存ディレクトリ",
    "settings.fiscalYearStart": "年度開始月",
    "reset": "リセット",
    "fiscal.year": "{0}年度",
    "fiscal.carryForward": "年度繰越",
    "fiscal.carryForwardConfirm": "現在の年度を閉じて{0}年度を作成しますか？",
    "fiscal.switchYear": "年度切替",

    // Tax categories
    "tax.category": "税区分",
    "tax.taxable_10": "課税（10%）",
    "tax.taxable_8": "課税（8%軽減）",
    "tax.exempt": "非課税",
    "tax.non_taxable": "不課税",
    "tax.tax_free": "免税",
    "tax.none": "なし",

    // General & subsidiary ledger
    "report.generalLedger": "勘定元帳",
    "report.subsidiaryLedger": "補助元帳",
    "ledger.selectAccount": "勘定科目を選択",
    "ledger.selectPayee": "取引先を選択",
    "ledger.counterpart": "相手科目",
    "ledger.openingBalance": "前期繰越",
    "ledger.closingBalance": "次期繰越",
    "ledger.noPayees": "取引先がありません",
    "ledger.noEntries": "明細がありません",
    "ledger.balance": "残高",

    // Consumption tax report
    "report.consumptionTax": "消費税集計",
    "tax.sales": "売上",
    "tax.purchases": "仕入・経費",
    "tax.taxAmount": "消費税額",
    "tax.netAmount": "税抜金額",
    "tax.totalTax": "消費税合計",
    "tax.netPayable": "納付消費税額",
    "tax.rate10": "標準税率（10%）",
    "tax.rate8": "軽減税率（8%）",

    // Ledger template
    "template.default": "標準",
    "template.japan_sole_proprietor": "個人事業主（青色申告）",
    "template.select": "勘定科目テンプレート",

    // freee
    "export.freeeCSV": "freee CSV出力",
    "export.exporting": "出力中...",
    "export.freeeSuccess": "{0} を作成しました",
    "export.noTransactions": "この年度に出力対象の取引がありません",

    // CSV Import
    "import.csv": "銀行CSV取込",
    "import.selectFile": "CSVファイルを選択",
    "import.bankAccount": "銀行口座",
    "import.format": "形式",
    "import.preview": "プレビュー",
    "import.confirm": "取込を実行",
    "import.rowCount": "{1}件中{0}件を取込",
    "import.noData": "データが見つかりません",
    "import.importSuccess": "{0}件の取引を取り込みました",
    "import.counterpart": "相手勘定",
    "import.chooseCounterpart": "勘定科目を選択…",
    "import.withdrawal": "出金",
    "import.deposit": "入金",
    "import.selectAll": "すべて選択",
    "import.deselectAll": "すべて解除",
    "import.next": "次へ",
    "import.back": "戻る",
    "import.preset.generic": "一般的な銀行",
    "import.preset.yucho": "ゆうちょ銀行",
    "import.preset.mufg": "三菱UFJ銀行",
    "import.preset.smbc": "三井住友銀行",
    "import.preset.mizuho": "みずほ銀行",
    "import.preset.rakuten": "楽天銀行",
    "import.preset.creditcard": "クレジットカード明細",

    // Default template account names
    "account.Assets:Bank": "銀行預金",
    "account.Liabilities:CreditCard": "クレジットカード",
    "account.Income:Salary": "給与",
    "account.Expenses:Food": "食費",
    "account.Expenses:Transport": "交通費",
    "account.Expenses:Housing": "住居費",
    "account.Expenses:Other": "その他",
    "account.Equity:Opening-Balances": "開始残高",

    // Japanese template account names
    "account.Assets:Cash": "現金",
    "account.Assets:OrdinaryDeposit": "普通預金",
    "account.Assets:AccountsReceivable": "売掛金",
    "account.Liabilities:AccountsPayable": "買掛金",
    "account.Liabilities:AccruedLiabilities": "未払金",
    "account.Liabilities:WithholdingTax": "源泉所得税",
    "account.Liabilities:Borrowings": "借入金",
    "account.Income:Sales": "売上高",
    "account.Income:OtherIncome": "雑収入",
    "account.Expenses:Purchases": "仕入高",
    "account.Expenses:Salary": "給料賃金",
    "account.Expenses:Outsourcing": "外注工賃",
    "account.Expenses:Rent": "地代家賃",
    "account.Expenses:Utilities": "水道光熱費",
    "account.Expenses:Travel": "旅費交通費",
    "account.Expenses:Communication": "通信費",
    "account.Expenses:Advertising": "広告宣伝費",
    "account.Expenses:Entertainment": "接待交際費",
    "account.Expenses:Insurance": "損害保険料",
    "account.Expenses:Repairs": "修繕費",
    "account.Expenses:Supplies": "消耗品費",
    "account.Expenses:Depreciation": "減価償却費",
    "account.Expenses:Welfare": "福利厚生費",
    "account.Expenses:PackagingShipping": "荷造運賃",
    "account.Expenses:TaxesDues": "租税公課",
    "account.Expenses:Fees": "支払手数料",
    "account.Expenses:Interest": "利子割引料",
    "account.Expenses:Miscellaneous": "雑費",
    "account.Equity:OpeningCapital": "元入金",
    "account.Equity:OwnerDraw": "事業主貸",
    "account.Equity:OwnerContribution": "事業主借",
    "account.Equity:RetainedEarnings": "繰越利益",

    // Templates
    "template.title": "定型仕訳テンプレート",
    "template.new": "新規テンプレート",
    "template.edit": "テンプレート編集",
    "template.name": "コマンド名",
    "template.description": "説明",
    "template.narration": "摘要（デフォルト）",
    "template.payee": "取引先（デフォルト）",
    "template.multiplier": "倍率",
    "template.auto": "自動",
    "template.postings": "仕訳明細",
    "template.addPosting": "明細追加",
    "template.success": "テンプレートから仕訳を登録しました。",
    "template.error.noLedger": "エラー: 帳簿が読み込まれていません。帳簿を開くか新規作成してください。",
    "template.error.usage": "使い方:",
    "template.error.unbalanced": "エラー: テンプレートから生成した仕訳の貸借が一致しません。",
    "template.error.deleted": "エラー: このテンプレートは削除または名前変更されています。",
    "template.error.duplicateName": "同じコマンド名のテンプレートが既に存在します。",
    "template.error.minPostings": "勘定科目が設定された仕訳明細が2件以上必要です。",
    "template.error.multiAuto": "自動計算（倍率が空）の明細は1件までです。",
    "template.resetDefaults": "初期値に戻す",
    "template.resetConfirm": "すべてのテンプレートを初期値に戻しますか？カスタムテンプレートは失われます。",

    // AI input

    // Placeholder
    "accounts.nameExample": "普通預金",

    // Errors
    "error.unbalanced": "取引の貸借が一致しません",
    "error.noAccount": "勘定科目が存在しません",
    "error.accountClosed": "勘定科目は閉鎖されています",
    "error.duplicateAccount": "勘定科目は既に存在します",
    "error.parseError": "解析エラー",
    "error.balanceAssertion": "{1} の {0} 残高チェックに失敗: 期待値 {2} {3}、実残高 {4} {3}",

    // Rename
    "rename": "名前変更",
    "rename.account": "勘定科目名を変更",
    "rename.tag": "タグ名を変更",
    "rename.link": "リンク名を変更",
    "rename.currency": "通貨名を変更",
    "rename.newName": "新しい名前",
    "rename.confirm": "「{0}」を「{1}」に変更しますか？（{2}箇所）",
    "rename.success": "{0}箇所を変更しました",
    "rename.error.invalid": "無効な名前形式です",

    // Completion
    "completion.suggestions": "候補",

    // Hover
    "hover.opened": "開設日",
    "hover.closed": "閉鎖日",
    "hover.currencies": "通貨",
    "hover.latestPrice": "最新レート",
    "hover.noPrice": "価格記録なし",

    // Diagnostics
    "diagnostics.title": "診断",
    "diagnostics.errors": "{0}件のエラー",
    "diagnostics.warnings": "{0}件の警告",
    "diagnostics.noIssues": "問題なし",
    "diagnostics.more": "ほか{0}件",
    "diagnostics.line": "{0}行目:",
    "diagnostics.severity.error": "エラー",
    "diagnostics.severity.warning": "警告",
    "diagnostics.severity.info": "情報",
  },
};

let currentLang: "en" | "ja" = "en";

export function getLanguage() {
  return currentLang;
}

export function setLanguage(lang: string): void {
  currentLang = lang.startsWith("ja") ? "ja" : "en";
}

export function t(key: string): string {
  return translations[currentLang]?.[key] ?? translations["en"]?.[key] ?? key;
}

/** Translate with placeholder substitution: {0}, {1}, ... */
export function tFormat(key: string, ...args: (string | number)[]): string {
  let result = t(key);
  args.forEach((arg, i) => {
    result = result.split(`{${i}}`).join(String(arg));
  });
  return result;
}

/** Translate an account name for display. Falls back to the raw name. */
export function tAccount(name: string): string {
  const translated = translations[currentLang]?.[`account.${name}`];
  if (translated) return translated;
  return name;
}
