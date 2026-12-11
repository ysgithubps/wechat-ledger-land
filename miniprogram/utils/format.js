function pad2(n) {
  return n < 10 ? "0" + n : "" + n;
}

function normalizeMonth(value) {
  if (!value && value !== 0) {
    return "";
  }
  if (value instanceof Date) {
    return value.getFullYear() + "-" + pad2(value.getMonth() + 1);
  }
  const text = String(value).trim();
  const m = text.match(/^(\d{4})[-/年.](\d{1,2})/);
  if (m) {
    return m[1] + "-" + pad2(Number(m[2]));
  }
  return text;
}

function currentYear() {
  const now = new Date();
  return now.getFullYear();
}

function currentMonth() {
  const now = new Date();
  return normalizeMonth(now);
}

function toISODate(value) {
  if (!value) {
    return "";
  }
  if (value instanceof Date) {
    return value.getFullYear() + "-" + pad2(value.getMonth() + 1) + "-" + pad2(value.getDate());
  }
  return String(value).trim();
}

function monthLabel(month) {
  const m = normalizeMonth(month);
  if (!m) {
    return "";
  }
  const parts = m.split("-");
  return parts[0] + "年" + Number(parts[1]) + "月";
}

function formatMoney(value) {
  const n = Number(value) || 0;
  const fixed = Math.abs(n).toFixed(2);
  const [intPart, decPart] = fixed.split(".");
  const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return (n < 0 ? "-" : "") + grouped + "." + decPart;
}

function formatPercent(value) {
  const n = Number(value) || 0;
  return (n * 100).toFixed(1) + "%";
}

function houseName(data, houseId) {
  const house = (data.houses || []).find(function (h) {
    return String(h.code) === String(houseId);
  });
  return house ? house.name : (houseId || "未命名房源");
}

function statusBadgeClass(status) {
  if (status === "已回本" || status === "在租") {
    return "badge-green";
  }
  if (status === "未回本" || status === "已退租") {
    return "badge-red";
  }
  return "badge-gray";
}

// 月份跨度转成口语化时长，例如 1 -> 1 个月，19 -> 1 年 7 个月
function formatMonths(months) {
  const n = Math.round(Number(months) || 0);
  if (n <= 0) {
    return "";
  }
  if (n < 12) {
    return n + " 个月";
  }
  const years = Math.floor(n / 12);
  const rest = n % 12;
  return rest ? years + " 年 " + rest + " 个月" : years + " 年";
}

module.exports = {
  pad2: pad2,
  normalizeMonth: normalizeMonth,
  currentYear: currentYear,
  currentMonth: currentMonth,
  toISODate: toISODate,
  monthLabel: monthLabel,
  formatMoney: formatMoney,
  formatPercent: formatPercent,
  houseName: houseName,
  statusBadgeClass: statusBadgeClass,
  formatMonths: formatMonths
};
