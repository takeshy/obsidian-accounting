/**
 * SettingsPanel - Plugin settings for accounting configuration.
 */

import * as React from "preact/compat";
import { Notice } from "obsidian";
import { Icon } from "./Icon";
import { notifyError } from "./notice";
import { t, setLanguage } from "../i18n";

import { AccountingSettings, DEFAULT_SETTINGS } from "../types";

interface PluginAPI {
  openGuide: () => void;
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

export function SettingsPanel(props: SettingsPanelProps) {
  const [settings, setLocalSettings] = React.useState<AccountingSettings>(DEFAULT_SETTINGS);

  React.useEffect(() => {
    if (props.language) setLanguage(props.language);
  }, [props.language]);

  React.useEffect(() => {
    void props.api.storage.get("accountingSettings").then(saved => {
      if (saved) setLocalSettings({ ...DEFAULT_SETTINGS, ...saved as Partial<AccountingSettings> });
    }).catch(notifyError);
  }, [props.api]);

  async function handleSave() {
    if (!/^[A-Z][A-Z0-9]*$/.test(settings.defaultCurrency)) return void new Notice(t("settings.invalidCurrency"));
    try {
      await props.api.storage.set("accountingSettings", settings);
      new Notice(t("settings.saved"));
    } catch (error) { notifyError(error); }
  }

  function handleReset() {
    setLocalSettings(DEFAULT_SETTINGS);
  }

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
        <input
          type="text"
          value={settings.defaultCurrency}
          onChange={(e) => {
            const v = e.currentTarget.value.toUpperCase();
            setLocalSettings((prev) => ({ ...prev, defaultCurrency: v }));
          }}
          placeholder="JPY"
          maxLength={5}
        />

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
          value={settings.directory}
          onChange={(e) => {
            const directory = e.currentTarget.value;
            setLocalSettings((prev) => ({ ...prev, directory }));
          }}
          placeholder="accounting"
        />

        <label>{t("settings.fiscalYearStart")}</label>
        <select
          value={settings.fiscalYearStartMonth}
          onChange={(e) => {
            const v = Number(e.currentTarget.value);
            setLocalSettings((prev) => ({ ...prev, fiscalYearStartMonth: v }));
          }}
        >
          {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
            <option key={m} value={m}>{m}</option>
          ))}
        </select>
      </div>

      <div className="accounting-form-actions">
        <button className="accounting-btn accounting-btn-primary" onClick={() => void handleSave()}>
          {t("save")}
        </button>
        <button className="accounting-btn" onClick={handleReset}>
          {t("reset")}
        </button>
      </div>
    </div>
  );
}
