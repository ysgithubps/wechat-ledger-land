const fmt = require("./format");

function num(value) {
  const n = Number(value);
  return isFinite(n) ? n : 0;
}

// 两个 YYYY-MM 之间的月份跨度（不足一个月按 0 计，负数归零）
function monthSpan(startMonth, endMonth) {
  const s = fmt.normalizeMonth(startMonth);
  const e = fmt.normalizeMonth(endMonth);
  if (!s || !e) {
    return 0;
  }
  const sParts = s.split("-");
  const eParts = e.split("-");
  const sy = Number(sParts[0]);
  const sm = Number(sParts[1]);
  const ey = Number(eParts[0]);
  const em = Number(eParts[1]);
  if (!sy || !sm || !ey || !em) {
    return 0;
  }
  const diff = (ey - sy) * 12 + (em - sm);
  return diff > 0 ? diff : 0;
}

function incomeTotal(record) {
  return num(record.rent) + num(record.otherIncome);
}

function buildMonthly(data) {
  const houses = data.houses || [];
  const incomes = data.incomes || [];
  const expenses = data.expenses || [];
  const invMap = {};
  const nameMap = {};

  houses.forEach(function (h) {
    invMap[String(h.code)] = num(h.investment);
    nameMap[String(h.code)] = h.name || h.code;
  });

  const incomeByKey = {};
  incomes.forEach(function (r) {
    const key = fmt.normalizeMonth(r.month) + "|" + String(r.houseCode);
    incomeByKey[key] = (incomeByKey[key] || 0) + incomeTotal(r);
  });

  const expenseByKey = {};
  expenses.forEach(function (r) {
    const key = fmt.normalizeMonth(r.month) + "|" + String(r.houseCode);
    expenseByKey[key] = (expenseByKey[key] || 0) + num(r.amount);
  });

  const keySet = {};
  Object.keys(incomeByKey).forEach(function (k) { keySet[k] = true; });
  Object.keys(expenseByKey).forEach(function (k) { keySet[k] = true; });
  const keys = Object.keys(keySet).sort();
  const cum = {};

  return keys.map(function (key) {
    const parts = key.split("|");
    const month = parts[0];
    const houseCode = parts[1];
    const income = incomeByKey[key] || 0;
    const expense = expenseByKey[key] || 0;
    const profit = income - expense;
    cum[houseCode] = (cum[houseCode] || 0) + profit;
    const cumulative = cum[houseCode];
    const investment = invMap[houseCode] || 0;
    const status = cumulative >= investment ? "已回本" : "未回本";
    const progress = investment > 0 ? cumulative / investment : 0;
    return {
      month: month,
      houseCode: houseCode,
      houseName: nameMap[houseCode] || houseCode,
      income: income,
      expense: expense,
      profit: profit,
      cumulative: cumulative,
      investment: investment,
      status: status,
      progress: progress
    };
  });
}

function buildAnnual(data, monthly) {
  const annual = {};
  const yearEndCum = {};
  const cum = {};
  const rows = monthly || buildMonthly(data);

  rows.forEach(function (r) {
    const year = r.month.slice(0, 4);
    const key = year + "|" + r.houseCode;
    if (!annual[key]) {
      annual[key] = {
        year: year,
        houseCode: r.houseCode,
        houseName: r.houseName,
        income: 0,
        expense: 0,
        profit: 0
      };
    }
    annual[key].income += r.income;
    annual[key].expense += r.expense;
    annual[key].profit += r.profit;

    cum[r.houseCode] = (cum[r.houseCode] || 0) + r.profit;
    yearEndCum[key] = cum[r.houseCode];
  });

  const invMap = {};
  (data.houses || []).forEach(function (h) {
    invMap[String(h.code)] = num(h.investment);
  });

  return Object.keys(annual).sort().map(function (key) {
    const row = annual[key];
    const investment = invMap[row.houseCode] || 0;
    const cumulative = yearEndCum[key] || 0;
    return {
      year: row.year,
      houseCode: row.houseCode,
      houseName: row.houseName,
      income: row.income,
      expense: row.expense,
      profit: row.profit,
      cumulative: cumulative,
      investment: investment,
      status: cumulative >= investment ? "已回本" : "未回本",
      progress: investment > 0 ? cumulative / investment : 0
    };
  });
}

function getAllHouseMonthly(data) {
  const byMonth = {};
  (data.incomes || []).forEach(function (r) {
    const month = fmt.normalizeMonth(r.month);
    if (!month) {
      return;
    }
    byMonth[month] = (byMonth[month] || 0) + incomeTotal(r);
  });
  return Object.keys(byMonth).sort().map(function (month) {
    return { month: month, income: byMonth[month] };
  });
}

