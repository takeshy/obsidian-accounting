# Accounting

ObsidianのVaultで複式簿記の帳簿を管理できます。Beancount形式のファイルを開くと、仕訳の入力、残高の照合、帳票の閲覧ができます。Obsidian Desktopでオフラインで利用できます。

[English](README.md)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/accounting-dark.png">
  <img src="docs/accounting.png" alt="Obsidianでサンプル帳簿のダッシュボードと直近の仕訳を表示した画面">
</picture>

## インストール

1. [Buildの実行履歴](https://github.com/takeshy/obsidian-accounting/actions/workflows/build.yml)から成功した実行を開き、**accounting** の成果物をダウンロードして展開します。手元でビルドする場合はNode.js 22で `npm ci`、`npm run build` を順に実行します。
2. `main.js`、`manifest.json`、`styles.css` を `<Vault>/.obsidian/plugins/accounting/` にコピーします。
3. Obsidian Desktop（1.8.7以降）を再読み込みし、**設定 → コミュニティプラグイン** で **Accounting** を有効にします。

## 帳簿を開く

コマンドパレットの **Accounting: 帳簿を作成** を選ぶと、`accounting/<年度>.beancount` に帳簿を作成できます。保存先やファイル名は作成時に変更できます。通貨、年度の開始月、既定のフォルダは **設定 → Accounting** で指定します。

既存の帳簿はVaultにコピーし、**Accounting: 帳簿を開く** から選択します。拡張子が `.beancount`、`.bean`、`.ledger` のBeancount形式のファイルを扱えます。複数の帳簿を別々のタブで開けます。

## 帳簿を使う

- 複数の明細、タグ、リンクを含む仕訳を入力・編集できます。定型仕訳はテンプレートに登録でき、残高チェックで帳簿と実残高を照合できます。
- ダッシュボードでは、選択した期間の収益と費用、純資産の推移、費用の内訳を確認できます。月別グラフにポインターを合わせるか、グラフにフォーカスして左右キーを押すと金額が表示されます。
- ペインが狭いときは、上部の **帳簿管理** と **レポート** を切り替えて使えます。仕訳帳で編集ボタンを押すと、対象の仕訳が入力画面に開きます。
- 仕訳帳、貸借対照表、損益計算書、試算表、勘定元帳、補助元帳、消費税集計を切り替えて表示できます。
- 銀行CSVは明細と相手勘定を確認してから取り込みます。freee用のCSVは、開いている帳簿と同じフォルダに書き出します。
- 年度繰越では、同じフォルダに翌年度の帳簿を作成します。資産・負債・純資産の残高を通貨別に繰り越し、収益・費用の差額を利益剰余金に振り替えます。

## ファイルの互換性

帳票は、開いているファイル内でプラグインが読み取れる仕訳を集計します。`include` 行は元のファイルに保持され、参照先は集計対象外です。保存時は編集の対象外のテキストを保持します。編集したい仕訳にフォームで再現できない構文がある場合は、テキストエディタで編集してください。

設定とテンプレートはVaultのプラグイン設定に保存します。AI入力、領収書の読み取り、Google Sheets出力は[KiokuFlow版](https://github.com/takeshy/hub-accounting)の機能です。
