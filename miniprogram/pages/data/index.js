const store = require("../../utils/store");
const config = require("../../utils/config");

function pad2(n) {
  return n < 10 ? "0" + n : "" + n;
}

function timestamp() {
  const d = new Date();
  return d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + "_" + pad2(d.getHours()) + pad2(d.getMinutes()) + pad2(d.getSeconds());
}

function sanitizeDoc(doc) {
  const out = {};
  Object.keys(doc || {}).forEach(function (key) {
    if (key === "_id" || key === "_openid") {
      return;
    }
    out[key] = doc[key];
  });
  return out;
}

Page({
  data: {
    houseCount: 0,
    incomeCount: 0,
    expenseCount: 0,
    apiBase: config.API_BASE,
    loading: false
  },

  onShow() {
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

  exportJson() {
    wx.showLoading({ title: "正在导出" });
    store.fetchAll().then((data) => {
      const payload = {
        version: 1,
        exportedAt: new Date().toISOString(),
        houses: data.houses,
        incomes: data.incomes,
        expenses: data.expenses
      };
      const filePath = wx.env.USER_DATA_PATH + "/台账备份_" + timestamp() + ".json";
      const fs = wx.getFileSystemManager();
      fs.writeFile({
        filePath: filePath,
        data: JSON.stringify(payload, null, 2),
        encoding: "utf8",
        success: () => {
          wx.hideLoading();
          wx.shareFileMessage({
            filePath: filePath,
            fileName: "二房东经营台账备份.json",
            success: () => {},
            fail: (err) => {
              console.error(err);
              wx.setClipboardData({
                data: JSON.stringify(payload),
                success: () => {
                  wx.showToast({ title: "备份内容已复制", icon: "none" });
                }
              });
            }
          });
        },
        fail: (err) => {
          console.error(err);
          wx.hideLoading();
          wx.showToast({ title: "导出失败", icon: "none" });
        }
      });
    }).catch((err) => {
      console.error(err);
      wx.hideLoading();
      wx.showToast({ title: "导出失败", icon: "none" });
    });
  },

  importJson() {
    wx.chooseMessageFile({
      count: 1,
      type: "file",
      success: (res) => {
        const file = res.tempFiles[0];
        if (!file) {
          return;
        }
        wx.showLoading({ title: "正在恢复" });
        wx.getFileSystemManager().readFile({
          filePath: file.path,
          encoding: "utf8",
          success: (readRes) => {
            try {
              const payload = JSON.parse(readRes.data);
              if (!payload || !Array.isArray(payload.houses)) {
                throw new Error("备份格式不正确");
              }
              const tasks = [];
              (payload.houses || []).forEach(function (h) {
                tasks.push(store.addHouse(sanitizeDoc(h)));
              });
              (payload.incomes || []).forEach(function (r) {
                tasks.push(store.addIncome(sanitizeDoc(r)));
              });
              (payload.expenses || []).forEach(function (r) {
                tasks.push(store.addExpense(sanitizeDoc(r)));
              });
              Promise.all(tasks).then(() => {
                wx.hideLoading();
                wx.showToast({ title: "恢复完成", icon: "success" });
                this.refresh();
              }).catch((err) => {
                console.error(err);
                wx.hideLoading();
                wx.showToast({ title: "恢复失败", icon: "none" });
              });
            } catch (err) {
              console.error(err);
              wx.hideLoading();
              wx.showToast({ title: "备份文件无效", icon: "none" });
            }
          },
          fail: (err) => {
            console.error(err);
            wx.hideLoading();
            wx.showToast({ title: "读取文件失败", icon: "none" });
          }
        });
      }
    });
  },

  clearAll() {
    wx.showModal({
      title: "清空全部数据",
      content: "会删除云数据库里的全部房源、收入和支出，且无法撤销。确定吗？",
      confirmColor: "#d93025",
      success: (res) => {
        if (!res.confirm) {
          return;
        }
        wx.showLoading({ title: "正在清空" });
        store.clearAll().then(() => {
          wx.hideLoading();
          wx.showToast({ title: "已清空", icon: "success" });
          this.refresh();
        }).catch((err) => {
          console.error(err);
          wx.hideLoading();
          wx.showToast({ title: "清空失败", icon: "none" });
        });
      }
    });
  }
});
