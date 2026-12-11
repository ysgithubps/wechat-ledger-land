const store = require("../../utils/store");
const calc = require("../../utils/calc");
const fmt = require("../../utils/format");

Page({
  data: {
    monthOptions: ["全部"],
    monthIndex: 0,
    houseOptions: ["全部房源"],
    houseIndex: 0,
    records: [],
    totalText: "0.00",
    count: 0,
    loading: false
  },

  onShow() {
    this.refresh();
  },

  refresh() {
    this.setData({ loading: true });
    store.fetchAll().then((data) => {
      const months = [];
      const monthSet = {};
      (data.incomes || []).forEach(function (r) {
        const m = fmt.normalizeMonth(r.month);
        if (m && !monthSet[m]) {
          monthSet[m] = true;
          months.push(m);
        }
      });
      months.sort().reverse();
      const houses = (data.houses || []).slice().sort(function (a, b) {
        return String(a.name).localeCompare(String(b.name));
      });
      const houseOptions = ["全部房源"].concat(houses.map(function (h) {
        return h.name || h.code;
      }));

      const selectedMonth = this.data.monthIndex > 0 ? months[this.data.monthIndex - 1] : "";
      const selectedHouseId = this.data.houseIndex > 0 ? houses[this.data.houseIndex - 1].code : "";
      const byHouse = {};
      houses.forEach(function (h) { byHouse[String(h.code)] = h.name || h.code; });

      let records = (data.incomes || []).filter(function (r) {
        const m = fmt.normalizeMonth(r.month);
        if (selectedMonth && m !== selectedMonth) {
          return false;
        }
        if (selectedHouseId && String(r.houseCode) !== String(selectedHouseId)) {
          return false;
        }
        return true;
      });
      records = records.sort(function (a, b) {
        return b.month.localeCompare(a.month) || String(a.houseCode).localeCompare(String(b.houseCode));
      }).map(function (r) {
        const total = calc.incomeTotal(r);
        return {
          id: r.id,
          docId: r.id,
          month: r.month,
          monthLabel: fmt.monthLabel(r.month),
          houseId: r.houseCode,
          houseName: byHouse[String(r.houseCode)] || r.houseCode,
          rent: r.rent,
          otherIncome: r.otherIncome,
          rentText: fmt.formatMoney(r.rent),
          otherText: fmt.formatMoney(r.otherIncome),
          totalText: fmt.formatMoney(total),
          totalClass: total >= 0 ? "positive" : "negative",
          notes: r.notes || ""
        };
      });

      let total = 0;
      records.forEach(function (r) {
        total += calc.incomeTotal(r);
      });

      this.setData({
        monthOptions: ["全部"].concat(months),
        houseOptions: houseOptions,
        records: records,
        totalText: fmt.formatMoney(total),
        count: records.length,
        loading: false
      });
    }).catch((err) => {
      console.error(err);
      this.setData({ loading: false });
      wx.showToast({ title: "读取云端数据失败", icon: "none" });
    });
  },

  onMonthChange(e) {
    this.setData({ monthIndex: Number(e.detail.value) }, () => this.refresh());
  },

  onHouseChange(e) {
    this.setData({ houseIndex: Number(e.detail.value) }, () => this.refresh());
  },

  onAdd() {
    const selectedMonth = this.data.monthIndex > 0 ? this.data.monthOptions[this.data.monthIndex] : "";
    const selectedHouse = this.data.houseIndex > 0 ? this.data.houseOptions[this.data.houseIndex] : "";
    let url = "/pages/income-edit/index";
    if (selectedMonth || selectedHouse) {
      const qs = [];
      if (selectedMonth) qs.push("month=" + encodeURIComponent(selectedMonth));
      if (selectedHouse) qs.push("houseName=" + encodeURIComponent(selectedHouse));
      url += "?" + qs.join("&");
    }
    wx.navigateTo({ url: url });
  },

  onTap(e) {
    wx.navigateTo({ url: "/pages/income-edit/index?id=" + encodeURIComponent(e.currentTarget.dataset.id) });
  },

  onDelete(e) {
    const id = e.currentTarget.dataset.id;
    wx.showModal({
      title: "删除收入记录",
      content: "确定删除这条收入记录吗？",
      confirmColor: "#d93025",
      success: (res) => {
        if (!res.confirm) {
          return;
        }
        store.deleteIncome(id).then(() => {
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
