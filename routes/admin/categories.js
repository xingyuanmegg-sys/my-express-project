const express = require("express");
const { NotFound, Conflict } = require("http-errors");
const { success, failure } = require("../../utils/responses");
const { Op } = require("sequelize");

const router = express.Router();

const { Category, Course } = require("../../models");
const { delKey } = require("../../utils/redis");

//任务：查询分类
//GET /admin/categories
//分任务1：实现用query方式传递参数来进行模糊搜索
//分任务2：实现分页功能

/**
 * 查询分类列表
 * GET /admin/categories
 */
router.get("/", async function (req, res) {
  try {
    const query = req.query;

    const condition = {
      where: {},
      order: [
        ["rank", "ASC"],
        ["id", "ASC"],
      ],
    };

    if (query.name) {
      condition.where.name = {
        [Op.like]: `%${query.name}%`,
      };
    }

    const categories = await Category.findAll(condition);
    success(res, "查询分类列表成功。", {
      categories: categories,
    });
  } catch (error) {
    failure(res, error);
  }
});
//按照id来对分类进行查询

router.get("/:id", async (req, res) => {
  try {
    const category = await getCategory(req);

    success(res, "查询分类成功", category);
  } catch (err) {
    failure(res, err);
  }
});

//创建分类
//post /amdin/categories
router.post("/", async (req, res) => {
  try {
    //实现将数据插入数据库
    const body = filterBody(req);

    const category = await Category.create(body);
    await clearCache();
    success(res, "创建分类成功", category, 201);
  } catch (err) {
    failure(res, err);
  }
});

//删除分类
//1.任务：删除前进行当下分类有无课程，防止产生孤儿记录
router.delete("/:id", async (req, res) => {
  try {
    const category = await getCategory(req);
    const count = await Course.count({
      where: { categoryId: req.params.id },
    });
    if (count > 0) {
      throw new Conflict("当前分类有课程，无法删除");
    }

    await category.destroy();
    await clearCache(category);
    success(res, "删除分类成功");
  } catch (err) {
    failure(res, err);
  }
});

//更新分类
//通过id找到分类，通过body得到新的数据，用update来更新分类
router.put("/:id", async (req, res) => {
  try {
    const category = await getCategory(req);
    const body = filterBody(req);

    await category.update(body);
    await clearCache(category);

    success(res, "成功更新", category);
  } catch (err) {
    failure(res, err);
  }
});

/**
 * 清除缓存
 * @param category
 * @returns {Promise<void>}
 */
async function clearCache(category = null) {
  await delKey("categories");

  if (category) {
    await delKey(`category:${category.id}`);
  }
}

/**
 * 公共方法：白名单过滤
 * @param req
 * @returns {{name, rank: *}}
 */
function filterBody(req) {
  return {
    name: req.body.name,
    rank: req.body.rank,
  };
}

//公共方法：用于查询数据
async function getCategory(req) {
  const { id } = req.params;

  //查询当前分类
  // const condition = {
  //   include: [
  //     {
  //       model: Course,
  //       as: "courses",
  //     },
  //   ],
  // };
  const category = await Category.findByPk(id);
  if (!category) {
    throw new NotFound(`ID: ${id} 的分类没有找到`);
  }

  return category;
}

module.exports = router;
