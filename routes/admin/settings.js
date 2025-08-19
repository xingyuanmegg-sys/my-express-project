const express = require('express');
const { NotFound } = require('http-errors');
const { success, failure } = require('../../utils/responses');

const router = express.Router();

const { delKey, flushAll } = require('../../utils/redis');

const { Setting, Course, Chapter } = require('../../models');
const { coursesIndex, chaptersIndex } = require('../../utils/meilisearch');
//任务：
//1.查询设定详情
//2.修改设定

//按照id来对系统设置进行查询

router.get('/', async (req, res) => {
  try {
    const setting = await getSetting();

    success(res, '查询系统设置成功', setting);
  } catch (err) {
    failure(res, err);
  }
});

//更新系统设置
//通过id找到系统设置，通过body得到新的数据，用update来更新系统设置
//每次更新完记得删除缓存中的数据
router.put('/', async (req, res) => {
  try {
    const setting = await getSetting(req);
    const body = filterBody(req);

    await setting.update(body);
    //删除缓存
    await delKey('setting');
    success(res, '成功更新系统设置', { setting });
  } catch (err) {
    failure(res, err);
  }
});

/**
 * 清除所有缓存
 */
router.get('/flush-all', async function (req, res) {
  try {
    await flushAll();
    success(res, '清除所有缓存成功。');
  } catch (error) {
    failure(res, error);
  }
});

/**
 * 重建 meilisearch 索引
 * GET /admin/settings/meilisearch_reindex
 */

router.get('/meilisearch_reindex', async (req, res) => {
  try {
    const courses = await Course.findAll({
      attributes: ['id', 'name', 'image', 'content', 'likesCount', 'updatedAt'],
    });
    await coursesIndex.addDocuments(courses);

    const chapters = await Chapter.findAll({
      attributes: ['id', 'title', 'content', 'updatedAt'],
      include: {
        model: Course,
        as: 'course',
        attributes: ['id', 'name', 'image'],
      },
    });
    await chaptersIndex.addDocuments(chapters);
    success(res, '重建索引成功');
  } catch (error) {
    failure(res, error);
  }
});

//过滤的功能方法
function filterBody(req) {
  return {
    name: req.body.name,
    icp: req.body.icp,
    copyright: req.body.copyright,
  };
}

//公共方法：用于查询数据
async function getSetting() {
  const setting = await Setting.findOne();
  if (!setting) {
    throw new NotFound(`初始系统设置未找到，请运行种子文件`);
  }

  return setting;
}

module.exports = router;
