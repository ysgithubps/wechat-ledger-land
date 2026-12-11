// 复制本文件为 config.js 后填写自己的后端地址；config.js 已被 .gitignore 忽略，不会上传。
module.exports = {
  // 后端 API 根地址，末尾不要带斜杠。
  // 开发者工具调试可用 http://127.0.0.1:8080/api
  // 真机预览改成电脑的局域网地址，例如 http://192.168.1.10:8080/api
  // 线上建议配 https 域名并在小程序后台加入「request 合法域名」
  API_BASE: "http://127.0.0.1:8080/api",

  // 后端开启 dev-mode 时用于区分测试用户；上线后由微信 openid 自动区分，此项会被忽略。
  DEV_USER_ID: "dev"
};
