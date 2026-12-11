const store = require("../../utils/store");

Page({
  data: {
    loading: false,
    inviting: false,
    workspace: null,
    isOwner: false,
    roleLabel: "",
    shareToken: "",
    shareTitle: "邀请你共同管理经营台账",
    sharePath: ""
  },

  onShow() {
    this.refresh();
  },

  refresh() {
    this.setData({ loading: true });
    store.getWorkspace().then((workspace) => {
      const isOwner = workspace.myRole === "OWNER";
      this.setData({
        workspace: workspace,
        isOwner: isOwner,
        roleLabel: isOwner ? "管理员" : "成员",
        loading: false
      });
      if (isOwner) {
        this.prepareInvite();
      }
    }).catch((err) => {
      console.error(err);
      this.setData({ loading: false });
      wx.showToast({ title: "加载协作信息失败", icon: "none" });
    });
  },

  prepareInvite() {
    this.setData({ inviting: true });
    store.createInvite().then((result) => {
      this.setData({
        inviting: false,
        shareToken: result.token || "",
        shareTitle: result.title || "邀请你共同管理经营台账",
        sharePath: result.path || ""
      });
    }).catch((err) => {
      console.error(err);
      this.setData({ inviting: false });
      wx.showToast({ title: "生成邀请失败", icon: "none" });
    });
  },

  onShareAppMessage() {
    const path = this.data.sharePath || ("/pages/invite/index?token=" + (this.data.shareToken || ""));
    const title = this.data.shareTitle || "邀请你共同管理经营台账";
    this.prepareInvite();
    return { title: title, path: path };
  },

  onRemove(e) {
    const userId = e.currentTarget.dataset.id;
    wx.showModal({
      title: "移除成员",
      content: "确定移除该成员吗？",
      confirmColor: "#d93025",
      success: (res) => {
        if (!res.confirm) {
          return;
        }
        store.removeMember(userId).then(() => {
          wx.showToast({ title: "已移除", icon: "success" });
          this.refresh();
        }).catch((err) => {
          console.error(err);
          wx.showToast({ title: "移除失败", icon: "none" });
        });
      }
    });
  },

  onLeave() {
    wx.showModal({
      title: "退出台账",
      content: "退出后将回到自己的台账，确定吗？",
      confirmColor: "#d93025",
      success: (res) => {
        if (!res.confirm) {
          return;
        }
        store.leaveWorkspace().then(() => {
          wx.showToast({ title: "已退出", icon: "success" });
          wx.switchTab({ url: "/pages/dashboard/index" });
        }).catch((err) => {
          console.error(err);
          wx.showToast({ title: "退出失败", icon: "none" });
        });
      }
    });
  }
});
