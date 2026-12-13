import jaHome from "./ja/home.png";
import jaSettings from "./ja/settings.png";
import jaCreate from "./ja/create.png";
import jaEntry from "./ja/entry.png";
import jaAi from "./ja/ai.png";
import jaJournal from "./ja/journal.png";
import jaMonthly from "./ja/monthly.png";
import jaTemplate from "./ja/template.png";
import jaAccount from "./ja/account.png";
import jaBalance from "./ja/balance.png";
import jaCsv from "./ja/csv.png";
import jaReports from "./ja/reports.png";
import jaComparison from "./ja/comparison.png";
import jaEmbed from "./ja/embed.png";
import jaClose from "./ja/close.png";
import enHome from "./en/home.png";
import enSettings from "./en/settings.png";
import enCreate from "./en/create.png";
import enEntry from "./en/entry.png";
import enAi from "./en/ai.png";
import enJournal from "./en/journal.png";
import enMonthly from "./en/monthly.png";
import enTemplate from "./en/template.png";
import enAccount from "./en/account.png";
import enBalance from "./en/balance.png";
import enCsv from "./en/csv.png";
import enReports from "./en/reports.png";
import enComparison from "./en/comparison.png";
import enEmbed from "./en/embed.png";
import enClose from "./en/close.png";

export interface Chapter {
  topic: string;
  heading: string;
  image: string;
  alt: string;
  steps: string[];
  tip: string;
  wide?: boolean;
}

