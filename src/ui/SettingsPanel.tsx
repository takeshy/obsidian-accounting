/**
 * SettingsPanel - Plugin settings for accounting configuration.
 */

import * as React from "preact/compat";
import { Notice, type TFile } from "obsidian";
import type { AiProviders } from "../ai/providers";
import type { JpTaxInstaller } from "../jp-tax";
import { Icon } from "./Icon";
import { notifyError } from "./notice";
import { t, setLanguage, getLanguage } from "../i18n";

import { AccountingSettings, DEFAULT_SETTINGS, type DecisionSettings } from "../types";

const currencies = [
  "JPY", "USD", "EUR", "GBP", "CNY", "KRW", "TWD", "HKD", "SGD", "AUD",
  "CAD", "CHF", "NZD", "INR", "THB", "MYR", "IDR", "PHP", "VND", "BRL",
];

interface PluginAPI {
  ai: AiProviders;
  openGuide: () => void;
  jpTax: JpTaxInstaller;
  checkTax: () => void;
  storage: {
    get(key: string): Promise<unknown>;
    set(key: string, value: unknown): Promise<void>;
  };
  language?: string;
}

interface SettingsPanelProps {
  api: PluginAPI;
  language?: string;
}

export function JpTaxPanel({ installer, onCheck }: {
  installer: JpTaxInstaller;
  onCheck?: (file: TFile) => void;
}) {
  const ongoing = React.useSyncExternalStore(installer.subscribe, installer.snapshot);
  const [pending, setPending] = React.useState(ongoing);
  const [result, setResult] = React.useState<{ message: string; error: boolean }>();
  React.useLayoutEffect(() => {
    if (ongoing) setPending(ongoing);
  }, [ongoing]);
  React.useLayoutEffect(() => {
    if (!pending) return;
    let active = true;
    const finish = (message: string, error: boolean) => {
      if (!active) return;
      setResult({ message, error });
      setPending(undefined);
    };
    void pending.then(message => finish(message, false), (error: unknown) =>
      finish(error instanceof Error ? error.message : "取り込みに失敗しました。", true));
    return () => { active = false; };
  }, [pending]);
  const file = installer.file;
  const version = installer.version;
  return (
    <section className="accounting-jp-tax" aria-label="個人事業の税務ルール">
      <div className="accounting-panel-header">
        <strong>個人事業の税務ルール</strong>
        <span>{version ? `利用可能 · ${version}` : file ? "手動で配置済み" : "未導入"}</span>
      </div>
      <p>{file ? `最終確認日 ${installer.checkedAt ?? "未確認"}` : "取り込むと、仕訳から必要経費や家事按分を確認できます。"}</p>
      <div className="accounting-actions">
        {onCheck && file && <button type="button" className="accounting-btn accounting-btn-primary"
          disabled={!!pending} onClick={() => onCheck(file)}>税務判定</button>}
        <button type="button" className={file ? "accounting-btn" : "accounting-btn accounting-btn-primary"}
          disabled={!!pending} onClick={() => { setPending(installer.update()); }}>
          {pending ? "確認中…" : file ? "更新を確認" : "税務ルールを取り込む"}
        </button>
      </div>
      <details>
        <summary>{file ? "確認時に最新版を適用します" : "GitHub から取得する内容"} · 専門家未確認の見本</summary>
        <p>GitHub から <code>Knowledge/jp-tax-okf/</code> に OKF と4分野の判定ノートを取り込みます。帳簿は送信しません。編集済みのファイルがあれば更新を中止します。</p>
      </details>
      <div role="status" aria-live="polite" className={result?.error && !pending ? "is-error" : ""}>
        {pending ? "配布版と Vault 内のファイルを確認しています…" : result?.message}
      </div>
    </section>
  );
}

function DecisionOptions({ ai, value, change }: {
  ai: AiProviders; value?: DecisionSettings; change: (value?: DecisionSettings) => void;
}) {
  const models = React.useSyncExternalStore(ai.subscribe, ai.decisionSnapshot);
  const selected = value ? value.provider + ":" + value.modelId : "";
  const unavailable = !!value && !models.some(m => m.provider === value.provider && m.id === value.modelId);
  return <section className="accounting-decision-settings">
    <label htmlFor="accounting-decision">Decisions API</label>
    <select id="accounting-decision" value={selected} disabled={!models.length && !value}
      onChange={e => {
        const match = models.find(m => m.provider + ":" + m.id === e.currentTarget.value);
        change(match && { provider: match.provider, modelId: match.id });
      }}>
      <option value="">{t("decision.off")}</option>
      {unavailable && <option value={selected} disabled>{t("decision.unavailable")}</option>}
      {models.map(m => <option key={m.provider + ":" + m.id} value={m.provider + ":" + m.id}>{m.name}</option>)}
    </select>
    <small>{t(unavailable || !models.length ? "decision.setup" : "decision.settings")}</small>
  </section>;
}

