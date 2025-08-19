const jwt = require("jsonwebtoken");
const { User } = require("../models");
const { Unauthorized } = require("http-errors");
const { success, failure } = require("../utils/responses");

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
    //查询一下，当前用户
    const user = await User.findByPk(userId);
    if (!user) {
      throw new Unauthorized("用户不存在");
    }
    if (user.role !== 100) {
      throw new Unauthorized("您没有权限使用当前的接口");
    }

    //通过验证，将 user 对象挂载到req上，方便后续中间件或者路由使用
    req.user = user;
    next(); //进入后续路由
  } catch (error) {
    failure(res, error);
  }
};
