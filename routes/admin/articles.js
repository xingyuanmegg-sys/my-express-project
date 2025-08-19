const express = require("express");
const { NotFound } = require("http-errors");
const { success, failure } = require("../../utils/responses");
const { Op } = require("sequelize");

const router = express.Router();

const { Article } = require("../../models");
const { getKeysByPattern, delKey } = require("../../utils/redis");

//任务：查询文章列表
//GET /admin/articles
//分任务1：实现用query方式传递参数来进行模糊搜索
//分任务2：实现分页功能
//分任务3：增加软删除搜索功能

router.get("/", async (req, res) => {
  try {
    // return res.json({
    //   currentUser: req.user,
    // });
    const query = req.query;
    const currentPage = Math.abs(Number(query.currentPage)) || 1;
    const pageSize = Math.abs(Number(query.pageSize)) || 10;
    const offset = pageSize * (currentPage - 1);

    const condition = {
      where: {},
      order: [["id", "DESC"]],
      limit: pageSize,
      offset,
    };

    //查询被软删除的数据
    if (query.deleted === "true") {
      condition.paranoid = false; //这样可以查询到除正常数据外的软删除数据
      condition.where.deletedAt = {
        [Op.not]: null,
      };
    }

    if (query.title) {
      condition.where.title = {
        [Op.like]: `%${query.title}%`,
      };
    }

    const { count, rows } = await Article.findAndCountAll(condition);

    success(
      res,
      "查询文章列表成功",
      {
        articles: rows,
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

//按照id来对文章进行查询

router.get("/:id", async (req, res) => {
  try {
    const article = await getArticle(req);

    success(res, "查询文章成功", article);
  } catch (err) {
    failure(res, err);
  }
});

//创建文章
//post /amdin/articles
router.post("/", async (req, res) => {
  try {
    //实现将数据插入数据库
    const body = filterBody(req);

    const article = await Article.create(body);
    await clearCache();
    success(res, "创建文章成功", article, 201);
  } catch (err) {
    failure(res, err);
  }
});

//删除文章到回收站
//分任务：删除与多选批量删除
//post /admin/articles/delete
//post 可以安全地将要删除的数据通过query.body来进行传递
//delete适合删除单个数据，放在param中进行请求
router.post("/delete", async (req, res) => {
  try {
    const { id } = req.body;
    await Article.destroy({ where: { id: id } });
    await clearCache(id);
    success(res, "已删除到回收站");
  } catch (error) {
    failure(res, error);
  }
});

/**
 * 从回收站中恢复
 * POST /admin/articles/restore
 * restore:利用sequelize为我们提供的restore方法
 */
router.post("/restore", async (req, res) => {
  try {
    const { id } = req.body;
    await Article.restore({ where: { id: id } });
    await clearCache(id);

    success(res, "已经成功从回收站中恢复");
  } catch (error) {
    failure(res, error);
  }
});

//更新文章
//通过id找到文章，通过body得到新的数据，用update来更新文章
router.put("/:id", async (req, res) => {
  try {
    const article = await getArticle(req);
    const body = filterBody(req);

    await article.update(body);
    await clearCache(article.id);

    success(res, "成功更新", article);
  } catch (err) {
    failure(res, err);
  }
});

/**
 *
 * 彻底删除文章接口:支持单条和多条
 * post /admin/articles/force_delete
 * 注意：这里可以删除被软删除的项目
 */
router.post("/force_delete", async (req, res) => {
  try {
    const { id } = req.body;
    await Article.destroy({
      where: { id: id },
      force: true,
    });
    success(res, "已经彻底删除了");
  } catch (error) {
    failure(res, error);
  }
});

/**
 * 清除缓存
 * @returns {Promise<void>}
 */
async function clearCache(id = null) {
  //删除articles的相关缓存
  const pattern = `articles:*`;
  const keys = await getKeysByPattern(pattern);
  //console.log(keys);
  if (keys.length !== 0) {
    await delKey(keys);
  }

  //删除article的相关缓存
  if (id) {
    //通过id清除文章详情缓存
    const keys = Array.isArray(id)
      ? id.map((item) => `article:${item}`)
      : `article:${id}`;
    await delKey(keys); //这里可以指定数组删除多个
  }
}

//过滤的功能方法
function filterBody(req) {
  return {
    title: req.body.title,
    content: req.body.content,
  };
}

//公共方法：用于查询数据
async function getArticle(req) {
  const { id } = req.params;

  //查询当前文章
  const article = await Article.findByPk(id);
  if (!article) {
    throw new NotFound(`ID: ${id} 的文章没有找到`);
  }

  return article;
}

module.exports = router;
