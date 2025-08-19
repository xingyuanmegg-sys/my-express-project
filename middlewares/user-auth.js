const jwt = require("jsonwebtoken");
const { Unauthorized } = require("http-errors");
const { failure } = require("../utils/responses");

//访问后端接口的时候，要带上登录获取的token
module.exports = async (req, res, next) => {
  try {
    // ...
    const token = req.headers.token || req.query.token;
    if (!token) {
      throw new Unauthorized("当前接口需要认证才能访问");
    }
    //验证token是否正确
    const decoded = jwt.verify(token, process.env.SECRET);
    const { userId } = decoded;
    //console.log("hfadf" + userId);

    //通过验证，将 userId 挂载到req上，方便后续中间件或者路由使用
    req.userId = userId;
    next(); //进入后续路由
  } catch (error) {
    failure(res, error);
  }
};