export function SettingsPanel(props: SettingsPanelProps) {
  const [customCurrency, setCustomCurrency] = React.useState(false);
  const [settings, setLocalSettings] = React.useState<AccountingSettings>(DEFAULT_SETTINGS);

  React.useEffect(() => {
    if (props.language) setLanguage(props.language);
  }, [props.language]);

  React.useEffect(() => {
    void props.api.storage.get("accountingSettings").then(saved => {
      if (saved) setLocalSettings({ ...DEFAULT_SETTINGS, ...saved as Partial<AccountingSettings> });
    }).catch(notifyError);
  }, [props.api]);

  const profile = settings.taxProfile;
  const japanese = (props.language ?? getLanguage()).startsWith("ja");
  async function handleSave() {
    if (profile?.employees !== undefined && (!Number.isSafeInteger(profile.employees) || profile.employees < 0))
      return void new Notice("従業員数は 0 以上の整数で入力してください。");
    if (!/^[A-Z][A-Z0-9]*$/.test(settings.defaultCurrency)) return void new Notice(t("settings.invalidCurrency"));
    try {
      await props.api.storage.set("accountingSettings", settings);
      new Notice(t("settings.saved"));
    } catch (error) { notifyError(error); }
  }

  function handleReset() {
    setCustomCurrency(false);
    setLocalSettings(DEFAULT_SETTINGS);
  }

  const custom = customCurrency || !currencies.includes(settings.defaultCurrency);
  const monthNames = new Intl.DateTimeFormat(getLanguage(), { month: "long" });
  const names = typeof Intl.DisplayNames === "function"
    ? new Intl.DisplayNames([getLanguage()], { type: "currency" }) : undefined;

  return (
    <div className="accounting-settings">
      <div className="accounting-panel-header">
        <h3>{t("plugin.name")} - {t("settings.title")}</h3>
        <button className="accounting-link" onClick={props.api.openGuide} aria-label={t("guide.open")}>
          <Icon name="help" />{t("guide.button")}
        </button>
      </div>

      <div className="accounting-form">
        <label>{t("settings.defaultCurrency")}</label>
        <select
          aria-label={t("settings.defaultCurrency")}
          value={custom ? "" : settings.defaultCurrency}
          onChange={e => {
            const code = e.currentTarget.value;
            setCustomCurrency(!code);
            setLocalSettings({ ...settings, defaultCurrency: code });
          }}
        >
          {currencies.map(code => (
            <option key={code} value={code}>{names ? code + " · " + names.of(code) : code}</option>
          ))}
          <option value="">{t("settings.otherCurrency")}</option>
        </select>
        {custom && <input
          type="text"
          aria-label={t("settings.currencyCode")}
          placeholder={t("settings.currencyCode")}
          value={settings.defaultCurrency}
          onChange={e => setLocalSettings({ ...settings, defaultCurrency: e.currentTarget.value.toUpperCase() })}
          maxLength={5}
        />}

        <label>{t("settings.dateFormat")}</label>
        <select
          value={settings.dateFormat}
          onChange={(e) => {
            const v = e.currentTarget.value as AccountingSettings["dateFormat"];
            setLocalSettings((prev) => ({ ...prev, dateFormat: v }));
          }}
        >
          <option value="yyyy-MM-dd">yyyy-MM-dd</option>
          <option value="dd/MM/yyyy">dd/MM/yyyy</option>
          <option value="MM/dd/yyyy">MM/dd/yyyy</option>
        </select>

        <label>{t("settings.decimalPlaces")}</label>
        <select
          value={settings.decimalPlaces}
          onChange={(e) => {
            const v = Number(e.currentTarget.value);
            setLocalSettings((prev) => ({ ...prev, decimalPlaces: v }));
          }}
        >
          <option value={0}>0</option>
          <option value={2}>2</option>
          <option value={3}>3</option>
        </select>
        <label>{t("settings.directory")}</label>
        <input
          type="text"
          aria-label={t("settings.directory")}
          value={settings.directory ?? DEFAULT_SETTINGS.directory}
          onChange={(e) => {
            const directory = e.currentTarget.value;
            setLocalSettings((prev) => ({ ...prev, directory }));
          }}
          placeholder={t("settings.rootDirectory")}
        />

        <label>{t("settings.fiscalYearStart")}</label>
        <select
          aria-label={t("settings.fiscalYearStart")}
          value={settings.fiscalYearStartMonth}
          onChange={(e) => {
            const v = Number(e.currentTarget.value);
            setLocalSettings((prev) => ({ ...prev, fiscalYearStartMonth: v }));
          }}
        >
          {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
            <option key={m} value={m}>{monthNames.format(new Date(2024, m - 1, 1))}</option>
          ))}
        </select>
      </div>

      <DecisionOptions ai={props.api.ai} value={settings.decision}
        change={decision => setLocalSettings(prev => ({ ...prev, decision }))} />

      {japanese && <details className="accounting-tax-profile">
        <summary>事業者設定（税務判定の初期値）</summary>
        <div className="accounting-form">
          <label htmlFor="accounting-blue">青色申告</label>
          <select id="accounting-blue" value={String(profile?.blueReturn ?? "")} onChange={e => {
            const value = e.currentTarget.value;
            setLocalSettings({ ...settings, taxProfile: { ...profile, blueReturn: value === "" ? undefined : value === "true" } });
          }}>
            <option value="">未設定</option><option value="true">はい</option><option value="false">いいえ</option>
          </select>
          <label htmlFor="accounting-employees">従業員数（人）</label>
          <input id="accounting-employees" type="number" min="0" step="1" placeholder="未設定" value={profile?.employees ?? ""}
            onChange={e => {
              const employees = e.currentTarget.value === "" ? undefined : e.currentTarget.valueAsNumber;
              setLocalSettings({ ...settings, taxProfile: { ...profile, employees } });
            }} />
        </div>
        <small>この Vault で共通の初期値です。判定ごとに変更できます。</small>
      </details>}
      <div className="accounting-form-actions">
        <button className="accounting-btn accounting-btn-primary" onClick={() => void handleSave()}>
          {t("save")}
        </button>
        <button className="accounting-btn" onClick={handleReset}>
          {t("reset")}
        </button>
      </div>
      {japanese && <JpTaxPanel installer={props.api.jpTax} onCheck={() => props.api.checkTax()} />}
    </div>
  );
}
