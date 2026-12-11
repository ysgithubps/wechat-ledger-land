const store = require("../../utils/store");
const calc = require("../../utils/calc");
const fmt = require("../../utils/format");

Page({
  data: {
    mode: "month",
    monthOptions: ["全部月份"],
    monthIndex: 0,
    yearOptions: ["全部年份"],
    yearIndex: 0,
    houseOptions: ["全部房源"],
    houseIndex: 0,
    rows: [],
    allRows: [],
    incomeText: "0.00",
    expenseText: "0.00",
    profitText: "0.00",
    count: 0,
    loading: false
  },

  onShow() {
    this.refresh();
  },

  refresh() {
    this.setData({ loading: true });
    store.fetchAll().then((data) => {
      const monthly = calc.buildMonthly(data);
      const months = [];
      const monthSet = {};
      monthly.forEach(function (r) {
        if (!monthSet[r.month]) {
          monthSet[r.month] = true;
          months.push(r.month);
        }
      });
      months.sort().reverse();
      const years = calc.getYears(data).sort().reverse();
      const houses = (data.houses || []).slice().sort(function (a, b) {
        return String(a.name).localeCompare(String(b.name));
      });
      const houseOptions = ["全部房源"].concat(houses.map(function (h) {
        return h.name || h.code;
      }));
      const selectedMonth = this.data.monthIndex > 0 ? months[this.data.monthIndex - 1] : "";
      const selectedYear = this.data.yearIndex > 0 ? years[this.data.yearIndex - 1] : "";
      const selectedHouseId = this.data.houseIndex > 0 ? houses[this.data.houseIndex - 1].code : "";

      let rows = [];
      let allRows = [];
      if (this.data.mode === "month") {
        rows = monthly.filter(function (r) {
          if (selectedMonth && r.month !== selectedMonth) {
            return false;
          }
          if (selectedHouseId && String(r.houseCode) !== String(selectedHouseId)) {
            return false;
          }
          return true;
        }).sort(function (a, b) {
          return b.month.localeCompare(a.month);
        });
        if (!selectedHouseId) {
          allRows = calc.getAllHouseMonthly(data).filter(function (r) {
            return !selectedMonth || r.month === selectedMonth;
          }).sort(function (a, b) {
            return b.month.localeCompare(a.month);
          });
        }
      } else {
        rows = calc.buildAnnual(data, monthly).filter(function (r) {
          if (selectedYear && r.year !== selectedYear) {
            return false;
          }
          if (selectedHouseId && String(r.houseCode) !== String(selectedHouseId)) {
            return false;
          }
          return true;
        }).sort(function (a, b) {
          return b.year.localeCompare(a.year);
        });
        if (!selectedHouseId) {
          allRows = calc.getAllHouseAnnual(data).filter(function (r) {
            return !selectedYear || r.year === selectedYear;
          }).sort(function (a, b) {
            return b.year.localeCompare(a.year);
          });
        }
      }

      rows = rows.map(function (r) {
        return {
          key: (this.data.mode === "month" ? r.month : r.year) + "_" + r.houseCode,
          period: this.data.mode === "month" ? fmt.monthLabel(r.month) : r.year + "年",
          houseName: r.houseName,
          income: r.income,
          expense: r.expense,
          profit: r.profit,
          incomeText: fmt.formatMoney(r.income),
          expenseText: fmt.formatMoney(r.expense),
          profitText: fmt.formatMoney(r.profit),
          profitClass: r.profit >= 0 ? "positive" : "negative",
          cumulativeText: fmt.formatMoney(r.cumulative),
          progressText: fmt.formatPercent(r.progress),
          status: r.status,
          badgeClass: fmt.statusBadgeClass(r.status)
        };
      }, this);

      allRows = allRows.map(function (r) {
        return {
          key: r.month || r.year,
          period: r.month ? fmt.monthLabel(r.month) : r.year + "年",
          incomeText: fmt.formatMoney(r.income)
        };
      });

      let income = 0;
      let expense = 0;
      let profit = 0;
      rows.forEach(function (r) {
        income += r.income;
        expense += r.expense;
        profit += r.profit;
      });

      this.setData({
        monthOptions: ["全部月份"].concat(months),
        yearOptions: ["全部年份"].concat(years),
        houseOptions: houseOptions,
        rows: rows,
        allRows: allRows,
        incomeText: fmt.formatMoney(income),
        expenseText: fmt.formatMoney(expense),
        profitText: fmt.formatMoney(profit),
        count: rows.length,
        loading: false
      });
    }).catch((err) => {
      console.error(err);
      this.setData({ loading: false });
      wx.showToast({ title: "读取云端数据失败", icon: "none" });
    });
  },

  onModeChange(e) {
    this.setData({ mode: e.currentTarget.dataset.mode }, () => this.refresh());
  },

  onMonthChange(e) {
    this.setData({ monthIndex: Number(e.detail.value) }, () => this.refresh());
  },

  onYearChange(e) {
    this.setData({ yearIndex: Number(e.detail.value) }, () => this.refresh());
  },

  onHouseChange(e) {
    this.setData({ houseIndex: Number(e.detail.value) }, () => this.refresh());
  }
});
