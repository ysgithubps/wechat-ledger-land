const store = require("../../utils/store");
const calc = require("../../utils/calc");
const fmt = require("../../utils/format");

Page({
  data: {
    rows: [],
    paidCount: 0,
    unpaidCount: 0,
    retiredCount: 0,
    loading: false
  },

  onShow() {
    this.refresh();
  },

  refresh() {
    this.setData({ loading: true });
    store.fetchAll().then((data) => {
      const payback = calc.getPayback(data);
      let paidCount = 0;
      let unpaidCount = 0;
      let retiredCount = 0;

      // 排序：已退租房源统一沉到最底部，其余保持「未回本在前、进度高的在前」
      const sorted = payback.slice().sort(function (a, b) {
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

      let retiredBlockStarted = false;
      const rows = sorted.map(function (p) {
        const isRetired = p.status === "已退租";
        const showDivider = isRetired && !retiredBlockStarted;
        if (isRetired) {
          retiredBlockStarted = true;
          retiredCount += 1;
        } else if (p.paybackStatus === "已回本") {
          paidCount += 1;
        } else {
          unpaidCount += 1;
        }
        return {
          houseCode: p.houseCode,
          houseName: p.houseName,
          houseStatus: p.status,
          houseBadge: fmt.statusBadgeClass(p.status),
          isRetired: isRetired,
          showDivider: showDivider,
          cardClass: isRetired ? "payback-card is-retired" : "payback-card",
          paybackStatus: p.paybackStatus,
          badgeClass: fmt.statusBadgeClass(p.paybackStatus),
          investmentText: fmt.formatMoney(p.investment),
          incomeText: fmt.formatMoney(p.totalIncome),
          expenseText: fmt.formatMoney(p.totalExpense),
          profitText: fmt.formatMoney(p.cumulativeProfit),
          profitClass: p.cumulativeProfit >= 0 ? "positive" : "negative",
          progressText: fmt.formatPercent(p.progress),
          progressPct: Math.max(2, Math.min(100, Math.round(p.progress * 100))),
          firstMonth: p.firstPaybackMonth ? fmt.monthLabel(p.firstPaybackMonth) : "尚未回本",
          surplusText: fmt.formatMoney(p.surplus)
        };
      });
      this.setData({
        rows: rows,
        paidCount: paidCount,
        unpaidCount: unpaidCount,
        retiredCount: retiredCount,
        loading: false
      });
    }).catch((err) => {
      console.error(err);
      this.setData({ loading: false });
      wx.showToast({ title: "读取云端数据失败", icon: "none" });
    });
  }
});
