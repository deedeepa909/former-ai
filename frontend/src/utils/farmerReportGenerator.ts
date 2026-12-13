import { AppLanguage } from '@/i18n/types';
import {
  fetchMultiModelForecast,
  fetchWeatherImpact,
  optimizeRedistribution,
} from '@/services/intelligenceService';
import { formatINR, formatISTTimestamp } from '@/utils/formatters';

interface ReportLabels {
  title: string;
  generated: string;
  dataset: string;
  cropMarket: string;
  weatherTitle: string;
  forecastTitle: string;
  redistTitle: string;
  actionPlan: string;
  limitations: string;
  model: string;
  expected7d: string;
  interval: string;
  route: string;
  qty: string;
  transport: string;
  netProceeds: string;
  reason: string;
  limitationBody: string;
}

const REPORT_LABELS: Record<AppLanguage, ReportLabels> = {
  en: {
    title: 'AgriPulse AI — Farmer Market & Recommendation Report',
    generated: 'Generated',
    dataset: 'Active Dataset',
    cropMarket: 'Crop & Origin Market',
    weatherTitle: 'Simulated Weather Scenario Impact',
    forecastTitle: 'Multi-Model Price Forecast (Historical Model Demonstration)',
    redistTitle: 'Cost-Constrained Smart Redistribution Plan',
    actionPlan: 'Farmer Action Plan',
    limitations: 'Data Sources & Limitations',
    model: 'Selected Model',
    expected7d: 'Expected 7-Day Price',
    interval: '80% Prediction Interval',
    route: 'Recommended Route',
    qty: 'Allocated Quantity',
    transport: 'Transportation Cost',
    netProceeds: 'Estimated Net Proceeds',
    reason: 'Recommendation Rationale',
    limitationBody:
      'Forecasts are modeled estimates from historical data (cutoff 2024-12-31) and are kept separate from live/cached AGMARKNET reports. Weather indicators are synthetic (seed 42). Estimated net proceeds exclude mandi commissions.',
  },
  kn: {
    title: 'AgriPulse AI — ರೈತ ಮಾರುಕಟ್ಟೆ ಮತ್ತು ಶಿಫಾರಸು ವರದಿ',
    generated: 'ತಯಾರಿಸಿದ ಸಮಯ',
    dataset: 'ಸಕ್ರಿಯ ಡೇಟಾಸೆಟ್',
    cropMarket: 'ಬೆಳೆ ಮತ್ತು ಮೂಲ ಮಾರುಕಟ್ಟೆ',
    weatherTitle: 'ಕೃತಕ ಹವಾಮಾನ ಸನ್ನಿವೇಶದ ಪರಿಣಾಮ',
    forecastTitle: 'ಬಹು-ಮಾದರಿ ಬೆಲೆ ಮುನ್ಸೂಚನೆ (ಐತಿಹಾಸಿಕ ಮಾದರಿ)',
    redistTitle: 'ಬಜೆಟ್ ಆಧಾರಿತ ಸ್ಮಾರ್ಟ್ ಮರುಹಂಚಿಕೆ ಯೋಜನೆ',
    actionPlan: 'ರೈತ ಕಾರ್ಯ ಯೋಜನೆ',
    limitations: 'ಡೇಟಾ ಮೂಲಗಳು ಮತ್ತು ಮಿತಿಗಳು',
    model: 'ಆಯ್ಕೆಯಾದ ಮಾದರಿ',
    expected7d: '7 ದಿನಗಳ ನಿರೀಕ್ಷಿತ ಬೆಲೆ',
    interval: '80% ಮುನ್ಸೂಚನೆ ವ್ಯಾಪ್ತಿ',
    route: 'ಶಿಫಾರಸು ಮಾರ್ಗ',
    qty: 'ಹಂಚಿಕೆ ಪ್ರಮಾಣ',
    transport: 'ಸಾಗಣೆ ವೆಚ್ಚ',
    netProceeds: 'ಅಂದಾಜು ನಿವ್ವಳ ಆದಾಯ',
    reason: 'ಶಿಫಾರಸಿನ ಕಾರಣ',
    limitationBody:
      'ಮುನ್ಸೂಚನೆಗಳು ಐತಿಹಾಸಿಕ ಡೇಟಾದ (2024-12-31) ಅಂದಾಜುಗಳಾಗಿವೆ ಮತ್ತು ಲೈವ್ AGMARKNET ವರದಿಗಳಿಂದ ಪ್ರತ್ಯೇಕವಾಗಿವೆ. ಹವಾಮಾನ ಸೂಚಕಗಳು ಕೃತಕವಾಗಿವೆ (ಬೀಜ 42).',
  },
  hi: {
    title: 'AgriPulse AI — किसान बाज़ार और सिफारिश रिपोर्ट',
    generated: 'रिपोर्ट समय',
    dataset: 'सक्रिय डेटासेट',
    cropMarket: 'फसल और मूल मंडी',
    weatherTitle: 'सिम्युलेटेड मौसम परिदृश्य प्रभाव',
    forecastTitle: 'मल्टी-मॉडल मूल्य पूर्वानुमान (ऐतिहासिक मॉडल)',
    redistTitle: 'बजट-आधारित स्मार्ट पुनर्वितरण योजना',
    actionPlan: 'किसान कार्य योजना',
    limitations: 'डेटा स्रोत और सीमाएं',
    model: 'चयनित मॉडल',
    expected7d: 'अपेक्षित 7-दिन भाव',
    interval: '80% पूर्वानुमान सीमा',
    route: 'सुझाया गया मार्ग',
    qty: 'आवंटित मात्रा',
    transport: 'परिवहन खर्च',
    netProceeds: 'अनुमानित शुद्ध आय',
    reason: 'सिफारिश का कारण',
    limitationBody:
      'पूर्वानुमान ऐतिहासिक डेटा (2024-12-31) पर आधारित अनुमान हैं और लाइव AGMARKNET रिपोर्ट से अलग रखे गए हैं। मौसम संकेतक सिंथेटिक हैं (सीड 42)।',
  },
};

