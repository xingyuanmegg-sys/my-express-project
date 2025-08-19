//查询用户数据并将其用饼图显示出来
const express = require('express');

const router = express.Router();
const { User, sequelize } = require('../../models');
const { NotFound } = require('http-errors');
const { success, failure } = require('../../utils/responses');
const { Op } = require('sequelize');
const { initOrderStream, broadcastOrderCount } = require('../../streams/count-order');

/**
 * 统计用户性别
 * GET /admin/charts/sex
 */
router.get('/sex', async function (req, res) {
  try {
    const [male, female, unknown] = await Promise.all([
      User.count({ where: { sex: 0 } }),
      User.count({ where: { sex: 1 } }),
      User.count({ where: { sex: 2 } }),
    ]);

    const data = [
      { value: male, name: '男性' },
      { value: female, name: '女性' },
      { value: unknown, name: '未选择' },
    ];

    success(res, '查询用户性别成功。', { data });
  } catch (error) {
    failure(res, error);
  }
});

// 统计用户数量
//根据注册的月份
router.get('/user', async (req, res) => {
  try {
    //统计出来每个月份注册的用户数量
    //这里我们用原始的sql语句来进行查询
    const [results] = await sequelize.query(
      "SELECT DATE_FORMAT(`createdAt`, '%Y-%m') AS `month`, COUNT(*) AS `value` FROM `Users` GROUP BY `month` ORDER BY `month` ASC"
    );
    const data = {
      month: [],
      values: [],
    };
    results.forEach((item) => {
      data.month.push(item.month);
      data.values.push(item.value);
    });
    success(res, '查询每月用户数量成功', { data });
  } catch (err) {
    failure(res, err);
  }
});

/**
 * SSE 统计每个月订单数量
 * GET /admin/charts/stream_order
 */
router.get('/stream_order', async (req, res) => {
  try {
    // //设置正确的响应头
    // res.setHeader('Content-Type', 'text/event-stream');
    // res.setHeader('Cache-Control', 'no-cache');
    // res.setHeader('Connection', 'keep-alive');

    // // //定时发送数据 test
    // // const intervalId = setInterval(() => {
    // //   const data = {
    // //     message: `当前的时间为${new Date().toLocaleDateString()}`,
    // //   };
    // //   //使用res.write可以分多次发送数据，不需要一次就完成所有的响应
    // //   res.write(`data:${JSON.stringify(data)}\n\n`);
    // // }, 2000);

    // // //处理客户端断开连接
    // // req.on("close", () => {
    // //   clearInterval(intervalId);
    // //   res.end(); //结束响应
    // // });
    initOrderStream(req, res);
    await broadcastOrderCount();
  } catch (error) {
    failure(res, error);
  }
});

module.exports = router;
