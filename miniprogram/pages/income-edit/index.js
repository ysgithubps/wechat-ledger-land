const store = require("../../utils/store");
const fmt = require("../../utils/format");

Page({
  data: {
    isEdit: false,
    recordId: "",
    houses: [],
    houseIndex: 0,
    hiddenRetiredCount: 0,
    presetMissing: false,
    currentHouseRetired: false,
    month: "",
    rentValue: "",
    rentSign: false,
    otherValue: "",
    otherSign: false,
    notes: "",
    previewTotal: "0.00"
  },

  onLoad(options) {
    const opts = options || {};
    store.fetchAll().then((data) => {
      const allHouses = (data.houses || []).slice().sort(function (a, b) {
        return String(a.name).localeCompare(String(b.name));
      });
      let record = null;
      if (opts.id) {
        record = (data.incomes || []).find(function (r) {
          return String(r.id) === String(opts.id);
        });
      }

      // 已退租房源不可选；编辑历史记录时保留其原房源，避免旧记录无法保存
      const keepCode = record ? String(record.houseCode) : "";
      const houses = allHouses.filter(function (h) {
        if ((h.status || "在租") !== "已退租") {
          return true;
        }
        return keepCode !== "" && String(h.code) === keepCode;
      });

      let houseIndex = 0;
      let presetMissing = false;
      if (opts.houseName) {
        const idx = houses.findIndex(function (h) {
          return (h.name || h.code) === opts.houseName;
        });
        if (idx >= 0) {
          houseIndex = idx;
        } else {
          // 带入的房源不可选（例如已退租），保持未选中状态，避免误存到别的房源
          houseIndex = -1;
          presetMissing = true;
        }
      }
      if (houses.length === 0) {
        houseIndex = -1;
      }

      let month = fmt.currentMonth();
      if (opts.month) {
        month = fmt.normalizeMonth(opts.month);
      }

      if (record) {
        month = fmt.normalizeMonth(record.month);
        const idx = houses.findIndex(function (h) {
          return String(h.code) === String(record.houseCode);
        });
        if (idx >= 0) {
          houseIndex = idx;
        }
        this.setData({
          isEdit: true,
          recordId: record.id,
          rentValue: String(record.rent),
          rentSign: Number(record.rent) < 0,
          otherValue: String(record.otherIncome),
          otherSign: Number(record.otherIncome) < 0,
          notes: record.notes || ""
        });
      }

      const current = houses[houseIndex];
      this.setData({
        houses: houses,
        houseIndex: houseIndex,
        month: month,
        hiddenRetiredCount: allHouses.length - houses.length,
        presetMissing: presetMissing,
        currentHouseRetired: !!current && (current.status || "在租") === "已退租"
      }, () => this.updatePreview());
    }).catch((err) => {
      console.error(err);
      wx.showToast({ title: "读取数据失败", icon: "none" });
    });
  },

  onField(e) {
    const field = e.currentTarget.dataset.field;
    this.setData({ [field]: e.detail.value }, () => this.updatePreview());
  },

  onToggleSign(e) {
    const field = e.currentTarget.dataset.field;
    this.setData({ [field]: !this.data[field] }, () => this.updatePreview());
  },

  onMonthChange(e) {
    this.setData({ month: e.detail.value }, () => this.updatePreview());
  },

  onHouseChange(e) {
    const index = Number(e.detail.value);
    const house = this.data.houses[index];
    this.setData({
      houseIndex: index,
      presetMissing: false,
      currentHouseRetired: !!house && (house.status || "在租") === "已退租"
    }, () => this.updatePreview());
  },

  signedValue(value, sign) {
    const n = Number(value);
    if (!isFinite(n)) {
      return 0;
    }
    return sign ? -Math.abs(n) : Math.abs(n);
  },

  updatePreview() {
    const rent = this.signedValue(this.data.rentValue, this.data.rentSign);
    const other = this.signedValue(this.data.otherValue, this.data.otherSign);
    this.setData({ previewTotal: fmt.formatMoney(rent + other) });
  },

  onSave() {
    const month = fmt.normalizeMonth(this.data.month);
    const house = this.data.houses[this.data.houseIndex];
    if (!month) {
      wx.showToast({ title: "请选择年月", icon: "none" });
      return;
    }
    if (!house) {
      wx.showToast({ title: this.data.houses.length > 0 ? "请选择房源" : "请先添加房源", icon: "none" });
      return;
    }
    if (!this.data.isEdit && (house.status || "在租") === "已退租") {
      wx.showToast({ title: "已退租房源不能录入收入", icon: "none" });
      return;
    }
    const rent = this.signedValue(this.data.rentValue, this.data.rentSign);
    const other = this.signedValue(this.data.otherValue, this.data.otherSign);
    if (this.data.rentValue === "" && this.data.otherValue === "") {
      wx.showToast({ title: "请填写至少一个金额", icon: "none" });
      return;
    }

    if (this.data.isEdit) {
      store.updateIncome(this.data.recordId, {
        month: month,
        houseCode: house.code,
        rent: rent,
        otherIncome: other,
        notes: this.data.notes
      }).then(onSaved).catch(onFailed);
    } else {
      store.addIncome({
        month: month,
        houseCode: house.code,
        rent: rent,
        otherIncome: other,
        notes: this.data.notes
      }).then(onSaved).catch(onFailed);
    }

    function onSaved() {
      wx.showToast({ title: "已保存", icon: "success" });
      setTimeout(function () {
        wx.navigateBack();
      }, 400);
    }

    function onFailed(err) {
      console.error(err);
      wx.showToast({ title: "保存失败", icon: "none" });
    }
  }
});