function getAllHouseAnnual(data) {
  const byYear = {};
  (data.incomes || []).forEach(function (r) {
    const year = fmt.normalizeMonth(r.month).slice(0, 4);
    if (!year) {
      return;
    }
    byYear[year] = (byYear[year] || 0) + incomeTotal(r);
  });
  return Object.keys(byYear).sort().map(function (year) {
    return { year: year, income: byYear[year] };
  });
}

function getPayback(data, monthly) {
  const rows = monthly || buildMonthly(data);
  const invMap = {};
  const nameMap = {};
  (data.houses || []).forEach(function (h) {
    invMap[String(h.code)] = num(h.investment);
    nameMap[String(h.code)] = h.name || h.code;
  });

  return (data.houses || []).map(function (house) {
    const houseCode = String(house.code);
    const totalIncome = (data.incomes || []).reduce(function (sum, r) {
      return String(r.houseCode) === houseCode ? sum + incomeTotal(r) : sum;
    }, 0);
    const totalExpense = (data.expenses || []).reduce(function (sum, r) {
      return String(r.houseCode) === houseCode ? sum + num(r.amount) : sum;
    }, 0);
    const cumulativeProfit = totalIncome - totalExpense;
    const investment = invMap[houseCode] || 0;
    const status = cumulativeProfit >= investment ? "已回本" : "未回本";
    const progress = investment > 0 ? cumulativeProfit / investment : 0;

    let firstPaybackMonth = "";
    let running = 0;
    rows.forEach(function (r) {
      if (String(r.houseCode) !== houseCode || firstPaybackMonth) {
        return;
      }
      running += r.profit;
      if (investment > 0 && running >= investment) {
        firstPaybackMonth = r.month;
      }
    });

    return {
      houseCode: house.code,
      houseName: house.name || house.code,
      status: house.status || "在租",
      paybackStatus: status,
      investment: investment,
      totalIncome: totalIncome,
      totalExpense: totalExpense,
      cumulativeProfit: cumulativeProfit,
      progress: progress,
      firstPaybackMonth: firstPaybackMonth,
      paybackDate: firstPaybackMonth ? firstPaybackMonth + "-01" : "",
      surplus: cumulativeProfit - investment
    };
  }).sort(function (a, b) {
    if (a.paybackStatus !== b.paybackStatus) {
      return a.paybackStatus === "未回本" ? -1 : 1;
    }
    return b.progress - a.progress;
  });
}

function getYears(data) {
  const years = {};
  (data.incomes || []).forEach(function (r) {
    const y = fmt.normalizeMonth(r.month).slice(0, 4);
    if (y) {
      years[y] = true;
    }
  });
  (data.expenses || []).forEach(function (r) {
    const y = fmt.normalizeMonth(r.month).slice(0, 4);
    if (y) {
      years[y] = true;
    }
  });
  const list = Object.keys(years).sort();
  if (list.length === 0) {
    list.push(String(fmt.currentYear()));
  }
  return list;
}

