const store = require("../../utils/store");
const config = require("../../utils/config");

Page({
  data: {
    houseCount: 0,
    incomeCount: 0,
    expenseCount: 0,
    apiBase: config.API_BASE,
    user: {},
    loading: false
  },

  onShow() {
    this.setData({ user: store.getUser() });
    this.refresh();
  },

  refresh() {
    this.setData({ loading: true });
    store.fetchAll().then((data) => {
      this.setData({
        houseCount: (data.houses || []).length,
        incomeCount: (data.incomes || []).length,
        expenseCount: (data.expenses || []).length,
        loading: false
      });
    }).catch((err) => {
      console.error(err);
      this.setData({ loading: false });
      wx.showToast({ title: "读取云端数据失败", icon: "none" });
    });
  },

  goHouses() {
    wx.navigateTo({ url: "/pages/houses/index" });
  },

  goCollab() {
    wx.navigateTo({ url: "/pages/collab/index" });
  },

  goPayback() {
    wx.navigateTo({ url: "/pages/payback/index" });
  },

  goData() {
    wx.navigateTo({ url: "/pages/data/index" });
  },

  showHelp() {
    wx.showModal({
      title: "使用说明",
      content: "1. 先在「房源管理」添加房源。\n2. 在「收入」「支出」页面按月录入。\n3. 「看板」「汇总」「回本分析」自动计算",
      showCancel: false,
      confirmText: "知道了"
    });
  }
});
