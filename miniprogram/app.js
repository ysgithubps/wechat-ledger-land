const config = require("./utils/config");
const store = require("./utils/store");

App({
  globalData: {
    dataVersion: 1,
    appName: "二房东经营台账",
    apiBase: config.API_BASE
  },

  onLaunch() {
    store.login().catch(function (err) {
      console.error("自动登录失败", err);
    });
  }
});
