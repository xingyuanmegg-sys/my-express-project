const express = require("express");
const router = express.Router();
const { User } = require("../../models");
const { Op } = require("sequelize");
const jwt = require("jsonwebtoken");
//const crypto = require("crypto");
const { BadRequest, Unauthorized, NotFound } = require("http-errors");
const { success, failure } = require("../../utils/responses");
const bcrypt = require("bcryptjs");
/**
 * 管理员登录
 * POST /admin/auth/sign_in
 */
router.post("/sign_in", async (req, res) => {
  try {
    //生成32位字符串
    //console.log(crypto.randomBytes(32).toString("hex"));
    const { login, password } = req.body;
    if (!login) {
      throw new BadRequest("邮箱/用户名必须填写");
    }
    if (!password) {
      throw new BadRequest("密码必须填写");
    }
    //1.查询用户是否在数据库中
    const condition = {
      where: {
        [Op.or]: [{ email: login }, { username: login }],
      },
    };
    const user = await User.findOne(condition);
    if (!user) {
      throw new NotFound("用户不存在，无法登录");
    }
    //2.成功找到用户名，接下来验证密码是否正确
    const isPasswordValid = bcrypt.compareSync(password, user.password);
    if (!isPasswordValid) {
      throw new Unauthorized("密码错误");
    }
    //3.后台只能管理员登录，还需要判断是否是管理员用户
    if (user.role != 100) {
      throw new Unauthorized("您没有权限登录管理员后台");
    }

    //4.生成身份验证令牌
    const token = jwt.sign(
      {
        userId: user.id,
      },
      process.env.SECRET, //加密的key
      { expiresIn: "30d" }
    );

    success(res, "登录成功。", { token });
  } catch (error) {
    failure(res, error);
  }
});

module.exports = router;
