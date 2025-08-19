const schedule = require("node-schedule");
const { Order, sequelize } = require("../models");
const { Op } = require("sequelize");
const moment = require("moment/moment");
const logger = require("../utils/logger");

/**
 * 定时检查并处理超时未支付订单
 * 每天凌晨 4:30 执行一次
 */

function scheduleOrderCheck() {
  schedule.scheduleJob("0 30 4 * * *", async () => {
    const t = await sequelize.transcation();
    try {
      //检查超时未支付的订单
      const expiredOrders = await Order.findAll({
        where: {
          status: 0,
          createdAt: {
            [Op.lt]: moment().subtract(1, "day").toDate(),
          },
        },
        transcaction: t,
        lock: true, //使用严格锁，防止并发更新
      });

      //得到超时ID列表
      const orderIds = expiredOrders.map((order) => order.id);

      //在数据库中一次性修改
      await Order.update(
        { status: 2 },
        {
          where: {
            id: orderIds,
          },
          transcaction: t,
        }
      );

      await t.commit();
    } catch (error) {
      await t.rollback();
      logger.error("定时任务处理超时订单失败", error);
    }
  });
}

module.exports = scheduleOrderCheck;
