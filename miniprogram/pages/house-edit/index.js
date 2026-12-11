const store = require("../../utils/store");
const fmt = require("../../utils/format");

function today() {
  const d = new Date();
  return d.getFullYear() + "-" + fmt.pad2(d.getMonth() + 1) + "-" + fmt.pad2(d.getDate());
}

Page({
  data: {
    isEdit: false,
    docId: "",
    statusOptions: ["在租", "已退租", "闲置"],
    statusIndex: 0,
    form: {
      id: "",
      name: "",
      address: "",
      area: "",
      layout: "",
      startDate: "",
      investment: "",
      status: "在租",
      notes: ""
    }
  },

  onLoad(options) {
    if (options && options.id) {
      store.fetchAll().then((data) => {
        const house = (data.houses || []).find(function (h) {
          return String(h.code) === String(options.id);
        });
        if (house) {
          const status = house.status || "在租";
          this.setData({
            isEdit: true,
            docId: house.id,
            statusIndex: Math.max(0, this.data.statusOptions.indexOf(status)),
            form: {
              id: house.id,
              name: house.name || "",
              address: house.address || "",
              area: house.area === undefined ? "" : String(house.area),
              layout: house.layout || "",
              startDate: house.startDate || today(),
              investment: house.investment === undefined ? "" : String(house.investment),
              status: status,
              notes: house.notes || ""
            }
          });
        }
      }).catch((err) => {
        console.error(err);
        wx.showToast({ title: "读取房源失败", icon: "none" });
      });
    } else {
      this.setData({ "form.startDate": today() });
    }
  },

  onField(e) {
    const field = e.currentTarget.dataset.field;
    this.setData({ ["form." + field]: e.detail.value });
  },

  onStatusChange(e) {
    const index = Number(e.detail.value);
    this.setData({
      statusIndex: index,
      "form.status": this.data.statusOptions[index]
    });
  },

  onDateChange(e) {
    this.setData({ "form.startDate": e.detail.value });
  },

  onSave() {
    const form = this.data.form;
    const id = String(form.id || "").trim();
    const name = String(form.name || "").trim();
    const investment = Number(form.investment);
    if (!id) {
      wx.showToast({ title: "请填写房源ID", icon: "none" });
      return;
    }
    if (!name) {
      wx.showToast({ title: "请填写房源名称", icon: "none" });
      return;
    }
    if (!isFinite(investment) || investment < 0) {
      wx.showToast({ title: "装修投入需为不小于0的数字", icon: "none" });
      return;
    }

    const house = {
      code: id,
      name: name,
      address: String(form.address || "").trim(),
      area: Number(form.area) || 0,
      layout: String(form.layout || "").trim(),
      startDate: form.startDate || "",
      investment: investment,
      status: form.status || "在租",
      notes: String(form.notes || "").trim()
    };

    store.fetchAll().then((data) => {
      const existed = (data.houses || []).find(function (h) {
        if (this.data.isEdit && h.id === this.data.docId) {
          return false;
        }
        return String(h.code) === id;
      }, this);
      if (existed) {
        wx.showToast({ title: "房源ID已存在", icon: "none" });
        return;
      }

      if (this.data.isEdit) {
        return store.updateHouse(this.data.docId, house);
      }
      return store.addHouse(house);
    }).then(() => {
      wx.showToast({ title: "已保存", icon: "success" });
      setTimeout(function () {
        wx.navigateBack();
      }, 400);
    }).catch((err) => {
      console.error(err);
      wx.showToast({ title: "保存失败", icon: "none" });
    });
  }
});