function getDashboard(data, year) {
  const monthly = buildMonthly(data);
  const payback = getPayback(data, monthly);
  const houses = data.houses || [];
  const incomes = data.incomes || [];
  const expenses = data.expenses || [];
  const selectedYear = String(year || fmt.currentYear());
  const nowMonth = fmt.currentMonth();

  let totalIncome = 0;
  let totalExpense = 0;
  incomes.forEach(function (r) { totalIncome += incomeTotal(r); });
  expenses.forEach(function (r) { totalExpense += num(r.amount); });

  let investmentTotal = 0;
  houses.forEach(function (h) { investmentTotal += num(h.investment); });

  let paidCount = 0;
  let unpaidCount = 0;
  payback.forEach(function (p) {
    if (p.paybackStatus === "已回本") {
      paidCount += 1;
    } else {
      unpaidCount += 1;
    }
  });

  let yearIncome = 0;
  let yearExpense = 0;
  const series = [];
  let maxValue = 1;

  // 本月利润固定按当前自然月统计，不随右上角选择的年份变化
  let monthIncome = 0;
  let monthExpense = 0;
  incomes.forEach(function (r) {
    if (fmt.normalizeMonth(r.month) === nowMonth) {
      monthIncome += incomeTotal(r);
    }
  });
  expenses.forEach(function (r) {
    if (fmt.normalizeMonth(r.month) === nowMonth) {
      monthExpense += num(r.amount);
    }
  });

  for (let m = 1; m <= 12; m += 1) {
    const monthKey = selectedYear + "-" + fmt.pad2(m);
    let inc = 0;
    let exp = 0;
    incomes.forEach(function (r) {
      if (fmt.normalizeMonth(r.month) === monthKey) {
        inc += incomeTotal(r);
      }
    });
    expenses.forEach(function (r) {
      if (fmt.normalizeMonth(r.month) === monthKey) {
        exp += num(r.amount);
      }
    });
    yearIncome += inc;
    yearExpense += exp;
    const profit = inc - exp;
    if (Math.abs(inc) > maxValue) { maxValue = Math.abs(inc); }
    if (Math.abs(profit) > maxValue) { maxValue = Math.abs(profit); }
    series.push({
      month: monthKey,
      label: m + "月",
      income: inc,
      expense: exp,
      profit: profit
    });
  }

  series.forEach(function (s) {
    s.incomePct = Math.max(2, Math.round(Math.abs(s.income) / maxValue * 100));
    s.profitPct = Math.max(2, Math.round(Math.abs(s.profit) / maxValue * 100));
    s.incomeText = fmt.formatMoney(s.income);
    s.profitText = fmt.formatMoney(s.profit);
    s.profitClass = s.profit >= 0 ? "bar-profit" : "bar-profit negative";
  });

  // 出租时长：从投入使用日期算到本月；已退租 / 闲置房源算到其最后一个收租月
  const startMap = {};
  houses.forEach(function (h) {
    startMap[String(h.code)] = h.startDate || "";
  });
  const firstIncomeMonth = {};
  const lastIncomeMonth = {};
  incomes.forEach(function (r) {
    const m = fmt.normalizeMonth(r.month);
    if (!m) {
      return;
    }
    const code = String(r.houseCode);
    if (!firstIncomeMonth[code] || m < firstIncomeMonth[code]) {
      firstIncomeMonth[code] = m;
    }
    if (!lastIncomeMonth[code] || m > lastIncomeMonth[code]) {
      lastIncomeMonth[code] = m;
    }
  });

  // 排序：在租房源在前（未回本在前，进度低的靠前），已退租房源统一沉到最底部
  const sortedPayback = payback.slice().sort(function (a, b) {
    const aRetired = a.status === "已退租" ? 1 : 0;
    const bRetired = b.status === "已退租" ? 1 : 0;
    if (aRetired !== bRetired) {
      return aRetired - bRetired;
    }
    if (a.paybackStatus !== b.paybackStatus) {
      return a.paybackStatus === "未回本" ? -1 : 1;
    }
    return b.progress - a.progress;
  });

  // 在租最多展示 20 条，退租房源全部保留在底部，避免被截断
  const activeList = sortedPayback.filter(function (p) { return p.status !== "已退租"; });
  const retiredList = sortedPayback.filter(function (p) { return p.status === "已退租"; });
  const visiblePayback = activeList.slice(0, 20).concat(retiredList);
  let retiredBlockStarted = false;

  const houseProgress = visiblePayback.map(function (p) {
    const code = String(p.houseCode);
    const isRetired = p.status === "已退租";
    const showDivider = isRetired && !retiredBlockStarted;
    if (isRetired) {
      retiredBlockStarted = true;
    }
    const startMonth = startMap[code] || firstIncomeMonth[code] || "";
    const stillRenting = p.status !== "已退租" && p.status !== "闲置";
    const endMonth = stillRenting ? nowMonth : (lastIncomeMonth[code] || "");
    const rentMonths = monthSpan(startMonth, endMonth);
    return {
      houseCode: p.houseCode,
      houseName: p.houseName,
      status: p.paybackStatus,
      badgeClass: fmt.statusBadgeClass(p.paybackStatus),
      rentalStatus: p.status || "在租",
      isRetired: isRetired,
      itemClass: isRetired ? "progress-item is-retired" : "progress-item",
      fillClass: isRetired ? "progress-fill is-retired" : "progress-fill",
      showDivider: showDivider,
      rentMonths: rentMonths,
      rentMonthsText: rentMonths > 0 ? fmt.formatMonths(rentMonths) : "未起租",
      startMonthText: startMonth ? fmt.monthLabel(startMonth) + "起租" : "未填投入使用日期",
      startMonth: startMonth,
      progressText: fmt.formatPercent(p.progress),
      progressPct: Math.max(2, Math.min(100, Math.round(p.progress * 100))),
      investmentText: fmt.formatMoney(p.investment),
      profitText: fmt.formatMoney(p.cumulativeProfit)
    };
  });

  return {
    selectedYear: selectedYear,
    years: getYears(data),
    totalIncome: totalIncome,
    totalExpense: totalExpense,
    totalProfit: totalIncome - totalExpense,
    investmentTotal: investmentTotal,
    houseCount: houses.length,
    paidCount: paidCount,
    unpaidCount: unpaidCount,
    yearProfit: yearIncome - yearExpense,
    monthProfit: monthIncome - monthExpense,
    series: series,
    houseProgress: houseProgress,
    retiredCount: retiredList.length
  };
}

module.exports = {
  num: num,
  incomeTotal: incomeTotal,
  buildMonthly: buildMonthly,
  buildAnnual: buildAnnual,
  getAllHouseMonthly: getAllHouseMonthly,
  getAllHouseAnnual: getAllHouseAnnual,
  getPayback: getPayback,
  getYears: getYears,
  getDashboard: getDashboard
};
