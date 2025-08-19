const { sequelize } = require('../models');

//定义一个全局变量，用于保存res响应,因为其他地方也需要用到当前响应
const clients = new Set();

//sse: 统计order数据并发送给客户
function initOrderStream(req, res) {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  //将当前客户端响应对象 res，赋值给全局变量clients
  clients.add(res);

  //检测结束
  req.on('close', () => {
    clients.delete(res);
  });
}

/**
 * 广播订单统计数据
 * @returns {Promise<void>}
 */
async function broadcastOrderCount() {
  const [results] = await sequelize.query(
    "select date_format(`createdAt`,'%Y-%m') as month, count(*) as `value` from Orders group by `month` order by `month` ASC"
  );
  //console.log(results);
  const data = {
    months: [],
    values: [],
  };
  results.forEach((item) => {
    data.months.push(item.month);
    data.values.push(item.value);
  });

  //将数据发送给客户端
  clients.forEach((item) => item.write(`data:${JSON.stringify(data)}\n\n`));
}

module.exports = { broadcastOrderCount, initOrderStream };