export const chapters: Record<"ja" | "en", Chapter[]> = {
  ja: [
    {
      topic: "はじめに", heading: "帳簿を開いて最初の仕訳をつける",
      image: jaHome, alt: "帳簿管理の上部に記帳先のパス、その下に新規取引、テンプレート、勘定科目一覧、仕訳帳などのボタンが並ぶ画面。",
      steps: [
        "初めて使うときは「設定 → Accounting」で通貨と年度開始月を確認します。",
        "コマンドパレットで「Accounting: 帳簿を作成」を選びます。すでに帳簿があれば「Accounting: 帳簿を開く」を選びます。",
        "「新規取引」で仕訳を保存し、「仕訳帳」で内容を確認します。年度のボタンから別の帳簿も開けます。",
      ],
      tip: "デスクトップでは左リボンの本のアイコンで右の「帳簿管理」を開きます。ノートや PDF を開いても最後に選んだ帳簿に記帳できます。保存前に上部のパスを確認してください。モバイルの狭い画面では「帳簿管理」と「レポート」を切り替えます。",
    },
    {
      topic: "初期設定", heading: "通貨と年度の始まりを決める",
      image: jaSettings, alt: "通貨が JPY、小数点桁数が 0、保存先が accounting、年度開始月が 1 の設定例。",
      steps: [
        "「設定 → Accounting」でデフォルト通貨を選びます。一覧にない場合は「その他…」を選び、通貨コードを入力します。",
        "日付形式と小数点桁数を選び、保存ディレクトリを確認します。初期値は accounting です。空欄なら Vault 直下に保存します。",
        "年度開始月を確認して「保存」を押します。初期値は1月です。",
      ],
      tip: "新規帳簿の初期科目は通貨によって変わります。JPY では個人事業主向けの科目を用意しています。既存帳簿の通貨はファイル内の operating_currency が優先されます。",
    },
    {
      topic: "帳簿の作成と選択", heading: "年度ごとにファイルを作る",
      image: jaCreate, alt: "帳簿を作成する画面で Vault 内のパスに books/2026.bean を指定した例。", wide: true,
      steps: [
        "コマンドパレットで「Accounting: 帳簿を作成」を選びます。",
        "保存先とファイル名を確認し、「作成」を押します。例の books/2026.bean は books フォルダの 2026 年度分です。",
        "この例を試すには、練習用の円建て帳簿で「新規取引」を開き、期首の日付で借方「現金」と貸方「元入金」にそれぞれ 50000 を入力して保存します。",
        "既存の帳簿は Vault に置き、「Accounting: 帳簿を開く」から選びます。Beancount 形式の .beancount、.bean、.ledger に対応しています。",
      ],
      tip: "年度開始月が4月なら、2026.bean の初期科目は 2026 年 4 月 1 日に開設されます。過去の年度はその開始年をファイル名に使います。",
    },
    {
      topic: "仕訳の入力", heading: "文具を現金で 1,200 円買ったら",
      image: jaEntry, alt: "新規取引で借方に消耗品費 1,200 円、貸方に現金 1,200 円を入力した例。",
      steps: [
        "「新規取引」で日付を 6 月 12 日、取引先を「文具店」、摘要を「ノートとペン」にします。",
        "借方は増えた費用の「消耗品費」、貸方は減った資産の「現金」を選び、両方に 1200 と入力します。",
        "必要に応じて #office ^order-12 のようにタグとリンクをスペースで区切り、メモを入力します。",
        "「Vaultから選択」で選んだファイルは保存時に移動します。移動のチェックは初回オンで、次回から前回の選択を引き継ぎます。オフなら元の場所を参照します。「アップロード」は端末からコピーします。2026.beancount の6月分は 2026-receipts/06/ に入ります。",
        "金額が空欄の行で「差額を入力」を押すと、同じ通貨の残額が入ります。",
        "借方と貸方の合計を確認し、「保存」を押します。",
      ],
      tip: "複数の科目に分けるときは「＋ 追加」を押します。単一通貨なら金額を 1 行だけ空欄にすると残額を自動計算できます。",
    },
    {
      topic: "AI 入力と領収書", heading: "AI プラグインで仕訳案を作る",
      image: jaAi, alt: "文具代1,200円の説明を入力して領収書の画像を添付した送信前の画面。", wide: true,
      steps: [
        "同じ Vault で LLM Hub か Gemini Helper を有効にし、モデルを設定します。モバイルでは Gemini Helper を使います。帳簿管理の「AIで入力・領収書の読み取り」を押します。",
        "モデルを選び、取引を1件入力します。領収書なら「領収書を添付」で画像か PDF を選び、必要に応じて支払方法を補います。",
        "前回のモデルが利用可能なら自動で選択されます。端末の領収書は仕訳保存時に帳簿別・取引月別のフォルダへコピーします。Vault の画像や PDF のファイルメニューから始めると元のファイルを参照します。",
        "送信内容を確認し、「送信して仕訳案を作成」を押します。日付、金額、科目、税区分を確認・修正してから「保存」を押します。",
      ],
      tip: "入力文、選択したファイル、勘定科目名、日付、通貨を選択したモデルに送信します。画像・PDF の対応はモデルによって異なります。通常の仕訳入力は AI プラグインなしでも使えます。",
    },
    {
      topic: "仕訳の検索と修正", heading: "入力した仕訳を探して直す",
      image: jaJournal, alt: "仕訳帳で #office と未確定を指定した結果。文具店の仕訳に「確定する」、複製ボタン、添付ファイルのパスが表示されています。", wide: true,
      steps: [
        "「仕訳帳」を開き、期間を指定するか、検索欄に取引先・摘要・勘定科目などを入力します。",
        "タグやリンクを押して検索できます。例では #office と「未確定」で絞り込んでいます。「確定する」で更新します。添付ファイル名を押すと原本が開きます。",
        "対象の仕訳の鉛筆を押し、修正して「保存」を押します。「直近の仕訳」からも編集できます。",
        "複製ボタンから新しい仕訳を作れます。保存時に重複の確認が出たら、既存の仕訳と見比べてください。",
        "削除するときはごみ箱を押し、確認画面で「続行」を選びます。",
      ],
      tip: "編集中に帳簿が変更されたと表示されたら、最新の内容を開き直して対象の仕訳を選び直してください。",
    },
    {
      topic: "定期仕訳", heading: "毎月の家賃を候補から入力する",
      image: jaMonthly, alt: "帳簿管理で2026年7月を選び、7月5日のシェアオフィスの仕訳候補を表示した例。",
      steps: [
        "6月5日のシェアオフィス代の仕訳を開き、「翌月から毎月の定期仕訳にする」にチェックを入れて保存します。",
        "帳簿管理で「定期仕訳の候補」を開き、7月を選びます。7月5日の候補を押し、日付や金額を確認して保存します。",
        "記帳した月は候補から外れます。元の日付が31日で、対象月に31日がない場合は月末になります。",
      ],
      tip: "停止するときは元の仕訳のチェックを外して保存します。停止後も記帳済みの仕訳の日付を修正できます。定期設定は翌年度の帳簿には引き継がれません。",
    },
    {
      topic: "テンプレート", heading: "よく使う仕訳を呼び出す",
      image: jaTemplate, alt: "テンプレートの入力欄に「/売上入金 110000 デザイン制作」を入力した例。", wide: true,
      steps: [
        "「テンプレートで入力」を押し、/ を入力して候補から「売上入金」を選びます。",
        "「/売上入金 110000 デザイン制作」と入力し、「テンプレートで入力」を押します。",
        "普通預金と売上高に 110,000 円が入ります。日付、税区分、金額を確認して「保存」を押します。",
      ],
      tip: "「テンプレート」から独自の定型仕訳も作れます。倍率が 1 なら入力額そのまま、空欄なら残額を自動計算します。空欄は 1 行までです。",
    },
    {
      topic: "勘定科目", heading: "新しい費用科目を追加する",
      image: jaAccount, alt: "勘定科目種別に費用、勘定科目名に Books を指定した開設画面。",
      steps: [
        "「科目を開設」を押し、勘定科目種別で「費用」を選びます。",
        "勘定科目名に Books と入力し、最初に使う日以前の開設日を指定して「保存」を押します。帳簿には Expenses:Books と記録されます。",
        "「勘定科目一覧」で科目名を押すと、その科目の元帳を開けます。鉛筆からは名前を変更できます。",
      ],
      tip: "入力時に目的の科目が見つからないときは「全勘定科目を表示」をオンにし、取引日が開設日以降か確認してください。",
    },
    {
      topic: "残高の照合", heading: "手元の現金と帳簿を照合する",
      image: jaBalance, alt: "6 月 13 日の現金残高を 48,800 円として検証する入力例。",
      steps: [
        "6 月 12 日の取引終了後に現金を数えます。50,000 円から文具代 1,200 円を支払った例では 48,800 円です。",
        "「残高検証を追加」を押し、日付を翌日の 6 月 13 日にします。残高検証は指定日の取引が始まる前の金額を使います。",
        "「現金」を選び、金額に 48800、通貨に JPY と入力して「保存」を押します。",
      ],
      tip: "不一致のときは仕訳漏れや重複を確認します。検証する金額や日付を間違えたときは「残高検証」から対象を選んで修正できます。",
    },
    {
      topic: "CSV 入出力", heading: "銀行明細を選んで取り込む",
      image: jaCsv, alt: "重複候補の7,800円を除外し、過去の仕訳から売上高、登録ルールから旅費交通費を提案した画面。", wide: true,
      steps: [
        "「銀行CSV取込」でファイル、銀行口座、形式を選び、「次へ」を押します。一般的な銀行形式は見出しの下に日付、摘要、出金、入金の順で並べます。",
        "明細ごとに相手勘定を選びます。重複候補は選択が外れています。日付と金額を見比べ、必要な行だけを選びます。",
        "「過去の仕訳」と「登録ルール」による相手勘定の候補を確認します。「次回もこの摘要に適用」を選ぶと、次回から同じ口座・通貨・入出金の方向・摘要に対して登録した科目を優先します。",
        "摘要が空欄の明細は候補やルール登録の対象外です。カードの返金は購入と区別します。件数を確認し、「取込を実行」を押します。",
      ],
      tip: "「freee CSV出力」は帳簿と同じフォルダに、その年度の既定通貨の仕訳を出力します。例では freee_2026.csv が作成されます。",
    },
    {
      topic: "レポート", heading: "期間を絞って収支を確認する",
      image: jaReports, alt: "1 月から 6 月のダッシュボード。収益 760,000 円、費用 190,900 円、当期純利益 569,100 円。", wide: true,
      steps: [
        "「ダッシュボード」で開始日と終了日を選びます。月別グラフにポインターを合わせるか、フォーカスして左右キーで金額を確認します。",
        "上部のタブや選択欄から、資産と負債は「貸借対照表」、収益と費用は「損益計算書」、借方と貸方は「試算表」で確認します。",
        "期間ボタンで今月などを選び、貸借対照表・損益計算書・試算表の科目金額から元帳に移れます。「月別比較」では前月や前年同月と比較します。",
        "科目別には「勘定元帳」、取引先別には「補助元帳」を使います。「消費税集計」では入力した税区分ごとに集計します。",
      ],
      tip: "帳票の集計には未確定の仕訳も含みます。include で参照する別ファイルの仕訳は含みません。",
    },
    {
      topic: "月別比較", heading: "前月からの増減を科目別に確認する",
      image: jaComparison, alt: "2026年6月と5月の月別比較。当期純利益は88,600円から145,000円に増え、増減額は56,400円。", wide: true,
      steps: [
        "「月別比較」を開き、対象月と「前月」または「前年同月」を選びます。表の上にある帳簿のパスを確認します。",
        "例では6月の当期純利益が前月より56,400円増えています。5月の消耗品費はゼロなので、増減率は「—」と表示されます。",
      ],
      tip: "年度名の帳簿で対象月の仕訳が見つからない場合、同じフォルダから該当年度の同じ拡張子の帳簿を探します。",
    },
    {
      topic: "帳票の埋め込み", heading: "月次ノートに損益計算書を表示する",
      image: jaEmbed, alt: "ノートに埋め込んだ2026年6月の損益計算書。収益178,000円、費用33,000円、当期純利益145,000円。", wide: true,
      steps: [
        "ノートにバッククォートを3つ入力し、続けて accounting と書いて改行します。",
        "ledger: practice/2026.beancount と month: 2026-06 を1行ずつ書きます。パスと対象月は自分の帳簿に合わせます。",
        "次の行にバッククォートを3つ入力して閉じます。閲覧ビューで確認します。帳簿を保存すると表示が更新されます。",
      ],
      tip: "損益計算書が既定です。月末の貸借対照表ならブロック内に report: balance-sheet と書きます。試算表は trial-balance、ダッシュボードは dashboard です。",
    },
    {
      topic: "年度繰越", heading: "翌年度の帳簿を作る",
      image: jaClose, alt: "2027 年度の帳簿を作成する前の確認画面。", wide: true,
      steps: [
        "年度と残高を確認し、エラーや警告を解消します。元の帳簿をバックアップしておくと安心です。",
        "年度の横の「年度繰越」を押します。確認画面で翌年度が正しいことを確認し、「続行」を押します。",
        "同じフォルダに作成された 2027.beancount を開き、期首の仕訳を確認します。資産・負債・純資産は通貨別に繰り越し、損益は「繰越利益」に振り替えます。",
      ],
      tip: "元の帳簿は残ります。同名の翌年度ファイルがある場合は上書きされません。繰越後に前年の仕訳を直しても翌年の残高は自動更新されません。",
    },
  ],
  en: [
    {
      topic: "Getting started", heading: "Open a ledger and make your first entry",
      image: enHome, alt: "Bookkeeping panel with the selected ledger path, fiscal year, transaction buttons, account tools and journal.",
      steps: [
        "In Settings → Accounting, check your currency and the month your fiscal year starts.",
        "Open the command palette and choose Accounting: Create ledger. If you already have a ledger in your vault, choose Accounting: Open ledger.",
        "Use New Transaction to record a purchase. Open Journal to check the result. The fiscal year button opens the ledger picker.",
      ],
      tip: "On desktop, click the book icon in the left ribbon to open Bookkeeping in the right sidebar. Notes and PDFs leave the last ledger selected. Check its path at the top before saving. On narrow mobile screens, switch between Bookkeeping and Reports.",
    },
    {
      topic: "Settings", heading: "Choose a currency and fiscal year",
      image: enSettings, alt: "Settings for a JPY ledger with zero decimal places, an accounting folder and a January start.",
      steps: [
        "Choose Default Currency in Settings → Accounting. Select Other… to enter a code outside the list.",
        "Choose a date format and the number of decimal places to display. Directory starts with accounting. Clear it to use the vault root.",
        "Fiscal Year Start Month defaults to January. Choose a different month if needed and click Save.",
      ],
      tip: "New JPY ledgers come with accounts for Japanese sole proprietors. For existing ledgers, the operating_currency option in the file takes precedence.",
    },
    {
      topic: "Ledger files", heading: "Create a file for each fiscal year",
      image: enCreate, alt: "Create ledger dialog with the vault path books/2026.bean.", wide: true,
      steps: [
        "Choose Accounting: Create ledger from the command palette.",
        "Check the folder and file name, then click Create. In the example, books/2026.bean is the ledger for fiscal year 2026.",
        "To follow the example, use a practice ledger in JPY. Click New Transaction and set the date to the first day of the fiscal year. Debit Cash and credit Opening Capital for 50000 each, then click Save.",
        "To use an existing file, put it in the vault and choose Accounting: Open ledger. The plugin reads Beancount syntax in .beancount, .bean and .ledger files.",
      ],
      tip: "Name a past ledger after the year its fiscal period begins. With an April start, the accounts in 2026.bean open on April 1, 2026.",
    },
    {
      topic: "Transactions", heading: "Record a cash purchase of ¥1,200",
      image: enEntry, alt: "New transaction debiting Supplies / Consumables and crediting Cash for 1,200 yen each.",
      steps: [
        "Click New Transaction. Choose June 12, enter Pine Stationery as the payee and Notebook and pens as the narration.",
        "Debit Supplies / Consumables for the expense and credit Cash for the money spent. Enter 1200 on each side.",
        "Optionally enter space-separated tags and links such as #office ^order-12 and a memo.",
        "Choose from vault lets you move the file on save. The checkbox starts checked and remembers your last choice. Uncheck it to link the original in place. Upload copies a device file when you save. For example, June receipts for 2026.beancount go in 2026-receipts/06/.",
        "Use Fill difference on a blank amount to enter the remainder in that currency.",
        "Check that debits and credits match, then click Save.",
      ],
      tip: "Use + Add to split the transaction across accounts. For a single currency, you can leave one amount blank to calculate the remainder automatically.",
    },
    {
      topic: "AI & receipts", heading: "Draft an entry with an AI plugin",
      image: enAi, alt: "AI entry with a sample model, an attached receipt and a ¥1,200 stationery purchase ready to send.", wide: true,
      steps: [
        "Enable LLM Hub or Gemini Helper in this vault and configure a model. On mobile, use Gemini Helper. Click AI entry & receipts in the bookkeeping pane.",
        "Choose a model. Describe one transaction or click Attach receipt to select an image or PDF. Add details such as the payment method if needed.",
        "The previous model is preselected when available. Saving copies device receipts into the same folder as Upload. Start from the file menu of a vault image or PDF to link the original.",
        "Review what will be sent and click Send and draft. Check the date, amounts, accounts and tax categories, make any corrections and click Save.",
      ],
      tip: "Your text, selected file, account names, dates and currency go to the selected model. Image and PDF support depends on the model. Manual entry works without an AI plugin.",
    },
    {
      topic: "Journal", heading: "Find and correct a transaction",
      image: enJournal, alt: "Journal filtered by #office and Incomplete with a Pine Stationery entry, Mark complete button, duplicate icon and receipt link.", wide: true,
      steps: [
        "Open Journal. Set a date range or search for a payee, narration or account.",
        "Click a tag or link to search. The example filters by #office and Incomplete. Use Mark complete to update the entry. Click an attachment name to open the original.",
        "Click the pencil, edit the entry and click Save. You can also open an entry from Recent Transactions.",
        "Use Duplicate to start a new entry. Review any duplicate warning before saving.",
        "To remove an entry, click the trash button and confirm with Continue.",
      ],
      tip: "If you see a message that the ledger changed while you were editing, reopen the file and select the entry again.",
    },
    {
      topic: "Monthly drafts", heading: "Record monthly rent from a draft",
      image: enMonthly, alt: "Bookkeeping showing one July 2026 draft for Shared office on July 5.",
      steps: [
        "Open the June 5 rent entry for Shared office. Check Suggest monthly from next month and save.",
        "Expand Monthly drafts in Bookkeeping and choose July. Open the July 5 draft, check the date and amount, then save.",
        "Saved months drop out of the list. If the original date was the 31st, the draft uses the last day of shorter months.",
      ],
      tip: "To stop, uncheck the monthly option on the original entry and save. You can still correct the dates of past entries. Schedules stay in the original ledger at year-end.",
    },
    {
      topic: "Templates", heading: "Reuse a recurring transaction",
      image: enTemplate, alt: "The built-in sales receipt template with the amount 110000 and the narration Design work.", wide: true,
      steps: [
        "Click Use template and type / to see the list. Choose 売上入金, the built-in sales receipt template for JPY ledgers.",
        "Enter /売上入金 110000 Design work and click Use template.",
        "The form shows ¥110,000 in Ordinary Deposit and Sales. Check the date, tax category and amounts, then click Save.",
      ],
      tip: "Open Templates to create your own. A multiplier of 1 uses the full amount. Leave one multiplier blank to balance the entry automatically.",
    },
    {
      topic: "Accounts", heading: "Add an expense account",
      image: enAccount, alt: "Open Account form with Expenses selected and Books entered as the account name.",
      steps: [
        "Click Add account and choose Expenses as the account type.",
        "Enter Books and choose an opening date on or before the first transaction. Click Save to add Expenses:Books.",
        "Open Accounts and click an account to view its ledger. Use the pencil to rename it.",
      ],
      tip: "If you cannot find an account when recording a transaction, select Show all accounts and check the opening date.",
    },
    {
      topic: "Balance checks", heading: "Reconcile the cash on hand",
      image: enBalance, alt: "A June 13 balance check for 48,800 JPY in Cash.",
      steps: [
        "Count your cash at the end of June 12. Starting with ¥50,000 and paying ¥1,200 for stationery leaves ¥48,800.",
        "Click Add check and choose June 13. A balance check uses the amount before any transactions on the selected date.",
        "Choose Cash, enter 48800 and JPY, then click Save.",
      ],
      tip: "If the check fails, look for missing or duplicate entries. To correct the check itself, open Balance Checks and select it.",
    },
    {
      topic: "Import and export", heading: "Review a bank statement before importing",
      image: enCsv, alt: "CSV preview with the ¥7,800 duplicate unchecked, Sales suggested from history and Travel from a saved rule.", wide: true,
      steps: [
        "Click Import Bank CSV. Choose the file, account and format, then click Next. Generic Bank expects a header followed by date, description, withdrawal and deposit columns.",
        "Choose a counterpart for each row. Possible duplicates start unchecked. Compare dates and amounts before selecting the rows you want.",
        "Check suggestions from history and saved rules. Select Remember for this description to prioritize your choice for matching rows in this ledger, account, currency and direction.",
        "Blank descriptions skip suggestions and rule registration. Card refunds are matched separately from purchases. Check the count and click Import.",
      ],
      tip: "Export freee CSV writes the fiscal year's entries in the ledger's default currency to a file such as freee_2026.csv beside the ledger.",
    },
    {
      topic: "Reports", heading: "Review income and expenses for a period",
      image: enReports, alt: "January to June dashboard with income of 760,000 yen, expenses of 190,900 yen and net income of 569,100 yen.", wide: true,
      steps: [
        "Set the dates on Dashboard. Hover over a month, or focus the chart and use the arrow keys to see exact amounts.",
        "Use the tabs or report selector. Check assets and liabilities in Balance Sheet, income and expenses in Income Statement, and debits and credits in Trial Balance.",
        "Use a period shortcut, then click an account amount in Balance Sheet, Income Statement or Trial Balance to open General Ledger. Monthly comparison compares against the previous month or the same month last year.",
        "Use General Ledger for one account, Subsidiary Ledger for one payee, and Consumption Tax for a summary by tax category.",
      ],
      tip: "Reports include incomplete entries. Transactions in files referenced by include directives are excluded.",
    },
    {
      topic: "Monthly comparison", heading: "Compare income and expenses by account",
      image: enComparison, alt: "June and May 2026 side by side. Net income rose by 56,400 yen from 88,600 to 145,000.", wide: true,
      steps: [
        "Open Monthly comparison, choose a month and select Previous month or Same month last year. Check the ledger paths above the table.",
        "In this example, June net income rose by ¥56,400. May supplies were zero, so the percentage column shows a dash.",
      ],
      tip: "If a year-named ledger has no entries for the month, Accounting looks in the same folder for the corresponding fiscal year with the same file extension.",
    },
    {
      topic: "Embedded reports", heading: "Show an income statement in a monthly note",
      image: enEmbed, alt: "An embedded June 2026 income statement with ¥178,000 income, ¥33,000 expenses and ¥145,000 net income.", wide: true,
      steps: [
        "In a note, type three backticks followed by accounting and start a new line.",
        "Type ledger: practice/2026.beancount and month: 2026-06 on separate lines. Substitute your vault-relative file path and month.",
        "Close the block with three backticks on their own line. Open Reading view to check the result. The report updates when the ledger changes.",
      ],
      tip: "The default report is an income statement. Add report: balance-sheet for a month-end balance sheet. You can also use trial-balance or dashboard.",
    },
    {
      topic: "Year-end close", heading: "Create next year's ledger",
      image: enClose, alt: "Confirmation dialog for creating the fiscal year 2027 ledger.", wide: true,
      steps: [
        "Check the year and balances. Resolve ledger errors and warnings, then back up the file.",
        "Click Year-End Close beside the year. Check the proposed year and choose Continue.",
        "Review the opening entries in the new file, 2027.beancount in this example. Assets, liabilities and equity carry forward by currency. Net income goes to retained earnings.",
      ],
      tip: "The original ledger stays in place. An existing file for the next year will not be overwritten. Later edits to last year's ledger do not update the new opening entries.",
    },
  ],
};
