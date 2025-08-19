const express = require("express");
const router = express.Router();
const { User } = require("../models");
const { success, failure } = require("../utils/responses");
const { BadRequest, NotFound } = require("http-errors");
const bcrypt = require("bcryptjs");

const { setKey, getKey, delKey } = require("../utils/redis");

/**
 * 查询当前登录用户详情
 * GET /users/me
 */
router.get("/me", async function (req, res) {
  try {
    let user = await getKey(`user:${req.userId}`);
    if (!user) {
      user = await getUser(req);
      await setKey(`user:${req.userId}`, user);
    }

    success(res, "查询当前用户信息成功。", { user });
  } catch (error) {
    failure(res, error);
  }
});

/**
 * 公共方法：查询当前用户
 */
//这里：只能查询当前的用户，不能查询其他用户
async function getUser(req, showPassword = false) {
  const id = req.userId;
  //console.log(`id: ${id}`);
  //判断用户是否需要查询密码
  let condition = {};
  if (!showPassword) {
    condition = {
      attributes: {
        exclude: ["password"],
      },
    };
  }

  const user = await User.findByPk(id, condition);

  if (!user) {
    throw new NotFound(`ID: ${id}的用户未找到。`);
  }

  return user;
}

/**
 * 更新用户信息
 * PUT /users/info
 */
router.put("/info", async function (req, res) {
  try {
    const body = {
      nickname: req.body.nickname,
      sex: req.body.sex,
      company: req.body.company,
      introduce: req.body.introduce,
      avatar: req.body.avatar,
    };

    const user = await getUser(req);
    await user.update(body);
    await clearCache(user);

    success(res, "更新用户信息成功。", { user });
  } catch (error) {
    failure(res, error);
  }
});

/**
 * 更新账户信息
 * PUT /users/account
 */
router.put("/account", async function (req, res) {
  try {
    const body = {
      email: req.body.email,
      username: req.body.username,
      currentPassword: req.body.currentPassword,
      password: req.body.password,
      passwordConfirmation: req.body.passwordConfirmation,
    };
    if (!body.currentPassword) {
      throw new BadRequest("当前密码必须填写");
    }

    if (body.password !== body.passwordConfirmation) {
      throw new BadRequest("两次输入的密码不一致");
    }

    const user = await getUser(req, true);
    //确认用户的密码是正确的
    const isPasswordValid = bcrypt.compareSync(
      body.currentPassword,
      user.password
    );
    if (!isPasswordValid) {
      throw new BadRequest("当前密码不正确");
    }
    await user.update(body);
    //在返回的数据中删除密码
    delete user.dataValues.password;
    await clearCache(user);

    success(res, "更新用户信息成功。", { user });
  } catch (error) {
    failure(res, error);
  }
});

/**
 * 清除缓存
 * @param user
 * @returns {Promise<void>}
 */
async function clearCache(user) {
  await delKey(`user:${user.id}`);
}

module.exports = router;
