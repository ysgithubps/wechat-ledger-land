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
    categoryOptions: ["物业费", "水电燃气", "维修", "中介佣金", "保洁", "押金", "其他", "自定义"],
    categoryIndex: 0,
    customCategory: "",
    amountValue: "",
    amountSign: false,
    notes: ""
  },

  onLoad(options) {
    const opts = options || {};
    store.fetchAll().then((data) => {
      const allHouses = (data.houses || []).slice().sort(function (a, b) {
        return String(a.name).localeCompare(String(b.name));
      });
      let record = null;
      if (opts.id) {
        record = (data.expenses || []).find(function (r) {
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

      let categoryIndex = 0;
      let customCategory = "";
      if (record) {
        month = fmt.normalizeMonth(record.month);
        const idx = houses.findIndex(function (h) {
          return String(h.code) === String(record.houseCode);
        });
        if (idx >= 0) {
          houseIndex = idx;
        }
        const category = record.category || "其他";
        const optIdx = this.data.categoryOptions.indexOf(category);
        if (optIdx >= 0) {
          categoryIndex = optIdx;
        } else {
          categoryIndex = this.data.categoryOptions.length - 1;
          customCategory = category;
        }
        this.setData({
          isEdit: true,
          recordId: record.id,
          amountValue: String(record.amount),
          amountSign: Number(record.amount) < 0,
          notes: record.notes || ""
        });
      }

      const current = houses[houseIndex];
      this.setData({
        houses: houses,
        houseIndex: houseIndex,
        month: month,
        categoryIndex: categoryIndex,
        customCategory: customCategory,
        hiddenRetiredCount: allHouses.length - houses.length,
        presetMissing: presetMissing,
        currentHouseRetired: !!current && (current.status || "在租") === "已退租"
      });
    }).catch((err) => {
      console.error(err);
      wx.showToast({ title: "读取数据失败", icon: "none" });
    });
  },

  onField(e) {
    const field = e.currentTarget.dataset.field;
    this.setData({ [field]: e.detail.value });
  },

  onToggleSign() {
    this.setData({ amountSign: !this.data.amountSign });
  },

  onMonthChange(e) {
    this.setData({ month: e.detail.value });
  },

  onHouseChange(e) {
    const index = Number(e.detail.value);
    const house = this.data.houses[index];
    this.setData({
      houseIndex: index,
      presetMissing: false,
      currentHouseRetired: !!house && (house.status || "在租") === "已退租"
    });
  },

  onCategoryChange(e) {
    this.setData({ categoryIndex: Number(e.detail.value) });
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
      wx.showToast({ title: "已退租房源不能录入支出", icon: "none" });
      return;
    }
    let category = this.data.categoryOptions[this.data.categoryIndex];
    if (category === "自定义") {
      category = this.data.customCategory.trim();
      if (!category) {
        wx.showToast({ title: "请填写自定义支出类型", icon: "none" });
        return;
      }
    }
    if (this.data.amountValue === "") {
      wx.showToast({ title: "请填写金额", icon: "none" });
      return;
    }
    const n = Number(this.data.amountValue);
    const amount = this.data.amountSign ? -Math.abs(n) : Math.abs(n);

    if (this.data.isEdit) {
      store.updateExpense(this.data.recordId, {
        month: month,
        houseCode: house.code,
        category: category,
        amount: amount,
        notes: this.data.notes
      }).then(onSaved).catch(onFailed);
    } else {
      store.addExpense({
        month: month,
        houseCode: house.code,
        category: category,
        amount: amount,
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
