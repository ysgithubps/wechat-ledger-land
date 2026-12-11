const config = require("./config");

const TOKEN_KEY = "ledger_token";
const USER_KEY = "ledger_user";
let loginPromise = null;

function apiError(statusCode, message) {
  const err = new Error("HTTP " + statusCode + " " + message);
  err.statusCode = statusCode;
  return err;
}

function rawRequest(path, method, data, header) {
  return new Promise(function (resolve, reject) {
    wx.request({
      url: config.API_BASE + path,
      method: method || "GET",
      data: data,
      header: header || {},
      success: function (res) {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(res.data);
          return;
        }
        let message = "请求失败";
        if (res.data && typeof res.data === "object" && res.data.message) {
          message = res.data.message;
        } else if (typeof res.data === "string") {
          message = res.data;
        }
        reject(apiError(res.statusCode, message));
      },
      fail: function (err) {
        reject(err);
      }
    });
  });
}

function saveAuth(result) {
  wx.setStorageSync(TOKEN_KEY, result.token);
  wx.setStorageSync(USER_KEY, result.user || {});
}

function login() {
  if (loginPromise) {
    return loginPromise;
  }
  loginPromise = new Promise(function (resolve, reject) {
    wx.login({
      success: function (res) {
        if (!res.code) {
          reject(new Error("微信登录失败"));
          return;
        }
        rawRequest("/auth/login", "POST", {
          code: res.code,
          devUserId: config.DEV_USER_ID
        }, { "Content-Type": "application/json" }).then(function (result) {
          saveAuth(result);
          loginPromise = null;
          resolve(result.token);
        }).catch(function (err) {
          loginPromise = null;
          reject(err);
        });
      },
      fail: function (err) {
        loginPromise = null;
        reject(err);
      }
    });
  });
  return loginPromise;
}

function ensureLogin() {
  const token = wx.getStorageSync(TOKEN_KEY);
  if (token) {
    return Promise.resolve(token);
  }
  return login();
}

function requestWithRetry(path, method, data, retried) {
  return ensureLogin().then(function (token) {
    return rawRequest(path, method, data, {
      "Content-Type": "application/json",
      "Authorization": "Bearer " + token
    });
  }).catch(function (err) {
    if (err && err.statusCode === 401 && !retried) {
      wx.removeStorageSync(TOKEN_KEY);
      loginPromise = null;
      return requestWithRetry(path, method, data, true);
    }
    throw err;
  });
}

function request(path, method, data) {
  return requestWithRetry(path, method, data, false);
}

function fetchAll() {
  return Promise.all([
    request("/houses"),
    request("/incomes"),
    request("/expenses")
  ]).then(function (parts) {
    return {
      houses: parts[0],
      incomes: parts[1],
      expenses: parts[2]
    };
  });
}

function addHouse(house) {
  return request("/houses", "POST", house);
}

function updateHouse(id, house) {
  return request("/houses/" + id, "PUT", house);
}

function deleteHouse(id) {
  return request("/houses/" + id, "DELETE");
}

function deleteHouseWithRecords(id) {
  return deleteHouse(id);
}

function addIncome(record) {
  return request("/incomes", "POST", record);
}

function updateIncome(id, record) {
  return request("/incomes/" + id, "PUT", record);
}

function deleteIncome(id) {
  return request("/incomes/" + id, "DELETE");
}

function addExpense(record) {
  return request("/expenses", "POST", record);
}

function updateExpense(id, record) {
  return request("/expenses/" + id, "PUT", record);
}

function deleteExpense(id) {
  return request("/expenses/" + id, "DELETE");
}

function clearAll() {
  return request("/data", "DELETE");
}

function getUser() {
  return wx.getStorageSync(USER_KEY) || {};
}

function getWorkspace() {
  return request("/workspace/current");
}

function createInvite() {
  return request("/workspace/invite", "POST", {});
}

function previewInvite(token) {
  return request("/workspace/invite/" + encodeURIComponent(token));
}

function joinWorkspace(token) {
  return request("/workspace/join", "POST", { token: token });
}

function leaveWorkspace() {
  return request("/workspace/leave", "POST", {});
}

function removeMember(userId) {
  return request("/workspace/members/" + userId, "DELETE");
}

module.exports = {
  login: login,
  getUser: getUser,
  getWorkspace: getWorkspace,
  createInvite: createInvite,
  previewInvite: previewInvite,
  joinWorkspace: joinWorkspace,
  leaveWorkspace: leaveWorkspace,
  removeMember: removeMember,
  fetchAll: fetchAll,
  addHouse: addHouse,
  updateHouse: updateHouse,
  deleteHouse: deleteHouse,
  deleteHouseWithRecords: deleteHouseWithRecords,
  addIncome: addIncome,
  updateIncome: updateIncome,
  deleteIncome: deleteIncome,
  addExpense: addExpense,
  updateExpense: updateExpense,
  deleteExpense: deleteExpense,
  clearAll: clearAll
};
