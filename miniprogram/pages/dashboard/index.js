const store = require("../../utils/store");
const calc = require("../../utils/calc");
const fmt = require("../../utils/format");

Page({
  data: {
    years: [],
    selectedYear: "",
    yearIndex: 0,
    stats: [],
    series: [],
    houseProgress: [],
    houseCount: 0,
    empty: true,
    loading: false
  },

  onShow() {
    this.refresh();
  },

  refresh() {
    this.setData({ loading: true });
    store.fetchAll().then((data) => {
      const years = calc.getYears(data);
      let selected = this.data.selectedYear;
      if (!selected || years.indexOf(selected) < 0) {
        selected = years[years.length - 1] || String(fmt.currentYear());
      }
      const dash = calc.getDashboard(data, selected);
      const stats = [
        { label: "房源总数", value: String(dash.houseCount), accent: "blue" },
        { label: "总装修投入", value: fmt.formatMoney(dash.investmentTotal), accent: "blue" },
        { label: "累计总收入", value: fmt.formatMoney(dash.totalIncome), accent: "green" },
        { label: "累计总支出", value: fmt.formatMoney(dash.totalExpense), accent: "red" },
        { label: "累计总利润", value: fmt.formatMoney(dash.totalProfit), accent: "green" },
        { label: "已回本 / 未回本", value: dash.paidCount + " / " + dash.unpaidCount, accent: "blue" },
        { label: selected + "年利润", value: fmt.formatMoney(dash.yearProfit), accent: "green" },
        { label: "本月利润", value: fmt.formatMoney(dash.monthProfit), accent: "green" }
      ];

      this.setData({
        years: years,
        selectedYear: selected,
        yearIndex: Math.max(0, years.indexOf(selected)),
        stats: stats,
        series: dash.series,
        houseProgress: dash.houseProgress,
        houseCount: dash.houseCount,
        empty: dash.houseCount === 0,
        loading: false
      });
    }).catch((err) => {
      console.error(err);
      this.setData({ loading: false });
      wx.showToast({ title: "读取云端数据失败", icon: "none" });
    });
  },

  onYearChange(e) {
    const index = Number(e.detail.value);
    this.setData({ selectedYear: this.data.years[index] }, () => this.refresh());
  },

  goHouses() {
    wx.navigateTo({ url: "/pages/houses/index" });
  },

  goIncome() {
    wx.switchTab({ url: "/pages/income/index" });
  },

  goExpense() {
    wx.switchTab({ url: "/pages/expense/index" });
  },

  goPayback() {
    wx.navigateTo({ url: "/pages/payback/index" });
  }
});
