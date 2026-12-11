const store = require("../../utils/store");

Page({
  data: {
    token: "",
    loading: true,
    joining: false,
    preview: null
  },

  onLoad(query) {
    const token = (query && query.token) || "";
    this.setData({ token: token });
    if (!token) {
      this.setData({
        loading: false,
        preview: { valid: false, message: "缺少邀请参数" }
      });
      return;
    }
    store.login().then(() => {
      return store.previewInvite(token);
    }).then((preview) => {
      this.setData({ preview: preview, loading: false });
    }).catch((err) => {
      console.error(err);
      this.setData({
        loading: false,
        preview: { valid: false, message: "加载邀请失败" }
      });
    });
  },

  onJoin() {
    if (this.data.joining || !this.data.token) {
      return;
    }
    this.setData({ joining: true });
    store.joinWorkspace(this.data.token).then(() => {
      this.setData({ joining: false });
      wx.showToast({ title: "已加入", icon: "success" });
      setTimeout(function () {
        wx.switchTab({ url: "/pages/dashboard/index" });
      }, 500);
    }).catch((err) => {
      console.error(err);
      this.setData({ joining: false });
      wx.showToast({
        title: (err && err.message) ? String(err.message).replace(/^HTTP \d+ /, "") : "加入失败",
        icon: "none"
      });
    });
  }
});
