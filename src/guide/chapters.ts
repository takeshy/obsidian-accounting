import jaHome from "./ja/home.png";
import jaSettings from "./ja/settings.png";
import jaCreate from "./ja/create.png";
import jaEntry from "./ja/entry.png";
import jaHousehold from "./ja/household.png";
import jaHouseholdCharts from "./ja/household-charts.png";
import jaHouseholdComparison from "./ja/household-comparison.png";
import jaTags from "./ja/tags.png";
import jaSplit from "./ja/split.png";
import jaAi from "./ja/ai.png";
import jaReview from "./ja/review.png";
import jaMixedReceipt from "./ja/receipt-mixed.png";
import jaDecisions from "./ja/decisions.png";
import jaShare from "./ja/share.png";
import jaOntology from "./ja/ontology.png";
import jaRuleCheck from "./ja/rule-check.png";
import jaJpTax from "./ja/jp-tax.png";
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
import enHousehold from "./en/household.png";
import enHouseholdCharts from "./en/household-charts.png";
import enHouseholdComparison from "./en/household-comparison.png";
import enTags from "./en/tags.png";
import enSplit from "./en/split.png";
import enAi from "./en/ai.png";
import enReview from "./en/review.png";
import enMixedReceipt from "./en/receipt-mixed.png";
import enDecisions from "./en/decisions.png";
import enShare from "./en/share.png";
import enOntology from "./en/ontology.png";
import enRuleCheck from "./en/rule-check.png";
import enJpTax from "./en/jp-tax.png";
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
        "「新規取引」で仕訳を保存し、「仕訳帳」で内容を確認します。「個人事業の税務ルール」は帳簿管理の下部、「データ入出力」のすぐ上にあります。",
      ],
      tip: "本のアイコンか「Accounting: 帳簿管理を開く」で右サイドバーを開きます。スマホでは右端から左にスワイプして「帳簿管理」を選べます。ノートや PDF を開いても記帳先は変わりません。保存前に上部のパスを確認してください。",
    },
    {
      topic: "初期設定", heading: "通貨と年度の始まりを決める",
      image: jaSettings, alt: "青色申告を「はい」、従業員数を0人とした事業者設定と、税務判定・更新のボタン。",
      steps: [
        "「設定 → Accounting」でデフォルト通貨を選びます。一覧にない場合は「その他…」を選び、通貨コードを入力します。",
        "日付形式と小数点桁数を選び、保存ディレクトリを確認します。初期値は accounting です。空欄なら Vault 直下に保存します。",
        "年度開始月を確認して「保存」を押します。初期値は1月です。",
        "任意で「事業者設定」を開き、青色申告の有無、従業員数を入力して「保存」を押します。この Vault での初期値です。未設定にも戻せます。",
      ],
      tip: "新規帳簿の初期科目は帳簿の種類で決まります。JPY の初期選択は「事業用（個人事業主）」です。既存帳簿の通貨はファイル内の operating_currency が優先されます。",
    },
    {
      topic: "帳簿の作成と選択", heading: "年度ごとにファイルを作る",
      image: jaCreate, alt: "帳簿を作成する画面で Vault 内のパスに books/2026.bean を指定した例。", wide: true,
      steps: [
        "コマンドパレットで「Accounting: 帳簿を作成」を選びます。",
        "「事業用（個人事業主）」と「家計簿」は別々に作成します。家計簿の「新規取引」では支出・収入・振替を選び、金額を1回入力します。",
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
        "「タグとリンク」には #事務用品 ^order-12 のようにスペースで区切って入力します。メモ、定期仕訳、未確定、全科目表示は「メモ・その他の設定」で指定します。",
        "「添付ファイル」を開きます。「Vaultから選択」で選んだファイルは保存時に移動します。移動のチェックは初回オンで、次回から前回の選択を引き継ぎます。オフなら元の場所を参照します。「アップロード」は端末からコピーします。2026.beancount の6月分は 2026-receipts/06/ に入ります。",
        "金額が空欄の行で「差額を入力」を押すと、同じ通貨の残額が入ります。",
        "借方と貸方の合計を確認し「保存」を押します。新規取引の「保存して次へ」は日付だけを残し、次の入力を始めます。",
      ],
      tip: "複数の科目に分けるときは「＋ 追加」を押します。単一通貨なら金額を 1 行だけ空欄にすると残額を自動計算できます。",
    },
    {
      topic: "家計簿", heading: "食費や給与を家計簿につける",
      image: jaHousehold, alt: "家計簿の支出で、食費1,500円を現金で支払う例。",
      steps: [
        "「帳簿を作成」で「家計簿」を選びます。保存先の例は accounting/household/2026.beancount です。",
        "「新規取引 → 支出」を選び、金額に1500、費目に「食費」、支払元に「現金」を指定します。レストランでの食事なら「#外食」を押して保存します。",
        "給与の受け取りは「収入」で費目と入金先を選びます。カード代金の引き落としは「振替」で支払元を銀行預金、入金先をクレジットカードにします。",
      ],
      tip: "事業用の帳簿も開いているときは、タブで記帳先を切り替えます。年度繰越はそれぞれの帳簿で行います。",
    },
    {
      topic: "家計の概要", heading: "今月の収支と外食費の推移を見る",
      image: jaHouseholdCharts, alt: "12月の収入265,000円、支出170,600円、収支94,400円、貯蓄率35.6%。食費を選び、外食14,400円の累計を表示。", wide: true,
      steps: [
        "家計簿で「家計の概要」を開きます。最初は今日までに記帳した直近の月が表示されます。矢印で前後の月に移動できます。",
        "「費目別の支出」で食費を選びます。タグ別の内訳で #外食 を押すと、日付、取引先、金額がわかります。複数タグの取引は先頭のタグに含めます。",
        "「純資産の推移」のリストで食費の累計や #外食 の累計に切り替えます。グラフにポインターを合わせるか、グラフを選んで左右キーで日ごとの金額を確認します。",
        "「今年度」など複数月の期間を選ぶと、月別の収入と支出を比較できます。タグのグラフも月ごとの金額に変わります。",
      ],
      tip: "貯蓄率は（収入 − 支出）÷ 収入の百分率です。口座間の振替やカード代金の引き落としは支出に含めません。",
    },
    {
      topic: "前月比・前年度比", heading: "食費が増えた理由を調べる",
      image: jaHouseholdComparison, alt: "家計の概要で前月比を選択。支出は前月より5,300円減少。食費の外食に絞ったグラフに前月の累計を破線で表示。", wide: true,
      steps: [
        "家計の概要で「前月比」か「前年同月比」を選びます。月の途中なら「今日までの実績で比較」をオンにすると、比較先も同じ日付までになります。",
        "「費目・タグ別の増減」を開き、「食費」を押します。例では外食が9,600円から14,400円に増えています。複数タグの取引は先頭のタグで比較します。",
        "推移のリストから食費の #外食 を選ぶと、比較先が破線で表示されます。「今年度」を押すと前年度の月別推移と比較できます。",
        "家計簿の「期間比較」では、基準月を選び「前年度と比較（通年）」にすると、その月が属する年度と前年度を科目別に比べられます。",
      ],
      tip: "年度ごとの帳簿は同じフォルダで 2025.beancount、2026.beancount のようにそろえます。比較先が見つからない場合は増減を表示しません。",
    },
    {
      topic: "タグ別集計", heading: "食費のうち外食にいくら使ったかを見る",
      image: jaTags, alt: "食費5,900円の内訳。自炊3,000円、外食2,400円、カフェ500円で、外食の明細を表示。", wide: true,
      steps: [
        "費目は「食費」のまま、食材の購入には #自炊、飲食店での食事には #外食 を付けます。「タグとリンク」の下の候補を押すか、文字を入力して候補を絞り、矢印キーと Enter で選びます。",
        "「タグ別集計」を開き、期間と「支出 → 食費」を選びます。タグごとに金額、割合、件数が表示されます。「#外食」を押すと日付や取引先を確認できます。",
        "「#外食 #家族」のように複数のタグがある取引は、それぞれのタグに含まれます。用途別に合計を合わせるには、用途を先に入力し「先頭のタグだけで集計する」にチェックを入れます。",
      ],
      tip: "「タグとリンク」は取引全体に付きます。家計簿で食費と日用品費を分けたときは、食費の「この行のタグ」で食費だけに #自炊 などを付けられます。",
    },
    {
      topic: "家事按分の記帳", heading: "共通の支払いを事業と家計に分ける",
      image: jaSplit, alt: "通信費10,001円の事業割合を30%に指定し、事業分3,000円、家計分7,001円を表示。",
      steps: [
        "円建ての事業帳簿で「新規取引 → 家事按分」を選びます。費用科目を選び、支払総額と事業割合を入力します。事業分の1円未満を切り捨て、残りを家計分にします。",
        "支払元と実際に使った口座を選びます。事業から払うと家計分を事業主貸に、家計から払うと事業分を事業主借に記帳します。",
        "同年度の円建て家計簿と費目を選び、両方のパスを確認して「両方に保存」を押します。事業帳簿だけに保存することもできます。",
      ],
      tip: "修正や削除は事業側の仕訳帳から行います。同じ費用科目の前回の割合と根拠を再利用できます。",
    },
    {
      topic: "Decisions API", heading: "科目と食費のタグを提案してもらう",
      image: jaDecisions, alt: "ラーメンの昼食に対し、OpenRouter の Jev が食費と #外食 を提案した例。",
      steps: [
        "LLM Hub で Gemini・OpenRouter・TypeSafe のいずれか、または Gemini Helper で Gemini を設定します。「設定 → Accounting → Decisions API」で、表示された判定モデルと連携先を確認して選び、「保存」を押します。Accounting にキーを入力する必要はありません。",
        "「新規取引」で取引先か摘要を入力し、送信先を確認して「送信して科目を提案」を押します。例では「食費 #外食」を適用し、金額と支払元を確認してから保存します。",
        "「銀行CSV取込」では、未分類の明細を20件ずつ送れます。重複候補や、履歴・ルール・手入力で科目を選んだ行は対象外です。提案を修正してから取り込めます。",
        "レシートは画像対応モデルで読み取ります。追加の判定を有効にすると、読み取った店名・品名または摘要と科目候補を判定サービスに送ります。送信前にチェックを外すとその回は追加判定を省きます。",
      ],
      tip: "初期設定はオフです。手入力とCSVではチャットモデルを使いません。判定サービスの利用料がかかる場合があります。選択した連携先が使えない間は追加判定を停止します。",
    },
    {
      topic: "AI 入力と領収書", heading: "AI プラグインで仕訳案を作る",
      image: jaAi, alt: "Local LLM Hub の画像対応モデルを選び、支払方法と領収書の画像を指定した送信前の画面。", wide: true,
      steps: [
        "同じ Vault で Local LLM Hub、LLM Hub、Gemini Helper のいずれかを有効にします。モバイルでは Gemini Helper を使います。",
        "Local LLM Hub を使う場合は Ollama や LM Studio のサーバーを起動し、接続先とモデルを設定します。帳簿管理の「AIで入力・領収書の読み取り」でモデルを選び、送信先のプラグイン名を確認します。",
        "「文具店でノートを現金1,200円で購入」などと入力するか、領収書を1点添付します。ファイルをドロップするか、画像を貼り付けることもできます。画像には画像対応モデル、Ollama での PDF 読み取りには文字を選択できる PDF が必要です。",
        "前回のモデルが利用可能なら自動で選択されます。端末の領収書は仕訳保存時に帳簿別・取引月別のフォルダへコピーします。Vault の画像や PDF のファイルメニューから始めると元のファイルを参照します。",
        "必要に応じて支払方法を補い、「送信して仕訳案を作成」を押します。日付、金額、借方・貸方の科目、税区分を確認・修正してから「保存」を押します。",
      ],
      tip: "入力文、選択したファイル、勘定科目名、日付、通貨を選択したモデルに送信します。画像・PDF の対応はモデルによって異なります。通常の仕訳入力は AI プラグインなしでも使えます。",
    },
    {
      topic: "仕訳案の確認", heading: "領収書と仕訳案を照合する",
      image: jaReview, alt: "文具店の領収書と、借方の消耗品費に「AI推定」が付いた2,350円の仕訳案。", wide: true,
      steps: [
        "領収書の画像を押すと拡大できます。広い画面では左側、狭い画面では入力欄の上に表示します。PDF はファイル名で確認します。",
        "例では領収書の合計と借方・貸方の 2350 が一致しています。「AI推定」はモデルが補ったと回答した項目です。推定情報がない場合は借方・貸方の科目を強調します。",
        "印のない項目も確認し、必要に応じて修正します。新規取引で領収書を添付して「保存」を押すと、帳簿管理の「次の領収書を読み取る」で次の1枚に進めます。",
      ],
      tip: "手入力の仕訳にも領収書をドロップまたは貼り付けできます。添付だけでは AI に送信されません。",
    },
    {
      topic: "家計簿のレシート", heading: "食材と日用品を分けて記帳する",
      image: jaMixedReceipt, alt: "サンプルのレシートと仕訳案。食費1,500円だけに #自炊 が付き、日用品費850円と合わせて現金2,350円。", wide: true,
      steps: [
        "家計簿で「AIで入力・領収書の読み取り」を開き、レシートから仕訳案を作ります。内訳が読み取れると、費目ごとに金額を分けた案が届きます。",
        "例では野菜900円と鶏肉600円が食費、洗剤850円が日用品費です。食費の「この行のタグ」で #自炊・#外食・#カフェ を選び直したり、タグを外したりできます。",
        "「AIが読み取った合計」が表示されたら原本と照合します。内訳または支払額がこの合計と違うと警告が出ます。金額と支払方法を確認してから保存します。",
        "「家計の概要」で食費を開くと、#自炊 に食費の1,500円だけが入ります。買い物全体に #家族 などを付けたい場合は「取引全体のタグとリンク」を使います。",
      ],
      tip: "同じ帳簿に同一の画像・PDFが添付済みのときは、AIへの送信前と新規保存前に確認が出ます。別名のコピーも端末内で照合します。撮り直した画像は一致しない場合があります。",
    },
    {
      topic: "オントロジーの作成", heading: "購入申請のルールをノートにする",
      image: jaOntology, alt: "Local LLM Hub と LLM Hub に共通のテスト画面。簡易承認のテスト4件がすべて期待結果と一致しています。",
      steps: [
        "オントロジーは、判定に使う条件や項目を定義したファイルです。README の「購入申請のサンプル」を Vault に置けば、次の「ルール判定」から試せます。",
        "Local LLM Hub または LLM Hub でツール呼び出し対応のモデルを選び、チャットの「知識」横の ＋ →「オントロジーを作成」→「AI で下書き」を押します。",
        "「申請額が30,000円未満かつ予算内なら簡易承認。29,800円の予算内・予算外・予算未確認と、30,000円の予算内を期待結果付きでテストして」と送ります。",
        "「確認して保存」で条件を確認し、「オントロジーをテスト」→「ローカルで判定」で期待結果と照合します。保存先を指定して「保存してチャットで使用」を押します。",
      ],
      tip: "下書きの依頼は選んだモデルに送信されます。保存後はどちらのプラグインで作ったノートも、Accounting だけで判定できます。",
    },
    {
      topic: "ルール判定", heading: "購入申請が簡易承認の対象か確かめる",
      image: jaRuleCheck, alt: "申請額が29,800円で予算内のため「該当」と表示され、判定の根拠に金額と予算の両条件が並ぶ画面。", wide: true,
      steps: [
        "コマンドパレットから「Accounting: OKF のルールで判定」を実行します。候補が複数あれば、購入申請のノートを選びます。",
        "申請額に 29800 と入力します。「予算内か」が未回答なら「未確定」と表示され、判定に必要な欄が強調されます。",
        "「はい」にすると「該当」です。「判定の根拠」を開いて条件を確認します。「いいえ」にするか、申請額を 30000 に変えると「非該当」です。",
        "続きは「回答を端末に保存」で残せます。次回は同じノートと判定対象で「回答を復元」を押します。",
        "「判定レポートを Markdown でコピー」を押すと、入力内容と判定の根拠をノートに貼り付けられます。",
      ],
      tip: "候補に出ないときはノートのプロパティを type: Ontology にするか、ファイル名を ontology.md にします。単独の .jsonld ファイルも使えます。判定は端末内で行い、仕訳は作成しません。",
    },
    {
      topic: "jp-tax-okf", heading: "仕訳の入力中に個人事業の税務ルールを確認する",
      image: jaJpTax, alt: "取得価額15万円の資産について処理の候補と出典の件数が並ぶ判定画面。", wide: true,
      steps: [
        "帳簿管理か「設定 → Accounting」で「税務ルールを取り込む」を押します。Knowledge/jp-tax-okf/ に OKF と4分野の判定ノートを保存します。目次は index.md、判定ノートは ontologies/ にあります。",
        "摘要に「パソコン購入」と入力し、「減価償却・少額資産を確認」を押します。取引日と、借方が1行で円建ての正の整数なら金額が入ります。取得日と1単位の取得価額を確かめます。",
        "減価償却の「確認する処理」で一つ選ぶと、その処理が候補に含まれるか分かります。未回答でも候補は表示されます。",
        "未確認の項目は空欄にし、判定結果の「出典」から資料を開きます。独自の定義は仕訳の「ルールで判定」から選択できます。",
      ],
      tip: "専門家未確認の見本です。「更新を確認」で最新版を適用します。手元の編集がある場合は更新を中止します。",
    },
    {
      topic: "家事按分と申告年", heading: "事業で使う割合をパーセントで入力する",
      image: jaShare, alt: "家事按分の業務に必要な割合に50と入力し、未回答の質問と判定結果を表示した画面。", wide: true,
      steps: [
        "家賃や通信費の仕訳で「家事按分を確認」を押します。帳簿管理の「税務判定」からも対象を選べます。",
        "「家事按分を確認」は税務ルールの判定用です。事業割合を引き継ぎます。判定画面では0～100の範囲で小数第2位まで指定でき、仕訳は変わりません。",
        "回答に応じて不要になった質問は展開できます。対象を切り替えても、画面を閉じるまでは対象別に回答を保持します。",
        "帳簿管理の「青色申告特別控除」で対象年を確認します。取得日や対象年の範囲から外れた結果は「対象期間外」にまとまります。",
      ],
      tip: "事業者設定から補った値は、その判定だけ変更できます。設定や仕訳には書き戻しません。",
    },
    {
      topic: "仕訳の検索と修正", heading: "入力した仕訳を探して直す",
      image: jaJournal, alt: "仕訳帳で #office と未確定を指定した結果。文具店の仕訳に「確定する」、複製ボタン、添付ファイルのパスが表示されています。", wide: true,
      steps: [
        "「仕訳帳」を開き、期間を指定するか、検索欄に取引先・摘要・勘定科目などを入力します。",
        "タグやリンクを押して検索できます。例では #office と「未確定」で絞り込んでいます。「確定する」で更新します。添付ファイル名を押すと原本が開きます。",
        "対象の仕訳の鉛筆を押し、修正して「保存」を押します。「直近の仕訳」からも編集できます。",
        "複製ボタンから新しい仕訳を作れます。保存時に重複の確認が出たら、既存の仕訳と見比べてください。",
        "「直近の仕訳」や「仕訳帳」のごみ箱、または編集画面の「削除」を押し、帳簿のパスと仕訳を確認して「削除」を選びます。添付ファイルは残ります。",
      ],
      tip: "編集中に帳簿が変更されたと表示されたら、最新の内容を開き直して対象の仕訳を選び直してください。",
    },
    {
      topic: "定期仕訳", heading: "毎月の家賃を候補から入力する",
      image: jaMonthly, alt: "帳簿管理で2026年7月を選び、7月5日のシェアオフィスの仕訳候補を表示した例。",
      steps: [
        "6月5日のシェアオフィス代の仕訳を開き、「メモ・その他の設定」で「翌月から毎月の定期仕訳にする」にチェックを入れて保存します。",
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
        "開設日より前の取引が表示されたら、日付と支払方法を確認します。後から登録した科目なら「問題ない」で対象の開設日だけを早めます。「修正」で取引の入力画面を開きます。AIへの相談だけでは帳簿は変わりません。",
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
      tip: "Use the book icon or Accounting: Open bookkeeping panel to open the right sidebar. On a phone, swipe left from the right edge and select Bookkeeping. Notes and PDFs leave the last ledger selected. Check its path before saving.",
    },
    {
      topic: "Settings", heading: "Choose a currency and fiscal year",
      image: enSettings, alt: "Settings for a JPY ledger with zero decimal places, an accounting folder and a January start.",
      steps: [
        "Choose Default Currency in Settings → Accounting. Select Other… to enter a code outside the list.",
        "Choose a date format and the number of decimal places to display. Directory starts with accounting. Clear it to use the vault root.",
        "Fiscal Year Start Month defaults to January. Choose a different month if needed and click Save.",
      ],
      tip: "Choose a ledger type to set up the initial accounts. JPY defaults to Sole proprietor. For existing ledgers, the operating_currency option in the file takes precedence.",
    },
    {
      topic: "Ledger files", heading: "Create a file for each fiscal year",
      image: enCreate, alt: "Create ledger dialog with the vault path books/2026.bean.", wide: true,
      steps: [
        "Choose Accounting: Create ledger from the command palette.",
        "Create separate Sole proprietor and Household ledgers. For a household entry, choose Expense, Income or Transfer and enter the amount once.",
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
        "Enter #office ^order-12 in Tags and links. Open Memo & options to add a memo, set up a monthly draft, mark the entry incomplete or show all accounts.",
        "Open Attachment. Choose from vault lets you move the file on save. The checkbox starts checked and remembers your last choice. Uncheck it to link the original in place. Upload copies a device file when you save. For example, June receipts for 2026.beancount go in 2026-receipts/06/.",
        "Use Fill difference on a blank amount to enter the remainder in that currency.",
        "Check that debits and credits match, then click Save. For a new transaction, Save & next keeps just the date and opens a blank entry.",
      ],
      tip: "Use + Add to split the transaction across accounts. For a single currency, you can leave one amount blank to calculate the remainder automatically.",
    },
    {
      topic: "Household", heading: "Record groceries, salary and transfers",
      image: enHousehold, alt: "A household expense of ¥1,500 for food paid in cash.",
      steps: [
        "In Create ledger, choose Household. An example path is accounting/household/2026.beancount.",
        "Click New Transaction → Expense, enter 1500, and choose Food and Cash. For a restaurant meal, select #dining-out and click Save.",
        "For a salary payment, choose Income and select the receiving account. When paying the card bill, record a Transfer from Bank to Credit card.",
      ],
      tip: "Switch ledger tabs to change the destination. Close the year separately in each ledger.",
    },
    {
      topic: "Household overview", heading: "Review your balance and track dining out",
      image: enHouseholdCharts, alt: "December income of ¥265,000, spending of ¥170,600, balance of ¥94,400 and a savings rate of 35.6%. Food is selected and dining out totals ¥14,400.", wide: true,
      steps: [
        "Open Household overview. It starts on the most recent month with entries through today. Use the arrows to move between months.",
        "Choose Food under Spending by category. Expand #dining-out to see each date, payee and amount. The overview counts each payment under its first tag.",
        "Use the Net worth menu to switch to cumulative food spending or #dining-out. Hover over the chart or focus it and use the arrow keys to check the amount for each day.",
        "Choose This fiscal year or another range spanning several months to compare monthly income and spending. The tag chart also switches to monthly amounts.",
      ],
      tip: "The savings rate is income less spending, divided by income. Transfers and credit card repayments do not count as spending.",
    },
    {
      topic: "Monthly and annual changes", heading: "Find out why food spending went up",
      image: enHouseholdComparison, alt: "Spending fell by ¥5,300 from the previous month. The dotted line shows the previous month's cumulative spending on dining out.", wide: true,
      steps: [
        "In Household overview, select Prior month or Same month last year. During a month, use Match dates through today to compare both periods up to the same day.",
        "Open Spending changes by category and tag and expand Food. Dining out rose from ¥9,600 to ¥14,400 in the example. Each entry counts under its first tag.",
        "Choose #dining-out in the chart menu. The dashed line shows the comparison period. Choose This fiscal year to compare monthly trends with the prior fiscal year.",
        "In Period comparison, choose a month and select Previous fiscal year (full years) to compare the fiscal year containing that month with the preceding year by account.",
      ],
      tip: "Keep annual ledgers together with names such as 2025.beancount and 2026.beancount. If the comparison file is unavailable, the overview omits the changes.",
    },
    {
      topic: "By tag", heading: "See how much of your food budget went to dining out",
      image: enTags, alt: "Food expenses of ¥5,900 split into ¥3,000 for groceries, ¥2,400 for dining out and ¥500 for coffee, with two restaurant payments expanded.", wide: true,
      steps: [
        "Use Food for both groceries and restaurant meals. Choose #groceries or #dining-out below Tags and links. You can also start typing, then use the arrow keys and Enter to pick a suggestion.",
        "Open By tag, set the date range and choose Expense → Food. Each tag shows the amount, share and number of entries. Expand #dining-out to see dates and payees.",
        "An entry with #dining-out #family appears under both tags. To make the rows add up to the total, put the spending category first and choose Group by the first tag only.",
      ],
      tip: "Tags and links apply to the whole transaction. On a split household receipt, use This row only to tag just the Food amount as #groceries.",
    },
    {
      topic: "Shared expenses", heading: "Split a payment between business and household",
      image: enSplit, alt: "A ¥10,001 phone bill split into ¥3,000 for business and ¥7,001 for the household.",
      steps: [
        "In a JPY sole proprietor ledger, open New Transaction → Split household expense. Enter the total and business percentage. The business share rounds down to whole yen.",
        "Select the payment source and account. Business payments use Owner Draw for the household amount. Personal payments use Owner Contribution for the business amount.",
        "Choose a JPY household ledger for the same year, check the category and both paths, then click Save to both. You can also save to the business ledger alone.",
      ],
      tip: "Edit or delete linked entries in the business journal. Later payments can reuse the previous percentage and basis for that expense account.",
    },
    {
      topic: "Decisions API", heading: "Suggest a category and a food tag",
      image: enDecisions, alt: "A sample Jev suggestion from OpenRouter for a ramen lunch, with Food and #dining-out ready to apply.",
      steps: [
        "Configure Gemini, OpenRouter or TypeSafe in LLM Hub, or Gemini in Gemini Helper. Open Settings → Accounting → Decisions API, choose an available model and plugin, then click Save. The API key stays in the selected plugin.",
        "Start a new transaction and enter a payee or narration. Check the destination and click Send for a suggestion. Here you can apply Food #dining-out, verify the amount and payment account, then save.",
        "In Import Bank CSV, send up to 20 unmatched rows at a time. The plugin skips duplicates, manual selections and matches from rules or history. Review the suggestions before importing.",
        "Use a vision model to read a receipt. With classification enabled, the plugin also sends the merchant, item names or narration and category choices to the decision service. Uncheck the option before sending to skip this step for one receipt.",
      ],
      tip: "Classification is off by default. Manual and CSV suggestions work without a chat model. The service may charge for requests. If the selected account is unavailable, classification pauses.",
    },
    {
      topic: "AI & receipts", heading: "Draft an entry with an AI plugin",
      image: enAi, alt: "AI entry with a Local LLM Hub vision model, a payment method and a receipt image ready to send.", wide: true,
      steps: [
        "Enable Local LLM Hub, LLM Hub or Gemini Helper in this vault. On mobile, use Gemini Helper.",
        "For Local LLM Hub, start a server such as Ollama or LM Studio and configure the connection and model. Open AI entry & receipts in Bookkeeping, choose a model and check the plugin name before sending.",
        "Describe a transaction such as a ¥1,200 cash purchase of notebooks, or attach one receipt. You can also drop a file or paste an image. Images need a vision model. For Ollama, use a PDF with selectable text.",
        "The previous model is preselected when available. Saving copies device receipts into the same folder as Upload. Start from the file menu of a vault image or PDF to link the original.",
        "Add the payment method if needed and click Send and draft. Check the date, amounts, debit and credit accounts and tax categories, make any corrections and click Save.",
      ],
      tip: "Your text, selected file, account names, dates and currency go to the selected model. Image and PDF support depends on the model. Manual entry works without an AI plugin.",
    },
    {
      topic: "Review a draft", heading: "Compare a draft with the receipt",
      image: enReview, alt: "A ¥2,350 receipt alongside a draft with an AI estimate badge on the debit account.", wide: true,
      steps: [
        "Click the image to enlarge it. It appears beside the form on wide screens and above it on smaller screens. A PDF shows its filename.",
        "Match both amounts to the total, 2350 in this example. AI estimate marks fields the model reports as inferred. If the model omits this information, the app highlights both account choices.",
        "Check every field, correct any errors and click Save. After saving a new entry with an attachment, click Read next receipt in Bookkeeping to start another draft.",
      ],
      tip: "You can also drop or paste a receipt on a manual entry. Attaching a receipt alone never sends it to AI.",
    },
    {
      topic: "Household receipts", heading: "Separate groceries from household essentials",
      image: enMixedReceipt, alt: "Sample receipt and draft showing #groceries on ¥1,500 of Food, ¥850 of household essentials and ¥2,350 paid in cash.", wide: true,
      steps: [
        "Open AI entry & receipts in a household ledger and create a draft. When the receipt shows enough detail, the model can split the purchase by category.",
        "In this example, vegetables and chicken cost ¥900 and ¥600. The detergent cost ¥850. Under Food, use This row only to choose #groceries, #dining-out or #cafe, or clear the suggestion.",
        "Compare the receipt total read by AI with the original. A warning appears if either the items or the payment differs from the reported total. Check each amount and the payment method before saving.",
        "Open Food in the household overview. Only ¥1,500 counts toward #groceries. Use Tags and links for the whole transaction to apply a tag like #family to the entire purchase.",
      ],
      tip: "If the same image or PDF is already attached in this ledger, you will see a prompt before sending and before saving another entry. The local check recognizes identical copies under different names. A new photo may go undetected.",
    },
    {
      topic: "Create an ontology", heading: "Turn a purchasing policy into rules",
      image: enOntology, alt: "The shared Local LLM Hub and LLM Hub panel shows four matching purchase approval tests.",
      steps: [
        "An ontology defines which facts to enter and how to check them. To skip setup, save the purchase approval example from the README in this vault and go to Rule checks.",
        "In Local LLM Hub or LLM Hub, choose a model that supports tool calls. Click + beside Knowledge in chat, then Create an ontology → Draft with AI.",
        "Try this prompt. “Fast-track purchases below ¥30,000 that are within budget. Test ¥29,800 within budget, over budget and with budget unknown. Also test ¥30,000 within budget. Include expected results.”",
        "Click Review and save. Check the conditions, expand Test ontology and click Run locally. Compare the results with your policy, enter a new note path and click Save and use in chat.",
      ],
      tip: "Creating a draft sends your request to the selected model. Once either plugin saves the note in your vault, Accounting can check the rules offline on its own.",
    },
    {
      topic: "Rule checks", heading: "Check a purchase for fast-track approval",
      image: enRuleCheck, alt: "An amount of ¥29,800 and a Yes answer for Within budget produce Applies. Reasoning shows both conditions.", wide: true,
      steps: [
        "Run Accounting: Check rules with an OKF ontology from the command palette. Choose the purchase approval note if prompted.",
        "Enter 29800 for Amount. Leave Within budget? unanswered. The result is Undecided and the missing field is highlighted.",
        "Choose Yes to see Applies. Expand Reasoning to check both conditions. Choose No or change the amount to 30000 to see Does not apply.",
        "Click Save answers locally to continue later. Open the same note and subject, then click Restore answers.",
        "Click Copy decision report as Markdown to paste your answers and the reasoning into a note.",
      ],
      tip: "If your note is missing, set its type property to Ontology or name it ontology.md. Standalone .jsonld files also work. The check runs locally and creates no ledger entries.",
    },
    {
      topic: "jp-tax-okf", heading: "Check Japanese tax rules while entering a transaction",
      image: enJpTax, alt: "Options and source counts for an asset costing ¥150,000.", wide: true,
      steps: [
        "Extract the ZIP from takeshy/jp-tax-okf into your vault. Open Knowledge/jp-tax-okf/index.md for the reference material. The Japanese interface also offers install and update buttons in Bookkeeping and Accounting settings.",
        "Click Check rules in the entry form. If prompted, choose a note in Knowledge/jp-tax-okf/ontologies/. The Japanese rules cover assets, expenses, mixed household and business use, and blue return deductions.",
        "For an asset, check the suggested date and per-unit cost. The cost comes from a single positive whole-yen debit.",
        "Optionally choose one method under 確認する処理 to check it against the candidates.",
        "Leave unknowns blank. Expand Sources to open the cited texts. Your entry stays unchanged.",
      ],
      tip: "This sample has not received professional review. Check the dates and scope in each rule note and update the rules and sources together.",
    },
    {
      topic: "Business use", heading: "Enter a business use percentage",
      image: enShare, alt: "Business use set to 50% for a mixed household and business expense.", wide: true,
      steps: [
        "In the Japanese sample rules, select the mixed expense subject. Enter 50 for 50% or 12.5 for 12.5%. Use up to two decimal places from 0 to 100.",
        "Questions that no longer affect the result fold away. Expand them if needed. Switch subjects without losing answers while the dialog is open.",
        "Checks outside the acquisition date or filing year appear under Outside the selected period. Review the sources before relying on a result.",
      ],
      tip: "The Japanese interface offers shortcuts for common transactions and optional vault defaults for blue return status and employee count. Changes in the dialog leave the entry and defaults unchanged.",
    },
    {
      topic: "Journal", heading: "Find and correct a transaction",
      image: enJournal, alt: "Journal filtered by #office and Incomplete with a Pine Stationery entry, Mark complete button, duplicate icon and receipt link.", wide: true,
      steps: [
        "Open Journal. Set a date range or search for a payee, narration or account.",
        "Click a tag or link to search. The example filters by #office and Incomplete. Use Mark complete to update the entry. Click an attachment name to open the original.",
        "Click the pencil, edit the entry and click Save. You can also open an entry from Recent Transactions.",
        "Use Duplicate to start a new entry. Review any duplicate warning before saving.",
        "Use the trash icon in Recent Transactions or Journal, or choose Delete in the editor. Check the ledger path and entry, then confirm with Delete. Attached files stay in the vault.",
      ],
      tip: "If you see a message that the ledger changed while you were editing, reopen the file and select the entry again.",
    },
    {
      topic: "Monthly drafts", heading: "Record monthly rent from a draft",
      image: enMonthly, alt: "Bookkeeping showing one July 2026 draft for Shared office on July 5.",
      steps: [
        "Open the June 5 rent entry for Shared office. Open Memo & options, check Suggest monthly from next month and save.",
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
        "If an entry predates an account, check its date and payment method. Looks right moves the listed opening dates back to that entry. Edit opens the entry form. Asking AI for help leaves the ledger unchanged.",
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
