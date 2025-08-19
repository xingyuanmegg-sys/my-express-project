const { createClient } = require("redis");
const logger = require("../utils/logger");

//创建缓存 set 和 get 方法，分别用key来指定操作对象

//创建redis客户端实例
let client;

/**
 * 初始化 Redis 客户端
 */
const redisClient = async () => {
  //用于创建client客户端实体的函数
  if (client) return;

  client = await createClient()
    .on("error", (err) => logger.error("Redis 连接失败", err))
    .connect();
};

/**
 * 存入数组或对象，并可选地设置过期时间
 * @param key 键名
 * @param value 要存储的值
 * @param ttl 可选，以秒为单位的过期时间，默认不设置
 */

const setKey = async (key, value, ttl = null) => {
  if (!client) await redisClient();
  //redis无法接收JSON格式的数据，先将其转为JSOn字符串
  value = JSON.stringify(value);
  await client.set(key, value);

  //如果提供了ttl就要设置过期时间
  if (ttl != null) {
    await client.expire(key, ttl);
  }
};

/**
 * 读取数组或对象
 * @param key 键名
 * @returns {Promise<any>} 解析后的JSON对象或数组
 */

const getKey = async (key) => {
  if (!client) await redisClient();
  const value = await client.get(key);
  return value ? JSON.parse(value) : null; //如果value为空，返回null而不是抛出错误
};

/**
 * 清除缓存数据
 * @param key
 * @returns {Promise<void>}
 */
const delKey = async (key) => {
  if (!client) await redisClient();
  await client.del(key);
};

/**
 * 获取匹配模式的所有键名
 * @param pattern
 * @returns {Promise<*>}
 */

const getKeysByPattern = async (pattern) => {
  if (!client) await redisClient();
  return await client.keys(pattern);
};

/**
 * 清空所有缓存数据
 * @returns {Promise<void>}
 */
const flushAll = async () => {
  if (!client) await redisClient();
  await client.flushAll();
};
module.exports = {
  redisClient,
  setKey,
  getKey,
  delKey,
  getKeysByPattern,
  flushAll,
};
