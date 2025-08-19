const express = require("express");
const { NotFound } = require("http-errors");
const { success, failure } = require("../../utils/responses");
const { Op, where } = require("sequelize");

const router = express.Router();

const { User } = require("../../models");
const { delKey } = require("../../utils/redis");

//任务：查询用户列表
//GET /admin/users
//分任务1：实现用query方式传递参数来进行模糊搜索
//分任务2：实现分页功能

router.get("/", async (req, res) => {
  try {
    const query = req.query;
    const currentPage = Math.abs(Number(query.currentPage)) || 1;
    const pageSize = Math.abs(Number(req.query.pageSize)) || 10;
    const offset = pageSize * (currentPage - 1);

    const condition = {
      where: {},
      order: [["id", "DESC"]], //可以按照多个字段来进行排序
      limit: pageSize,
      offset: offset,
    };

    if (query.email) {
      condition.where.email = query.email;
    }

    if (query.username) {
      condition.where.username = query.username;
    }

    if (query.nickname) {
      condition.where.nickname = {
        [Op.like]: `%${query.nickname}%`,
      };
    }

    if (query.role) {
      condition.where.role = query.role;
    }

    const { count, rows } = await User.findAndCountAll(condition);
    success(
      res,
      "查询用户列表成功",
      {
        users: rows,
        pagination: {
          total: count,
          currentPage,
          pageSize,
        },
      },
      200
    );
  } catch (err) {
    failure(res, err);
  }
});

/**
 * 查询当前登录的用户详情
 * GET /admin/users/me
 */
router.get("/me", async function (req, res) {
  try {
    const user = req.user;
    success(res, "查询当前用户信息成功。", { user });
  } catch (error) {
    failure(res, error);
  }
});

//按照id来对用户进行查询

router.get("/:id", async (req, res) => {
  try {
    const user = await getUser(req);

    success(res, "查询用户成功", user);
  } catch (err) {
    failure(res, err);
  }
});

//创建用户
//post /amdin/users
router.post("/", async (req, res) => {
  try {
    //实现将数据插入数据库
    const body = filterBody(req);
    //body.password=bcrypt.hashSync(body.password,10);
    const user = await User.create(body);
    success(res, "创建用户成功", user, 201);
  } catch (err) {
    failure(res, err);
  }
});

//更新用户
//通过id找到用户，通过body得到新的数据，用update来更新用户
router.put("/:id", async (req, res) => {
  try {
    const user = await getUser(req);
    const body = filterBody(req);

    await user.update(body);
    await clearCache(user);
    success(res, "成功更新", user);
  } catch (err) {
    failure(res, err);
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
/**
 * 公共方法：白名单过滤
 * @param req
 * @returns {{password, role: (number|string|*), introduce: ({type: *}|*), sex: ({allowNull: boolean, type: *, validate: {notNull: {msg: string}, notEmpty: {msg: string}, isIn: {args: [number[]], msg: string}}}|{defaultValue: number, allowNull: boolean, type: *}|*), nickname: (string|*), company: ({type: *}|*), avatar: ({type: *, validate: {isUrl: {msg: string}}}|*), email: (string|*), username}}
 */
function filterBody(req) {
  return {
    email: req.body.email,
    username: req.body.username,
    password: req.body.password,
    nickname: req.body.nickname,
    sex: req.body.sex,
    company: req.body.company,
    introduce: req.body.introduce,
    role: req.body.role,
    avatar: req.body.avatar,
  };
}

//公共方法：用于查询数据
async function getUser(req) {
  const { id } = req.params;

  //查询当前用户
  const user = await User.findByPk(id);
  if (!user) {
    throw new NotFound(`ID: ${id} 的用户没有找到`);
  }

  return user;
}

module.exports = router;
