const store = require("../../utils/store");
const calc = require("../../utils/calc");
const fmt = require("../../utils/format");

Page({
  data: {
    houses: [],
    total: 0,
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
      const byId = {};
      payback.forEach(function (p) {
        byId[String(p.houseCode)] = p;
      });

      const raw = (data.houses || []).map(function (h, index) {
        const p = byId[String(h.code)];
        const status = h.status || "在租";
        return {
          docId: h.id,
          id: h.code,
          name: h.name || h.code,
          address: h.address || "",
          layout: h.layout || "",
          status: status,
          badgeClass: fmt.statusBadgeClass(status),
          isRetired: status === "已退租",
          originIndex: index,
          investmentText: fmt.formatMoney(h.investment),
          profitText: p ? fmt.formatMoney(p.cumulativeProfit) : "0.00",
          progressText: p ? fmt.formatPercent(p.progress) : "0.0%"
        };
      });

      // 已退租房源沉到最底部，其余保持原有顺序
      const sorted = raw.slice().sort(function (a, b) {
        if (a.isRetired !== b.isRetired) {
          return a.isRetired ? 1 : -1;
        }
        return a.originIndex - b.originIndex;
      });

      let retiredCount = 0;
      let retiredBlockStarted = false;
      const houses = sorted.map(function (h) {
        const showDivider = h.isRetired && !retiredBlockStarted;
        if (h.isRetired) {
          retiredBlockStarted = true;
          retiredCount += 1;
        }
        return {
          docId: h.docId,
          id: h.id,
          name: h.name,
          address: h.address,
          layout: h.layout,
          status: h.status,
          badgeClass: h.badgeClass,
          isRetired: h.isRetired,
          showDivider: showDivider,
          cardClass: h.isRetired ? "house-card is-retired" : "house-card",
          investmentText: h.investmentText,
          profitText: h.profitText,
          progressText: h.progressText
        };
      });

      this.setData({
        houses: houses,
        total: houses.length,
        retiredCount: retiredCount,
        loading: false
      });
    }).catch((err) => {
      console.error(err);
      this.setData({ loading: false });
      wx.showToast({ title: "读取云端数据失败", icon: "none" });
    });
  },

  onAdd() {
    wx.navigateTo({ url: "/pages/house-edit/index" });
  },

  onTap(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({ url: "/pages/house-edit/index?id=" + encodeURIComponent(id) });
  },

  onDelete(e) {
    const docId = e.currentTarget.dataset.doc;
    const id = e.currentTarget.dataset.id;
    wx.showModal({
      title: "删除房源",
      content: "删除后该房源关联的收入和支出也会一起删除，确定吗？",
      confirmColor: "#d93025",
      success: (res) => {
        if (!res.confirm) {
          return;
        }
        store.deleteHouseWithRecords(docId, String(id)).then(() => {
          wx.showToast({ title: "已删除", icon: "success" });
          this.refresh();
        }).catch((err) => {
          console.error(err);
          wx.showToast({ title: "删除失败", icon: "none" });
        });
      }
    });
  }
});