export async function generateAndDownloadFarmerReport(params: {
  language: AppLanguage;
  commodity: string;
  market: string;
  datasetLabel: string;
  quantityQ?: number;
  budgetInr?: number;
}): Promise<void> {
  const { language, commodity, market, datasetLabel, quantityQ = 20, budgetInr = 3000 } = params;
  const L = REPORT_LABELS[language] ?? REPORT_LABELS.en;

  const [weather, forecast, redist] = await Promise.all([
    fetchWeatherImpact(commodity, market, 'heavy_rain').catch(() => null),
    fetchMultiModelForecast(commodity, market, 7).catch(() => null),
    optimizeRedistribution({
      commodity,
      source_market: market,
      available_quantity_q: quantityQ,
      transport_budget_inr: budgetInr,
    }).catch(() => null),
  ]);

  const nowStr = formatISTTimestamp(new Date().toISOString());
  const html = `<!doctype html>
<html lang="${language}">
<head>
<meta charset="UTF-8" />
<title>${L.title}</title>
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@400;600;700&family=Noto+Sans+Kannada:wght@400;600;700&display=swap" rel="stylesheet" />
<style>
  body { font-family: "Noto Sans Kannada", "Noto Sans Devanagari", system-ui, sans-serif; color: #192C22; margin: 28px; line-height: 1.5; }
  .head { display: flex; align-items: center; justify-content: space-between; border-bottom: 2px solid #174D35; padding-bottom: 12px; margin-bottom: 18px; }
  .brand { display: flex; align-items: center; gap: 10px; font-weight: 700; font-size: 20px; color: #174D35; }
  .card { border: 1px solid #d7e5dc; border-radius: 12px; padding: 14px 16px; margin-bottom: 14px; background: #fbfdfb; }
  h2 { font-size: 15px; color: #174D35; margin: 0 0 8px 0; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; }
  td, th { padding: 6px 8px; border-bottom: 1px solid #e6eee9; text-align: left; }
  .note { font-size: 11px; color: #65756B; margin-top: 8px; }
  @media print { body { margin: 12mm; } }
</style>
</head>
<body>
  <div class="head">
    <div class="brand">
      <svg width="32" height="32" viewBox="0 0 40 40" fill="none"><rect width="40" height="40" rx="12" fill="#174D35"/><path d="M12 27c2-9 9-14 17-14-1 9-6 15-15 16l-2-2z" fill="#63B77A"/><circle cx="26" cy="14" r="3" fill="#F4A340"/></svg>
      <span>${L.title}</span>
    </div>
    <div style="font-size:12px;color:#65756B;">${L.generated}: ${nowStr}</div>
  </div>

  <div class="card">
    <table>
      <tr><th>${L.cropMarket}</th><td><strong>${commodity} · ${market}</strong></td></tr>
      <tr><th>${L.dataset}</th><td>${datasetLabel}</td></tr>
    </table>
  </div>

  ${
    forecast
      ? `<div class="card">
          <h2>${L.forecastTitle}</h2>
          <table>
            <tr><th>${L.model}</th><td>${forecast.selected_model}</td></tr>
            <tr><th>${L.expected7d}</th><td><strong>${formatINR(forecast.expected_price)}/q</strong></td></tr>
            <tr><th>${L.interval}</th><td>${formatINR(forecast.price_range.min)} – ${formatINR(forecast.price_range.max)}/q</td></tr>
          </table>
          <div class="note">${forecast.historical_model_notice}</div>
        </div>`
      : ''
  }

  ${
    weather
      ? `<div class="card">
          <h2>${L.weatherTitle}</h2>
          <p style="margin:0;font-size:13px;">${weather.explanation}</p>
          <div class="note">${weather.disclaimer}</div>
        </div>`
      : ''
  }

  ${
    redist
      ? `<div class="card">
          <h2>${L.redistTitle}</h2>
          <table>
            <tr><th>${L.route}</th><td><strong>${redist.source_market} → ${redist.recommended.destination}</strong></td></tr>
            <tr><th>${L.qty}</th><td>${redist.total_allocated_q} q</td></tr>
            <tr><th>${L.transport}</th><td>${formatINR(redist.total_transportation_cost_inr)}</td></tr>
            <tr><th>${L.netProceeds}</th><td><strong>${formatINR(redist.total_estimated_net_proceeds_inr)}</strong></td></tr>
            <tr><th>${L.reason}</th><td>${redist.reason}</td></tr>
          </table>
          <div class="note">${redist.disclaimer}</div>
        </div>`
      : ''
  }

  <div class="card">
    <h2>${L.limitations}</h2>
    <p class="note" style="margin:0;">${L.limitationBody}</p>
  </div>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `AgriPulse-Farmer-Report-${commodity}-${language}.html`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);

  // Also trigger print-ready PDF window if allowed
  const win = window.open('', '_blank', 'width=900,height=720');
  if (win) {
    win.document.open();
    win.document.write(html);
    win.document.close();
    win.focus();
    window.setTimeout(() => win.print(), 450);
  }
}
